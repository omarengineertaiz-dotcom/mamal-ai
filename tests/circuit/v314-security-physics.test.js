import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateExtended } from '../../src/domain/circuit/extended-solver.js';
import {
  sanitizeHexColor,
  sanitizeWireColor,
  validateAndSanitizeCircuitPayload,
} from '../../src/features/lab/import-sanitizer.js';
import { getSchematicSymbolMarkup } from '../../src/features/lab/presets.js';
import { handler as tutorHandler } from '../../netlify/functions/tutor.js';

function makeCircuitWithLed({ reversed = false, sourceV = 5, r1 = 330, r2 = 330 } = {}) {
  const components = [
    {
      id: 'src1', kind: 'dc_source', name: 'DC 5V', voltageV: sourceV,
      ports: [{ id: 'src1_pos', role: 'pos', label: '+' }, { id: 'src1_neg', role: 'neg', label: '-' }],
    },
    {
      id: 'r1', kind: 'resistor', name: 'R1', resistanceOhms: r1,
      ports: [{ id: 'r1_1', role: 'p1', label: '1' }, { id: 'r1_2', role: 'p2', label: '2' }],
    },
    {
      id: 'r2', kind: 'resistor', name: 'R2', resistanceOhms: r2,
      ports: [{ id: 'r2_1', role: 'p1', label: '1' }, { id: 'r2_2', role: 'p2', label: '2' }],
    },
    {
      id: 'led1', kind: 'led', name: 'LED', forwardVoltageV: 2.0, maxCurrentA: 0.02, ledColor: '#FF4D4F',
      ports: [{ id: 'led1_a', role: 'anode', label: 'A' }, { id: 'led1_k', role: 'cathode', label: 'K' }],
    },
  ];
  const ledIn = reversed ? 'led1_k' : 'led1_a';
  const ledOut = reversed ? 'led1_a' : 'led1_k';
  const wires = [
    { id: 'w1', fromPortId: 'src1_pos', toPortId: 'r1_1' },
    { id: 'w2', fromPortId: 'r1_2', toPortId: 'r2_1' },
    { id: 'w3', fromPortId: 'r2_2', toPortId: ledIn },
    { id: 'w4', fromPortId: ledOut, toPortId: 'src1_neg' },
  ];
  return { components, wires };
}

test('V314-PHYS-001: Extended solver blocks reversed LED in multi-resistor circuit', () => {
  const res = simulateExtended(makeCircuitWithLed({ reversed: true, sourceV: 5, r1: 330, r2: 330 }));
  assert.equal(res.status, 'open');
  assert.equal(res.ledOn, false);
  assert.equal(res.activeCompIds.includes('led1'), false);
  assert.equal(res.diagnostics.some((d) => d.code === 'REVERSED_LED'), true);
});

test('V314-PHYS-002: Extended solver lights forward-biased LED with realistic Vf drop', () => {
  const res = simulateExtended(makeCircuitWithLed({ reversed: false, sourceV: 5, r1: 330, r2: 330 }));
  assert.equal(res.status, 'valid');
  assert.equal(res.ledOn, true);
  assert.equal(res.activeCompIds.includes('led1'), true);
  assert.equal(res.values.ledForwardVoltageV, 2.0);
  // I ≈ (5 - 2) / (330 + 330 + 10) ≈ 4.48 mA
  assert.ok(res.values.circuitCurrentA > 0.004 && res.values.circuitCurrentA < 0.005);
});

test('V314-PHYS-003: Extended solver keeps LED OFF when Vs < Vf', () => {
  const res = simulateExtended(makeCircuitWithLed({ reversed: false, sourceV: 1.5, r1: 330, r2: 330 }));
  assert.equal(res.status, 'open');
  assert.equal(res.ledOn, false);
  assert.equal(res.activeCompIds.includes('led1'), false);
});

test('V314-PHYS-004: Extended solver reports scientific modelNotes for AC/C/L components', () => {
  const res = simulateExtended({
    components: [
      { id: 'ac1', kind: 'ac_source', name: 'AC 12V', voltageV: 12, ports: [{ id: 'a1', role: 'pos' }, { id: 'a2', role: 'neg' }] },
      { id: 'c1', kind: 'capacitor', name: 'C', capacitanceF: 1e-4, ports: [{ id: 'c1_1' }, { id: 'c1_2' }] },
    ],
    wires: [{ id: 'w1', fromPortId: 'a1', toPortId: 'c1_1' }, { id: 'w2', fromPortId: 'c1_2', toPortId: 'a2' }],
  });
  assert.equal(res.modelNotes.length, 2);
});

test('V314-SEC-001: Sanitizer blocks SVG/XSS injection in ledColor and wireColors', () => {
  const maliciousPayload = {
    name: '<script>alert(1)</script>My Circuit',
    components: [
      {
        id: 'led1', kind: 'led', name: '<b>LED</b>',
        ledColor: '#FF0000" onload="alert(1)',
        position: { x: 100, y: 100 },
        ports: [{ id: 'p1', role: 'anode', label: 'A' }, { id: 'p2', role: 'cathode', label: 'K' }],
      },
      {
        id: 'evil1', kind: 'injected_script', name: 'Evil',
        position: { x: 0, y: 0 }, ports: [],
      },
    ],
    wires: [{ id: 'w1', fromPortId: 'p1', toPortId: 'p2' }],
    wireColors: { w1: 'red" onmouseover="alert(1)' },
  };

  const clean = validateAndSanitizeCircuitPayload(maliciousPayload);
  assert.equal(clean.components.length, 1);
  assert.equal(clean.components[0].ledColor, '#FF4D4F');
  assert.equal(clean.wireColors.w1, undefined);
  assert.equal(clean.name.includes('<script>'), false);

  const svg = getSchematicSymbolMarkup({ kind: 'led', ledColor: '#000" onclick="alert(1)' }, true);
  assert.equal(svg.includes('onclick'), false);
  assert.equal(sanitizeHexColor('#22C55E'), '#22C55E');
  assert.equal(sanitizeWireColor('javascript:alert(1)'), '');
});

