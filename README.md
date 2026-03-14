# 🐾 VetDiet Pro — PWA
### Gestionale dieta casalinga canina · FEDIAF 2024

---

## 📦 Contenuto cartella

```
vetdiet-pwa/
├── index.html       ← Pagina principale
├── style.css        ← Stili (responsive, dark mode)
├── app.js           ← Logica app e viste
├── data.js          ← Database locale (localStorage)
├── fediaf.js        ← Standard FEDIAF 2024 + calcoli
├── manifest.json    ← Configurazione PWA
├── sw.js            ← Service Worker (offline)
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

---

## 🚀 Come pubblicare (gratis in 5 minuti)

### Opzione 1 — Netlify (consigliata, drag & drop)
1. Vai su **https://netlify.com** e crea account gratuito
2. Trascina l'intera cartella `vetdiet-pwa` nell'area "Deploy"
3. Ottieni URL tipo `https://vetdiet-xxx.netlify.app`
4. **Fine!** ✓

### Opzione 2 — GitHub Pages
1. Crea repo su github.com (gratis)
2. Carica tutti i file
3. Settings → Pages → Source: main branch
4. URL: `https://tuonome.github.io/vetdiet-pro`

### Opzione 3 — Vercel
1. `npm i -g vercel`
2. Nella cartella: `vercel`
3. Segui le istruzioni

---

## 📱 Come installare sul telefono

### iPhone (Safari)
1. Apri l'URL in **Safari** (non Chrome)
2. Tap **Condividi** → **Aggiungi a schermata Home**
3. L'app appare come icona nativa

### Android (Chrome)
1. Apri l'URL in **Chrome**
2. Compare banner "Installa VetDiet Pro"
3. Tap **Installa** oppure menu → "Aggiungi a schermata Home"

---

## 💾 Dati e privacy

- Tutti i dati sono salvati **localmente** nel browser (localStorage)
- **Nessun server**, nessuna nuvola, nessun account richiesto
- Usa **Esporta dati (JSON)** dalla dashboard per backup
- I dati persistono tra le sessioni sul stesso browser/dispositivo

---

## ✅ Funzionalità

- Gestione clienti e schede cani (BCS, peso, fase vitale)
- Calcolo RER/MER automatico (formula 70 × kg^0.75)
- Piani dietetici con grammature personalizzate
- Verifica FEDIAF 2024 completa (adulto, cucciolo, anziano)
- Barre nutrizionali con linee MIN/MAX FEDIAF
- Database 23 ingredienti + possibilità di aggiungerne
- Export dati JSON
- Funziona offline dopo prima visita
- Dark mode automatica

---

## 🔬 Standard FEDIAF implementati

| Nutriente | Adulto MIN | MAX |
|-----------|-----------|-----|
| Proteine  | 18 g/100g DM | — |
| Grassi    | 5.5 g/100g DM | — |
| Calcio    | 0.5 g/100g DM | 2.5 |
| Fosforo   | 0.4 g/100g DM | 1.6 |
| Ca:P      | 1.0 :1 | 2.0 :1 |
| Fe        | 80 mg/kg DM | — |
| Cu        | 7.3 mg/kg DM | — |
| Zn        | 80 mg/kg DM | — |

Fonte: FEDIAF Nutritional Guidelines July 2024
