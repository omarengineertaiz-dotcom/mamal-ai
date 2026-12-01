/**
 * Mamal AI v3.1.7.4 - Multisim Component Library (Fixed & Variable + Digital Logic + ANSI/IEC Symbols)
 */

export const COMPONENT_GROUPS = [
  { id: 'all', icon: 'All', labelAr: 'كل المجموعات', labelEn: '<All groups>' },
  { id: 'sources', icon: '⚡', labelAr: 'المصادر (Sources)', labelEn: 'Sources' },
  { id: 'basic', icon: '♒', labelAr: 'الأساسيات (Basic)', labelEn: 'Basic' },
  { id: 'diodes', icon: '▷|', labelAr: 'الثنائيات والضوئيات (Diodes)', labelEn: 'Diodes & LEDs' },
  { id: 'indicators', icon: '🔆', labelAr: 'المؤشرات والأحمال (Indicators)', labelEn: 'Indicators' },
  { id: 'instruments', icon: '📟', labelAr: 'أجهزة القياس (Instruments)', labelEn: 'Instruments' },
  { id: 'digital', icon: '01', labelAr: 'الرقميات والبوابات (Digital)', labelEn: 'Digital & Logic' },
];

export const COMPONENT_CATALOG = [
  // SOURCES
  {
    group: 'sources', familyAr: 'مصادر ثابتة', familyEn: 'POWER_SOURCES',
    code: 'DC_POWER', kind: 'dc_source', icon: '🔋', btnId: 'btnAddBattery',
    labelAr: 'مصدر جهد مستمر ثابت (DC_POWER)', labelEn: 'Fixed DC Voltage (DC_POWER)',
    descAr: 'مصدر جهد مستمر ثابت؛ يُضبط من نافذة الخصائص مع اختيار الوحدة (mV / V).',
    descEn: 'Fixed DC voltage source; edit value & unit (mV/V) in properties.',
    defaults: { voltageV: 5.0, isVariable: false },
    ports: [{ suffix: 'pos', role: 'positive', label: '+' }, { suffix: 'neg', role: 'negative', label: '-' }],
  },
  {
    group: 'sources', familyAr: 'مصادر متغيرة', familyEn: 'INTERACTIVE_SOURCES',
    code: 'DC_INTERACTIVE', kind: 'dc_source', icon: '🎚️',
    labelAr: 'مصدر جهد مستمر متغير (DC_VAR ↗)', labelEn: 'Variable DC Voltage (DC_VAR ↗)',
    descAr: 'مصدر جهد DC متغير بسهم قياسي وشريط سحب حيّ أثناء تشغيل التجربة.',
    descEn: 'Variable DC voltage source with diagonal arrow & live slider.',
    defaults: { voltageV: 9.0, isVariable: true },
    ports: [{ suffix: 'pos', role: 'positive', label: '+' }, { suffix: 'neg', role: 'negative', label: '-' }],
  },
  {
    group: 'sources', familyAr: 'مصادر مترددة', familyEn: 'SIGNAL_VOLTAGE_SOURCES',
    code: 'AC_VOLTAGE', kind: 'ac_source', icon: '〰️',
    labelAr: 'مصدر جهد متردد ثابت (AC_VOLTAGE)', labelEn: 'Fixed AC Voltage (AC_VOLTAGE)',
    descAr: 'مصدر جهد متردد جيبي ثابت يُضبط من نافذة الخصائص.',
    descEn: 'Fixed sinusoidal AC voltage source.',
    defaults: { voltageV: 12.0, frequencyHz: 50, phaseDeg: 0, isVariable: false },
    ports: [{ suffix: 'pos', role: 'positive', label: '~+' }, { suffix: 'neg', role: 'negative', label: '~-' }],
  },
  {
    group: 'sources', familyAr: 'مصادر مترددة متغيرة', familyEn: 'INTERACTIVE_SOURCES',
    code: 'AC_INTERACTIVE', kind: 'ac_source', icon: '〰️',
    labelAr: 'مصدر جهد متردد متغير (AC_VAR ↗)', labelEn: 'Variable AC Voltage (AC_VAR ↗)',
    descAr: 'مصدر جهد AC متغير بسهم مائل وشريط سحب حيّ.',
    descEn: 'Variable AC voltage source with diagonal arrow & live slider.',
    defaults: { voltageV: 12.0, frequencyHz: 50, phaseDeg: 0, isVariable: true },
    ports: [{ suffix: 'pos', role: 'positive', label: '~+' }, { suffix: 'neg', role: 'negative', label: '~-' }],
  },
  {
    group: 'sources', familyAr: 'مصادر التيار', familyEn: 'SIGNAL_CURRENT_SOURCES',
    code: 'DC_CURRENT', kind: 'current_source', icon: '⬆️',
    labelAr: 'مصدر تيار (DC_CURRENT)', labelEn: 'DC Current Source (DC_CURRENT)',
    descAr: 'مصدر تيار كهربائي قابل للضبط بالأمبير والملي أمبير.',
    descEn: 'Configurable DC current source (A / mA).',
    defaults: { currentA: 0.02, isVariable: false },
    ports: [{ suffix: 'pos', role: 'positive', label: 'I+' }, { suffix: 'neg', role: 'negative', label: 'I-' }],
  },
  {
    group: 'sources', familyAr: 'المرجع الأرضي', familyEn: 'POWER_SOURCES',
    code: 'GROUND', kind: 'ground', icon: '⏚',
    labelAr: 'الأرضي المرجعي (GND — 0V)', labelEn: 'Ground Reference (GND — 0V)',
    descAr: 'عقدة الجهد المرجعي الصفري (0V)؛ جميع نقاط الأرضي متصلة معاً تلقائياً.',
    descEn: 'Zero-volt reference node (0V); all Ground symbols share a common return bus.',
    defaults: {},
    ports: [{ suffix: 'gnd', role: 'ground', label: 'GND' }],
  },
  {
    group: 'sources', familyAr: 'مصادر منطقية', familyEn: 'DIGITAL_SOURCES',
    code: 'VCC_5V', kind: 'vcc_5v', icon: '+5V',
    labelAr: 'مصدر منطقي (+5V VCC)', labelEn: 'Logic Power Rail (+5V VCC)',
    descAr: 'قطب تغذية منطقي ثابت بقيمة +5V (HIGH=1) لتغذية البوابات والمفاتيح الرقمية.',
    descEn: 'Single-pin +5V logic HIGH (1) rail for digital gates and switches.',
    defaults: { voltageV: 5.0 },
    ports: [{ suffix: 'vcc', role: 'output', label: '+5V' }],
  },

  // BASIC
  {
    group: 'basic', familyAr: 'المقاومات', familyEn: 'RESISTOR',
    code: 'RESISTOR', kind: 'resistor', icon: '♒', btnId: 'btnAddResistor',
    labelAr: 'مقاومة ثابتة (RESISTOR)', labelEn: 'Fixed Resistor (RESISTOR)',
    descAr: 'مقاومة ثابتة؛ انقر نقرتين لضبط قيمتها ووحدتها (Ω / kΩ / MΩ).',
    descEn: 'Fixed resistor; double-click to set value & unit (Ω/kΩ/MΩ).',
    defaults: { resistanceOhms: 330.0, isVariable: false },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'المقاومات المتغيرة', familyEn: 'POTENTIOMETER',
    code: 'POTENTIOMETER', kind: 'potentiometer', icon: '🎛️',
    labelAr: 'مقاومة متغيرة (POTENTIOMETER ↗)', labelEn: 'Variable Resistor (POT ↗)',
    descAr: 'مقاومة متغيرة بشريط سحب حيّ للتحكم الفوري بالتيار أثناء التشغيل.',
    descEn: 'Variable resistor with live slider for real-time tuning.',
    defaults: { resistanceOhms: 500.0, maxResistanceOhms: 5000.0, isVariable: true },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'المكثفات', familyEn: 'CAPACITOR',
    code: 'CAPACITOR', kind: 'capacitor', icon: '┤├',
    labelAr: 'مكثف ثابت (CAPACITOR)', labelEn: 'Fixed Capacitor (CAPACITOR)',
    descAr: 'مكثف كهربائي ثابت السعة (pF / nF / µF / mF).',
    descEn: 'Fixed electrical capacitor (pF / nF / µF / mF).',
    defaults: { capacitanceUf: 100.0, isVariable: false },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '+' }, { suffix: 'b', role: 'terminal_b', label: '-' }],
  },
  {
    group: 'basic', familyAr: 'المكثفات المتغيرة', familyEn: 'CAPACITOR_VARIABLE',
    code: 'CAPACITOR_VAR', kind: 'capacitor', icon: '┤├',
    labelAr: 'مكثف متغير السعة (CAP_VAR ↗)', labelEn: 'Variable Capacitor (CAP_VAR ↗)',
    descAr: 'مكثف متغير السعة بسهم قياسي وشريط سحب حيّ لدوائر التوليف.',
    descEn: 'Variable tuning capacitor with diagonal arrow & live slider.',
    defaults: { capacitanceUf: 50.0, isVariable: true },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '+' }, { suffix: 'b', role: 'terminal_b', label: '-' }],
  },
  {
    group: 'basic', familyAr: 'الملفات والمحثات', familyEn: 'INDUCTOR',
    code: 'INDUCTOR', kind: 'inductor', icon: '🌀',
    labelAr: 'ملف / محث ثابت (INDUCTOR)', labelEn: 'Fixed Inductor (INDUCTOR)',
    descAr: 'محث ثابت الحث الذاتي (µH / mH / H).',
    descEn: 'Fixed electromagnetic inductor (µH / mH / H).',
    defaults: { inductanceMh: 10.0, isVariable: false },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'الملفات المتغيرة', familyEn: 'INDUCTOR_VARIABLE',
    code: 'INDUCTOR_VAR', kind: 'inductor', icon: '🌀',
    labelAr: 'ملف / محث متغير الحث (IND_VAR ↗)', labelEn: 'Variable Inductor (IND_VAR ↗)',
    descAr: 'محث متغير الحث بسهم قياسي وشريط سحب حيّ.',
    descEn: 'Variable permeability-tuned inductor with arrow & live slider.',
    defaults: { inductanceMh: 25.0, isVariable: true },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'المفاتيح', familyEn: 'SWITCH',
    code: 'SPST_SWITCH', kind: 'switch', icon: '🔘', btnId: 'btnAddSwitch',
    labelAr: 'مفتاح كهربائي (SPST_SWITCH)', labelEn: 'SPST Toggle Switch (SPST)',
    descAr: 'مفتاح فتح وإغلاق مستقل؛ انقر مباشرة على جسمه لتبديل حالته.',
    descEn: 'Independent toggle switch; click directly on its body to toggle.',
    defaults: { isOpen: false },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'المفاتيح', familyEn: 'SWITCH',
    code: 'PUSH_BUTTON', kind: 'push_button', icon: '⏺️',
    labelAr: 'مفتاح ضاغط (PUSH_BUTTON)', labelEn: 'Momentary Push Button (PB)',
    descAr: 'مفتاح ضاغط طبيعي الفتح؛ انقر على جسمه للضغط وتوصيل الدائرة.',
    descEn: 'Normally-open push button; click its body to press/release.',
    defaults: { isOpen: true },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'عناصر الحماية', familyEn: 'PROTECTION',
    code: 'FUSE', kind: 'fuse', icon: '⚡',
    labelAr: 'منصهر حماية (FUSE — 50mA)', labelEn: 'Protection Fuse (FUSE — 50mA)',
    descAr: 'عنصر حماية ينقطع تلقائياً إذا تجاوز التيار الحد المسموح (قابل للضبط من الخصائص).',
    descEn: 'Safety fuse that blows and opens the circuit if current exceeds its rated limit.',
    defaults: { maxCurrentA: 0.05 },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },
  {
    group: 'basic', familyAr: 'التوصيلات', familyEn: 'CONNECTORS',
    code: 'JUNCTION', kind: 'junction', icon: '●',
    labelAr: 'نقطة تفرّع سلك (JUNCTION)', labelEn: 'Wire Junction Node (●)',
    descAr: 'نقطة لحام وتفرّع لربط عدة أسلاك وأجهزة قياس على التوازي بسهولة.',
    descEn: 'Branching solder node to connect multiple wires or parallel meters cleanly.',
    defaults: {},
    ports: [{ suffix: 'n', role: 'node', label: '•' }],
  },

  // DIODES & LEDS
  {
    group: 'diodes', familyAr: 'الصمامات الضوئية', familyEn: 'LED',
    code: 'LED_RED', kind: 'led', icon: '💡', btnId: 'btnAddLed',
    labelAr: 'صمام ضوئي (LED — متعدد الألوان)', labelEn: 'Light Emitting Diode (LED)',
    descAr: 'صمام باعث للضوء قابل لاختيار اللون والجهد الأمامي.',
    descEn: 'LED with selectable color and forward voltage.',
    defaults: { forwardVoltageV: 2.0, maxCurrentA: 0.02, ledColor: '#FF4D4F' },
    ports: [{ suffix: 'anode', role: 'anode', label: 'A' }, { suffix: 'cathode', role: 'cathode', label: 'K' }],
  },
  {
    group: 'diodes', familyAr: 'الثنائيات', familyEn: 'DIODE',
    code: 'DIODE_1N4007', kind: 'diode', icon: '▷|',
    labelAr: 'دايود مقوّم (1N4007)', labelEn: 'Rectifier Diode (1N4007)',
    descAr: 'ثنائي سيليكوني يسمح بمرور التيار في اتجاه واحد (Vf ≈ 0.7V).',
    descEn: 'Silicon rectifier diode (Vf ≈ 0.7V).',
    defaults: { forwardVoltageV: 0.7 },
    ports: [{ suffix: 'anode', role: 'anode', label: 'A' }, { suffix: 'cathode', role: 'cathode', label: 'K' }],
  },
  {
    group: 'diodes', familyAr: 'ثنائيات التنظيم', familyEn: 'ZENER_DIODE',
    code: 'ZENER_5V1', kind: 'zener', icon: '▷⌶',
    labelAr: 'دايود زينر (ZENER — 5.1V)', labelEn: 'Zener Diode (ZENER — 5.1V)',
    descAr: 'يثبّت الجهد العكسي عند جهد زينر (Vz = 5.1V افتراضياً، قابل للتعديل من الخصائص).',
    descEn: 'Clamps reverse voltage at Zener breakdown Vz (default 5.1V, editable in properties).',
    defaults: { forwardVoltageV: 0.7, zenerVoltageV: 5.1 },
    ports: [{ suffix: 'anode', role: 'anode', label: 'A' }, { suffix: 'cathode', role: 'cathode', label: 'K' }],
  },

  // INDICATORS
  {
    group: 'indicators', familyAr: 'المصابيح والأحمال', familyEn: 'LAMP',
    code: 'LAMP_100', kind: 'lamp', icon: '🔆',
    labelAr: 'مصباح حمل (LAMP)', labelEn: 'Incandescent Lamp (LAMP)',
    descAr: 'مصباح حمل يضيء فقط عند مرور تيار فعلي فيه.',
    descEn: 'Resistive lamp that lights only when actual current flows through it.',
    defaults: { resistanceOhms: 100.0 },
    ports: [{ suffix: 'a', role: 'terminal_a', label: '1' }, { suffix: 'b', role: 'terminal_b', label: '2' }],
  },

  // INSTRUMENTS
  {
    group: 'instruments', familyAr: 'أجهزة القياس', familyEn: 'MEASUREMENT',
    code: 'VOLTMETER', kind: 'voltmeter', icon: 'V',
    labelAr: 'فولتميتر رقمي (VOLTMETER)', labelEn: 'Digital Voltmeter (V)',
    descAr: 'يقيس فرق الجهد بين نقطتين على التوازي (يدعم DC و AC RMS من الإعدادات).',
    descEn: 'Measures parallel voltage across two nodes (supports DC & AC RMS in properties).',
    defaults: { meterMode: 'DC' },
    ports: [{ suffix: 'pos', role: 'positive', label: '+' }, { suffix: 'neg', role: 'negative', label: '-' }],
  },
  {
    group: 'instruments', familyAr: 'أجهزة القياس', familyEn: 'MEASUREMENT',
    code: 'AMMETER', kind: 'ammeter', icon: 'A',
    labelAr: 'أميتر رقمي (AMMETER)', labelEn: 'Digital Ammeter (A)',
    descAr: 'يقيس شدة التيار المار على التوالي (يدعم DC و AC RMS من الإعدادات).',
    descEn: 'Measures series branch current (supports DC & AC RMS in properties).',
    defaults: { meterMode: 'DC' },
    ports: [{ suffix: 'pos', role: 'positive', label: '+' }, { suffix: 'neg', role: 'negative', label: '-' }],
  },
  {
    group: 'instruments', familyAr: 'أجهزة القياس', familyEn: 'MEASUREMENT',
    code: 'OHMMETER', kind: 'ohmmeter', icon: 'Ω',
    labelAr: 'أوميتر رقمي (OHMMETER)', labelEn: 'Digital Ohmmeter (Ω)',
    descAr: 'يقيس المقاومة المكافئة بين طرفيه (Ω / kΩ / MΩ) ويعرض OL عند الفتح.',
    descEn: 'Measures equivalent resistance across its terminals (shows OL when open).',
    defaults: {},
    ports: [{ suffix: 'pos', role: 'positive', label: 'Ω+' }, { suffix: 'neg', role: 'negative', label: 'Ω-' }],
  },
  {
    group: 'instruments', familyAr: 'أجهزة القياس', familyEn: 'MEASUREMENT',
    code: 'OSCILLOSCOPE', kind: 'oscilloscope', icon: '〰️',
    labelAr: 'راسم إشارة (OSCILLOSCOPE)', labelEn: 'Live Oscilloscope (SCOPE)',
    descAr: 'يعرض شكل الموجة الحية (الجهد، التردد Hz، وزاوية الطور °) بين طرفيه مباشرة على اللوحة.',
    descEn: 'Displays live AC/DC waveform (Voltage, Frequency Hz, Phase °) directly on canvas.',
    defaults: {},
    ports: [{ suffix: 'ch1', role: 'positive', label: 'CH1' }, { suffix: 'gnd', role: 'negative', label: 'GND' }],
  },

  // DIGITAL LOGIC
  {
    group: 'sources', familyAr: 'مداخل رقمية', familyEn: 'DIGITAL_SOURCES',
    code: 'LOGIC_INPUT', kind: 'logic_input', icon: '0/1',
    labelAr: 'مصدر منطقي تفاعلي (0 / 1)', labelEn: 'Interactive Digital Input (0 / 1)',
    descAr: 'مدخل رقمي؛ انقر عليه مباشرة للتبديل بين 0 (LOW) و 1 (HIGH).',
    descEn: 'Interactive digital constant; click directly to toggle 0 / 1.',
    defaults: { logicValue: 0 },
    ports: [{ suffix: 'q', role: 'output', label: 'Q' }],
  },
  {
    group: 'indicators', familyAr: 'مؤشرات رقمية', familyEn: 'DIGITAL_PROBES',
    code: 'LOGIC_PROBE', kind: 'logic_probe', icon: '🟢',
    labelAr: 'لمبة / مؤشر منطقي بمدخل واحد (PROBE)', labelEn: 'Single-Input Logic Probe Lamp',
    descAr: 'مؤشر منطقي يضيء عند استقبال 1 وينطفئ عند 0 (يدعم اختيار اللون من الإعدادات).',
    descEn: 'Single-input logic indicator lamp (lights on HIGH=1, customizable color).',
    defaults: { probeColor: '#22C55E' },
    ports: [{ suffix: 'in', role: 'input', label: 'IN' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_AND', kind: 'gate_and', icon: '&',
    labelAr: 'بوابة AND (و)', labelEn: '2-Input AND Gate',
    descAr: 'تُخرج 1 فقط عندما يكون كلا المدخلين A و B يساويان 1.',
    descEn: 'Outputs 1 only when both A and B are 1.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_OR', kind: 'gate_or', icon: '≥1',
    labelAr: 'بوابة OR (أو)', labelEn: '2-Input OR Gate',
    descAr: 'تُخرج 1 إذا كان أحد المدخلين A أو B يساوي 1.',
    descEn: 'Outputs 1 when either A or B is 1.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_NOT', kind: 'gate_not', icon: '¬',
    labelAr: 'بوابة NOT (العاكس)', labelEn: 'NOT Gate (Inverter)',
    descAr: 'تعكس إشارة المدخل: 0 تصبح 1، و1 تصبح 0.',
    descEn: 'Inverts input signal: 0 → 1, 1 → 0.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_NAND', kind: 'gate_nand', icon: '⊼',
    labelAr: 'بوابة NAND (نفي و)', labelEn: '2-Input NAND Gate',
    descAr: 'تُخرج 0 فقط عندما يكون كلا المدخلين 1.',
    descEn: 'Outputs 0 only when both inputs are 1.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_NOR', kind: 'gate_nor', icon: '⊽',
    labelAr: 'بوابة NOR (نفي أو)', labelEn: '2-Input NOR Gate',
    descAr: 'تُخرج 1 فقط عندما يكون كلا المدخلين 0.',
    descEn: 'Outputs 1 only when both inputs are 0.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_XOR', kind: 'gate_xor', icon: '⊕',
    labelAr: 'بوابة XOR (أو الحصرية)', labelEn: '2-Input XOR Gate',
    descAr: 'تُخرج 1 عندما يختلف المدخلان A و B.',
    descEn: 'Outputs 1 when inputs A and B differ.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
  {
    group: 'digital', familyAr: 'البوابات المنطقية', familyEn: 'LOGIC_GATES',
    code: 'GATE_XNOR', kind: 'gate_xnor', icon: '⊙',
    labelAr: 'بوابة XNOR (نفي أو الحصرية)', labelEn: '2-Input XNOR Gate',
    descAr: 'تُخرج 1 عندما يتساوى المدخلان A و B.',
    descEn: 'Outputs 1 when inputs A and B are equal.',
    defaults: {},
    ports: [{ suffix: 'a', role: 'in_a', label: 'A' }, { suffix: 'b', role: 'in_b', label: 'B' }, { suffix: 'y', role: 'out_y', label: 'Y' }],
  },
];

const VAR_ARROW = `<line x1="38" y1="58" x2="80" y2="20" stroke="#FF812C" stroke-width="2"/><polygon points="83,17 75,19 80,25" fill="#FF812C"/>`;

export function getSchematicSymbolMarkup(comp, isLit = false, logicVal = 0, meterText = null, visualOpts = null) {
  const stroke = 'currentColor';
  const arrow = comp.isVariable ? VAR_ARROW : '';
  switch (comp.kind) {
    case 'dc_source':
      return `
        <line x1="12" y1="40" x2="48" y2="40" stroke="${stroke}" stroke-width="2"/>
        <line x1="48" y1="26" x2="48" y2="54" stroke="${stroke}" stroke-width="2"/>
        <line x1="58" y1="33" x2="58" y2="47" stroke="${stroke}" stroke-width="3.5"/>
        <line x1="68" y1="26" x2="68" y2="54" stroke="${stroke}" stroke-width="2"/>
        <line x1="78" y1="33" x2="78" y2="47" stroke="${stroke}" stroke-width="3.5"/>
        <line x1="78" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${arrow}
      `;
    case 'ac_source':
      return `
        <line x1="12" y1="40" x2="42" y2="40" stroke="${stroke}" stroke-width="2"/>
        <circle cx="60" cy="40" r="18" fill="none" stroke="${stroke}" stroke-width="2"/>
        <path d="M 49 40 Q 54.5 29 60 40 T 71 40" fill="none" stroke="${stroke}" stroke-width="2"/>
        <line x1="78" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${arrow}
      `;
    case 'current_source':
      return `
        <line x1="12" y1="40" x2="42" y2="40" stroke="${stroke}" stroke-width="2"/>
        <circle cx="60" cy="40" r="18" fill="none" stroke="${stroke}" stroke-width="2"/>
        <line x1="48" y1="40" x2="70" y2="40" stroke="${stroke}" stroke-width="2"/>
        <polygon points="73,40 65,35 65,45" fill="${stroke}"/>
        <line x1="78" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${arrow}
      `;
    case 'resistor':
      return `
        <line x1="12" y1="40" x2="32" y2="40" stroke="${stroke}" stroke-width="2"/>
        <polyline points="32,40 37,30 45,50 53,30 61,50 69,30 77,50 83,40" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="83" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
      `;
    case 'potentiometer':
      return `
        <line x1="12" y1="40" x2="32" y2="40" stroke="${stroke}" stroke-width="2"/>
        <polyline points="32,40 37,30 45,50 53,30 61,50 69,30 77,50 83,40" fill="none" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="83" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${VAR_ARROW}
      `;
    case 'capacitor':
      return `
        <line x1="12" y1="40" x2="53" y2="40" stroke="${stroke}" stroke-width="2"/>
        <line x1="53" y1="24" x2="53" y2="56" stroke="${stroke}" stroke-width="3"/>
        <line x1="67" y1="24" x2="67" y2="56" stroke="${stroke}" stroke-width="3"/>
        <line x1="67" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${arrow}
      `;
    case 'inductor':
      return `
        <line x1="12" y1="40" x2="30" y2="40" stroke="${stroke}" stroke-width="2"/>
        <path d="M 30 40 A 7.5 10 0 0 1 45 40 A 7.5 10 0 0 1 60 40 A 7.5 10 0 0 1 75 40 A 7.5 10 0 0 1 90 40" fill="none" stroke="${stroke}" stroke-width="2.2"/>
        <line x1="90" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
        ${arrow}
      `;
    case 'switch':
      return comp.isOpen
        ? `<line x1="12" y1="40" x2="40" y2="40" stroke="${stroke}" stroke-width="2"/><circle cx="42" cy="40" r="3.5" fill="#F59E0B"/><line x1="44" y1="38" x2="75" y2="23" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/><circle cx="78" cy="40" r="3.5" fill="${stroke}"/><line x1="80" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>`
        : `<line x1="12" y1="40" x2="40" y2="40" stroke="${stroke}" stroke-width="2"/><circle cx="42" cy="40" r="3.5" fill="#10B981"/><line x1="42" y1="40" x2="78" y2="40" stroke="#10B981" stroke-width="3" stroke-linecap="round"/><circle cx="78" cy="40" r="3.5" fill="#10B981"/><line x1="80" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>`;
    case 'led': {
      const col = (typeof comp.ledColor === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(comp.ledColor.trim())) ? comp.ledColor.trim() : '#FF4D4F';
      const isBurned = Boolean(visualOpts?.isOvercurrent);
      const bright = isLit ? (typeof visualOpts?.brightness === 'number' ? Math.max(0.18, Math.min(1, visualOpts.brightness)) : 1) : 0;
      if (isBurned) {
        return `<line x1="12" y1="40" x2="46" y2="40" stroke="#EF4444" stroke-width="2"/><circle cx="58" cy="40" r="21" fill="rgba(239,68,68,0.22)" stroke="#EF4444" stroke-width="1.8" stroke-dasharray="3 2"/><polygon points="46,28 46,52 70,40" fill="rgba(127,29,29,0.55)" stroke="#EF4444" stroke-width="2.2"/><line x1="70" y1="28" x2="70" y2="52" stroke="#EF4444" stroke-width="2.5"/><line x1="70" y1="40" x2="108" y2="40" stroke="#EF4444" stroke-width="2"/><text x="60" y="21" text-anchor="middle" fill="#FCA5A5" font-size="11" font-weight="900">💥 OVER!</text>`;
      }
      const halo = bright > 0 ? `<circle cx="58" cy="40" r="${(14 + bright * 11).toFixed(1)}" fill="${col}" fill-opacity="${(bright * 0.42).toFixed(2)}"/>` : '';
      return `${halo}<line x1="12" y1="40" x2="46" y2="40" stroke="${stroke}" stroke-width="2"/><polygon points="46,28 46,52 70,40" fill="${bright > 0 ? col : 'none'}" fill-opacity="${bright > 0 ? bright.toFixed(2) : '1'}" stroke="${col}" stroke-width="2.2"/><line x1="70" y1="28" x2="70" y2="52" stroke="${col}" stroke-width="2.5"/><line x1="70" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/><line x1="60" y1="24" x2="68" y2="16" stroke="${col}" stroke-width="1.6" opacity="${bright > 0 ? (0.4 + bright * 0.6).toFixed(2) : '0.45'}"/><line x1="68" y1="26" x2="76" y2="18" stroke="${col}" stroke-width="1.6" opacity="${bright > 0 ? (0.4 + bright * 0.6).toFixed(2) : '0.45'}"/>`;
    }
    case 'diode':
      return `<line x1="12" y1="40" x2="46" y2="40" stroke="${stroke}" stroke-width="2"/><polygon points="46,28 46,52 70,40" fill="none" stroke="${stroke}" stroke-width="2.2"/><line x1="70" y1="28" x2="70" y2="52" stroke="${stroke}" stroke-width="2.5"/><line x1="70" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>`;
    case 'lamp': {
      const bright = isLit ? (typeof visualOpts?.brightness === 'number' ? Math.max(0.18, Math.min(1, visualOpts.brightness)) : 1) : 0;
      return `<line x1="12" y1="40" x2="44" y2="40" stroke="${stroke}" stroke-width="2"/><circle cx="60" cy="40" r="16" fill="${bright > 0 ? `rgba(255, 196, 0, ${(0.12 + bright * 0.55).toFixed(2)})` : 'none'}" stroke="${bright > 0 ? '#F59E0B' : stroke}" stroke-width="2.2"/><line x1="49" y1="29" x2="71" y2="51" stroke="${bright > 0 ? '#F59E0B' : stroke}" stroke-width="2"/><line x1="71" y1="29" x2="49" y2="51" stroke="${bright > 0 ? '#F59E0B' : stroke}" stroke-width="2"/><line x1="76" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>`;
    }

    // DIGITAL SYMBOLS
    case 'logic_input': {
      const on = comp.logicValue ? 1 : 0;
      return `
        <rect x="30" y="22" width="46" height="36" rx="8" fill="${on ? 'rgba(34,197,94,0.25)' : 'rgba(148,163,184,0.12)'}" stroke="${on ? '#22C55E' : stroke}" stroke-width="2.2"/>
        <text x="53" y="47" text-anchor="middle" fill="${on ? '#22C55E' : stroke}" font-size="22" font-weight="900" font-family="monospace">${on}</text>
        <line x1="76" y1="40" x2="112" y2="40" stroke="${on ? '#22C55E' : stroke}" stroke-width="2.2"/>
      `;
    }
    case 'logic_probe': {
      const on = logicVal ? 1 : 0;
      const col = (typeof comp.probeColor === 'string' && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(comp.probeColor.trim())) ? comp.probeColor.trim() : '#22C55E';
      return `
        <line x1="8" y1="40" x2="40" y2="40" stroke="${on ? col : stroke}" stroke-width="2.2"/>
        ${on ? `<circle cx="62" cy="40" r="23" fill="${col}" opacity="0.22"/>` : ''}
        <circle cx="62" cy="40" r="18" fill="${on ? col : 'rgba(148,163,184,0.12)'}" stroke="${on ? '#FFFFFF' : stroke}" stroke-width="2.4"/>
        <circle cx="56" cy="34" r="4" fill="#FFFFFF" opacity="${on ? '0.45' : '0.12'}"/>
        <text x="62" y="46" text-anchor="middle" fill="${on ? '#0F172A' : stroke}" font-size="17" font-weight="900" font-family="monospace">${on}</text>
      `;
    }
    case 'gate_not':
      return `
        <line x1="8" y1="40" x2="36" y2="40" stroke="${stroke}" stroke-width="2"/>
        <polygon points="36,24 36,56 76,40" fill="none" stroke="${stroke}" stroke-width="2.2"/>
        <circle cx="81" cy="40" r="4.5" fill="none" stroke="${stroke}" stroke-width="2.2"/>
        <line x1="86" y1="40" x2="112" y2="40" stroke="${stroke}" stroke-width="2"/>
      `;
    case 'gate_and':
    case 'gate_nand':
    case 'gate_or':
    case 'gate_nor':
    case 'gate_xor':
    case 'gate_xnor': {
      const isXor = comp.kind === 'gate_xor' || comp.kind === 'gate_xnor';
      const nIn = isXor ? 2 : Math.max(2, Math.min(4, Number(comp.inputCount) || (comp.ports ? comp.ports.length - 1 : 2)));
      const ys = nIn === 2 ? [26, 54] : (nIn === 3 ? [20, 40, 60] : [16, 32, 48, 64]);
      const isAnd = comp.kind === 'gate_and' || comp.kind === 'gate_nand';
      const hasBubble = comp.kind === 'gate_nand' || comp.kind === 'gate_nor' || comp.kind === 'gate_xnor';
      const inX2 = isAnd ? 34 : (isXor ? 38 : 37);
      const inLines = ys.map((y) => `<line x1="8" y1="${y}" x2="${inX2}" y2="${y}" stroke="${stroke}" stroke-width="2"/>`).join('');
      const body = isAnd
        ? `<path d="M 34 16 L 58 16 A 24 24 0 0 1 58 64 L 34 64 Z" fill="rgba(56,189,248,0.08)" stroke="${stroke}" stroke-width="2.2"/>`
        : `${isXor ? `<path d="M 27 16 Q 37 40 27 64" fill="none" stroke="${stroke}" stroke-width="2.2"/>` : ''}<path d="M 34 16 Q 44 40 34 64 Q 64 64 82 40 Q 64 16 34 16 Z" fill="rgba(56,189,248,0.08)" stroke="${stroke}" stroke-width="2.2"/>`;
      const bubble = hasBubble ? `<circle cx="87" cy="40" r="4.5" fill="none" stroke="${stroke}" stroke-width="2.2"/><line x1="92" y1="40" x2="112" y2="40" stroke="${stroke}" stroke-width="2"/>` : `<line x1="82" y1="40" x2="112" y2="40" stroke="${stroke}" stroke-width="2"/>`;
      const lbl = comp.kind.replace('gate_', '').toUpperCase();
      return `${inLines}${body}${bubble}<text x="56" y="44" text-anchor="middle" fill="${stroke}" font-size="9.5" font-weight="800" font-family="monospace">${lbl}</text>`;
    }
    case 'ground':
      return `
        <line x1="60" y1="10" x2="60" y2="38" stroke="${stroke}" stroke-width="2.2"/>
        <line x1="38" y1="38" x2="82" y2="38" stroke="${stroke}" stroke-width="2.6"/>
        <line x1="45" y1="46" x2="75" y2="46" stroke="${stroke}" stroke-width="2.2"/>
        <line x1="53" y1="54" x2="67" y2="54" stroke="${stroke}" stroke-width="2"/>
      `;
    case 'vcc_5v':
      return `
        <line x1="60" y1="68" x2="60" y2="34" stroke="#22C55E" stroke-width="2.4"/>
        <polygon points="60,20 48,36 72,36" fill="rgba(34,197,94,0.22)" stroke="#22C55E" stroke-width="2"/>
        <text x="60" y="54" text-anchor="middle" fill="#22C55E" font-size="11" font-weight="800" font-family="monospace">+5V</text>
      `;
    case 'push_button':
      return comp.isOpen
        ? `<line x1="12" y1="44" x2="40" y2="44" stroke="${stroke}" stroke-width="2"/><circle cx="42" cy="44" r="3.5" fill="#F59E0B"/><circle cx="78" cy="44" r="3.5" fill="${stroke}"/><line x1="38" y1="30" x2="82" y2="30" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/><line x1="60" y1="19" x2="60" y2="30" stroke="#F59E0B" stroke-width="2.4"/><line x1="80" y1="44" x2="108" y2="44" stroke="${stroke}" stroke-width="2"/>`
        : `<line x1="12" y1="44" x2="40" y2="44" stroke="${stroke}" stroke-width="2"/><circle cx="42" cy="44" r="3.5" fill="#10B981"/><circle cx="78" cy="44" r="3.5" fill="#10B981"/><line x1="38" y1="42" x2="82" y2="42" stroke="#10B981" stroke-width="3" stroke-linecap="round"/><line x1="60" y1="30" x2="60" y2="42" stroke="#10B981" stroke-width="2.4"/><line x1="80" y1="44" x2="108" y2="44" stroke="${stroke}" stroke-width="2"/>`;
    case 'fuse': {
      const blown = Boolean(isLit); // reuse isLit flag to indicate blown fuse visual!
      return blown
        ? `<line x1="12" y1="40" x2="36" y2="40" stroke="#EF4444" stroke-width="2"/><rect x="36" y="28" width="48" height="24" rx="4" fill="rgba(239,68,68,0.18)" stroke="#EF4444" stroke-width="2"/><line x1="40" y1="40" x2="54" y2="34" stroke="#EF4444" stroke-width="2"/><line x1="66" y1="46" x2="80" y2="40" stroke="#EF4444" stroke-width="2"/><text x="60" y="45" text-anchor="middle" fill="#EF4444" font-size="10" font-weight="900">✕</text><line x1="84" y1="40" x2="108" y2="40" stroke="#EF4444" stroke-width="2"/>`
        : `<line x1="12" y1="40" x2="36" y2="40" stroke="${stroke}" stroke-width="2"/><rect x="36" y="28" width="48" height="24" rx="4" fill="none" stroke="${stroke}" stroke-width="2"/><path d="M 36 40 Q 48 30 60 40 T 84 40" fill="none" stroke="#F59E0B" stroke-width="2.2"/><line x1="84" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>`;
    }
    case 'zener':
      return `
        <line x1="12" y1="40" x2="46" y2="40" stroke="${stroke}" stroke-width="2"/>
        <polygon points="46,28 46,52 70,40" fill="${isLit ? 'rgba(56,189,248,0.35)' : 'none'}" stroke="#38BDF8" stroke-width="2.2"/>
        <polyline points="64,25 70,28 70,52 76,55" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round"/>
        <line x1="70" y1="40" x2="108" y2="40" stroke="${stroke}" stroke-width="2"/>
      `;
    case 'voltmeter': {
      const readout = meterText || '0.00V';
      const active = Boolean(meterText && !/^0\.00V~?$/.test(meterText));
      return `
        <line x1="10" y1="40" x2="34" y2="40" stroke="#38BDF8" stroke-width="2.2"/>
        <circle cx="60" cy="40" r="25" fill="${active ? 'rgba(56,189,248,0.22)' : 'rgba(56,189,248,0.10)'}" stroke="#38BDF8" stroke-width="${active ? '2.6' : '2'}"/>
        <circle cx="77" cy="21" r="3.6" fill="${active ? '#22C55E' : '#475569'}" stroke="#0F172A" stroke-width="1"/>
        <text x="60" y="33" text-anchor="middle" fill="#38BDF8" font-size="11" font-weight="900" font-family="monospace">V</text>
        <text x="60" y="50" text-anchor="middle" fill="${active ? '#E0F2FE' : stroke}" font-size="11.5" font-weight="900" font-family="monospace">${readout}</text>
        <line x1="85" y1="40" x2="110" y2="40" stroke="#38BDF8" stroke-width="2.2"/>
      `;
    }
    case 'ammeter': {
      const readout = meterText || '0.00mA';
      const active = Boolean(meterText && !/^0(\.00)?(mA|A|µA)~?$/.test(meterText));
      return `
        <line x1="10" y1="40" x2="34" y2="40" stroke="#22C55E" stroke-width="2.2"/>
        <circle cx="60" cy="40" r="25" fill="${active ? 'rgba(34,197,94,0.22)' : 'rgba(34,197,94,0.10)'}" stroke="#22C55E" stroke-width="${active ? '2.6' : '2'}"/>
        <circle cx="77" cy="21" r="3.6" fill="${active ? '#22C55E' : '#475569'}" stroke="#0F172A" stroke-width="1"/>
        <text x="60" y="33" text-anchor="middle" fill="#22C55E" font-size="11" font-weight="900" font-family="monospace">A</text>
        <text x="60" y="50" text-anchor="middle" fill="${active ? '#DCFCE7' : stroke}" font-size="10.8" font-weight="900" font-family="monospace">${readout}</text>
        <line x1="85" y1="40" x2="110" y2="40" stroke="#22C55E" stroke-width="2.2"/>
      `;
    }
    case 'junction':
      return `
        <circle cx="60" cy="40" r="10" fill="rgba(255,129,44,0.22)" stroke="#FF812C" stroke-width="2"/>
        <circle cx="60" cy="40" r="4.5" fill="#FF812C"/>
      `;
    case 'ohmmeter': {
      const readout = meterText || 'OL';
      const active = Boolean(meterText && meterText !== 'OL');
      return `
        <line x1="10" y1="40" x2="34" y2="40" stroke="#F59E0B" stroke-width="2.2"/>
        <circle cx="60" cy="40" r="25" fill="${active ? 'rgba(245,158,11,0.22)' : 'rgba(245,158,11,0.10)'}" stroke="#F59E0B" stroke-width="${active ? '2.6' : '2'}"/>
        <circle cx="77" cy="21" r="3.6" fill="${active ? '#22C55E' : '#475569'}" stroke="#0F172A" stroke-width="1"/>
        <text x="60" y="33" text-anchor="middle" fill="#F59E0B" font-size="11" font-weight="900" font-family="monospace">Ω</text>
        <text x="60" y="50" text-anchor="middle" fill="${active ? '#FEF3C7' : stroke}" font-size="10.5" font-weight="900" font-family="monospace">${readout}</text>
        <line x1="85" y1="40" x2="110" y2="40" stroke="#F59E0B" stroke-width="2.2"/>
      `;
    }
    case 'oscilloscope': {
      // meterText can be JSON or formatted string "AC|V|Hz|phase" or "DC|V"
      let wavePath = 'M 26 42 L 94 42';
      let label = '0.0V';
      if (typeof meterText === 'string' && meterText.startsWith('AC|')) {
        const parts = meterText.split('|');
        const vRms = Number(parts[1]) || 0;
        const hz = Number(parts[2]) || 50;
        const ph = ((Number(parts[3]) || 0) * Math.PI) / 180;
        const amp = Math.max(4, Math.min(13, vRms * 1.1));
        const cycles = Math.max(1, Math.min(3.5, hz / 35));
        const pts = [];
        for (let i = 0; i <= 28; i++) {
          const t = i / 28;
          const x = 26 + t * 68;
          const y = 42 - amp * Math.sin(2 * Math.PI * cycles * t + ph);
          pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
        }
        wavePath = pts.join(' ');
        label = `${vRms.toFixed(1)}V ${hz}Hz`;
      } else if (typeof meterText === 'string' && meterText.startsWith('DC|')) {
        const vDc = Number(meterText.split('|')[1]) || 0;
        const yOff = Math.max(28, Math.min(54, 42 - vDc * 1.2));
        wavePath = `M 26 ${yOff.toFixed(1)} L 94 ${yOff.toFixed(1)}`;
        label = `DC ${vDc.toFixed(1)}V`;
      }
      return `
        <line x1="6" y1="40" x2="22" y2="40" stroke="#10B981" stroke-width="2"/>
        <rect x="22" y="21" width="76" height="44" rx="5" fill="#0B131E" stroke="#10B981" stroke-width="2"/>
        <line x1="24" y1="42" x2="96" y2="42" stroke="rgba(16,185,129,0.22)" stroke-width="1"/>
        <line x1="60" y1="23" x2="60" y2="63" stroke="rgba(16,185,129,0.22)" stroke-width="1"/>
        <path d="${wavePath}" fill="none" stroke="#34D399" stroke-width="2" stroke-linecap="round"/>
        <text x="60" y="61" text-anchor="middle" fill="#A7F3D0" font-size="8.5" font-weight="700" font-family="monospace">${label}</text>
        <line x1="98" y1="40" x2="114" y2="40" stroke="#10B981" stroke-width="2"/>
      `;
    }
    default:
      return '';
  }
}