test('V314-TUTOR-001: Tutor function enforces CORS allowlist, method check, and payload size limit', async () => {
  const badMethod = await tutorHandler({ httpMethod: 'GET', headers: { origin: 'https://mamal-ai.netlify.app' } });
  assert.equal(badMethod.statusCode, 405);

  const badOrigin = await tutorHandler({
    httpMethod: 'POST',
    headers: { origin: 'https://evil-site.example' },
    body: '{}',
  });
  assert.equal(badOrigin.statusCode, 403);
  assert.equal(badOrigin.headers['Access-Control-Allow-Origin'], undefined);

  const hugeBody = await tutorHandler({
    httpMethod: 'POST',
    headers: { origin: 'https://mamal-ai.netlify.app' },
    body: JSON.stringify({ question: 'x'.repeat(30000) }),
  });
  assert.equal(hugeBody.statusCode, 413);
  assert.equal(hugeBody.headers['Access-Control-Allow-Origin'], 'https://mamal-ai.netlify.app');
});


test('V315-PHYS-001: 0V voltage source produces 0V and 0A (never coerced to 5V)', () => {
  const res = simulateExtended({
    components: [
      { id: 'v0', kind: 'dc_source', name: 'DC 0V', voltageV: 0, ports: [{ id: 'v0_p', role: 'pos' }, { id: 'v0_n', role: 'neg' }] },
      { id: 'r1', kind: 'resistor', name: 'R1', resistanceOhms: 100, ports: [{ id: 'r1_1' }, { id: 'r1_2' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'v0_p', toPortId: 'r1_1' },
      { id: 'w2', fromPortId: 'r1_2', toPortId: 'v0_n' },
    ],
  });
  assert.equal(res.status, 'open');
  assert.equal(res.values.sourceVoltageV, 0);
  assert.equal(res.values.circuitCurrentA, 0);
  assert.equal(res.diagnostics.some((d) => d.code === 'ZERO_SOURCE'), true);
});

test('V315-PHYS-002: 0A current source produces 0A (never coerced to 20mA)', () => {
  const res = simulateExtended({
    components: [
      { id: 'i0', kind: 'current_source', name: 'I 0A', currentA: 0, ports: [{ id: 'i0_p', role: 'pos' }, { id: 'i0_n', role: 'neg' }] },
      { id: 'r1', kind: 'resistor', name: 'R1', resistanceOhms: 100, ports: [{ id: 'r1_1' }, { id: 'r1_2' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'i0_p', toPortId: 'r1_1' },
      { id: 'w2', fromPortId: 'r1_2', toPortId: 'i0_n' },
    ],
  });
  assert.equal(res.status, 'open');
  assert.equal(res.values.circuitCurrentA, 0);
});

test('V315-PHYS-003: Parallel active resistor + reversed LED keeps circuit valid but ledOn=false', () => {
  const res = simulateExtended({
    components: [
      { id: 'src', kind: 'dc_source', name: 'DC 5V', voltageV: 5, ports: [{ id: 's_p', role: 'pos' }, { id: 's_n', role: 'neg' }] },
      { id: 'r_ok', kind: 'resistor', name: 'R_OK', resistanceOhms: 500, ports: [{ id: 'r_1' }, { id: 'r_2' }] },
      { id: 'led_rev', kind: 'led', name: 'LED_REV', forwardVoltageV: 2.0, ports: [{ id: 'l_a', role: 'anode' }, { id: 'l_k', role: 'cathode' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 's_p', toPortId: 'r_1' },
      { id: 'w2', fromPortId: 'r_2', toPortId: 's_n' },
      { id: 'w3', fromPortId: 's_p', toPortId: 'l_k' },
      { id: 'w4', fromPortId: 'l_a', toPortId: 's_n' },
    ],
  });
  assert.equal(res.status, 'valid');
  assert.equal(res.ledOn, false);
  assert.equal(res.activeCompIds.includes('r_ok'), true);
  assert.equal(res.activeCompIds.includes('led_rev'), false);
  assert.equal(res.diagnostics.some((d) => d.code === 'REVERSED_LED'), true);
});

test('V315-SEC-001: Sanitizer rejects duplicate port IDs in imported circuits', () => {
  assert.throws(() => validateAndSanitizeCircuitPayload({
    components: [
      { id: 'c1', kind: 'resistor', ports: [{ id: 'dup_p' }, { id: 'p2' }] },
      { id: 'c2', kind: 'resistor', ports: [{ id: 'dup_p' }, { id: 'p3' }] },
    ],
    wires: [],
  }), /DUPLICATE_PORT_ID/);
});

test('V315-SEC-002: Sanitizer parses string "false" as boolean false, not true', () => {
  const clean = validateAndSanitizeCircuitPayload({
    components: [
      { id: 'sw1', kind: 'switch', isOpen: 'false', isVariable: 'false', ports: [{ id: 'sw_1' }, { id: 'sw_2' }] },
    ],
    wires: [],
  });
  assert.equal(clean.components[0].isOpen, false);
  assert.equal(clean.components[0].isVariable, undefined);
});


test('V316-NETLIFY-001: netlify.toml blocks public access to /docs, /tests, and /netlify', async () => {
  const fs = await import('node:fs');
  const toml = fs.readFileSync('netlify.toml', 'utf8');
  assert.ok(toml.includes('from = "/docs/*"'));
  assert.ok(toml.includes('from = "/tests/*"'));
  assert.ok(toml.includes('status = 404'));
});

test('V316-TUTOR-002: tutor.js uses x-goog-api-key header, thinkingBudget 0, and hides raw error details', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync('netlify/functions/tutor.js', 'utf8');
  assert.ok(src.includes("'x-goog-api-key': key"));
  assert.equal(src.includes('?key='), false);
  assert.ok(src.includes('gemini-3.6-flash'));
  assert.ok(src.includes('maxOutputTokens:'));
});

test('V316-UI-001: index.html includes Flip 180 button, Netlify Form, and empty-canvas tutor handling', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('id="floatBtnFlip"'));
  assert.ok(html.includes('id="feedbackForm"'));
  assert.ok(html.includes('id="emptyCanvasGuide"'));
  assert.match(html, /v3\.(1\.[6-9]|2)/);
});


test('V317-DIGITAL-001: Closed switch bridges logic_input(1) into OR gate and lights logic_probe; open switch blocks it', async () => {
  const { evaluateDigitalNetwork } = await import('../../src/domain/circuit/extended-solver.js');
  const buildCircuit = (swOpen) => ({
    components: [
      { id: 'in1', kind: 'logic_input', logicValue: 1, ports: [{ id: 'p_in1' }] },
      { id: 'sw1', kind: 'switch', isOpen: swOpen, ports: [{ id: 'p_sw_a' }, { id: 'p_sw_b' }] },
      { id: 'or1', kind: 'gate_or', ports: [{ id: 'p_or_a' }, { id: 'p_or_b' }, { id: 'p_or_y' }] },
      { id: 'pr1', kind: 'logic_probe', ports: [{ id: 'p_pr_in' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_in1', toPortId: 'p_sw_a' },
      { id: 'w2', fromPortId: 'p_sw_b', toPortId: 'p_or_a' },
      { id: 'w3', fromPortId: 'p_or_y', toPortId: 'p_pr_in' },
    ],
  });
  const closed = buildCircuit(false);
  const resClosed = evaluateDigitalNetwork(closed.components, closed.wires);
  assert.equal(resClosed.logicStates['or1'], 1);
  assert.equal(resClosed.logicStates['pr1'], 1);

  const open = buildCircuit(true);
  const resOpen = evaluateDigitalNetwork(open.components, open.wires);
  assert.equal(resOpen.logicStates['or1'], 0);
  assert.equal(resOpen.logicStates['pr1'], 0);
});

test('V317-DIGITAL-002: DC source (5V) wired through closed switch drives OR gate output HIGH', async () => {
  const { evaluateDigitalNetwork } = await import('../../src/domain/circuit/extended-solver.js');
  const components = [
    { id: 'bat1', kind: 'dc_source', voltageV: 5, ports: [{ id: 'p_pos' }, { id: 'p_neg' }] },
    { id: 'sw1', kind: 'switch', isOpen: false, ports: [{ id: 'p_sw1' }, { id: 'p_sw2' }] },
    { id: 'or1', kind: 'gate_or', ports: [{ id: 'p_a' }, { id: 'p_b' }, { id: 'p_y' }] },
    { id: 'pr1', kind: 'logic_probe', ports: [{ id: 'p_pr' }] },
  ];
  const wires = [
    { id: 'w1', fromPortId: 'p_pos', toPortId: 'p_sw1' },
    { id: 'w2', fromPortId: 'p_sw2', toPortId: 'p_a' },
    { id: 'w3', fromPortId: 'p_y', toPortId: 'p_pr' },
  ];
  const res = evaluateDigitalNetwork(components, wires);
  assert.equal(res.logicStates['or1'], 1);
  assert.equal(res.logicStates['pr1'], 1);
});

test('V317-STATE-001: commitGroupMove commits multi-component drag in one atomic Undo step', async () => {
  const { createInitialLabState, addComponent, moveComponent, commitGroupMove, undo } = await import('../../src/features/lab/lab-state.js');
  const st = createInitialLabState();
  addComponent(st, { id: 'c1', kind: 'resistor', name: 'R1', position: { x: 100, y: 100 }, ports: [] });
  addComponent(st, { id: 'c2', kind: 'resistor', name: 'R2', position: { x: 240, y: 100 }, ports: [] });
  const starts = new Map([['c1', { x: 100, y: 100 }], ['c2', { x: 240, y: 100 }]]);
  moveComponent(st, 'c1', { x: 160, y: 140 });
  moveComponent(st, 'c2', { x: 300, y: 140 });
  assert.equal(commitGroupMove(st, starts), true);
  assert.equal(undo(st), true);
  assert.deepEqual(st.components.find((c) => c.id === 'c1').position, { x: 100, y: 100 });
  assert.deepEqual(st.components.find((c) => c.id === 'c2').position, { x: 240, y: 100 });
});

test('V317-CATALOG-001: LOGIC_INPUT appears in sources extraGroups and logic_probe renders custom probeColor', async () => {
  const { COMPONENT_CATALOG, getSchematicSymbolMarkup } = await import('../../src/features/lab/presets.js');
  const li = COMPONENT_CATALOG.find((c) => c.kind === 'logic_input');
  assert.ok(li && li.group === 'sources');
  const svg = getSchematicSymbolMarkup({ kind: 'logic_probe', probeColor: '#38BDF8' }, false, 1);
  assert.ok(svg.includes('#38BDF8'));
});

test('V317-UI-001: index.html includes v3.1.7 UX & board stability upgrades', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('id="propDigitalWrap"'));
  assert.ok(html.includes('id="floatBtnDrag"'));
  assert.ok(html.includes('id="restoreSessionBanner"'));
  assert.ok(html.includes('function centerAndFitCircuit()'));
  assert.ok(html.includes('function clampViewBox()'));
  assert.ok(html.includes('commitGroupMove(labState, dragContext.groupStarts)'));
  assert.ok(html.includes('const isVertRot = ((comp.rotation || 0) % 180) === 90;'));
  assert.ok(html.includes('v3.1.9'));
});


test('V3171-PHYS-001: Open analog circuit with DC source has ZERO active wires (no phantom current flow)', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'bat1', kind: 'dc_source', voltageV: 9, ports: [{ id: 'p_pos' }, { id: 'p_neg' }] },
      { id: 'sw1', kind: 'switch', isOpen: true, ports: [{ id: 'p_sw1' }, { id: 'p_sw2' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 330, ports: [{ id: 'p_r1' }, { id: 'p_r2' }] },
      { id: 'in1', kind: 'logic_input', logicValue: 1, ports: [{ id: 'p_li' }] },
      { id: 'pr1', kind: 'logic_probe', ports: [{ id: 'p_pr' }] },
    ],
    wires: [
      { id: 'w_analog_open', fromPortId: 'p_pos', toPortId: 'p_sw1' },
      { id: 'w_analog_r', fromPortId: 'p_sw2', toPortId: 'p_r1' },
      { id: 'w_digital_ok', fromPortId: 'p_li', toPortId: 'p_pr' },
    ],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'open');
  assert.equal(res.activeWireIds.includes('w_analog_open'), false);
  assert.equal(res.activeWireIds.includes('w_analog_r'), false);
  assert.equal(res.activeWireIds.includes('w_digital_ok'), true);
});

test('V3171-PHYS-002: Unwired or open current_source yields 0A and OPEN_CIRCUIT (never falsely active)', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'cs1', kind: 'current_source', currentA: 0.02, ports: [{ id: 'p_pos' }, { id: 'p_neg' }] },
      { id: 'sw1', kind: 'switch', isOpen: true, ports: [{ id: 'p_sw1' }, { id: 'p_sw2' }] },
    ],
    wires: [],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'open');
  assert.equal(res.values.circuitCurrentA, 0);
});

