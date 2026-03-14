// ===== FEDIAF 2024 NUTRITIONAL STANDARDS =====
// Source: FEDIAF Nutritional Guidelines July 2024
// Tables for complete dog food — values per 100g DM

const FEDIAF = {
  adulto: {
    prot:      [18.0, null],   // Crude protein g/100g DM
    gras:      [5.5,  null],   // Crude fat g/100g DM
    ca:        [0.5,  2.5],    // Calcium g/100g DM
    p:         [0.4,  1.6],    // Phosphorus g/100g DM
    caP_ratio: [1.0,  2.0],    // Ca:P ratio
    na:        [0.08, null],   // Sodium g/100g DM
    k:         [0.4,  null],   // Potassium g/100g DM
    mg:        [0.04, null],   // Magnesium g/100g DM
    fe:        [80,   null],   // Iron mg/kg DM
    cu:        [7.3,  null],   // Copper mg/kg DM
    mn:        [5.0,  null],   // Manganese mg/kg DM
    zn:        [80,   null],   // Zinc mg/kg DM
    se:        [0.11, null],   // Selenium mg/kg DM
  },
  cucciolo: {
    prot:      [22.0, null],
    gras:      [8.5,  null],
    ca:        [0.8,  2.5],
    p:         [0.6,  1.6],
    caP_ratio: [1.0,  1.8],
    na:        [0.3,  null],
    k:         [0.4,  null],
    mg:        [0.04, null],
    fe:        [80,   null],
    cu:        [7.3,  null],
    mn:        [5.0,  null],
    zn:        [100,  null],
    se:        [0.11, null],
  },
  anziano: {
    prot:      [18.0, null],
    gras:      [5.5,  null],
    ca:        [0.5,  2.5],
    p:         [0.3,  1.2],   // ridotto per supporto renale
    caP_ratio: [1.0,  2.0],
    na:        [0.08, null],
    k:         [0.4,  null],
    mg:        [0.04, null],
    fe:        [80,   null],
    cu:        [7.3,  null],
    mn:        [5.0,  null],
    zn:        [80,   null],
    se:        [0.11, null],
  }
};

// Per 1000 kcal ME (fresh food basis)
const FEDIAF_KCAL = {
  adulto: {
    prot: [45, null],    // g/1000kcal
    gras: [14, null],
    ca:   [1.25, 6.25],  // g/1000kcal
    p:    [1.0,  4.0],
    na:   [0.2,  null],
    fe:   [20,   null],  // mg/1000kcal
    cu:   [1.83, null],
    zn:   [20,   null],
  },
  cucciolo: {
    prot: [56, null],
    gras: [21, null],
    ca:   [3.0, 9.4],
    p:    [2.5, 6.25],
    na:   [0.75, null],
    fe:   [20,   null],
    cu:   [1.83, null],
    zn:   [25,   null],
  }
};

const FEDIAF_LABELS = {
  prot: 'Proteine grezze',  gras: 'Grassi grezzi',
  ca: 'Calcio (Ca)',        p: 'Fosforo (P)',
  na: 'Sodio (Na)',         k: 'Potassio (K)',
  mg: 'Magnesio (Mg)',      fe: 'Ferro (Fe)',
  cu: 'Rame (Cu)',          mn: 'Manganese (Mn)',
  zn: 'Zinco (Zn)',         se: 'Selenio (Se)',
  caP_ratio: 'Rapporto Ca:P'
};

const FEDIAF_UNITS = {
  prot:'g/100g DM', gras:'g/100g DM', ca:'g/100g DM', p:'g/100g DM',
  na:'g/100g DM', k:'g/100g DM', mg:'g/100g DM',
  fe:'mg/kg DM', cu:'mg/kg DM', mn:'mg/kg DM', zn:'mg/kg DM', se:'mg/kg DM',
  caP_ratio:':1'
};

// ===== CALC ENGINE =====

function getFisioFactor(fisio) {
  const m = {
    adulto: 1.0, adulto_cast: 0.9,
    cucciolo: 1.2, cucciolo_young: 1.5,
    gestante: 1.3, allattante: 2.5, anziano: 0.8
  };
  return m[fisio] || 1.0;
}

function getFEDIAFStage(fisio) {
  if (fisio === 'cucciolo' || fisio === 'cucciolo_young') return 'cucciolo';
  if (fisio === 'anziano') return 'anziano';
  return 'adulto';
}

function calcRER(kg) {
  return Math.round(70 * Math.pow(kg, 0.75));
}

function calcMER(kg, fa, fisio) {
  return Math.round(calcRER(kg) * parseFloat(fa) * getFisioFactor(fisio));
}

function r1(v) { return Math.round(v * 10) / 10; }
function r2(v) { return Math.round(v * 100) / 100; }
function r3(v) { return Math.round(v * 1000) / 1000; }

