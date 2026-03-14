// ===== APP STATE =====
const App = {
  view: 'dashboard',
  pazienteId: null,
  pazienteTab: 'scheda',
  pianoIngs: [],   // [{id, g}]
  deferredInstall: null,
};

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  renderSidebarClients();
  showView('dashboard');
  setupInstallPrompt();
});

// ===== PWA INSTALL =====
function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    App.deferredInstall = e;
    document.getElementById('install-banner').style.display = 'flex';
  });
}
function installApp() {
  if (!App.deferredInstall) return;
  App.deferredInstall.prompt();
  App.deferredInstall.userChoice.then(() => {
    document.getElementById('install-banner').style.display = 'none';
    App.deferredInstall = null;
  });
}

// ===== NAVIGATION =====
function showView(v, pazId) {
  App.view = v;
  // Nav highlight
  document.querySelectorAll('.nav-item, .bnav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.view === v);
  });
  // Topbar
  const titles = {
    dashboard:   ['Dashboard', 'Panoramica pazienti'],
    clienti:     ['Clienti', DB.clienti.length + ' pazienti registrati'],
    ingredienti: ['Ingredienti', DB.ingredienti.length + ' nel database'],
    fediaf:      ['Standard FEDIAF 2024', 'Tabelle di riferimento nutrizionale'],
    paziente:    ['—', '—'],
  };
  const [t, s] = titles[v] || ['', ''];
  document.getElementById('topbar-title').textContent = t;
  document.getElementById('topbar-sub').textContent = s;

  const content = document.getElementById('content');
  if (v === 'dashboard')   renderDashboard(content);
  else if (v === 'clienti')     renderClienti(content);
  else if (v === 'paziente')    { App.pazienteId = pazId; renderPaziente(content, pazId); }
  else if (v === 'ingredienti') renderIngredienti(content);
  else if (v === 'fediaf')      renderFEDIAFView(content);

  closeSidebar();
}

// ===== SIDEBAR MOBILE =====
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
  document.getElementById('overlay').classList.toggle('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('show');
}

function renderSidebarClients() {
  const el = document.getElementById('sidebar-clients');
  const colors = ['ca-blue','ca-green','ca-amber','ca-purple'];
  el.innerHTML = DB.clienti.slice(0, 8).map((c, i) => `
    <div class="sc-item ${App.pazienteId === c.id ? 'active' : ''}" onclick="showView('paziente',${c.id})">
      <div class="sc-avatar ${c.avatar || colors[i%4]}">${c.cane[0]}${(c.prop.split(' ')[1]||'')[0]||''}</div>
      <div>
        <div class="sc-name">${c.cane}</div>
        <div class="sc-sub">${c.prop}</div>
      </div>
    </div>`).join('');
}

// ===== DASHBOARD =====
function renderDashboard(el) {
  let okCount = 0, warnCount = 0;
  const recentPlans = [...DB.piani]
    .sort((a,b) => new Date(b.data) - new Date(a.data))
    .slice(0, 6)
    .map(p => {
      const c = DB.clienti.find(cl => cl.id === p.caneid);
      if (!c) return '';
      const n = calcNutrients(p.ingredienti);
      const ver = verificaFEDIAF(n, c.fisio);
      const mer = calcMER(c.peso, c.attivita, c.fisio);
      const diff = Math.round((n.kcal - mer) / mer * 100);
      if (ver.score === 'ok') okCount++; else warnCount++;
      return `
        <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:0.5px solid var(--border);cursor:pointer"
             onclick="showView('paziente',${c.id})">
          <div class="sc-avatar ${c.avatar}" style="width:32px;height:32px;font-size:11px">
            ${c.cane[0]}${(c.prop.split(' ')[1]||'')[0]||''}
          </div>
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:500">${c.cane}</div>
            <div style="font-size:10px;color:var(--text2)">${formatDate(p.data)} · ${n.kcal} kcal · ${diff>0?'+':''}${diff}% MER</div>
          </div>
          ${fediafScoreBadge(ver.score)}
        </div>`;
    }).join('');

  el.innerHTML = `
    <div class="grid4 grid2-mobile" style="margin-bottom:18px">
      <div class="metric"><div class="metric-label">Clienti</div><div class="metric-value">${DB.clienti.length}</div></div>
      <div class="metric"><div class="metric-label">Piani totali</div><div class="metric-value">${DB.piani.length}</div></div>
      <div class="metric"><div class="metric-label">Conformi FEDIAF</div><div class="metric-value" style="color:var(--green)">${okCount}</div></div>
      <div class="metric"><div class="metric-label">Da rivedere</div><div class="metric-value" style="color:var(--amber)">${warnCount}</div></div>
    </div>
    <div class="grid2">
      <div class="card">
        <div class="card-title">Ultimi piani — conformità FEDIAF</div>
        ${recentPlans.join('') || '<div class="empty-state"><div class="empty-icon">📋</div><div class="empty-title">Nessun piano</div><div class="empty-sub">Crea il primo piano dietetico</div></div>'}
        ${DB.piani.length > 0 ? `<button class="btn btn-full btn-sm" style="margin-top:12px" onclick="showView('clienti')">Vedi tutti i pazienti →</button>` : ''}
      </div>
      <div class="card">
        <div class="card-title">Azioni rapide</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          <button class="btn btn-primary btn-full" onclick="prepPiano(null);openModal('modal-piano')">+ Nuovo piano dietetico</button>
          <button class="btn btn-full" onclick="openModal('modal-cliente')">+ Nuovo paziente</button>
          <button class="btn btn-full" onclick="showView('fediaf')">📋 Consulta standard FEDIAF 2024</button>
          <button class="btn btn-full" onclick="esportaDati()">💾 Esporta dati (JSON)</button>
        </div>
        <div class="divider"></div>
        <div class="card-title">Distribuzione per taglia</div>
        ${renderSizeChart()}
      </div>
    </div>`;
}

