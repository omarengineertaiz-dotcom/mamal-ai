/**
 * Mamal AI v3.1.9 - Hardened Netlify Serverless Function for Gemini AI Tutor
 * Uses x-goog-api-key header, maxOutputTokens: mode === 'agent' ? 2048 : 1024, Socratic guidance,
 * strict Origin/Referer CORS allowlist, 24KB payload cap, per-IP rate limiting, and 12s timeout.
 */

const MAX_BODY_BYTES = 24 * 1024;
const MAX_QUESTION_LEN = 600;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const UPSTREAM_TIMEOUT_MS = 25000;

const ipBuckets = new Map();

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/mamal-ai\.netlify\.app$/,
  /^https:\/\/[a-z0-9-]+--mamal-ai\.netlify\.app$/,
  /^https:\/\/mamal-ai\.vercel\.app$/,
  /^https:\/\/mamal-[a-z0-9-]+-omarengineertaiz-dotcom[a-z0-9-]*\.vercel\.app$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
];

// Note: In-memory per-IP rate limiting protects warm instances; for multi-region scale, back with Redis/Upstash.
function isOriginAllowed(candidateOrigin) {
  if (!candidateOrigin) return false;
  if (ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(candidateOrigin))) return true;
  const vercelUrl = (process.env.VERCEL_URL || '').trim();
  if (vercelUrl && candidateOrigin === `https://${vercelUrl}`) return true;
  return false;
}

function resolveAllowedOrigin(event) {
  const origin = event.headers?.origin || event.headers?.Origin || '';
  if (origin) {
    return isOriginAllowed(origin) ? origin : null;
  }
  const referer = event.headers?.referer || event.headers?.Referer || '';
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      return isOriginAllowed(refOrigin) ? refOrigin : null;
    } catch (_e) {
      return null;
    }
  }
  // Reject missing Origin/Referer in cloud production/preview environments (Vercel or Netlify)
  if (process.env.NETLIFY === 'true' || process.env.VERCEL === '1') return null;
  return 'https://mamal-ai.vercel.app';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const bucket = ipBuckets.get(ip) || [];
  const fresh = bucket.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipBuckets.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  ipBuckets.set(ip, fresh);
  if (ipBuckets.size > 500) {
    const oldestKey = ipBuckets.keys().next().value;
    ipBuckets.delete(oldestKey);
  }
  return true;
}


const ALLOWED_ACTION_TYPES = new Set([
  'CLEAR_CANVAS',
  'ADD_COMPONENT',
  'ADD_WIRE',
  'UPDATE_COMPONENT',
  'REMOVE_COMPONENT',
  'CENTER_VIEW',
]);

let roundRobinCursor = Math.floor(Math.random() * 100);

export function resolveKeyPool(mode, env = process.env) {
  const kMain = (env.GEMINI_API_KEY || '').trim();
  const kAgent = (env.GEMINI_AGENT_API_KEY || '').trim();
  const k2 = (env.GEMINI_API_KEY_2 || '').trim();
  const k3 = (env.GEMINI_API_KEY_3 || '').trim();
  const ordered = mode === 'agent'
    ? [kAgent, kMain, k2, k3]
    : [kMain, k2, k3, kAgent];
  return [...new Set(ordered.filter(Boolean))];
}

/**
 * Round-Robin Load Balancer across all configured Gemini API keys.
 * Distributes concurrent users evenly (Key 1 -> Key 2 -> Key 3) on the first try.
 */
export function selectBalancedKeyPool(mode, env = process.env, explicitStartIdx = null) {
  const keys = resolveKeyPool(mode, env);
  if (keys.length <= 1) return keys;
  const idx = explicitStartIdx !== null
    ? ((explicitStartIdx % keys.length) + keys.length) % keys.length
    : (roundRobinCursor++ % keys.length);
  return [...keys.slice(idx), ...keys.slice(0, idx)];
}

