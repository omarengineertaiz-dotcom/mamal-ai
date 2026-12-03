import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulateExtended } from '../../src/domain/circuit/extended-solver.js';
import { PRESET_EXPERIMENTS } from '../../src/features/lab/experiments-catalog.js';
import { TRANSLATIONS } from '../../src/ui/i18n.js';

test('v3.2: Voltmeter displays millivolts (mV) for small voltages < 0.1V', () => {
  // 5V across 10kΩ + 100Ω -> V(100Ω) = 5 * 100 / 10100 = 0.0495V = 49.5mV
  const snapshot = {
    components: [
      { id: 'v1', kind: 'dc_source', voltageV: 5, ports: [{ id: 'vp', role: 'positive' }, { id: 'vn', role: 'negative' }] },
      { id: 'r1', kind: 'resistor', resistanceOhms: 10000, ports: [{ id: 'r1a' }, { id: 'r1b' }] },
      { id: 'r2', kind: 'resistor', resistanceOhms: 100, ports: [{ id: 'r2a' }, { id: 'r2b' }] },
      { id: 'vm1', kind: 'voltmeter', meterMode: 'DC', ports: [{ id: 'vmp', role: 'positive' }, { id: 'vmn', role: 'negative' }] },
    ],
    wires: [
      { id: 'w1', fromPortId: 'vp', toPortId: 'r1a' },
      { id: 'w2', fromPortId: 'r1b', toPortId: 'r2a' },
      { id: 'w3', fromPortId: 'r2b', toPortId: 'vn' },
      { id: 'w4', fromPortId: 'vmp', toPortId: 'r2a' },
      { id: 'w5', fromPortId: 'vmn', toPortId: 'r2b' },
    ],
  };
  const sim = simulateExtended(snapshot);
  assert.equal(sim.status, 'valid');
  assert.match(sim.meterReadings.vm1, /mV$/);
  assert.ok(sim.meterReadings.vm1.includes('49.5mV'), `Expected 49.5mV, got ${sim.meterReadings.vm1}`);
});

test('v3.2: Experiment #5 (3-Input AND Gate) is labeled Intermediate', () => {
  const exp5 = PRESET_EXPERIMENTS.find((e) => e.id === 'tron-digital-3input-and');
  assert.ok(exp5);
  assert.equal(exp5.levelAr, 'متوسط');
  assert.equal(exp5.levelEn, 'Intermediate');
});

test('v3.2: Bilingual i18n includes Center, Tutor modes, Quick Chips, and Gmail Web feedback', () => {
  for (const key of ['btnCenterShort', 'aiModeTutor', 'aiModeAgent', 'chipOhm', 'chipDivider', 'chipAcScope', 'chipFix', 'tutorWelcome', 'fbGmailWeb']) {
    assert.ok(TRANSLATIONS.ar[key], `Missing ar.${key}`);
    assert.ok(TRANSLATIONS.en[key], `Missing en.${key}`);
  }
  assert.equal(TRANSLATIONS.en.btnCenterShort, 'Center');
});

test('v3.2: index.html includes LTR mobile drawer fix, desktop viewport lock, Gmail Web feedback, and e.code KeyR', () => {
  const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('html[dir="ltr"] .lab-side-drawer.open'), 'Missing mobile LTR drawer open rule');
  assert.ok(html.includes('body.lab-locked #view-lab.active'), 'Missing desktop viewport lock');
  assert.ok(html.includes('btnSendFeedbackGmail'), 'Missing Gmail Web feedback button');
  assert.ok(html.includes('navBtnFeedback'), 'Missing mobile sidebar feedback button');
  assert.ok(html.includes("e.code === 'KeyR'"), 'Missing Arabic-layout-safe KeyR shortcut');
  assert.ok(html.includes('renderPresetExperiments()'), 'Missing preset cards i18n refresh');
  assert.ok(html.includes('<span class="brand-badge">v3.2</span>'), 'Missing v3.2 version badge');
});
