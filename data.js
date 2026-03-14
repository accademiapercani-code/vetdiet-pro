// ===== DATABASE con persistenza localStorage =====

const DEFAULT_INGREDIENTI = [
  {id:1,  nome:'Pollo petto cotto',         cat:'Carne',       prot:31,  gras:3.6,  carb:0,   kcal:165, umid:65, ca:140,    p:2200,  na:700,  fe:10,  cu:0.9,  mn:0.3,  zn:10},
  {id:2,  nome:'Manzo macinato 5% grassi',  cat:'Carne',       prot:26,  gras:5,    carb:0,   kcal:152, umid:72, ca:180,    p:1900,  na:660,  fe:25,  cu:0.8,  mn:0.2,  zn:45},
  {id:3,  nome:'Salmone cotto',             cat:'Pesce',       prot:25,  gras:13,   carb:0,   kcal:208, umid:63, ca:240,    p:2700,  na:440,  fe:8,   cu:0.3,  mn:0.1,  zn:4},
  {id:4,  nome:'Merluzzo cotto',            cat:'Pesce',       prot:23,  gras:1,    carb:0,   kcal:105, umid:78, ca:250,    p:2300,  na:560,  fe:4,   cu:0.2,  mn:0.1,  zn:5},
  {id:5,  nome:'Riso bianco cotto',         cat:'Cereale',     prot:2.7, gras:0.3,  carb:28,  kcal:130, umid:69, ca:100,    p:430,   na:10,   fe:3,   cu:0.1,  mn:2.5,  zn:6},
  {id:6,  nome:'Patate dolci cotte',        cat:'Verdura',     prot:1.6, gras:0.1,  carb:20,  kcal:86,  umid:75, ca:270,    p:320,   na:270,  fe:4,   cu:0.2,  mn:3.0,  zn:3},
  {id:7,  nome:'Carote crude',              cat:'Verdura',     prot:0.9, gras:0.2,  carb:10,  kcal:41,  umid:88, ca:330,    p:350,   na:690,  fe:3,   cu:0.1,  mn:1.4,  zn:2},
  {id:8,  nome:'Zucchine crude',            cat:'Verdura',     prot:1.2, gras:0.3,  carb:3.1, kcal:17,  umid:94, ca:160,    p:380,   na:80,   fe:4,   cu:0.4,  mn:1.4,  zn:3},
  {id:9,  nome:'Uova intere cotte',         cat:'Uova',        prot:13,  gras:11,   carb:0.7, kcal:155, umid:75, ca:500,    p:1720,  na:710,  fe:18,  cu:0.7,  mn:0.3,  zn:11},
  {id:10, nome:'Fegato bovino cotto',       cat:'Carne',       prot:26,  gras:4.9,  carb:3.9, kcal:175, umid:68, ca:50,     p:4100,  na:800,  fe:65,  cu:120,  mn:3.4,  zn:50},
  {id:11, nome:'Olio di salmone',           cat:'Olio/Grasso', prot:0,   gras:100,  carb:0,   kcal:884, umid:0,  ca:0,      p:0,     na:0,    fe:0,   cu:0,    mn:0,    zn:0},
  {id:12, nome:'Calcio carbonato (integ.)', cat:'Integratore', prot:0,   gras:0,    carb:0,   kcal:0,   umid:0,  ca:380000, p:0,     na:0,    fe:0,   cu:0,    mn:0,    zn:0},
  {id:13, nome:'Agnello macinato',          cat:'Carne',       prot:25,  gras:17,   carb:0,   kcal:258, umid:64, ca:170,    p:1820,  na:720,  fe:19,  cu:1.4,  mn:0.3,  zn:42},
  {id:14, nome:'Broccoli cotti',            cat:'Verdura',     prot:2.4, gras:0.4,  carb:5,   kcal:35,  umid:89, ca:470,    p:660,   na:330,  fe:7,   cu:0.4,  mn:2.7,  zn:4},
  {id:15, nome:'Avena cotta',               cat:'Cereale',     prot:2.5, gras:1.4,  carb:12,  kcal:71,  umid:84, ca:80,     p:550,   na:5,    fe:5,   cu:0.1,  mn:6.5,  zn:9},
  {id:16, nome:'Cuore bovino cotto',        cat:'Carne',       prot:29,  gras:5.7,  carb:0.1, kcal:175, umid:68, ca:70,     p:2100,  na:980,  fe:50,  cu:2.5,  mn:0.2,  zn:18},
  {id:17, nome:'Integ. multivit. cane',     cat:'Integratore', prot:0,   gras:0,    carb:0,   kcal:0,   umid:0,  ca:0,      p:0,     na:0,    fe:50,  cu:5,    mn:10,   zn:50},
  {id:18, nome:'Tacchino petto cotto',      cat:'Carne',       prot:29,  gras:1.7,  carb:0,   kcal:135, umid:65, ca:160,    p:2100,  na:680,  fe:12,  cu:0.8,  mn:0.1,  zn:20},
  {id:19, nome:'Maiale lombata cotta',      cat:'Carne',       prot:28,  gras:8,    carb:0,   kcal:185, umid:63, ca:140,    p:2200,  na:550,  fe:9,   cu:0.7,  mn:0.2,  zn:28},
  {id:20, nome:'Coniglio cotto',            cat:'Carne',       prot:29,  gras:5.5,  carb:0,   kcal:173, umid:65, ca:210,    p:2400,  na:470,  fe:22,  cu:0.9,  mn:0.3,  zn:19},
  {id:21, nome:'Tonno al naturale',         cat:'Pesce',       prot:26,  gras:1,    carb:0,   kcal:116, umid:73, ca:120,    p:2800,  na:320,  fe:13,  cu:0.3,  mn:0.1,  zn:7},
  {id:22, nome:'Spinaci cotti',             cat:'Verdura',     prot:2.9, gras:0.3,  carb:3.6, kcal:23,  umid:91, ca:990,    p:490,   na:700,  fe:36,  cu:0.3,  mn:6.5,  zn:5},
  {id:23, nome:'Lenticchie cotte',          cat:'Legume',      prot:9,   gras:0.4,  carb:20,  kcal:116, umid:70, ca:190,    p:1800,  na:20,   fe:33,  cu:2.5,  mn:4.9,  zn:12},
];

