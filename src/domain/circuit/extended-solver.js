/**
 * Mamal AI v3.1.7.4 - Extended Educational Circuit Solver (Analog MNA + Nonlinear Diode/LED + Digital Logic Engine)
 * Computes node voltages, total current, Req, exact activeCompIds, activeWireIds,
 * enforces Diode/LED forward polarity & Vf threshold, and evaluates Digital Logic networks.
 */

export function formatCurrent(amps) {
  if (amps === null || amps === undefined || !Number.isFinite(amps)) {
    return { value: '—', unit: 'mA' };
  }
  const abs = Math.abs(amps);
  if (abs === 0) return { value: '0.00', unit: 'mA' };
  if (abs >= 1) return { value: amps.toFixed(3), unit: 'A' };
  if (abs >= 1e-3) return { value: (amps * 1e3).toFixed(2), unit: 'mA' };
  return { value: (amps * 1e6).toFixed(1), unit: 'µA' };
}

export function formatResistance(ohms) {
  if (!Number.isFinite(ohms)) return '—';
  if (ohms >= 1e6) return `${(ohms / 1e6).toFixed(2)}MΩ`;
  if (ohms >= 1e3) return `${(ohms / 1e3).toFixed(ohms % 1000 === 0 ? 0 : 2)}kΩ`;
  return `${Math.round(ohms * 10) / 10}Ω`;
}

const DIGITAL_KINDS = new Set([
  'logic_input', 'vcc_5v', 'logic_probe',
  'gate_and', 'gate_or', 'gate_not', 'gate_nand', 'gate_nor', 'gate_xor', 'gate_xnor',
]);

/**
 * Evaluates all digital logic components on the canvas by propagating logic levels (0/1).
 * Returns { logicStates: { [compId]: 0|1 }, highWireIds: string[], hasDigital: boolean }.
 */