function renderSizeChart() {
  const taglie = { Toy:0, Piccola:0, Media:0, Grande:0, Gigante:0 };
  DB.clienti.forEach(c => { taglie[getTaglia(c.peso).label]++; });
  const max = Math.max(...Object.values(taglie), 1);
  const colors = { Toy:'#9b7ef0', Piccola:'#5b9cf6', Media:'#EF9F27', Grande:'#5b9cf6', Gigante:'#f0a840' };
  return Object.entries(taglie).map(([k,v]) => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
      <div style="width:56px;font-size:11px;color:var(--text2)">${k}</div>
      <div style="flex:1;height:18px;background:var(--surface2);border-radius:4px;overflow:hidden">
        <div style="height:100%;width:${v/max*100}%;background:${colors[k]};border-radius:4px;transition:width 0.5s"></div>
      </div>
      <div style="width:16px;font-size:11px;font-weight:500;text-align:right">${v}</div>
    </div>`).join('');
}

// ===== CLIENTI =====
function renderClienti(el) {
  document.getElementById('topbar-sub').textContent = DB.clienti.length + ' pazienti registrati';
  el.innerHTML = `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="padding:14px 16px;border-bottom:0.5px solid var(--border);display:flex;align-items:center;justify-content:space-between">
        <div class="section-title">Tutti i pazienti</div>
        <button class="btn btn-primary btn-sm" onclick="openModal('modal-cliente')">+ Nuovo</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Paziente</th><th>Peso / Taglia</th><th>BCS</th><th>MER</th><th>FEDIAF</th><th></th></tr></thead>
          <tbody>
            ${DB.clienti.map(c => {
              const t = getTaglia(c.peso);
              const mer = calcMER(c.peso, c.attivita, c.fisio);
              const piani = DB.getPianiByCliente(c.id);
              let scoreBadge = '<span class="badge badge-gray">Nessun piano</span>';
              if (piani.length) {
                const n = calcNutrients(piani[0].ingredienti);
                const { score } = verificaFEDIAF(n, c.fisio);
                scoreBadge = fediafScoreBadge(score);
              }
              return `<tr onclick="showView('paziente',${c.id})">
                <td>
                  <div style="display:flex;align-items:center;gap:8px">
                    <div class="sc-avatar ${c.avatar}" style="width:32px;height:32px;font-size:11px">
                      ${c.cane[0]}${(c.prop.split(' ')[1]||'')[0]||''}
                    </div>
                    <div>
                      <div style="font-weight:500">${c.cane}</div>
                      <div class="text-xs text-muted">${c.prop} · ${c.razza}</div>
                    </div>
                  </div>
                </td>
                <td>${c.peso} kg <span class="badge ${t.badge}">${t.label}</span></td>
                <td><span class="badge ${c.bcs===5?'badge-green':c.bcs<=6?'badge-amber':'badge-red'}">BCS ${c.bcs}/9</span></td>
                <td style="font-weight:500">${mer} <span class="text-xs text-muted">kcal/die</span></td>
                <td>${scoreBadge}</td>
                <td><button class="btn btn-sm" onclick="event.stopPropagation();prepPiano(${c.id});openModal('modal-piano')">+ Piano</button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ===== PAZIENTE =====
function renderPaziente(el, id) {
  const c = DB.clienti.find(cl => cl.id === id);
  if (!c) { showView('clienti'); return; }
  document.getElementById('topbar-title').textContent = c.cane;
  document.getElementById('topbar-sub').textContent = c.prop + ' · ' + c.razza;

  const rer = calcRER(c.peso);
  const mer = calcMER(c.peso, c.attivita, c.fisio);
  const t = getTaglia(c.peso);
  const piani = DB.getPianiByCliente(id);
  const stage = getFEDIAFStage(c.fisio);

  let tabContent = '';
  if (App.pazienteTab === 'scheda') {
    tabContent = `
      <div class="grid2">
        <div class="card">
          <div class="card-title">Dati clinici</div>
          <div class="grid2" style="margin-bottom:12px">
            <div><div class="text-xs text-muted">Sesso</div><div class="text-sm mt-4">${c.sesso}</div></div>
            <div><div class="text-xs text-muted">Età</div><div class="text-sm mt-4">${c.eta}</div></div>
            <div><div class="text-xs text-muted">Peso</div><div style="font-size:16px;font-weight:600;margin-top:4px">${c.peso} kg</div></div>
            <div><div class="text-xs text-muted">Taglia</div><div class="mt-4"><span class="badge ${t.badge}">${t.label}</span></div></div>
          </div>
          <div class="mb-12">
            <div class="text-xs text-muted mb-4">BCS (Body Condition Score)</div>
            <div class="bcs-grid">
              ${Array.from({length:9},(_,i)=>`
                <div class="bcs-box" style="background:${i+1===c.bcs?'var(--text)':'var(--surface2)'};color:${i+1===c.bcs?'var(--surface)':'var(--text2)'}">
                  ${i+1}
                </div>`).join('')}
            </div>
          </div>
          ${c.note ? `<div class="text-xs text-muted mb-4">Note</div><div style="font-size:12px;padding:8px 10px;background:var(--surface2);border-radius:var(--radius);line-height:1.5">${c.note}</div>` : ''}
        </div>
        <div class="card">
          <div class="card-title">Fabbisogno energetico</div>
          <div class="rer-box">
            RER = 70 × ${c.peso}^0.75 = <strong>${rer} kcal/die</strong><br>
            MER = ${rer} × FA(${c.attivita}) × FC(${getFisioFactor(c.fisio)}) = <strong>${mer} kcal/die</strong>
          </div>
          <div class="grid2">
            <div class="metric"><div class="metric-label">RER</div><div class="metric-value">${rer}<span class="metric-unit">kcal</span></div><div class="metric-sub">A riposo</div></div>
            <div class="metric"><div class="metric-label">MER</div><div class="metric-value">${mer}<span class="metric-unit">kcal</span></div><div class="metric-sub">Giornaliero</div></div>
          </div>
          <div style="margin-top:12px;padding:10px;background:var(--surface2);border-radius:var(--radius)">
            <div class="text-xs fw-600 mb-4">Standard FEDIAF 2024 applicato</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="badge ${stage==='cucciolo'?'badge-purple':stage==='anziano'?'badge-amber':'badge-blue'}">
                ${stage==='cucciolo'?'Cucciolo':stage==='anziano'?'Anziano':'Adulto'}
              </span>
              <span class="badge badge-gray">Prot. min: ${FEDIAF[stage].prot[0]}g/100g DM</span>
              <span class="badge badge-gray">Ca:P = ${FEDIAF[stage].caP_ratio[0]}–${FEDIAF[stage].caP_ratio[1]}:1</span>
            </div>
          </div>
        </div>
      </div>`;
  } else {
    if (!piani.length) {
      tabContent = `<div class="empty-state">
        <div class="empty-icon">📋</div>
        <div class="empty-title">Nessun piano dietetico</div>
        <div class="empty-sub">Crea il primo piano per ${c.cane}</div>
        <button class="btn btn-primary" style="margin-top:16px" onclick="prepPiano(${id});openModal('modal-piano')">
          + Crea piano
        </button>
      </div>`;
    } else {
      tabContent = piani.map(p => renderPianoCard(p, c, mer)).join('');
    }
  }

  el.innerHTML = `
    <div class="dog-profile">
      <div class="dog-avatar">🐕</div>
      <div style="flex:1;min-width:0">
        <div class="dog-name">${c.cane}</div>
        <div class="dog-meta">${c.razza} · ${c.eta} · ${c.peso} kg · ${c.sesso}</div>
        <div class="dog-tags">
          <span class="badge ${t.badge}">${t.label}</span>
          <span class="badge ${c.bcs===5?'badge-green':c.bcs<=6?'badge-amber':'badge-red'}">BCS ${c.bcs}/9</span>
          <span class="badge badge-blue">MER ${mer} kcal/die</span>
        </div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="prepPiano(${id});openModal('modal-piano')">+ Piano</button>
    </div>
    <div class="tabs">
      <div class="tab ${App.pazienteTab==='scheda'?'active':''}" onclick="App.pazienteTab='scheda';renderPaziente(document.getElementById('content'),${id})">Scheda</div>
      <div class="tab ${App.pazienteTab==='piani'?'active':''}" onclick="App.pazienteTab='piani';renderPaziente(document.getElementById('content'),${id})">Piani (${piani.length})</div>
    </div>
    ${tabContent}`;

  renderSidebarClients();
}

function renderPianoCard(p, c, mer) {
  const n = calcNutrients(p.ingredienti);
  const ver = verificaFEDIAF(n, c.fisio);
  const diff = Math.round((n.kcal - mer) / mer * 100);
  const scoreClass = `score-${ver.score}`;
  const scoreTxt = ver.score==='ok'?'✓':ver.score==='warn'?'⚠':'✗';
  const bodyId = `plan-body-${p.id}`;

  return `
    <div class="plan-card">
      <div class="plan-header" onclick="togglePlanBody('${bodyId}')">
        <div class="plan-header-left">
          <div class="plan-title">Piano del ${formatDate(p.data)}</div>
          <div class="plan-sub">${p.note||''} · ${n.totG}g · ${n.kcal} kcal · ${diff>0?'+':''}${diff}% MER</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px">
          <div class="score-circle ${scoreClass}">${scoreTxt}</div>
          <span style="color:var(--text3);font-size:12px">▼</span>
        </div>
      </div>
      <div id="${bodyId}" class="plan-body" style="display:none">
        <div class="grid4 grid2-mobile" style="margin-bottom:14px">
          <div class="metric"><div class="metric-label">Totale</div><div class="metric-value">${n.totG}<span class="metric-unit">g</span></div></div>
          <div class="metric"><div class="metric-label">Energia</div><div class="metric-value">${n.kcal}<span class="metric-unit">kcal</span></div><div class="metric-sub">${diff>0?'+':''}${diff}% MER</div></div>
          <div class="metric"><div class="metric-label">Ca:P</div><div class="metric-value" style="color:${n.caP_ratio>=1&&n.caP_ratio<=2?'var(--green)':'var(--red)'}">${n.caP_ratio}<span class="metric-unit">:1</span></div></div>
          <div class="metric"><div class="metric-label">DM</div><div class="metric-value">${n.totDM}<span class="metric-unit">g</span></div></div>
        </div>

        ${ver.alerts.length === 0
          ? `<div class="alert alert-ok">✓ Piano conforme agli standard FEDIAF 2024 — ${ver.stage}</div>`
          : ver.alerts.map(a => `
              <div class="alert alert-${a.type==='under'?'warn':'err'}">
                <span>${a.type==='under'?'▼':'▲'}</span>
                <div><strong>${a.label}</strong>: ${a.val} ${a.unit} —
                  ${a.type==='under'?`sotto il minimo FEDIAF (${a.min})`:` sopra il massimo FEDIAF (${a.max})`}
                </div>
              </div>`).join('')}

        <div class="section-header" style="margin-top:14px;margin-bottom:6px">
          <div class="text-sm fw-600">Ingredienti</div>
        </div>
        ${p.ingredienti.map(it => {
          const ing = DB.ingredienti.find(i => i.id === it.id);
          if (!ing) return '';
          return `<div class="ing-row">
            <div class="ing-name">${ing.nome}</div>
            <div class="ing-cat">${ing.cat}</div>
            <div style="font-size:13px;font-weight:500;text-align:right">${it.g}g</div>
            <div class="ing-kcal">${Math.round(ing.kcal*it.g/100)} kcal</div>
          </div>`;
        }).join('')}

        <div class="divider"></div>
        <div class="section-header" style="margin-bottom:6px">
          <div class="text-sm fw-600">Profilo nutrizionale vs FEDIAF</div>
          <div style="display:flex;gap:8px">
            <div class="legend-row"><div class="legend-dot" style="background:var(--green)"></div>MIN</div>
            <div class="legend-row"><div class="legend-dot" style="background:var(--red)"></div>MAX</div>
          </div>
        </div>
        ${renderNutBars(n, c)}

        <div style="display:flex;justify-content:flex-end;margin-top:14px">
          <button class="btn btn-danger btn-sm" onclick="deletePiano(${p.id},${c.id})">Elimina piano</button>
        </div>
      </div>
    </div>`;
}

function togglePlanBody(id) {
  const el = document.getElementById(id);
  if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

function renderNutBars(n, c) {
  const stage = getFEDIAFStage(c.fisio);
  const std = FEDIAF[stage];
  const bars = [
    { label:'Proteine',   val:n.prot_dm,   min:std.prot[0],      max:null,          range:60,  unit:'g/100g DM', color:'#5b9cf6' },
    { label:'Grassi',     val:n.gras_dm,   min:std.gras[0],      max:null,          range:40,  unit:'g/100g DM', color:'#EF9F27' },
    { label:'Calcio',     val:n.ca_dm,     min:std.ca[0],        max:std.ca[1],     range:4,   unit:'g/100g DM', color:'#2d7a3a' },
    { label:'Fosforo',    val:n.p_dm,      min:std.p[0],         max:std.p[1],      range:3,   unit:'g/100g DM', color:'#9b7ef0' },
    { label:'Sodio',      val:n.na_dm,     min:std.na[0],        max:null,          range:0.6, unit:'g/100g DM', color:'#e08a40' },
    { label:'Ferro',      val:n.fe_dm,     min:std.fe[0],        max:null,          range:300, unit:'mg/kg DM',  color:'#534AB7' },
    { label:'Rame',       val:n.cu_dm,     min:std.cu[0],        max:null,          range:50,  unit:'mg/kg DM',  color:'#D4537E' },
    { label:'Zinco',      val:n.zn_dm,     min:std.zn[0],        max:null,          range:300, unit:'mg/kg DM',  color:'#8a5500' },
    { label:'Ca:P ratio', val:n.caP_ratio, min:std.caP_ratio[0], max:std.caP_ratio[1],range:3, unit:':1',        color:'#1D9E75' },
  ];

  return bars.map(b => {
    const pct = Math.min(b.val / b.range * 100, 100);
    const minPct = b.min !== null ? Math.min(b.min / b.range * 100, 100) : null;
    const maxPct = b.max !== null ? Math.min(b.max / b.range * 100, 100) : null;
    const ok = (b.min === null || b.val >= b.min) && (b.max === null || b.val <= b.max);
    return `<div class="nut-row">
      <div class="nut-label">${b.label}</div>
      <div class="nut-bar-wrap">
        <div class="nut-bar-fill" style="width:${pct}%;background:${ok?b.color:'var(--red)'}"></div>
        ${minPct !== null ? `<div class="nut-min-line" style="left:${minPct}%"></div>` : ''}
        ${maxPct !== null ? `<div class="nut-max-line" style="left:${maxPct}%"></div>` : ''}
      </div>
      <div class="nut-val">${b.val}<span style="font-size:9px;color:var(--text3);margin-left:2px">${b.unit}</span></div>
      <div class="nut-status">${ok?'<span style="color:var(--green)">✓</span>':'<span style="color:var(--red)">✗</span>'}</div>
    </div>`;
  }).join('');
}

// ===== INGREDIENTI =====
function renderIngredienti(el) {
  document.getElementById('topbar-sub').textContent = DB.ingredienti.length + ' nel database';
  el.innerHTML = `
    <div class="card" style="padding:0;overflow:hidden">
      <div style="padding:14px 16px;border-bottom:0.5px solid var(--border);display:flex;align-items:center;justify-content:space-between">
        <div class="section-title">Database ingredienti</div>
        <button class="btn btn-primary btn-sm" onclick="openModal('modal-ingrediente')">+ Aggiungi</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr><th>Ingrediente</th><th>Cat.</th><th>Prot</th><th>Grassi</th><th>Carb</th><th>Kcal</th><th>Umid%</th><th>Ca mg</th><th>P mg</th><th>Na mg</th><th>Fe mg</th><th>Cu mg</th><th>Zn mg</th></tr>
          </thead>
          <tbody>
            ${DB.ingredienti.map(i => `
              <tr>
                <td><div style="font-weight:500">${i.nome}</div></td>
                <td><span class="badge badge-blue" style="font-size:9px">${i.cat}</span></td>
                <td>${i.prot}</td><td>${i.gras}</td><td>${i.carb}</td><td>${i.kcal}</td>
                <td>${i.umid||70}</td><td>${i.ca||0}</td><td>${i.p||0}</td><td>${i.na||0}</td>
                <td>${i.fe||0}</td><td>${i.cu||0}</td><td>${i.zn||0}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ===== FEDIAF VIEW =====
function renderFEDIAFView(el) {
  const keys = ['prot','gras','ca','p','caP_ratio','na','k','mg','fe','cu','mn','zn','se'];
  el.innerHTML = `
    <div class="alert alert-info mb-12">
      Valori ufficiali <strong>FEDIAF Nutritional Guidelines luglio 2024</strong>.
      Per diete casalinghe fresche il software converte automaticamente base DM usando l'umidità di ogni alimento.
    </div>
    <div class="card">
      <div class="card-title">Standard cane adulto in manutenzione — per 100g DM</div>
      <div class="table-wrap">
        <table class="fediaf-table">
          <thead><tr><th>Nutriente</th><th>Unità</th><th>Adulto MIN</th><th>MAX</th><th>Cucciolo MIN</th><th>Anziano MIN</th></tr></thead>
          <tbody>
            ${keys.map(k => {
              const a = FEDIAF.adulto[k];
              const p = FEDIAF.cucciolo[k];
              const z = FEDIAF.anziano[k];
              if (!a) return '';
              return `<tr>
                <td style="font-weight:500">${FEDIAF_LABELS[k]}</td>
                <td class="text-muted">${FEDIAF_UNITS[k]}</td>
                <td class="min">${a[0]}</td>
                <td class="max">${a[1]||'—'}</td>
                <td class="min">${p?p[0]:'—'}</td>
                <td class="min">${z?z[0]:'—'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <div class="card-title">Per 1000 kcal ME — modalità preferita per dieta fresca</div>
      <div class="table-wrap">
        <table class="fediaf-table">
          <thead><tr><th>Nutriente</th><th>Unità</th><th>Adulto MIN</th><th>MAX</th><th>Cucciolo MIN</th></tr></thead>
          <tbody>
            ${Object.entries(FEDIAF_KCAL.adulto).map(([k,a]) => {
              const labels = {prot:'Proteine g',gras:'Grassi g',ca:'Calcio g',p:'Fosforo g',na:'Sodio g',fe:'Ferro mg',cu:'Rame mg',zn:'Zinco mg'};
              const units = {prot:'g/1000kcal',gras:'g/1000kcal',ca:'g/1000kcal',p:'g/1000kcal',na:'g/1000kcal',fe:'mg/1000kcal',cu:'mg/1000kcal',zn:'mg/1000kcal'};
              const cucc = FEDIAF_KCAL.cucciolo[k];
              return `<tr>
                <td style="font-weight:500">${labels[k]||k}</td>
                <td class="text-muted">${units[k]||''}</td>
                <td class="min">${a[0]}</td>
                <td class="max">${a[1]||'—'}</td>
                <td class="min">${cucc?cucc[0]:'—'}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>`;
}

// ===== MODALS =====
let modalStack = [];

function openModal(id) {
  const mod = document.getElementById(id);
  if (!mod) return;
  document.getElementById('modal-backdrop').classList.add('show');
  mod.classList.add('show');
  modalStack.push(id);
  // Populate selects where needed
  if (id === 'modal-piano') populatePianoModal();
}

function closeModal(id) {
  const mod = document.getElementById(id);
  if (mod) mod.classList.remove('show');
  modalStack = modalStack.filter(m => m !== id);
  if (modalStack.length === 0) {
    document.getElementById('modal-backdrop').classList.remove('show');
  }
}

function closeTopModal() {
  if (modalStack.length > 0) closeModal(modalStack[modalStack.length - 1]);
}

// Build modals HTML once
document.addEventListener('DOMContentLoaded', buildModals);

function buildModals() {
  document.getElementById('modals-container').innerHTML = `

  <!-- MODAL NUOVO CLIENTE -->
  <div class="modal-wrap" id="modal-cliente">
    <div class="modal">
      <div class="modal-header">
        <div class="modal-title">Nuovo paziente</div>
        <button class="modal-close" onclick="closeModal('modal-cliente')">✕</button>
      </div>
      <div class="modal-body">
        <div class="grid2">
          <div class="form-row"><label class="form-label">Proprietario</label><input class="form-input" id="f-prop" placeholder="Mario Rossi"></div>
          <div class="form-row"><label class="form-label">Nome cane</label><input class="form-input" id="f-cane" placeholder="Rex"></div>
        </div>
        <div class="grid2">
          <div class="form-row"><label class="form-label">Razza</label><input class="form-input" id="f-razza" placeholder="Labrador"></div>
          <div class="form-row"><label class="form-label">Sesso</label>
            <select class="form-select" id="f-sesso">
              <option>Maschio intero</option><option>Femmina intera</option>
              <option>Maschio castrato</option><option>Femmina sterilizzata</option>
            </select>
          </div>
        </div>
        <div class="grid2">
          <div class="form-row"><label class="form-label">Peso (kg)</label><input class="form-input" id="f-peso" type="number" step="0.1" placeholder="25"></div>
          <div class="form-row"><label class="form-label">Età</label><input class="form-input" id="f-eta" placeholder="3 anni"></div>
        </div>
        <div class="grid2">
          <div class="form-row"><label class="form-label">BCS (1–9)</label>
            <select class="form-select" id="f-bcs">
              <option value="3">3 – Magro</option><option value="4">4 – Sotto ideale</option>
              <option value="5" selected>5 – Ideale</option><option value="6">6 – Sopra ideale</option>
              <option value="7">7 – Sovrappeso</option><option value="8">8 – Obeso</option>
            </select>
          </div>
          <div class="form-row"><label class="form-label">Attività</label>
            <select class="form-select" id="f-attivita">
              <option value="1.2">Sedentario (1.2)</option><option value="1.4" selected>Normale (1.4)</option>
              <option value="1.6">Attivo (1.6)</option><option value="1.8">Molto attivo (1.8)</option>
              <option value="2.0">Da lavoro (2.0)</option>
            </select>
          </div>
        </div>
        <div class="form-row"><label class="form-label">Fase vitale</label>
          <select class="form-select" id="f-fisio">
            <option value="adulto">Adulto normale (FC 1.0)</option>
            <option value="adulto_cast">Adulto castrato/sterilizzato (FC 0.9)</option>
            <option value="cucciolo">Cucciolo 4–12 mesi (FC 1.2)</option>
            <option value="cucciolo_young">Cucciolo &lt; 4 mesi (FC 1.5)</option>
            <option value="gestante">Femmina gestante (FC 1.3)</option>
            <option value="allattante">Femmina allattante (FC 2.5)</option>
            <option value="anziano">Anziano (FC 0.8)</option>
          </select>
        </div>
        <div class="form-row"><label class="form-label">Note / Patologie</label>
          <textarea class="form-input" id="f-note" placeholder="Allergie, patologie, controindicazioni..."></textarea>
        </div>
        <div class="modal-footer">
          <button class="btn" onclick="closeModal('modal-cliente')">Annulla</button>
          <button class="btn btn-primary" onclick="salvaCliente()">Salva paziente</button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL PIANO DIETETICO -->
  <div class="modal-wrap" id="modal-piano">
    <div class="modal modal-wide">
      <div class="modal-header">
        <div class="modal-title">Piano dietetico — FEDIAF 2024</div>
        <button class="modal-close" onclick="closeModal('modal-piano')">✕</button>
      </div>
      <div class="modal-body">
        <div class="form-row"><label class="form-label">Paziente</label>
          <select class="form-select" id="f-piano-cane" onchange="aggiornaPianoInfo()"></select>
        </div>
        <div id="piano-info-box" style="display:none">
          <div class="rer-box" id="piano-rer-txt"></div>
          <div class="grid4 grid2-mobile" style="margin-bottom:14px">
            <div class="metric"><div class="metric-label">RER</div><div class="metric-value" id="p-rer">—</div><div class="metric-sub">kcal/die</div></div>
            <div class="metric"><div class="metric-label">MER target</div><div class="metric-value" id="p-mer">—</div><div class="metric-sub">kcal/die</div></div>
            <div class="metric"><div class="metric-label">Piano kcal</div><div class="metric-value" id="p-kcal" style="color:var(--green)">0</div><div class="metric-sub">kcal/die</div></div>
            <div class="metric"><div class="metric-label">Stato FEDIAF</div><div id="p-score" style="margin-top:5px">—</div></div>
          </div>
        </div>
        <div class="section-header">
          <div class="section-title">Ingredienti</div>
          <button class="btn btn-sm" onclick="openAddIngModal()">+ Aggiungi</button>
        </div>
        <div id="piano-ing-list"></div>
        <div id="piano-nut-preview" style="display:none">
          <div class="divider"></div>
          <div class="section-header" style="margin-bottom:8px">
            <div class="section-title">Verifica FEDIAF</div>
            <div style="display:flex;gap:10px;font-size:10px;color:var(--text2)">
              <div class="legend-row"><div class="legend-dot" style="background:var(--green)"></div>MIN</div>
              <div class="legend-row"><div class="legend-dot" style="background:var(--red)"></div>MAX</div>
            </div>
          </div>
          <div id="piano-alerts"></div>
          <div id="piano-bars"></div>
        </div>
        <div class="form-row" style="margin-top:14px"><label class="form-label">Note piano</label>
          <input class="form-input" id="piano-note" placeholder="Es. Dieta ipocalorica, allergia cereali...">
        </div>
        <div class="modal-footer">
          <button class="btn" onclick="closeModal('modal-piano')">Annulla</button>
          <button class="btn btn-primary" onclick="salvaPiano()">Salva piano</button>
        </div>
      </div>
    </div>
  </div>

  <!-- MODAL AGGIUNGI INGREDIENTE -->
  <div class="modal-wrap" id="modal-add-ing">
    <div class="modal">
      <div class="modal-header">
        <div class="modal-title">Aggiungi ingrediente</div>
        <button class="modal-close" onclick="closeModal('modal-add-ing')">✕</button>
      </div>
      <div class="modal-body">
        <input class="form-input" id="ing-search" placeholder="Cerca per nome o categoria..." oninput="filterIngSearch()" style="margin-bottom:10px">
        <div class="ing-search-list" id="ing-results"></div>
      </div>
    </div>
  </div>

  <!-- MODAL INGREDIENTE DB -->
  <div class="modal-wrap" id="modal-ingrediente">
    <div class="modal modal-wide">
      <div class="modal-header">
        <div class="modal-title">Aggiungi al database ingredienti</div>
        <button class="modal-close" onclick="closeModal('modal-ingrediente')">✕</button>
      </div>
      <div class="modal-body">
        <div class="grid2">
          <div class="form-row"><label class="form-label">Nome</label><input class="form-input" id="ni-nome" placeholder="Pollo cotto"></div>
          <div class="form-row"><label class="form-label">Categoria</label>
            <select class="form-select" id="ni-cat">
              <option>Carne</option><option>Pesce</option><option>Verdura</option>
              <option>Cereale</option><option>Legume</option><option>Uova</option>
              <option>Latticino</option><option>Olio/Grasso</option><option>Integratore</option><option>Altro</option>
            </select>
          </div>
        </div>
        <div class="alert alert-info mb-12" style="font-size:11px">
          Inserisci valori <strong>per 100g come somministrato</strong> (freschi/cotti). La conversione DM è automatica.
        </div>
        <div class="grid4">
          <div class="form-row"><label class="form-label">Proteine g</label><input class="form-input" id="ni-prot" type="number" step="0.1" placeholder="20"></div>
          <div class="form-row"><label class="form-label">Grassi g</label><input class="form-input" id="ni-gras" type="number" step="0.1" placeholder="5"></div>
          <div class="form-row"><label class="form-label">Carboidrati g</label><input class="form-input" id="ni-carb" type="number" step="0.1" placeholder="0"></div>
          <div class="form-row"><label class="form-label">Kcal</label><input class="form-input" id="ni-kcal" type="number" placeholder="120"></div>
        </div>
        <div class="grid4">
          <div class="form-row"><label class="form-label">Umidità %</label><input class="form-input" id="ni-umid" type="number" placeholder="70" value="70"></div>
          <div class="form-row"><label class="form-label">Ca mg/100g</label><input class="form-input" id="ni-ca" type="number" step="1" placeholder="140"></div>
          <div class="form-row"><label class="form-label">P mg/100g</label><input class="form-input" id="ni-p" type="number" step="1" placeholder="2200"></div>
          <div class="form-row"><label class="form-label">Na mg/100g</label><input class="form-input" id="ni-na" type="number" step="1" placeholder="700"></div>
        </div>
        <div class="grid4">
          <div class="form-row"><label class="form-label">Fe mg/100g</label><input class="form-input" id="ni-fe" type="number" step="0.01" placeholder="1.0"></div>
          <div class="form-row"><label class="form-label">Cu mg/100g</label><input class="form-input" id="ni-cu" type="number" step="0.01" placeholder="0.1"></div>
          <div class="form-row"><label class="form-label">Mn mg/100g</label><input class="form-input" id="ni-mn" type="number" step="0.01" placeholder="0.1"></div>
          <div class="form-row"><label class="form-label">Zn mg/100g</label><input class="form-input" id="ni-zn" type="number" step="0.01" placeholder="1.5"></div>
        </div>
        <div class="modal-footer">
          <button class="btn" onclick="closeModal('modal-ingrediente')">Annulla</button>
          <button class="btn btn-primary" onclick="salvaIngrediente()">Salva</button>
        </div>
      </div>
    </div>
  </div>`;
}

// ===== PIANO LOGIC =====
function prepPiano(caneid) {
  App.pianoIngs = [];
}

function populatePianoModal() {
  const sel = document.getElementById('f-piano-cane');
  if (!sel) return;
  sel.innerHTML = DB.clienti.map(c =>
    `<option value="${c.id}" ${c.id === App.pazienteId ? 'selected' : ''}>${c.cane} (${c.prop})</option>`
  ).join('');
  aggiornaPianoInfo();
  renderPianoIngList();
}

function aggiornaPianoInfo() {
  const id = parseInt(document.getElementById('f-piano-cane')?.value);
  const c = DB.clienti.find(cl => cl.id === id);
  if (!c) return;
  const rer = calcRER(c.peso), mer = calcMER(c.peso, c.attivita, c.fisio);
  document.getElementById('p-rer').textContent = rer;
  document.getElementById('p-mer').textContent = mer;
  document.getElementById('piano-rer-txt').textContent =
    `RER = 70 × ${c.peso}^0.75 = ${rer} kcal → MER = ${rer} × ${c.attivita} × ${getFisioFactor(c.fisio)} = ${mer} kcal/die`;
  document.getElementById('piano-info-box').style.display = 'block';
  updatePianoPreview();
}

function updatePianoPreview() {
  if (!App.pianoIngs.length) {
    document.getElementById('p-kcal').textContent = '0';
    document.getElementById('p-score').textContent = '—';
    document.getElementById('piano-nut-preview').style.display = 'none';
    return;
  }
  const n = calcNutrients(App.pianoIngs);
  document.getElementById('p-kcal').textContent = n.kcal;
  const id = parseInt(document.getElementById('f-piano-cane')?.value);
  const c = DB.clienti.find(cl => cl.id === id);
  if (!c) return;
  const ver = verificaFEDIAF(n, c.fisio);
  document.getElementById('p-score').innerHTML = fediafScoreBadge(ver.score);
  document.getElementById('piano-nut-preview').style.display = 'block';

  const alertsHtml = ver.alerts.length === 0
    ? `<div class="alert alert-ok mb-12">✓ Conforme FEDIAF 2024</div>`
    : ver.alerts.map(a => `
        <div class="alert alert-${a.type==='under'?'warn':'err'}" style="font-size:11px;padding:7px 10px;margin-bottom:6px">
          ${a.type==='under'?'▼':'▲'} <strong>${a.label}</strong>: ${a.val} — ${a.type==='under'?`min ${a.min}`:`max ${a.max}`} ${a.unit}
        </div>`).join('');

  document.getElementById('piano-alerts').innerHTML = alertsHtml;
  document.getElementById('piano-bars').innerHTML = renderNutBars(n, c);
}

function renderPianoIngList() {
  const el = document.getElementById('piano-ing-list');
  if (!el) return;
  if (!App.pianoIngs.length) {
    el.innerHTML = `<div style="padding:16px;text-align:center;color:var(--text3);font-size:12px">Nessun ingrediente ancora</div>`;
    return;
  }
  el.innerHTML = App.pianoIngs.map((it,idx) => {
    const ing = DB.ingredienti.find(i => i.id === it.id);
    if (!ing) return '';
    return `<div class="ing-row">
      <div class="ing-name">${ing.nome}</div>
      <div class="ing-cat">${ing.cat}</div>
      <input class="ing-qty" type="number" value="${it.g}" min="1"
        onchange="App.pianoIngs[${idx}].g=parseInt(this.value)||0;updatePianoPreview()">
      <div class="ing-g">g</div>
      <div class="ing-kcal">${Math.round(ing.kcal*it.g/100)} kcal</div>
      <button class="btn btn-danger btn-sm" onclick="App.pianoIngs.splice(${idx},1);renderPianoIngList();updatePianoPreview()">×</button>
    </div>`;
  }).join('');
  updatePianoPreview();
}

function openAddIngModal() {
  document.getElementById('ing-search').value = '';
  filterIngSearch();
  openModal('modal-add-ing');
}

function filterIngSearch() {
  const q = (document.getElementById('ing-search')?.value||'').toLowerCase();
  const filtered = DB.ingredienti.filter(i =>
    i.nome.toLowerCase().includes(q) || i.cat.toLowerCase().includes(q)
  );
  document.getElementById('ing-results').innerHTML = filtered.map(i => `
    <div class="ing-search-row" onclick="addIngToPiano(${i.id})">
      <div>
        <div class="ing-search-name">${i.nome}</div>
        <div class="ing-search-cat">${i.cat}</div>
      </div>
      <div style="font-size:11px;color:var(--text2)">${i.kcal} kcal/100g</div>
    </div>`).join('');
}

function addIngToPiano(ingId) {
  if (App.pianoIngs.find(i => i.id === ingId)) {
    showToast('Ingrediente già aggiunto');
    return;
  }
  App.pianoIngs.push({ id: ingId, g: 100 });
  renderPianoIngList();
  closeModal('modal-add-ing');
}

function salvaPiano() {
  if (!App.pianoIngs.length) { showToast('Aggiungi almeno un ingrediente'); return; }
  const caneid = parseInt(document.getElementById('f-piano-cane')?.value);
  if (!caneid) return;
  DB.addPiano({
    id: DB.nextId(), caneid,
    data: new Date().toISOString().split('T')[0],
    note: document.getElementById('piano-note')?.value || 'Piano creato',
    ingredienti: [...App.pianoIngs]
  });
  App.pianoIngs = [];
  closeModal('modal-piano');
  showToast('✓ Piano salvato');
  App.pazienteTab = 'piani';
  showView('paziente', caneid);
}

function salvaCliente() {
  const prop = document.getElementById('f-prop')?.value.trim();
  const cane = document.getElementById('f-cane')?.value.trim();
  if (!prop || !cane) { showToast('Inserisci proprietario e nome cane'); return; }
  const colors = ['ca-blue','ca-green','ca-amber','ca-purple'];
  DB.addCliente({
    id: DB.nextId(), prop, cane,
    razza:    document.getElementById('f-razza')?.value || 'N/D',
    sesso:    document.getElementById('f-sesso')?.value,
    peso:     parseFloat(document.getElementById('f-peso')?.value) || 10,
    eta:      document.getElementById('f-eta')?.value || 'N/D',
    bcs:      parseInt(document.getElementById('f-bcs')?.value) || 5,
    attivita: parseFloat(document.getElementById('f-attivita')?.value) || 1.4,
    fisio:    document.getElementById('f-fisio')?.value || 'adulto',
    note:     document.getElementById('f-note')?.value || '',
    avatar:   colors[DB.clienti.length % 4],
  });
  closeModal('modal-cliente');
  showToast('✓ Paziente salvato');
  renderSidebarClients();
  App.pazienteTab = 'scheda';
  showView('paziente', DB.clienti[DB.clienti.length-1].id);
}

function salvaIngrediente() {
  const nome = document.getElementById('ni-nome')?.value.trim();
  if (!nome) { showToast('Inserisci il nome'); return; }
  DB.addIngrediente({
    id:   DB.nextId(),
    nome, cat: document.getElementById('ni-cat')?.value,
    prot: parseFloat(document.getElementById('ni-prot')?.value)||0,
    gras: parseFloat(document.getElementById('ni-gras')?.value)||0,
    carb: parseFloat(document.getElementById('ni-carb')?.value)||0,
    kcal: parseFloat(document.getElementById('ni-kcal')?.value)||0,
    umid: parseFloat(document.getElementById('ni-umid')?.value)||70,
    ca:   parseFloat(document.getElementById('ni-ca')?.value)||0,
    p:    parseFloat(document.getElementById('ni-p')?.value)||0,
    na:   parseFloat(document.getElementById('ni-na')?.value)||0,
    fe:   parseFloat(document.getElementById('ni-fe')?.value)||0,
    cu:   parseFloat(document.getElementById('ni-cu')?.value)||0,
    mn:   parseFloat(document.getElementById('ni-mn')?.value)||0,
    zn:   parseFloat(document.getElementById('ni-zn')?.value)||0,
  });
  closeModal('modal-ingrediente');
  showToast('✓ Ingrediente salvato');
  renderIngredienti(document.getElementById('content'));
}

function deletePiano(pianoId, caneid) {
  if (!confirm('Eliminare questo piano?')) return;
  DB.deletePiano(pianoId);
  showToast('Piano eliminato');
  renderPaziente(document.getElementById('content'), caneid);
}

// ===== EXPORT =====
function esportaDati() {
  const blob = new Blob([DB.exportJSON()], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `vetdiet-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('✓ Dati esportati');
}

// ===== TOAST =====
function showToast(msg) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2500);
}