function calcNutrients(ingredients) {
  let prot=0, gras=0, carb=0, kcal=0;
  let ca=0, p=0, na=0, fe=0, cu=0, mn=0, zn=0;
  let totG=0, totDM=0;

  ingredients.forEach(it => {
    const ing = DB.ingredienti.find(i => i.id === it.id);
    if (!ing || !it.g) return;
    const f = it.g / 100;
    const dmFrac = (100 - (ing.umid || 70)) / 100;

    prot += ing.prot * f;
    gras += ing.gras * f;
    carb += ing.carb * f;
    kcal += ing.kcal * f;
    ca   += (ing.ca  || 0) * f / 1000; // mg→g
    p    += (ing.p   || 0) * f / 1000;
    na   += (ing.na  || 0) * f / 1000;
    fe   += (ing.fe  || 0) * f;  // stay as mg
    cu   += (ing.cu  || 0) * f;
    mn   += (ing.mn  || 0) * f;
    zn   += (ing.zn  || 0) * f;
    totG += it.g;
    totDM += it.g * dmFrac;
  });

  // Avoid division by zero
  const dm = totDM > 0 ? totDM : 1;
  const kcalSafe = kcal > 0 ? kcal : 1;

  // DM basis: g/100g DM
  const toDM = v => (v / dm) * 100;
  // mg/kg DM (input is mg total, dm is in grams)
  const toDMmg = v => (v / dm) * 1000 * 100;
  // per 1000 kcal
  const per1k = v => (v / kcalSafe) * 1000;

  const caP = p > 0 ? ca / p : 0;

  return {
    // as-fed
    prot_af: r1(prot), gras_af: r1(gras), carb_af: r1(carb),
    kcal: Math.round(kcal), totG: Math.round(totG), totDM: r1(totDM),
    // DM basis
    prot_dm: r2(toDM(prot)), gras_dm: r2(toDM(gras)),
    ca_dm:   r3(toDM(ca)),   p_dm:    r3(toDM(p)),
    na_dm:   r3(toDM(na)),
    fe_dm:   r1(toDMmg(fe)), cu_dm: r2(toDMmg(cu)),
    mn_dm:   r2(toDMmg(mn)), zn_dm: r1(toDMmg(zn)),
    caP_ratio: r2(caP),
    // per 1000 kcal
    prot_k: r1(per1k(prot)), gras_k: r1(per1k(gras)),
    ca_k:   r3(per1k(ca)),   p_k:    r3(per1k(p)),
    na_k:   r3(per1k(na)),
    fe_k:   r1(per1k(fe)),   cu_k:   r2(per1k(cu)),
    zn_k:   r1(per1k(zn)),
    // raw
    ca_raw: ca, p_raw: p, fe_raw: fe, cu_raw: cu,
  };
}

function verificaFEDIAF(n, fisio) {
  const stage = getFEDIAFStage(fisio);
  const std = FEDIAF[stage];
  const alerts = [];

  const checks = [
    { key: 'prot',      val: n.prot_dm,    unit: 'g/100g DM' },
    { key: 'gras',      val: n.gras_dm,    unit: 'g/100g DM' },
    { key: 'ca',        val: n.ca_dm,      unit: 'g/100g DM' },
    { key: 'p',         val: n.p_dm,       unit: 'g/100g DM' },
    { key: 'na',        val: n.na_dm,      unit: 'g/100g DM' },
    { key: 'fe',        val: n.fe_dm,      unit: 'mg/kg DM' },
    { key: 'cu',        val: n.cu_dm,      unit: 'mg/kg DM' },
    { key: 'mn',        val: n.mn_dm,      unit: 'mg/kg DM' },
    { key: 'zn',        val: n.zn_dm,      unit: 'mg/kg DM' },
    { key: 'caP_ratio', val: n.caP_ratio,  unit: ':1' },
  ];

  checks.forEach(c => {
    const s = c.key === 'caP_ratio' ? std.caP_ratio : std[c.key];
    if (!s) return;
    const [min, max] = s;
    const under = min !== null && c.val < min;
    const over  = max !== null && c.val > max;
    if (under || over) {
      alerts.push({
        label: FEDIAF_LABELS[c.key],
        val: c.val, min, max,
        unit: c.unit,
        type: under ? 'under' : 'over'
      });
    }
  });

  const score = alerts.length === 0 ? 'ok'
               : alerts.length <= 2 ? 'warn' : 'err';
  return { alerts, score, stage };
}

function fediafScoreBadge(score) {
  if (score === 'ok')   return '<span class="badge badge-green">✓ Conforme FEDIAF</span>';
  if (score === 'warn') return '<span class="badge badge-amber">⚠ Da verificare</span>';
  return '<span class="badge badge-red">✗ Non conforme</span>';
}

function getTaglia(kg) {
  if (kg < 5)  return { label: 'Toy',     badge: 'badge-purple' };
  if (kg < 10) return { label: 'Piccola', badge: 'badge-blue' };
  if (kg < 25) return { label: 'Media',   badge: 'badge-blue' };
  if (kg < 40) return { label: 'Grande',  badge: 'badge-amber' };
  return            { label: 'Gigante',   badge: 'badge-amber' };
}

function formatDate(d) {
  return new Date(d).toLocaleDateString('it-IT', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}