export function evaluateDigitalNetwork(components, wires) {
  const digitalComps = components.filter((c) => DIGITAL_KINDS.has(c.kind));
  if (digitalComps.length === 0) return { logicStates: {}, highWireIds: [], hasDigital: false };

  const portIds = new Set();
  for (const c of components) for (const p of c.ports || []) portIds.add(p.id);
  const parent = new Map([...portIds].map((id) => [id, id]));
  const find = (id) => {
    let cur = id;
    while (parent.get(cur) !== cur) cur = parent.get(cur);
    let walk = id;
    while (parent.get(walk) !== cur) {
      const next = parent.get(walk);
      parent.set(walk, cur);
      walk = next;
    }
    return cur;
  };
  const union = (a, b) => {
    if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b));
  };
  for (const w of wires) {
    union(w.fromPortId, w.toPortId);
  }
  // v3.1.7.3: Bridge closed switches, push buttons, inductors, fuses & ammeters inside digital logic networks
  for (const c of components) {
    if (((c.kind === 'switch' || c.kind === 'push_button') && !c.isOpen) || c.kind === 'inductor' || c.kind === 'fuse' || c.kind === 'ammeter') {
      if (c.ports && c.ports.length >= 2) union(c.ports[0].id, c.ports[1].id);
    }
  }

  const netValue = new Map();
  const logicStates = {};

  // v3.1.7: Allow DC power sources (>= 1.5V) to drive HIGH (1) on positive terminal and LOW (0) on negative
  for (const c of components) {
    if (c.kind === 'dc_source' && c.ports && c.ports.length >= 2) {
      const v = Number(c.voltageV);
      if (Number.isFinite(v) && v >= 1.5) {
        netValue.set(find(c.ports[0].id), 1);
      }
      if (!netValue.has(find(c.ports[1].id))) {
        netValue.set(find(c.ports[1].id), 0);
      }
    }
  }

  for (const c of digitalComps) {
    if (c.kind === 'logic_input') {
      const val = c.logicValue ? 1 : 0;
      logicStates[c.id] = val;
      if (c.ports[0]) netValue.set(find(c.ports[0].id), val);
    } else if (c.kind === 'vcc_5v') {
      logicStates[c.id] = 1;
      if (c.ports[0]) netValue.set(find(c.ports[0].id), 1);
    }
  }

  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    for (const c of digitalComps) {
      if (c.kind === 'logic_input' || c.kind === 'vcc_5v' || c.kind === 'logic_probe') continue;
      const ports = c.ports || [];
      const outPort = ports.length >= 2 ? ports[ports.length - 1] : null;
      const isMulti = c.kind === 'gate_and' || c.kind === 'gate_or' || c.kind === 'gate_nand' || c.kind === 'gate_nor';
      const inPorts = c.kind === 'gate_not'
        ? ports.slice(0, 1)
        : (isMulti ? ports.slice(0, Math.max(2, ports.length - 1)) : ports.slice(0, 2));
      const inVals = inPorts.map((p) => (p ? (netValue.get(find(p.id)) ?? 0) : 0));
      let y = 0;
      if (c.kind === 'gate_not') y = inVals[0] ? 0 : 1;
      else if (c.kind === 'gate_and') y = inVals.every((v) => v === 1) ? 1 : 0;
      else if (c.kind === 'gate_or') y = inVals.some((v) => v === 1) ? 1 : 0;
      else if (c.kind === 'gate_nand') y = inVals.every((v) => v === 1) ? 0 : 1;
      else if (c.kind === 'gate_nor') y = inVals.some((v) => v === 1) ? 0 : 1;
      else if (c.kind === 'gate_xor') y = (inVals[0] !== inVals[1]) ? 1 : 0;
      else if (c.kind === 'gate_xnor') y = (inVals[0] === inVals[1]) ? 1 : 0;

      if (logicStates[c.id] !== y) {
        logicStates[c.id] = y;
        changed = true;
      }
      if (outPort) {
        const net = find(outPort.id);
        if (netValue.get(net) !== y) {
          netValue.set(net, y);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  for (const c of digitalComps) {
    if (c.kind === 'logic_probe' && c.ports[0]) {
      logicStates[c.id] = netValue.get(find(c.ports[0].id)) ?? 0;
    }
  }

  const digitalPortIds = new Set();
  for (const c of digitalComps) for (const p of c.ports || []) digitalPortIds.add(p.id);

  // v3.1.7.2: Only animate digital signal wires touching a digital component (never open analog battery wires)
  const highWireIds = [];
  for (const w of wires) {
    if (
      parent.has(w.fromPortId) &&
      netValue.get(find(w.fromPortId)) === 1 &&
      (digitalPortIds.has(w.fromPortId) || digitalPortIds.has(w.toPortId))
    ) {
      highWireIds.push(w.id);
    }
  }

  return { logicStates, highWireIds, hasDigital: true };
}

function findEnergizedWireIds(components, wires, find, activeCompIds) {
  const portToComp = new Map();
  for (const c of components) for (const p of c.ports || []) portToComp.set(p.id, c);
  const activeNets = new Set();
  for (const c of components) {
    if (!activeCompIds.has(c.id)) continue;
    for (const p of c.ports || []) activeNets.add(find(p.id));
  }
  const energized = new Set();
  for (const w of wires) {
    const cA = portToComp.get(w.fromPortId);
    const cB = portToComp.get(w.toPortId);
    if (!cA || !cB) continue;
    if (activeCompIds.has(cA.id) && activeCompIds.has(cB.id) && activeNets.has(find(w.fromPortId))) {
      energized.add(w.id);
    }
  }
  return energized;
}

function getDiodePorts(comp) {
  const anode = comp.ports.find((p) => p.role === 'anode') || comp.ports[0];
  const cathode = comp.ports.find((p) => p.role === 'cathode') || comp.ports[1];
  return { anodeId: anode?.id, cathodeId: cathode?.id };
}

function collectModelNotes(analogComps) {
  const notes = [];
  if (analogComps.some((c) => c.kind === 'ac_source')) {
    notes.push({
      ar: 'مصدر AC يُحسب حالياً بالقيمة الفعّالة (Vrms) في التحليل المستقر.',
      en: 'AC source is currently evaluated using its RMS equivalent (Vrms) in steady-state analysis.',
    });
  }
  if (analogComps.some((c) => c.kind === 'capacitor' || c.kind === 'inductor')) {
    notes.push({
      ar: 'المكثف والملف يُحاكَيان بحالة التيار المستمر المستقرة (DC Steady-State: المكثف مفتوح، والملف موصل).',
      en: 'Capacitors & inductors are modeled in DC Steady-State (C = open circuit, L = short circuit).',
    });
  }
  return notes;
}

export function simulateExtended(snapshot) {
  const components = snapshot?.components || [];
  const wires = snapshot?.wires || [];
  const digital = evaluateDigitalNetwork(components, wires);

  const result = {
    modelVersion: '3.1.9',
    status: 'open',
    values: {
      sourceVoltageV: null,
      circuitCurrentA: 0,
      resistorVoltageV: null,
      ledForwardVoltageV: null,
      equivalentResistanceOhms: null,
      nodeDetails: [],
    },
    ledOn: false,
    activeCompIds: [],
    activeWireIds: [...digital.highWireIds],
    logicStates: digital.logicStates,
    meterReadings: {},
    meterDetails: {},
    compBrightness: {},
    overcurrentCompIds: [],
    blownFuseIds: [],
    diagnostics: [],
    modelNotes: [],
    isExtended: true,
  };

  const sources = components.filter(
    (c) => c.kind === 'dc_source' || c.kind === 'ac_source' || c.kind === 'current_source'
  );

  // v3.1.7.4: Compute Ohmmeter readings independently using 1V test excitation across resistive network
  const ohmmeters = components.filter((c) => c.kind === 'ohmmeter' && c.ports?.length >= 2);
  if (ohmmeters.length > 0) {
    const oPorts = new Set();
    for (const c of components) for (const p of c.ports || []) oPorts.add(p.id);
    const oParent = new Map([...oPorts].map((id) => [id, id]));
    const oFind = (id) => { let cur = id; while (oParent.get(cur) !== cur) cur = oParent.get(cur); return cur; };
    const oUnion = (a, b) => { if (oParent.has(a) && oParent.has(b)) oParent.set(oFind(a), oFind(b)); };
    for (const w of wires) oUnion(w.fromPortId, w.toPortId);
    for (const c of components) {
      if (((c.kind === 'switch' || c.kind === 'push_button') && !c.isOpen) || c.kind === 'inductor' || c.kind === 'fuse' || c.kind === 'ammeter') {
        if (c.ports?.length >= 2) oUnion(c.ports[0].id, c.ports[1].id);
      }
    }
    const gndP = components.filter((c) => c.kind === 'ground' && c.ports?.[0]).map((c) => c.ports[0].id);
    for (let i = 1; i < gndP.length; i++) oUnion(gndP[0], gndP[i]);

    for (const om of ohmmeters) {
      const nPos = oFind(om.ports[0].id);
      const nNeg = oFind(om.ports[1].id);
      if (nPos === nNeg) { result.meterReadings[om.id] = '0Ω'; result.meterDetails[om.id] = { kind: 'ohmmeter', display: '0Ω', rawR: 0, connected: true }; continue; }
      const oNets = [...new Set([...oPorts].map((id) => oFind(id)))];
      const oList = [nNeg, ...oNets.filter((n) => n !== nNeg)];
      const oIdx = new Map(oList.map((n, i) => [n, i]));
      const nn = oList.length - 1;
      const sz = nn + 1;
      const A = Array.from({ length: sz }, () => Array(sz).fill(0));
      const z = Array(sz).fill(0);
      for (let i = 0; i < nn; i++) A[i][i] += 1e-12;
      for (const c of components) {
        if (c.ports?.length < 2) continue;
        if (c.kind === 'resistor' || c.kind === 'potentiometer' || c.kind === 'lamp') {
          const rVal = Math.max(0.01, Number(c.resistanceOhms) || 100);
          const g = 1 / rVal;
          const iA = oIdx.get(oFind(c.ports[0].id)) - 1;
          const iB = oIdx.get(oFind(c.ports[1].id)) - 1;
          if (iA >= 0) A[iA][iA] += g;
          if (iB >= 0) A[iB][iB] += g;
          if (iA >= 0 && iB >= 0) { A[iA][iB] -= g; A[iB][iA] -= g; }
        }
      }
      const iP = oIdx.get(nPos) - 1;
      if (iP >= 0) { A[iP][nn] += 1; A[nn][iP] += 1; }
      z[nn] = 1.0; // 1V test excitation
      const sol = solveLinearSystem(A, z);
      const iTest = sol ? Math.abs(sol[nn]) : 0;
      const omDisp = iTest > 1e-9 ? formatResistance(1.0 / iTest) : 'OL';
      result.meterReadings[om.id] = omDisp;
      result.meterDetails[om.id] = { kind: 'ohmmeter', display: omDisp, rawR: omDisp === 'OL' ? null : (1.0 / iTest), connected: omDisp !== 'OL' };
    }
  }

  if (sources.length === 0) {
    if (ohmmeters.length > 0 && !digital.hasDigital) {
      result.status = 'valid';
      result.diagnostics.push({
        code: 'OHMMETER_OK',
        severity: 'info',
        affectedIds: ohmmeters.map((o) => o.id),
        messageAr: `قراءة الأوميتر: ${ohmmeters.map((o) => result.meterReadings[o.id]).join(' | ')}`,
        messageEn: `Ohmmeter reading: ${ohmmeters.map((o) => result.meterReadings[o.id]).join(' | ')}`,
      });
      return result;
    }
    if (digital.hasDigital) {
      result.status = 'valid';
      result.diagnostics.push({
        code: 'DIGITAL_OK',
        severity: 'info',
        affectedIds: [],
        messageAr: 'الدائرة الرقمية نشطة. انقر على المداخل المنطقية (0/1) لتجربة جدول الحقيقة.',
        messageEn: 'Digital logic circuit active. Click logic inputs (0/1) to test outputs.',
      });
      return result;
    }
    result.diagnostics.push({
      code: 'OPEN_CIRCUIT',
      severity: 'info',
      affectedIds: [],
      messageAr: 'لا يوجد مصدر طاقة في الدائرة. أضف مصدر جهد أو تيار لبدء القياس.',
      messageEn: 'No power source in the circuit. Add a voltage or current source to begin.',
    });
    return result;
  }

  const analogComps = components.filter((c) => !DIGITAL_KINDS.has(c.kind));
  result.modelNotes = collectModelNotes(analogComps);

  const ports = new Map();
  for (const c of analogComps) for (const p of c.ports || []) ports.set(p.id, { ...p, component: c });

  const parent = new Map([...ports.keys()].map((id) => [id, id]));
  const find = (id) => {
    let cur = id;
    while (parent.get(cur) !== cur) cur = parent.get(cur);
    let walk = id;
    while (parent.get(walk) !== cur) {
      const next = parent.get(walk);
      parent.set(walk, cur);
      walk = next;
    }
    return cur;
  };
  const union = (a, b) => { if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b)); };

  for (const w of wires) {
    if (ports.has(w.fromPortId) && ports.has(w.toPortId)) union(w.fromPortId, w.toPortId);
  }
  // v3.1.7.3: Shared ground bus across all GND symbols
  const gndPorts = analogComps.filter((c) => c.kind === 'ground' && c.ports?.[0]).map((c) => c.ports[0].id);
  for (let i = 1; i < gndPorts.length; i++) union(gndPorts[0], gndPorts[i]);

  for (const c of analogComps) {
    if (((c.kind === 'switch' || c.kind === 'push_button') && !c.isOpen) || c.kind === 'inductor') {
      if (c.ports.length === 2) union(c.ports[0].id, c.ports[1].id);
    }
  }

  const primarySource = sources[0];
  const posPort = primarySource.ports[0]?.id;
  const negPort = primarySource.ports[1]?.id;
  if (!posPort || !negPort) return result;

  const netPos = find(posPort);
  const netNeg = find(negPort);

  if (netPos === netNeg) {
    result.status = 'unsafe';
    result.values.circuitCurrentA = null;
    result.diagnostics.push({
      code: 'SOURCE_SHORT',
      severity: 'error',
      affectedIds: [primarySource.id],
      messageAr: 'خطر: قصر كهربائي مباشر بين طرفي المصدر!',
      messageEn: 'Danger: Direct short circuit across the power source!',
    });
    return result;
  }

  const netSet = new Set([...ports.keys()].map((id) => find(id)));
  const netList = [netNeg, ...[...netSet].filter((n) => n !== netNeg)];
  const netIdx = new Map(netList.map((n, i) => [n, i]));

  const nNodes = netList.length - 1;
  const vSources = analogComps.filter((c) => c.kind === 'dc_source' || c.kind === 'ac_source');
  const m = vSources.length;
  const size = nNodes + m;
  if (size <= 0) return result;

  const diodes = analogComps.filter((c) => (c.kind === 'led' || c.kind === 'diode' || c.kind === 'zener') && c.ports.length >= 2);
  const diodeState = new Map(diodes.map((d) => [d.id, 'off']));
  const fuses = analogComps.filter((c) => c.kind === 'fuse' && c.ports.length >= 2);
  const blownFuses = new Set();
  const DIODE_R_ON = 10;
  const DIODE_R_OFF = 1e9;
  const VOLTMETER_R = 1e7;
  const AMMETER_R = 0.01;
  const FUSE_R_ON = 0.1;

  const solvePass = () => {
    const A = Array.from({ length: size }, () => Array(size).fill(0));
    const z = Array(size).fill(0);
    for (let i = 0; i < nNodes; i++) A[i][i] += 1e-12;

    const stampResistor = (pA, pB, R) => {
      const rVal = Math.max(0.01, Number(R) || 100);
      const g = 1 / rVal;
      const iA = netIdx.get(find(pA)) - 1;
      const iB = netIdx.get(find(pB)) - 1;
      if (iA >= 0) A[iA][iA] += g;
      if (iB >= 0) A[iB][iB] += g;
      if (iA >= 0 && iB >= 0) { A[iA][iB] -= g; A[iB][iA] -= g; }
    };

    for (const c of analogComps) {
      if (c.ports.length < 2) continue;
      const p0 = c.ports[0].id, p1 = c.ports[1].id;
      if (c.kind === 'resistor' || c.kind === 'potentiometer' || c.kind === 'lamp') {
        stampResistor(p0, p1, c.resistanceOhms ?? 100);
      } else if (c.kind === 'voltmeter' || c.kind === 'oscilloscope' || c.kind === 'ohmmeter') {
        stampResistor(p0, p1, VOLTMETER_R);
      } else if (c.kind === 'ammeter') {
        stampResistor(p0, p1, AMMETER_R);
      } else if (c.kind === 'fuse') {
        stampResistor(p0, p1, blownFuses.has(c.id) ? DIODE_R_OFF : FUSE_R_ON);
      } else if (c.kind === 'led' || c.kind === 'diode' || c.kind === 'zener') {
        const { anodeId, cathodeId } = getDiodePorts(c);
        const vf = Number(c.forwardVoltageV) || (c.kind === 'led' ? 2.0 : 0.7);
        const vz = Number(c.zenerVoltageV) || 5.1;
        const st = diodeState.get(c.id);
        if (st === 'fwd') {
          stampResistor(anodeId, cathodeId, DIODE_R_ON);
          const gOn = 1 / DIODE_R_ON;
          const iA = netIdx.get(find(anodeId)) - 1;
          const iK = netIdx.get(find(cathodeId)) - 1;
          if (iA >= 0) z[iA] += gOn * vf;
          if (iK >= 0) z[iK] -= gOn * vf;
        } else if (st === 'rev' && c.kind === 'zener') {
          stampResistor(anodeId, cathodeId, DIODE_R_ON);
          const gOn = 1 / DIODE_R_ON;
          const iA = netIdx.get(find(anodeId)) - 1;
          const iK = netIdx.get(find(cathodeId)) - 1;
          if (iK >= 0) z[iK] += gOn * vz;
          if (iA >= 0) z[iA] -= gOn * vz;
        } else {
          stampResistor(anodeId, cathodeId, DIODE_R_OFF);
        }
      } else if (c.kind === 'capacitor') {
        stampResistor(p0, p1, 1e9);
      } else if (c.kind === 'current_source') {
        const rawI = Number(c.currentA);
        const iVal = Number.isFinite(rawI) ? rawI : 0.02;
        const iPos = netIdx.get(find(p0)) - 1, iNeg = netIdx.get(find(p1)) - 1;
        if (iPos >= 0) z[iPos] += iVal;
        if (iNeg >= 0) z[iNeg] -= iVal;
      }
    }

    vSources.forEach((src, k) => {
      const row = nNodes + k;
      const iPos = netIdx.get(find(src.ports[0].id)) - 1;
      const iNeg = netIdx.get(find(src.ports[1].id)) - 1;
      if (iPos >= 0) { A[iPos][row] += 1; A[row][iPos] += 1; }
      if (iNeg >= 0) { A[iNeg][row] -= 1; A[row][iNeg] -= 1; }
      const rawV = Number(src.voltageV);
      z[row] = Number.isFinite(rawV) ? rawV : 5;
    });

    return solveLinearSystem(A, z);
  };

  let x = null;
  const maxIterations = (diodes.length > 0 || fuses.length > 0) ? 10 : 1;
  for (let iter = 0; iter < maxIterations; iter++) {
    x = solvePass();
    if (!x) return result;
    if (diodes.length === 0 && fuses.length === 0) break;

    let changed = false;
    for (const d of diodes) {
      const { anodeId, cathodeId } = getDiodePorts(d);
      const vf = Number(d.forwardVoltageV) || (d.kind === 'led' ? 2.0 : 0.7);
      const vz = Number(d.zenerVoltageV) || 5.1;
      const idxA = netIdx.get(find(anodeId));
      const idxK = netIdx.get(find(cathodeId));
      const vA = idxA === 0 ? 0 : x[idxA - 1];
      const vK = idxK === 0 ? 0 : x[idxK - 1];
      const vAk = vA - vK;
      const st = diodeState.get(d.id);

      if (st === 'off') {
        if (vAk > vf - 1e-3) { diodeState.set(d.id, 'fwd'); changed = true; }
        else if (d.kind === 'zener' && -vAk > vz - 1e-3) { diodeState.set(d.id, 'rev'); changed = true; }
      } else if (st === 'fwd') {
        const iD = (vAk - vf) / DIODE_R_ON;
        if (iD < -1e-7) { diodeState.set(d.id, 'off'); changed = true; }
      } else if (st === 'rev') {
        const iRev = (-vAk - vz) / DIODE_R_ON;
        if (iRev < -1e-7) { diodeState.set(d.id, 'off'); changed = true; }
      }
    }
    for (const fz of fuses) {
      if (blownFuses.has(fz.id)) continue;
      const idx0 = netIdx.get(find(fz.ports[0].id));
      const idx1 = netIdx.get(find(fz.ports[1].id));
      const v0 = idx0 === 0 ? 0 : x[idx0 - 1];
      const v1 = idx1 === 0 ? 0 : x[idx1 - 1];
      const iF = Math.abs(v0 - v1) / FUSE_R_ON;
      const maxI = Number(fz.maxCurrentA) || 0.05;
      if (iF > maxI * 1.01) {
        blownFuses.add(fz.id);
        changed = true;
      }
    }
    if (!changed) break;
  }

  if (!x) return result;

  const nodeV = (portId) => {
    const idx = netIdx.get(find(portId));
    return idx === 0 ? 0 : x[idx - 1];
  };

  const rawVs = primarySource.voltageV !== undefined ? Number(primarySource.voltageV) : NaN;
  const Vs = Number.isFinite(rawVs) ? rawVs : Math.abs(nodeV(posPort) - nodeV(negPort));
  let totalI = 0;
  if (vSources.length > 0) totalI = Math.abs(x[nNodes]);
  else if (primarySource.kind === 'current_source') {
    // v3.1.7.2: Verify a closed conducting path exists between current_source terminals before reporting current
    const adj = new Map();
    const addEdge = (u, v) => {
      if (!adj.has(u)) adj.set(u, new Set());
      if (!adj.has(v)) adj.set(v, new Set());
      adj.get(u).add(v);
      adj.get(v).add(u);
    };
    for (const c of analogComps) {
      if (c.id === primarySource.id || !c.ports || c.ports.length < 2) continue;
      if (c.kind === 'resistor' || c.kind === 'potentiometer' || c.kind === 'lamp' || c.kind === 'inductor' || c.kind === 'ammeter' || (c.kind === 'fuse' && !blownFuses.has(c.id)) || ((c.kind === 'switch' || c.kind === 'push_button') && !c.isOpen)) {
        addEdge(find(c.ports[0].id), find(c.ports[1].id));
      } else if ((c.kind === 'led' || c.kind === 'diode' || c.kind === 'zener') && diodeState.get(c.id) !== 'off') {
        addEdge(find(c.ports[0].id), find(c.ports[1].id));
      }
    }
    const visited = new Set([netPos]);
    const queue = [netPos];
    let closedLoop = false;
    while (queue.length > 0) {
      const cur = queue.shift();
      if (cur === netNeg) { closedLoop = true; break; }
      for (const nxt of adj.get(cur) || []) {
        if (!visited.has(nxt)) { visited.add(nxt); queue.push(nxt); }
      }
    }
    const rawPrimaryI = Number(primarySource.currentA);
    totalI = closedLoop ? (Number.isFinite(rawPrimaryI) ? Math.abs(rawPrimaryI) : 0.02) : 0;
  }

  // Detect reversed or under-voltage diodes/LEDs
  const reversedLeds = [];
  const reversedDiodes = [];
  const overcurrentLeds = [];
  const activeCompIds = new Set();
  const details = [];
  let firstVoltage = null;
  let activeLedVf = null;

  const acSrc = analogComps.find((c) => c.kind === 'ac_source');
  const seriesMeterBlockers = [];
  for (const c of analogComps) {
    if (c.kind === 'voltmeter' && c.ports.length >= 2) {
      const vMeas = nodeV(c.ports[0].id) - nodeV(c.ports[1].id);
      const valV = Math.abs(vMeas) < 1e-4 ? 0 : vMeas;
      const absV = Math.abs(valV);
      const isSmallMv = absV > 1e-6 && absV < 0.1;
      const disp = c.meterMode === 'AC'
        ? (isSmallMv ? `${(absV * 1000).toFixed(1)}mV~` : `${absV.toFixed(2)}V~`)
        : (isSmallMv ? `${(valV * 1000).toFixed(1)}mV` : `${valV.toFixed(2)}V`);
      result.meterReadings[c.id] = disp;
      const isSeriesBlock = totalI < 5e-6 && Math.abs(Vs) > 0.5 && Math.abs(valV) > 0.5 && Math.abs(valV) >= 0.75 * Math.abs(Vs);
      if (isSeriesBlock) seriesMeterBlockers.push(c);
      result.meterDetails[c.id] = {
        kind: 'voltmeter',
        display: disp,
        rawV: valV,
        mode: c.meterMode || 'DC',
        connected: Math.abs(valV) > 1e-4,
        seriesWarning: isSeriesBlock,
      };
    } else if (c.kind === 'ammeter' && c.ports.length >= 2) {
      const iMeas = Math.abs(nodeV(c.ports[0].id) - nodeV(c.ports[1].id)) / AMMETER_R;
      const fmt = formatCurrent(iMeas < 1e-7 ? 0 : iMeas);
      const disp = c.meterMode === 'AC' ? `${fmt.value}${fmt.unit}~` : `${fmt.value}${fmt.unit}`;
      result.meterReadings[c.id] = disp;
      if (iMeas > 1e-5) activeCompIds.add(c.id);
      result.meterDetails[c.id] = {
        kind: 'ammeter',
        display: disp,
        rawI: iMeas < 1e-7 ? 0 : iMeas,
        mode: c.meterMode || 'DC',
        connected: iMeas > 1e-6,
      };
    } else if (c.kind === 'oscilloscope' && c.ports.length >= 2) {
      const vMeas = nodeV(c.ports[0].id) - nodeV(c.ports[1].id);
      const valV = Math.abs(vMeas) < 1e-4 ? 0 : vMeas;
      const isAC = Boolean(acSrc && Math.abs(valV) > 1e-4);
      const hz = isAC ? (Number(acSrc.frequencyHz) || 50) : 0;
      const ph = isAC ? (Number(acSrc.phaseDeg) || 0) : 0;
      const disp = isAC ? `AC|${Math.abs(valV).toFixed(2)}|${hz}|${ph}` : `DC|${valV.toFixed(2)}`;
      result.meterReadings[c.id] = disp;
      const isSeriesBlock = totalI < 5e-6 && Math.abs(Vs) > 0.5 && Math.abs(valV) > 0.5 && Math.abs(valV) >= 0.75 * Math.abs(Vs);
      if (isSeriesBlock) seriesMeterBlockers.push(c);
      result.meterDetails[c.id] = {
        kind: 'oscilloscope',
        display: disp,
        isAC,
        rawV: valV,
        vRms: Math.abs(valV),
        vPeak: isAC ? Math.abs(valV) * Math.SQRT2 : valV,
        hz,
        phase: ph,
        connected: Math.abs(valV) > 1e-4,
        seriesWarning: isSeriesBlock,
      };
    }
  }
  result.blownFuseIds = [...blownFuses];

  const LED_MIN_VISIBLE_A = 5e-4; // 0.5 mA minimum current for visible LED illumination
  for (const d of diodes) {
    const { anodeId, cathodeId } = getDiodePorts(d);
    const vf = Number(d.forwardVoltageV) || (d.kind === 'led' ? 2.0 : 0.7);
    const vz = Number(d.zenerVoltageV) || 5.1;
    const vAk = nodeV(anodeId) - nodeV(cathodeId);
    const st = diodeState.get(d.id);
    if (st === 'fwd' || st === 'rev') {
      const iD = st === 'fwd' ? Math.max(0, (vAk - vf) / DIODE_R_ON) : Math.max(0, (-vAk - vz) / DIODE_R_ON);
      if (d.kind === 'led') {
        const maxI = Number(d.maxCurrentA) || 0.02;
        if (iD > maxI * 1.25) {
          overcurrentLeds.push({ comp: d, currentA: iD, maxI });
          result.overcurrentCompIds.push(d.id);
          result.compBrightness[d.id] = 0;
        } else if (iD >= LED_MIN_VISIBLE_A) {
          activeCompIds.add(d.id);
          if (activeLedVf === null) activeLedVf = vf;
          const b = Math.min(1, Math.max(0.18, Math.sqrt(iD / maxI)));
          result.compBrightness[d.id] = Number(b.toFixed(3));
        } else {
          result.compBrightness[d.id] = 0;
        }
        if (iD > 1e-7) {
          details.push({ id: d.id, name: d.name, voltageV: Math.abs(vAk), currentA: iD, resistanceOhms: DIODE_R_ON });
        }
      } else if (iD > 1e-5) {
        activeCompIds.add(d.id);
        details.push({ id: d.id, name: d.name, voltageV: Math.abs(vAk), currentA: iD, resistanceOhms: DIODE_R_ON });
      }
    } else if (vAk < -0.2 && d.kind !== 'zener') {
      if (d.kind === 'led') reversedLeds.push(d);
      else reversedDiodes.push(d);
    }
  }

  if (overcurrentLeds.length > 0) {
    const first = overcurrentLeds[0];
    const iFmt = formatCurrent(first.currentA);
    result.status = 'unsafe';
    result.values.sourceVoltageV = Vs;
    result.values.circuitCurrentA = totalI;
    result.values.resistorVoltageV = Math.max(0, Vs - (Number(first.comp.forwardVoltageV) || 2.0));
    result.diagnostics.push({
      code: 'OVERCURRENT',
      severity: 'error',
      affectedIds: overcurrentLeds.map((o) => o.comp.id),
      messageAr: `خطر تيار زائد على الصمام LED (${iFmt.value} ${iFmt.unit} يتجاوز الحد الآمن ${(first.maxI * 1000).toFixed(0)} mA)! أضف أو زد قيمة المقاومة.`,
      messageEn: `Overcurrent danger on LED (${iFmt.value} ${iFmt.unit} exceeds safe limit ${(first.maxI * 1000).toFixed(0)} mA)! Add or increase series resistance.`,
    });
    return result;
  }

  if (seriesMeterBlockers.length > 0 && totalI < 5e-6) {
    result.status = 'open';
    result.values.sourceVoltageV = Vs;
    result.values.circuitCurrentA = 0;
    result.values.resistorVoltageV = 0;
    result.activeWireIds = [...digital.highWireIds];
    result.diagnostics.push({
      code: 'VOLTMETER_SERIES_WARNING',
      severity: 'warning',
      affectedIds: seriesMeterBlockers.map((m) => m.id),
      messageAr: 'تنبيه: الفولتميتر أو راسم الإشارة موصول على التوالي! مقاومته الداخلية العالية (10 MΩ) تمنع مرور التيار في الدائرة — وصّله على التوازي مع القطعة المراد قياس جهدها.',
      messageEn: 'Warning: Voltmeter or Oscilloscope is connected in series! Its high internal resistance (10 MΩ) blocks circuit current — connect it in parallel across the component.',
    });
    return result;
  }

  if (totalI < 1e-7) {
    const hasOpenSwitch = analogComps.some((c) => (c.kind === 'switch' || c.kind === 'push_button') && c.isOpen);
    if (blownFuses.size > 0) {
      result.status = 'unsafe';
      result.values.sourceVoltageV = Vs;
      result.values.circuitCurrentA = 0;
      result.diagnostics.push({
        code: 'FUSE_BLOWN',
        severity: 'error',
        affectedIds: [...blownFuses],
        messageAr: 'انقطع منصهر الحماية (Fuse) بسبب تجاوز التيار للحد الآمن! زد المقاومة أو عدّل قيمة المنصهر.',
        messageEn: 'Protection Fuse blown due to overcurrent! Increase circuit resistance or fuse rating.',
      });
      return result;
    }
    result.status = 'open';
    result.values.sourceVoltageV = Vs;
    result.values.circuitCurrentA = 0;
    result.values.resistorVoltageV = 0;

    if (reversedLeds.length > 0) {
      result.diagnostics.push({
        code: 'REVERSED_LED',
        severity: 'warning',
        affectedIds: reversedLeds.map((d) => d.id),
        messageAr: 'الصمام الضوئي LED موصول بعكس القطبية! يجب توصيل الأنود (A) نحو الطرف الموجب والكاثود (K) نحو السالب.',
        messageEn: 'LED is reverse-biased! Connect Anode (A) toward positive and Cathode (K) toward negative.',
      });
    } else if (reversedDiodes.length > 0) {
      result.diagnostics.push({
        code: 'REVERSED_DIODE',
        severity: 'warning',
        affectedIds: reversedDiodes.map((d) => d.id),
        messageAr: 'الدايود في حالة انحياز عكسي يمنع مرور التيار. اعكس اتجاهه إذا كنت تريد التوصيل الأمامي.',
        messageEn: 'Diode is reverse-biased and blocking current. Flip its orientation for forward conduction.',
      });
    } else if ((primarySource.kind !== 'current_source' && Math.abs(Vs) < 1e-9) || (primarySource.kind === 'current_source' && totalI < 1e-9)) {
      result.diagnostics.push({
        code: 'ZERO_SOURCE',
        severity: 'info',
        affectedIds: [primarySource.id],
        messageAr: 'قيمة مصدر الطاقة تساوي صفراً (0)؛ ارفع قيمة الجهد أو التيار لبدء سريان التيار.',
        messageEn: 'Power source value is zero (0); increase voltage or current to drive the circuit.',
      });
    } else {
      result.diagnostics.push({
        code: hasOpenSwitch ? 'SWITCH_OPEN' : 'OPEN_CIRCUIT',
        severity: 'info',
        affectedIds: [],
        messageAr: hasOpenSwitch ? 'المفتاح مفتوح؛ انقر عليه مباشرة لإغلاق الدائرة.' : 'الدائرة مفتوحة؛ أكمل التوصيل بين طرفي المصدر.',
        messageEn: hasOpenSwitch ? 'Switch is open; click it directly to close the circuit.' : 'Open circuit; complete the loop between source terminals.',
      });
    }
    return result;
  }

  activeCompIds.add(primarySource.id);

  for (const c of analogComps) {
    if (c.ports.length < 2) continue;
    const vDrop = Math.abs(nodeV(c.ports[0].id) - nodeV(c.ports[1].id));
    if (c.kind === 'resistor' || c.kind === 'potentiometer' || c.kind === 'lamp') {
      const rVal = Math.max(0.01, Number(c.resistanceOhms) || 100);
      const iBranch = vDrop / rVal;
      if (iBranch > 1e-5) {
        if (c.kind === 'lamp') {
          if (iBranch >= 5e-4) {
            activeCompIds.add(c.id);
            result.compBrightness[c.id] = Number(Math.min(1, Math.max(0.18, Math.sqrt(iBranch / 0.05))).toFixed(3));
          } else {
            result.compBrightness[c.id] = 0;
          }
        } else {
          activeCompIds.add(c.id);
        }
        if (firstVoltage === null) firstVoltage = vDrop;
        details.push({ id: c.id, name: c.name, voltageV: vDrop, currentA: iBranch, resistanceOhms: rVal });
      }
    } else if (((c.kind === 'switch' || c.kind === 'push_button') && !c.isOpen) || c.kind === 'inductor' || (c.kind === 'fuse' && !blownFuses.has(c.id))) {
      const n0 = find(c.ports[0].id);
      if (n0 === netPos || n0 === netNeg || Math.abs(nodeV(c.ports[0].id)) > 1e-6) activeCompIds.add(c.id);
    }
  }

  const energizedWires = findEnergizedWireIds(analogComps, wires, find, activeCompIds);
  digital.highWireIds.forEach((id) => energizedWires.add(id));

  const req = totalI > 1e-9 ? Vs / totalI : null;
  result.status = 'valid';
  result.activeCompIds = [...activeCompIds];
  result.ledOn = analogComps.some((c) => c.kind === 'led' && activeCompIds.has(c.id));
  result.activeWireIds = [...energizedWires];
  result.values = {
    sourceVoltageV: Vs,
    circuitCurrentA: totalI,
    resistorVoltageV: firstVoltage ?? Vs,
    ledForwardVoltageV: activeLedVf,
    equivalentResistanceOhms: req,
    nodeDetails: details,
  };

  if (reversedLeds.length > 0) {
    result.diagnostics.push({
      code: 'REVERSED_LED',
      severity: 'warning',
      affectedIds: reversedLeds.map((d) => d.id),
      messageAr: 'ملاحظة: يوجد صمام LED موصول بعكس القطبية في أحد الفروع ولن يضيء حتى يتم تدويره أو عكس توصيله.',
      messageEn: 'Note: One branch has a reverse-biased LED that will stay OFF until flipped.',
    });
  }

  const iFmt = formatCurrent(totalI);
  result.diagnostics.push({
    code: 'OK',
    severity: 'info',
    affectedIds: [],
    messageAr: `دائرة نشطة! التيار = ${iFmt.value} ${iFmt.unit}، الجهد = ${(firstVoltage ?? Vs).toFixed(2)}V، المقاومة المكافئة ≈ ${formatResistance(req)}.`,
    messageEn: `Active circuit! Current = ${iFmt.value} ${iFmt.unit}, Voltage = ${(firstVoltage ?? Vs).toFixed(2)}V, Req ≈ ${formatResistance(req)}.`,
  });
  return result;
}

function solveLinearSystem(matrix, rhs) {
  const n = rhs.length;
  const M = matrix.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-14) return null;
    [M[col], M[pivot]] = [M[pivot], M[col]];
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}