const DEFAULT_CLIENTI = [
  {id:1, prop:'Marco Bianchi', cane:'Rocky', razza:'Labrador Retriever', sesso:'Maschio castrato', peso:32, eta:'5 anni', bcs:6, attivita:1.4, fisio:'adulto_cast', note:'Tendenza al sovrappeso', avatar:'ca-blue'},
  {id:2, prop:'Sara Conti',   cane:'Luna',  razza:'Golden Retriever',   sesso:'Femmina sterilizzata', peso:24, eta:'3 anni', bcs:5, attivita:1.6, fisio:'adulto_cast', note:'Allergia al grano', avatar:'ca-green'},
  {id:3, prop:'Luca Ferrari', cane:'Thor',  razza:'Pastore Tedesco',    sesso:'Maschio intero',    peso:38, eta:'2 anni', bcs:5, attivita:1.8, fisio:'adulto',      note:'Cane da lavoro', avatar:'ca-amber'},
  {id:4, prop:'Anna Ricci',   cane:'Coco',  razza:'Chihuahua',          sesso:'Femmina sterilizzata', peso:3.2,eta:'9 anni',bcs:7, attivita:1.2, fisio:'anziano',     note:'Anziana, sovrappeso', avatar:'ca-purple'},
];

const DEFAULT_PIANI = [
  {id:1, caneid:1, data:'2025-01-08', note:'Inizio dieta ipocalorica',   ingredienti:[{id:2,g:200},{id:5,g:150},{id:7,g:80},{id:11,g:5},{id:12,g:2}]},
  {id:2, caneid:2, data:'2025-01-06', note:'Senza cereali (allergia)',   ingredienti:[{id:1,g:220},{id:6,g:180},{id:8,g:100},{id:9,g:50},{id:11,g:5},{id:12,g:3}]},
  {id:3, caneid:3, data:'2025-01-07', note:'Alta attività — più prot.',  ingredienti:[{id:1,g:280},{id:13,g:100},{id:5,g:200},{id:10,g:30},{id:11,g:8},{id:12,g:4}]},
  {id:4, caneid:4, data:'2025-01-05', note:'Anziana sovrappeso',         ingredienti:[{id:1,g:60},{id:7,g:40},{id:8,g:30},{id:5,g:25},{id:12,g:1}]},
];

// ===== PERSISTENCE =====
const DB = {
  clienti: [],
  ingredienti: [],
  piani: [],

  load() {
    try {
      this.clienti     = JSON.parse(localStorage.getItem('vd_clienti'))    || [...DEFAULT_CLIENTI];
      this.ingredienti = JSON.parse(localStorage.getItem('vd_ingredienti'))|| [...DEFAULT_INGREDIENTI];
      this.piani       = JSON.parse(localStorage.getItem('vd_piani'))      || [...DEFAULT_PIANI];
    } catch(e) {
      this.clienti = [...DEFAULT_CLIENTI];
      this.ingredienti = [...DEFAULT_INGREDIENTI];
      this.piani = [...DEFAULT_PIANI];
    }
  },

  save() {
    try {
      localStorage.setItem('vd_clienti',     JSON.stringify(this.clienti));
      localStorage.setItem('vd_ingredienti', JSON.stringify(this.ingredienti));
      localStorage.setItem('vd_piani',       JSON.stringify(this.piani));
    } catch(e) { console.warn('Storage full'); }
  },

  nextId() { return Date.now() + Math.random(); },

  addCliente(c)    { this.clienti.push(c);    this.save(); },
  addIngrediente(i){ this.ingredienti.push(i); this.save(); },
  addPiano(p)      { this.piani.push(p);      this.save(); },

  deleteCliente(id) {
    this.clienti = this.clienti.filter(c => c.id !== id);
    this.piani   = this.piani.filter(p => p.caneid !== id);
    this.save();
  },
  deletePiano(id) {
    this.piani = this.piani.filter(p => p.id !== id);
    this.save();
  },

  getPianiByCliente(caneid) {
    return this.piani
      .filter(p => p.caneid === caneid)
      .sort((a,b) => new Date(b.data) - new Date(a.data));
  },

  exportJSON() {
    return JSON.stringify({ clienti: this.clienti, ingredienti: this.ingredienti, piani: this.piani }, null, 2);
  }
};

DB.load();