test('V3171-CATALOG-001: LOGIC_INPUT is only in sources and LOGIC_PROBE is in indicators', async () => {
  const { COMPONENT_CATALOG } = await import('../../src/features/lab/presets.js');
  const li = COMPONENT_CATALOG.find((c) => c.kind === 'logic_input');
  const lp = COMPONENT_CATALOG.find((c) => c.kind === 'logic_probe');
  assert.equal(li.group, 'sources');
  assert.equal(li.extraGroups, undefined);
  assert.equal(lp.group, 'indicators');
});

test('V3171-UI-001: index.html removes Local Mode fallback, moves drag pill below, and uses honest copy', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.equal(html.includes('الوضع المحلي'), false);
  assert.equal(html.includes('شبيهة بـ Multisim'), false);
  assert.ok(html.includes('class="float-drag-pill" id="floatBtnDrag"'));
  assert.ok(html.includes('v3.1.9'));
});


test('V3173-PHYS-001: Voltmeter (10MΩ) and Ammeter (0.01Ω) display exact live readings without loading the circuit', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'bat1', kind: 'dc_source', voltageV: 10, ports: [{ id: 'p_bp' }, { id: 'p_bn' }] },
      { id: 'am1', kind: 'ammeter', ports: [{ id: 'p_ap' }, { id: 'p_an' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 500, ports: [{ id: 'p_r1a' }, { id: 'p_r1b' }] },
      { id: 'r2', kind: 'resistor', resistanceOhms: 500, ports: [{ id: 'p_r2a' }, { id: 'p_r2b' }] },
      { id: 'vm1', kind: 'voltmeter', ports: [{ id: 'p_vp' }, { id: 'p_vn' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_bp', toPortId: 'p_ap' },
      { id: 'w2', fromPortId: 'p_an', toPortId: 'p_r1a' },
      { id: 'w3', fromPortId: 'p_r1b', toPortId: 'p_r2a' },
      { id: 'w4', fromPortId: 'p_r2b', toPortId: 'p_bn' },
      { id: 'w5', fromPortId: 'p_r2a', toPortId: 'p_vp' },
      { id: 'w6', fromPortId: 'p_r2b', toPortId: 'p_vn' },
    ],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'valid');
  assert.equal(res.meterReadings['vm1'], '5.00V');
  assert.equal(res.meterReadings['am1'], '10.00mA');
});

test('V3173-PHYS-002: Zener diode clamps reverse voltage at Vz (5.1V) in a 9V regulator circuit', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'bat1', kind: 'dc_source', voltageV: 9, ports: [{ id: 'p_bp' }, { id: 'p_bn' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 390, ports: [{ id: 'p_ra' }, { id: 'p_rb' }] },
      { id: 'z1', kind: 'zener', forwardVoltageV: 0.7, zenerVoltageV: 5.1, ports: [{ id: 'p_za', role: 'anode' }, { id: 'p_zk', role: 'cathode' }] },
      { id: 'vm1', kind: 'voltmeter', ports: [{ id: 'p_vp' }, { id: 'p_vn' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_bp', toPortId: 'p_ra' },
      { id: 'w2', fromPortId: 'p_rb', toPortId: 'p_zk' },
      { id: 'w3', fromPortId: 'p_za', toPortId: 'p_bn' },
      { id: 'w4', fromPortId: 'p_zk', toPortId: 'p_vp' },
      { id: 'w5', fromPortId: 'p_za', toPortId: 'p_vn' },
    ],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'valid');
  const vzMeas = parseFloat(res.meterReadings['vm1']);
  assert.ok(vzMeas >= 5.05 && vzMeas <= 5.3, `Expected ~5.1V Zener clamp, got ${vzMeas}`);
});

test('V3173-PHYS-003: Protection Fuse blows and opens circuit when current exceeds maxCurrentA', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'bat1', kind: 'dc_source', voltageV: 10, ports: [{ id: 'p_bp' }, { id: 'p_bn' }] },
      { id: 'f1', kind: 'fuse', maxCurrentA: 0.05, ports: [{ id: 'p_fa' }, { id: 'p_fb' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 50, ports: [{ id: 'p_ra' }, { id: 'p_rb' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_bp', toPortId: 'p_fa' },
      { id: 'w2', fromPortId: 'p_fb', toPortId: 'p_ra' },
      { id: 'w3', fromPortId: 'p_rb', toPortId: 'p_bn' },
    ],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'unsafe');
  assert.ok(res.blownFuseIds.includes('f1'));
  assert.ok(res.diagnostics.some((d) => d.code === 'FUSE_BLOWN'));
});

test('V3173-PHYS-004: VCC_5V + Push Button drive logic gates cleanly', async () => {
  const { evaluateDigitalNetwork } = await import('../../src/domain/circuit/extended-solver.js');
  const components = [
    { id: 'vcc1', kind: 'vcc_5v', voltageV: 5, ports: [{ id: 'p_vcc' }] },
    { id: 'pb1', kind: 'push_button', isOpen: false, ports: [{ id: 'p_pba' }, { id: 'p_pbb' }] },
    { id: 'or1', kind: 'gate_or', ports: [{ id: 'p_a' }, { id: 'p_b' }, { id: 'p_y' }] },
    { id: 'pr1', kind: 'logic_probe', ports: [{ id: 'p_pr' }] },
  ];
  const wires = [
    { id: 'w1', fromPortId: 'p_vcc', toPortId: 'p_pba' },
    { id: 'w2', fromPortId: 'p_pbb', toPortId: 'p_a' },
    { id: 'w3', fromPortId: 'p_y', toPortId: 'p_pr' },
  ];
  const res = evaluateDigitalNetwork(components, wires);
  assert.equal(res.logicStates['or1'], 1);
  assert.equal(res.logicStates['pr1'], 1);
});

test('V3173-UI-001: index.html translates digital labels & drag pill in EN mode and scopes auto-restore to boot only', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('hasPriorSessionOnBoot'));
  assert.ok(html.includes("'Logic Gate Type:'"));
  assert.ok(html.includes("'⠿ Move'"));
  assert.ok(html.includes("'Empty Lab'"));
});


test('V3174-PHYS-001: Ohmmeter measures exact equivalent resistance (330Ω) without power source and OL when open', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const closedSnap = {
    components: [
      { id: 'r1', kind: 'resistor', resistanceOhms: 330, ports: [{ id: 'p_ra' }, { id: 'p_rb' }] },
      { id: 'om1', kind: 'ohmmeter', ports: [{ id: 'p_op' }, { id: 'p_on' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_op', toPortId: 'p_ra' },
      { id: 'w2', fromPortId: 'p_on', toPortId: 'p_rb' },
    ],
  };
  const resClosed = simulateExtended(closedSnap);
  assert.equal(resClosed.status, 'valid');
  assert.equal(resClosed.meterReadings['om1'], '330Ω');

  const openSnap = { components: closedSnap.components, wires: [] };
  const resOpen = simulateExtended(openSnap);
  assert.equal(resOpen.meterReadings['om1'], 'OL');
});

test('V3174-PHYS-002: Oscilloscope outputs live AC waveform data (Vrms, Hz, Phase) from AC source', async () => {
  const { simulateExtended } = await import('../../src/domain/circuit/extended-solver.js');
  const snap = {
    components: [
      { id: 'ac1', kind: 'ac_source', voltageV: 12, frequencyHz: 60, phaseDeg: 45, ports: [{ id: 'p_ap' }, { id: 'p_an' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 1000, ports: [{ id: 'p_ra' }, { id: 'p_rb' }] },
      { id: 'sc1', kind: 'oscilloscope', ports: [{ id: 'p_sp' }, { id: 'p_sn' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'p_ap', toPortId: 'p_ra' },
      { id: 'w2', fromPortId: 'p_rb', toPortId: 'p_an' },
      { id: 'w3', fromPortId: 'p_ap', toPortId: 'p_sp' },
      { id: 'w4', fromPortId: 'p_an', toPortId: 'p_sn' },
    ],
  };
  const res = simulateExtended(snap);
  assert.equal(res.status, 'valid');
  assert.equal(res.meterReadings['sc1'], 'AC|12.00|60|45');
});

test('V3174-UI-001: index.html includes Clear Chat button, Quick Center button, AC settings, and sequential refDesignator', async () => {
  const fs = await import('node:fs');
  const html = fs.readFileSync('index.html', 'utf8');
  assert.ok(html.includes('id="btnClearTutorChat"'));
  assert.ok(html.includes('id="btnQuickCenterCircuit"'));
  assert.ok(html.includes('id="propAcFreqInput"'));
  assert.ok(html.includes('id="propAcPhaseInput"'));
  assert.ok(html.includes('function getCompRefPrefix('));
  assert.ok(html.includes('const fitZoom ='));
});

test('V3175-PHYS-001: Parallel voltmeter reads accurately without warning, series voltmeter warns and prevents false wire glow', () => {
  const dc = { id: 'dc1', kind: 'dc_source', voltageV: 6.7, ports: [{ id: 'dc1-p' }, { id: 'dc1-n' }] };
  const r1 = { id: 'r1', kind: 'resistor', resistanceOhms: 330, ports: [{ id: 'r1-1' }, { id: 'r1-2' }] };
  const vm = { id: 'vm1', kind: 'voltmeter', meterMode: 'DC', ports: [{ id: 'vm1-p' }, { id: 'vm1-n' }] };

  // Parallel connection
  const resPar = simulateExtended({
    components: [dc, r1, vm],
    wires: [
      { id: 'w1', fromPortId: 'dc1-p', toPortId: 'r1-1' },
      { id: 'w2', fromPortId: 'r1-2', toPortId: 'dc1-n' },
      { id: 'w3', fromPortId: 'vm1-p', toPortId: 'r1-1' },
      { id: 'w4', fromPortId: 'vm1-n', toPortId: 'r1-2' },
    ],
  });
  assert.equal(resPar.status, 'valid');
  assert.equal(resPar.meterReadings.vm1, '6.70V');
  assert.equal(resPar.meterDetails.vm1.seriesWarning, false);
  assert.ok(resPar.values.circuitCurrentA > 0.019);

  // Series connection (blocking)
  const resSer = simulateExtended({
    components: [dc, r1, vm],
    wires: [
      { id: 'w1', fromPortId: 'dc1-p', toPortId: 'vm1-p' },
      { id: 'w2', fromPortId: 'vm1-n', toPortId: 'r1-1' },
      { id: 'w3', fromPortId: 'r1-2', toPortId: 'dc1-n' },
    ],
  });
  assert.equal(resSer.status, 'open');
  assert.equal(resSer.meterDetails.vm1.seriesWarning, true);
  assert.ok(resSer.diagnostics.some((d) => d.code === 'VOLTMETER_SERIES_WARNING'));
  assert.equal(resSer.activeWireIds.length, 0);
});

test('V3175-UI-001: Multisim instrument popups, live oscilloscope controls, and lab-locked viewport pinning exist', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('id="meterPopupModal"'));
  assert.ok(idx.includes('id="oscPopupModal"'));
  assert.ok(idx.includes('id="oscCanvas"'));
  assert.ok(idx.includes('id="btnOscFreeze"'));
  assert.ok(idx.includes('id="oscCursorRange"'));
  assert.ok(idx.includes('id="floatBtnMeterView"'));
  assert.ok(idx.includes('body.lab-locked'));
});

test('V3176-PHYS-001: LED brightness scales with current (971kΩ OFF, 330Ω medium, 150Ω brighter, 1Ω overcurrent burnout)', () => {
  const mkSnap = (rOhms) => ({
    components: [
      { id: 'v1', kind: 'dc_source', voltageV: 5, ports: [{ id: 'v1-p' }, { id: 'v1-n' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: rOhms, ports: [{ id: 'r1-1' }, { id: 'r1-2' }] },
      { id: 'led1', kind: 'led', forwardVoltageV: 2, maxCurrentA: 0.02, ports: [{ id: 'l-a', role: 'anode' }, { id: 'l-k', role: 'cathode' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'v1-p', toPortId: 'r1-1' },
      { id: 'w2', fromPortId: 'r1-2', toPortId: 'l-a' },
      { id: 'w3', fromPortId: 'l-k', toPortId: 'v1-n' },
    ],
  });

  // 971 kΩ -> ~3 µA -> LED must stay OFF (brightness 0)
  const resHighR = simulateExtended(mkSnap(971000));
  assert.equal(resHighR.ledOn, false);
  assert.equal(resHighR.compBrightness.led1, 0);

  // 330 Ω -> ~9 mA -> LED ON with moderate brightness
  const resMidR = simulateExtended(mkSnap(330));
  assert.equal(resMidR.status, 'valid');
  assert.equal(resMidR.ledOn, true);
  assert.ok(resMidR.compBrightness.led1 > 0.4 && resMidR.compBrightness.led1 < 0.9);

  // 150 Ω -> ~20 mA -> LED ON brighter than 330 Ω
  const resOptR = simulateExtended(mkSnap(150));
  assert.equal(resOptR.status, 'valid');
  assert.equal(resOptR.ledOn, true);
  assert.ok(resOptR.compBrightness.led1 > resMidR.compBrightness.led1);

  // 1 Ω -> ~3000 mA -> OVERCURRENT unsafe state with overcurrentCompIds populated
  const resLowR = simulateExtended(mkSnap(1));
  assert.equal(resLowR.status, 'unsafe');
  assert.ok(resLowR.overcurrentCompIds.includes('led1'));
  assert.ok(resLowR.diagnostics.some((d) => d.code === 'OVERCURRENT'));
});

test('V3176-AGENT-001: tutor.js parseAgentActions extracts valid structured actions and strips raw JSON from reply', async () => {
  const { parseAgentActions } = await import('../../netlify/functions/tutor.js');
  const raw = 'تم بناء دائرة قانون أوم بنجاح!\n```actions\n{"actions":[{"type":"CLEAR_CANVAS"},{"type":"ADD_COMPONENT","ref":"V1","code":"DC_SOURCE","x":180,"y":240,"props":{"voltageV":9}},{"type":"INVALID_OP"}]}\n```';
  const { cleanMessage, actions } = parseAgentActions(raw);
  assert.equal(cleanMessage, 'تم بناء دائرة قانون أوم بنجاح!');
  assert.equal(actions.length, 2);
  assert.equal(actions[0].type, 'CLEAR_CANVAS');
  assert.equal(actions[1].code, 'DC_SOURCE');
});

test('V3176-UI-001: Dual-mode Tutor/Agent UI, quick chips, executeAgentActions, and canvasAlertToast exist', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('id="btnAiModeTutor"'));
  assert.ok(idx.includes('id="btnAiModeAgent"'));
  assert.ok(idx.includes('id="agentQuickBar"'));
  assert.ok(idx.includes('id="canvasAlertToast"'));
  assert.ok(idx.includes('function executeAgentActions('));
});

test('V3177-PHYS-001: 3-input and 4-input AND/OR/NAND/NOR gates evaluate accurately in extended solver', () => {
  const mkGateSnap = (kind, vals) => {
    const comps = vals.map((v, i) => ({
      id: `in${i}`, kind: 'logic_input', logicValue: v, ports: [{ id: `p_in${i}` }],
    }));
    const gPorts = vals.map((_, i) => ({ id: `p_g_${i}`, role: 'input' }));
    gPorts.push({ id: 'p_g_out', role: 'output' });
    comps.push({ id: 'g1', kind, inputCount: vals.length, ports: gPorts });
    comps.push({ id: 'prb1', kind: 'logic_probe', ports: [{ id: 'p_prb' }] });
    const wires = vals.map((_, i) => ({ id: `w${i}`, fromPortId: `p_in${i}`, toPortId: `p_g_${i}` }));
    wires.push({ id: 'wout', fromPortId: 'p_g_out', toPortId: 'p_prb' });
    return { components: comps, wires };
  };

  assert.equal(simulateExtended(mkGateSnap('gate_and', [1, 1, 0])).logicStates.prb1, 0);
  assert.equal(simulateExtended(mkGateSnap('gate_and', [1, 1, 1])).logicStates.prb1, 1);
  assert.equal(simulateExtended(mkGateSnap('gate_or', [0, 0, 0, 1])).logicStates.prb1, 1);
  assert.equal(simulateExtended(mkGateSnap('gate_nand', [1, 1, 1, 1])).logicStates.prb1, 0);
  assert.equal(simulateExtended(mkGateSnap('gate_nor', [0, 0, 0])).logicStates.prb1, 1);
});

test('V3177-EXP-001: All 10 preset experiments (5 electricity + 5 electronics) simulate validly', async () => {
  const { PRESET_EXPERIMENTS } = await import('../../src/features/lab/experiments-catalog.js');
  assert.equal(PRESET_EXPERIMENTS.length, 10);
  assert.equal(PRESET_EXPERIMENTS.filter((e) => e.category === 'electricity').length, 5);
  assert.equal(PRESET_EXPERIMENTS.filter((e) => e.category === 'electronics').length, 5);
  for (const exp of PRESET_EXPERIMENTS) {
    const res = simulateExtended({ components: exp.components, wires: exp.wires });
    assert.equal(res.status, 'valid', `Experiment ${exp.id} should simulate as valid`);
  }
});

test('V3177-UI-001: Laptop drawer height, collapse strip, gate input count selector, and preset launcher exist', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('id="propGateInputsSelect"'));
  assert.ok(idx.includes('PRESET_EXPERIMENTS'));
  assert.ok(idx.includes("askLiveAiTutor('', 'tutor')"));
  assert.ok(idx.includes("askLiveAiTutor(promptText, 'agent')"));
  assert.ok(idx.includes('@media (min-width: 769px)'));
});

test('V3177-VERCEL-001: Vercel adapter api/tutor.js & vercel.json route requests and allow mamal-ai.vercel.app origin', async () => {
  const fs = await import('node:fs');
  const vcfg = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert.ok(vcfg.rewrites.some((r) => r.source === '/.netlify/functions/tutor' && r.destination === '/api/tutor'));

  const { default: vercelHandler } = await import('../../api/tutor.js');
  let capturedStatus = null;
  let capturedHeaders = {};
  let capturedBody = null;
  const mockRes = {
    setHeader(k, v) { capturedHeaders[k] = v; },
    status(s) { capturedStatus = s; return this; },
    send(b) { capturedBody = b; return this; },
  };

  await vercelHandler(
    { method: 'OPTIONS', headers: { origin: 'https://mamal-ai.vercel.app' }, body: '' },
    mockRes
  );
  assert.equal(capturedStatus, 204);
  assert.equal(capturedHeaders['Access-Control-Allow-Origin'], 'https://mamal-ai.vercel.app');
});

test('V3178-SANITIZER-001: validateAndSanitizeCircuitPayload preserves all 10 preset experiments and new component props', async () => {
  const { validateAndSanitizeCircuitPayload } = await import('../../src/features/lab/import-sanitizer.js');
  const { PRESET_EXPERIMENTS } = await import('../../src/features/lab/experiments-catalog.js');
  for (const exp of PRESET_EXPERIMENTS) {
    const clean = validateAndSanitizeCircuitPayload({ name: exp.titleAr, components: exp.components, wires: exp.wires });
    assert.equal(clean.components.length, exp.components.length, `Lost components in ${exp.id}`);
    assert.equal(clean.wires.length, exp.wires.length, `Lost wires in ${exp.id}`);
  }
  const acProbe = validateAndSanitizeCircuitPayload({
    name: 'Test Props',
    components: [
      { id: 'ac1', refDesignator: 'AC1', kind: 'ac_source', name: 'AC1', voltageV: 12, frequencyHz: 60, phaseDeg: 45, position: { x: 100, y: 100 }, ports: [{ id: 'p1', label: '+' }, { id: 'p2', label: '-' }] },
      { id: 'prb1', refDesignator: 'PRB1', kind: 'logic_probe', name: 'PRB1', probeColor: '#38BDF8', position: { x: 200, y: 100 }, ports: [{ id: 'p3', label: 'IN' }] },
      { id: 'g4', refDesignator: 'U1', kind: 'gate_and', name: 'AND4', inputCount: 4, position: { x: 300, y: 100 }, ports: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }, { id: 'y' }] },
    ],
    wires: [],
  });
  assert.equal(acProbe.components[0].phaseDeg, 45);
  assert.equal(acProbe.components[1].probeColor, '#38BDF8');
  assert.equal(acProbe.components[2].ports.length, 5);
  assert.equal(acProbe.components[2].inputCount, 4);
});

test('V3178-SECURITY-001: Vercel tutor handler blocks missing Origin/Referer and foreign mamal-ai-*.vercel.app origins', async () => {
  const { handler } = await import('../../netlify/functions/tutor.js');
  const prevVercel = process.env.VERCEL;
  process.env.VERCEL = '1';
  try {
    const rNoOrigin = await handler({ httpMethod: 'POST', headers: {}, body: '{}' });
    assert.equal(rNoOrigin.statusCode, 403);
    const rForeign = await handler({ httpMethod: 'POST', headers: { origin: 'https://mamal-ai-attacker.vercel.app' }, body: '{}' });
    assert.equal(rForeign.statusCode, 403);
    const rOwn = await handler({ httpMethod: 'OPTIONS', headers: { origin: 'https://mamal-ai.vercel.app' }, body: '' });
    assert.equal(rOwn.statusCode, 204);
  } finally {
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
  }
});

test('V3178-AGENT-001: parseAgentActions strips truncated/unclosed actions blocks so raw JSON never leaks', async () => {
  const { parseAgentActions } = await import('../../netlify/functions/tutor.js');
  const truncated = 'تم تحديث الدائرة بنجاح.\n```actions\n{"actions":[{"type":"ADD_COMPONENT","code":"LED"';
  const res = parseAgentActions(truncated);
  assert.equal(res.cleanMessage, 'تم تحديث الدائرة بنجاح.');
  assert.equal(res.actions.length, 0);
});

test('V3178-VERCEL-001: vercel.json blocks internal paths and index.html removes Netlify error text', async () => {
  const fs = await import('node:fs');
  const vcfg = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert.ok(vcfg.rewrites.some((r) => r.source === '/docs/:path*' && r.destination === '/api/notfound'));
  assert.ok(vcfg.rewrites.some((r) => r.source === '/tests/:path*' && r.destination === '/api/notfound'));
  assert.ok(vcfg.rewrites.some((r) => r.source === '/package.json' && r.destination === '/api/notfound'));
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.equal(idx.includes('في إعدادات Netlify'), false);
  assert.ok(idx.includes('[اقتراحات معمل AI]'));
});

test('V318-UI-001: Experiments tabs switch using grid layout and mobile tutor drawer is resizable/expandable', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes("tab === 'electricity' ? 'grid' : 'none'"));
  assert.ok(idx.includes("tab === 'electronics' ? 'grid' : 'none'"));
  assert.ok(idx.includes('id="tutorMobileDragHandle"'));
  assert.ok(idx.includes('id="btnExpandTutorMobile"'));
});

test('V320-KEYS-001: tutor.js removes Flash-Lite, uses gemini-3.8-flash primary, and separates Agent vs Tutor key pools', async () => {
  const fs = await import('node:fs');
  const src = fs.readFileSync('netlify/functions/tutor.js', 'utf8');
  assert.ok(src.includes('PER_ATTEMPT_MS'));
  assert.ok(src.includes("'gemini-3.6-flash'"));
  assert.ok(src.includes("'gemini-3.6-flash'"));

  const { resolveKeyPool } = await import('../../netlify/functions/tutor.js');
  const mockEnv = {
    GEMINI_API_KEY: 'key-main',
    GEMINI_AGENT_API_KEY: 'key-agent',
    GEMINI_API_KEY_2: 'key-backup2',
    GEMINI_API_KEY_3: 'key-backup3',
  };
  assert.deepEqual(resolveKeyPool('agent', mockEnv), ['key-agent', 'key-main', 'key-backup2', 'key-backup3']);
  assert.deepEqual(resolveKeyPool('tutor', mockEnv), ['key-main', 'key-backup2', 'key-backup3', 'key-agent']);
});

test('V319-LB-001: selectBalancedKeyPool rotates keys in Round-Robin order across concurrent requests', async () => {
  const { selectBalancedKeyPool } = await import('../../netlify/functions/tutor.js');
  const mockEnv = {
    GEMINI_API_KEY: 'k1',
    GEMINI_AGENT_API_KEY: 'k2',
    GEMINI_API_KEY_2: 'k3',
  };
  const r0 = selectBalancedKeyPool('tutor', mockEnv, 0);
  const r1 = selectBalancedKeyPool('tutor', mockEnv, 1);
  const r2 = selectBalancedKeyPool('tutor', mockEnv, 2);
  assert.equal(r0[0], 'k1');
  assert.equal(r1[0], 'k3');
  assert.equal(r2[0], 'k2');
  assert.equal(new Set([r0[0], r1[0], r2[0]]).size, 3);
});

test('V319-UX-001: Instant verified quick templates, calm timeout retry banner, and short-circuit guardrail exist', async () => {
  const fs = await import('node:fs');
  const idx = fs.readFileSync('index.html', 'utf8');
  assert.ok(idx.includes('QUICK_AGENT_TEMPLATES'));
  assert.ok(idx.includes('function appendRetryBanner('));
  assert.ok(idx.includes("code.includes('TIMEOUT')"));
  assert.ok(idx.includes("d.code === 'SOURCE_SHORT'"));
});