export function parseAgentActions(rawText) {
  if (typeof rawText !== 'string') return { cleanMessage: '', actions: [] };
  const match = rawText.match(/```actions\s*([\s\S]*?)```/i);
  let actions = [];
  if (match) {
    try {
      const parsed = JSON.parse(match[1].trim());
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.actions) ? parsed.actions : []);
      actions = list
        .filter((a) => a && typeof a === 'object' && ALLOWED_ACTION_TYPES.has(a.type))
        .slice(0, 30);
    } catch (_e) {
      actions = [];
    }
  }
  // Strip both complete and truncated/unclosed ```actions blocks so raw JSON never leaks to chat
  const cleanMessage = rawText
    .replace(/```actions\s*[\s\S]*?```/gi, '')
    .replace(/```actions[\s\S]*$/gi, '')
    .trim();
  return { cleanMessage, actions };
}

export async function handler(event) {
  const allowedOrigin = resolveAllowedOrigin(event);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: allowedOrigin ? 204 : 403, headers, body: '' };
  }

  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  if (!allowedOrigin) {
    return { statusCode: 403, headers, body: JSON.stringify({ error: 'ORIGIN_NOT_ALLOWED', fallback: true }) };
  }

  const rawBody = typeof event.body === 'string' ? event.body : '';
  if (Buffer.byteLength(rawBody, 'utf8') > MAX_BODY_BYTES) {
    return { statusCode: 413, headers, body: JSON.stringify({ error: 'PAYLOAD_TOO_LARGE', fallback: true }) };
  }

  const h = event.headers || {};
  const clientIp = process.env.VERCEL === '1'
    ? (
        h['x-vercel-forwarded-for']?.split(',')[0]?.trim() ||
        h['x-real-ip']?.trim() ||
        h['x-forwarded-for']?.split(',')[0]?.trim() ||
        'unknown'
      )
    : (
        (process.env.NETLIFY === 'true' ? h['x-nf-client-connection-ip'] : null) ||
        h['x-forwarded-for']?.split(',')[0]?.trim() ||
        'unknown'
      );
  if (!checkRateLimit(clientIp)) {
    return { statusCode: 429, headers, body: JSON.stringify({ error: 'RATE_LIMITED', fallback: true }) };
  }

  const anyConfiguredKey = resolveKeyPool('tutor').length > 0;
  if (!anyConfiguredKey) {
    return {
      statusCode: 503,
      headers,
      body: JSON.stringify({ error: 'GEMINI_API_KEY_NOT_CONFIGURED', fallback: true }),
    };
  }

  try {
    const reqBody = JSON.parse(rawBody || '{}');
    if (!reqBody || typeof reqBody !== 'object') {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'INVALID_JSON', fallback: true }) };
    }

    const requestId = typeof reqBody.requestId === 'string' ? reqBody.requestId.slice(0, 64) : `req-${Date.now()}`;
    const snapshotRevision = Number.isFinite(Number(reqBody.snapshotRevision)) ? Number(reqBody.snapshotRevision) : 1;
    const stepId = typeof reqBody.stepId === 'string' ? reqBody.stepId.slice(0, 64) : 'guided-build';
    const locale = reqBody.locale === 'en' ? 'en' : 'ar';
    const mode = reqBody.mode === 'agent' ? 'agent' : 'tutor';
    const question = typeof reqBody.question === 'string' ? reqBody.question.trim().slice(0, MAX_QUESTION_LEN) : '';
    const history = Array.isArray(reqBody.history)
      ? reqBody.history.slice(-6).map((m) => ({
          role: m?.role === 'user' ? 'user' : 'assistant',
          text: typeof m?.text === 'string' ? m.text.slice(0, 400) : '',
        }))
      : [];
    const evidence = (reqBody.evidence && typeof reqBody.evidence === 'object') ? reqBody.evidence : {};

    const systemPrompt = `أنت "مرشد معمل AI" — معيد هندسة كهربائية وإلكترونية تفاعلي داخل مختبر محاكاة دوائر (2D) برموز هندسية قياسية (ANSI/IEC).

أسلوبك التربوي السقراطي خطوة بخطوة:
1. إذا كانت ساحة العمل فارغة (components مصفوفة فارغة):
   - أخبر الطالب بلطف أن ساحة العمل فارغة حالياً، واقترح عليه 3 تجارب عملية ممتعة يبدأ بها (مثل: دائرة قانون أوم وحماية LED، مصباح بمقاومة متغيرة، أو بوابة منطقية AND مع مؤشر رقمي)، واسأله أي تجربة يريد أن يبدأ بها.
2. إذا طلب الطالب بناء دائرة (مثل: "أريد عمل دائرة قانون أوم" أو "اقترح دوائر"):
   - قسّم البناء لمراحل قصيرة: اطلب منه أولاً إضافة القطع الأساسية ثم كتابة "تم"، ثم وجّهه للتوصيل، ثم للتحقق من القراءات.
3. عند وجود خطأ في الدائرة (مثل REVERSED_LED أو MISSING_RESISTOR أو SOURCE_SHORT أو SWITCH_OPEN أو OPEN_CIRCUIT):
   - ابدأ دائماً بسؤال سقراطي موجّه يساعد الطالب على اكتشاف سبب الخطأ بنفسه دون إعطاء الحل المباشر من أول مرة.
   - إذا تكرر نفس الخطأ في سجل المحادثة أو طلب الطالب الحل مباشرة، عندها قدّم له خطوة التصحيح المحددة بوضوح.
4. التزم 100% ببيانات القطع والأسلاك والقياسات المرفقة في JSON ولا تخترع قراءات غير موجودة.
5. أجب بنفس لغة الطالب بإيجاز واضح (3 إلى 5 أسطر قصيرة بدون حشو).
6. قاعدة صارمة: عند الإجابة بالعربية، يُمنع منعاً باتاً كتابة أي رموز برمجية أو أسماء حقول JSON مثل isOpen: true أو sw-1 أو INVALID_DATA أو bat-1؛ استخدم أسماء هندسية عربية صافية مثل «المفتاح مفتوح حالياً» و«البطارية» و«الصمام الضوئي».`;

    const agentSystemPrompt = `أنت "الوكيل الهندسي في معمل AI" — مهندس إلكترونيات ذكي يستطيع بناء وتعديل وإصلاح الدوائر مباشرة على لوحة المحاكاة باستخدام أوامر مهيكلة آمنة.

قواعد وضع الوكيل:
1. اشرح للمستخدم باختصار (2 إلى 4 أسطر عربية/إنجليزية صافية بدون أي رموز برمجية) ما ستقوم ببنائه أو إصلاحه على اللوحة.
2. إذا طلب المستخدم بناء دائرة جديدة أو إضافة قطعة أو توصيل سلك أو تعديل قيمة أو إصلاح خطأ، أضف في نهاية ردك كتلة واحدة فقط بصيغة:
\`\`\`actions
{"actions":[...]}
\`\`\`
3. الأوامر المسموحة حصراً داخل مصفوفة actions:
   - {"type":"CLEAR_CANVAS"} لمسح اللوحة قبل بناء دائرة جديدة من الصفر.
   - {"type":"ADD_COMPONENT","ref":"V1","code":"DC_SOURCE","x":160,"y":240,"props":{"voltageV":9}}
     الرموز المتاحة لـ code: DC_SOURCE, AC_SOURCE, VCC_5V, GROUND, RESISTOR, POTENTIOMETER, CAPACITOR, INDUCTOR, SWITCH, PUSH_BUTTON, JUNCTION, DIODE, LED, ZENER, FUSE, LAMP, VOLTMETER, AMMETER, OHMMETER, OSCILLOSCOPE, LOGIC_INPUT, LOGIC_PROBE, GATE_AND, GATE_OR, GATE_NOT, GATE_NAND, GATE_NOR, GATE_XOR.
     خصائص props الممكنة: voltageV, resistanceOhms, frequencyHz, phaseDeg, isOpen, meterMode ("DC" أو "AC"), ledColor, maxCurrentA, logicValue (0 أو 1).
   - {"type":"ADD_WIRE","fromRef":"V1","fromPort":0,"toRef":"R1","toPort":0}
     ملاحظة المنافذ: 0 هو الطرف الأول (الموجب/الأنود/CH1) و1 هو الطرف الثاني (السالب/الكاثود/GND). للبوابات المنطقية ذات مدخلين: 0 و1 للمدخلين و2 للمخرج.
   - {"type":"UPDATE_COMPONENT","targetId":"<id من اللوحة>","props":{"resistanceOhms":330,"isOpen":false}}
   - {"type":"REMOVE_COMPONENT","targetId":"<id من اللوحة>"}
   - {"type":"CENTER_VIEW"} لتوسيط الدائرة بعد البناء.
4. رتّب الإحداثيات x (بين 140 و760) وy (بين 120 و420) بمسافات واضحة (حوالي 180-220 بكسل) حتى تظهر الدائرة منظمة وجميلة، واحمِ أي LED دائماً بمقاومة مناسبة (مثل 220Ω أو 330Ω لجهد 5V-9V).
   تحذير صارم ضد القصر الكهربائي: يُمنع منعاً باتاً توصيل طرفَي المصدر (0 و1) بنفس المنفذ (0) في أي مقاومة؛ وصّل الموجب (0) بالمنفذ 0 للحمل الأول، والسالب (1) بالمنفذ 1 للحمل الأخير.
5. في النص الظاهر للمستخدم خارج كتلة actions، يُمنع منعاً باتاً كتابة أي رموز برمجية أو JSON.`;

    const activeSystemPrompt = mode === 'agent' ? agentSystemPrompt : systemPrompt;

    const recentHistoryText = history.length > 0
      ? `\nسجل المحادثة الأخيرة:\n${history.map((m) => `${m.role === 'user' ? 'الطالب' : 'المرشد'}: ${m.text}`).join('\n')}\n`
      : '';

    const userPrompt = `حالة لوحة المختبر الحالية (JSON حقيقي من اللوحة):
${JSON.stringify(evidence, null, 2)}
${recentHistoryText}
رسالة الطالب الحالية: ${question || 'حلّل دائرتي الحالية ووجّهني للخطوة العملية التالية.'}
اللغة الافتراضية: ${locale}`;

    // v3.1.9: Round-Robin Load Balanced + Smart Fast Routing (5.5s primary -> 4.5s instant fallback)
    const envModel = (process.env.GEMINI_MODEL || '').trim().replace(/^models\//, '');
    const candidateModels = envModel
      ? [envModel, 'gemini-3.6-flash', 'gemini-3.5-flash-lite']
      : ['gemini-3.6-flash', 'gemini-3.5-flash-lite'];
    const modelsToTry = [...new Set(candidateModels)];
    const balancedKeys = selectBalancedKeyPool(mode);
    const maxKeysPerModel = Math.min(2, balancedKeys.length);
    const PER_ATTEMPT_MS = 5500;
    const deadline = Date.now() + 16000;

    let apiResp = null;
    let activeModel = modelsToTry[0];
    let timedOutAll = false;

    outer: for (let mIdx = 0; mIdx < modelsToTry.length; mIdx++) {
      const m = modelsToTry[mIdx];
      activeModel = m;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
      const genConfig = {
        temperature: 0.35,
        maxOutputTokens: mode === 'agent' ? 2048 : 1024,
      };
      if (m.includes('3.8')) genConfig.thinkingConfig = { thinkingLevel: 'low' };
      else if (m.includes('3.6') || m.includes('3.5')) genConfig.thinkingConfig = { thinkingLevel: 'minimal' };

      const reqPayload = JSON.stringify({
        system_instruction: { parts: [{ text: activeSystemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: genConfig,
      });

      const attemptMs = mIdx === 0 ? PER_ATTEMPT_MS : 4500;
      for (let kIdx = 0; kIdx < maxKeysPerModel; kIdx++) {
        const key = balancedKeys[kIdx];
        const remaining = deadline - Date.now();
        if (remaining < 1200) { timedOutAll = true; break outer; }
        const attemptCtrl = new AbortController();
        const attemptTimer = setTimeout(() => attemptCtrl.abort(), Math.min(attemptMs, remaining));
        try {
          apiResp = await fetch(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': key,
            },
            signal: attemptCtrl.signal,
            body: reqPayload,
          });
        } catch (fetchErr) {
          clearTimeout(attemptTimer);
          if (fetchErr?.name === 'AbortError') {
            timedOutAll = true;
            continue;
          }
          throw fetchErr;
        }
        clearTimeout(attemptTimer);
        if (apiResp.ok) { timedOutAll = false; break outer; }
        if (apiResp.status === 429 || apiResp.status === 503 || apiResp.status === 500) continue;
        if (apiResp.status === 404 || apiResp.status === 400) break;
        if (apiResp.status === 401 || apiResp.status === 403) continue;
        break outer;
      }
    }

    if (!apiResp || !apiResp.ok) {
      if (timedOutAll && (!apiResp || apiResp.status === 429 || apiResp.status === 503)) {
        return {
          statusCode: 504,
          headers,
          body: JSON.stringify({ error: 'GEMINI_TIMEOUT', fallback: true }),
        };
      }
      const st = apiResp?.status || 502;
      if (st === 429 || st === 503) {
        return {
          statusCode: 429,
          headers,
          body: JSON.stringify({ error: 'GEMINI_BUSY', upstreamStatus: st, fallback: true }),
        };
      }
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'GEMINI_UPSTREAM_ERROR', upstreamStatus: st, fallback: true }),
      };
    }

    const data = await apiResp.json();
    const candidate = data?.candidates?.[0];
    const parts = candidate?.content?.parts || [];
    const message = parts.map((p) => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
    const finishReason = candidate?.finishReason || 'UNKNOWN';

    if (!message) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: 'EMPTY_GEMINI_RESPONSE', finishReason, fallback: true }),
      };
    }

    const parsed = mode === 'agent' ? parseAgentActions(message) : { cleanMessage: message, actions: [] };
    const finalMessage = parsed.cleanMessage || (parsed.actions.length > 0
      ? (locale === 'en' ? 'Done! I updated the circuit on your canvas.' : 'تم تنفيذ التعديل على لوحة المختبر بنجاح!')
      : message);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        contractVersion: '1.0.0',
        requestId,
        snapshotRevision,
        mode,
        message: finalMessage,
        actions: parsed.actions,
        stepId,
        finishReason,
        source: 'gemini',
        model: activeModel,
      }),
    };
  } catch (err) {
    const isAbort = err?.name === 'AbortError';
    return {
      statusCode: isAbort ? 504 : 500,
      headers,
      body: JSON.stringify({
        error: isAbort ? 'GEMINI_TIMEOUT' : 'TUTOR_FUNCTION_ERROR',
        fallback: true,
      }),
    };
  }
}
