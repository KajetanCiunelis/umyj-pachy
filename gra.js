// Umyj pachy, człowiek: logika, pixel art (rysowany kodem) i dźwięk (Web Audio).
// Scena ma 320×180 pikseli i jest skalowana w CSS bez wygładzania.
'use strict';
(() => {
const W = 320, H = 180;
const FY = 146;          // linia stóp pasażerów
const LANE_Y = [176, 163]; // pasy przejścia: 0 bliższy, 1 dalszy (linia stóp)
const LANE_SPEED = 70;   // px/s przechodzenia między pasami
const PFY = LANE_Y[0];
const RAIL_Y = 27, STRAP_Y = 58, REACH = 21, CAB = 48;   // STRAP_Y: gdzie wisi wolny uchwyt; REACH: jak wysoko nad barki sięga dłoń
const SLOTS = [120, 164, 208, 252];   // miejsca pasażerów pod oknami 1–4; pierwsze okno (tuż za kabiną) zostaje wolne, pod ostatnim jest miejsce dla seniora
const SEATED = [false, true, false, false];   // które miejsca są siedzące
const SEAT_Y = 133;      // wysokość siedziska
const WALL_BOT = 134;    // tu ściana styka się z podłogą; pasażerowie z gry stoją bliżej nas (FY)
const BGX = [64, 96, 134, 192, 222, 268];   // fotele pod oknami: pasażerowie w tle
const WINS = [0, 1, 2, 3, 4, 5];
const BEST_KEY = 'szlam-gry:umyj-pachy:best';
const MODE_KEY = 'szlam-gry:umyj-pachy:tryb';
const TIPS_KEY = 'szlam-gry:umyj-pachy:tips';
// tryb telefonu (łatwiej trafić, cele zaznaczone) albo komputera; ?telefon / ?komputer wymusza
let MOBILE = (() => {
  if (/[?&]telefon\b/.test(location.search)) return true;
  if (/[?&]komputer\b/.test(location.search)) return false;
  try { const v = localStorage.getItem(MODE_KEY); if (v) return v === 'telefon'; } catch (e) {}
  return matchMedia('(pointer:coarse)').matches;
})();
const LINES = [116, 175, 180, 190, 503, 518];   // numer linii widać na wyświetlaczu w autobusie
const STOP_EVERY = 18;   // sekund jazdy między przystankami
const PSPEED = 170;      // px/s gracza
const WIN_X = k => 56 + 44 * k, WIN_W = 40, WIN_TOP = 38, WIN_BOT = 80;   // okna; uchyla się górna część (lufcik)
const RAILY = WIN_TOP - 7;   // żółta poręcz pod sufitem
const BABCIA_FROM = 1;   // od którego przystanku (liczone od 0) chodzi Pani Halinka: 1 = od 2. przystanku
const SQUAT_T = 3.5;      // ile sekund Pikuś kuca, zanim zrobi kupę (czas na przegonienie)
const POOP_EVERY = .5;    // co ile sekund leżąca kupa puszcza smrodek (spocony pasażer: co ok. 1 s)
const PIWO_FROM = 2;     // od którego przystanku (liczone od 0) może wsiąść Pan z Piwkiem: 2 = od 3. przystanku
const PIWO_X = 78;       // Pan z Piwkiem staje tuż za kabiną kierowcy, pod pierwszym oknem
const DOG_FROM = 4;      // od którego przystanku (liczone od 0) może wsiąść pies Pikuś: 4 = od 5. przystanku
const HENIO_FROM = 3;    // od którego przystanku (liczone od 0) może wsiąść Pan Henio: 3 = od 4. przystanku
const SEAT_X = 296;      // miejsce dla seniora na samym końcu autobusu
const BABCIA_BACK = 3;   // po ilu przystankach wraca wyproszona Pani Halinka
const SIT_T = 8;         // ile sekund Pani Halinka posiedzi, gdy ustąpisz jej miejsca
const ASK_AGAIN = 5;     // w ilu sekundach trzeba ponowić prośbę do Wieśka (za pierwszym razem się wykręca)
const FREE_T = 10;       // ile sekund miejsce dla seniora czeka wolne, zanim Wiesiek usiądzie z powrotem
const HOOK_T = 1.2;      // ile trwa zamykanie lufcika laską
const RESTED_T = 10;     // przez ile sekund po wstaniu nie chce znów siadać
const MAX_CZYSTY = 1;    // najwyżej tylu czytających (nieśmierdzących) naraz

// --- gałki trudności ---
const SUCK_UP = 55;      // jak szybko okno wciąga smrodek (px/s); okno wciąga tylko JEDEN naraz
const NAUSEA_HIT = 5;    // mdłości kierowcy za każdy smrodek, który do niego dotrze
const NAUSEA_HEAL = 2.2; // ile mdłości schodzi na sekundę
const MINTS = 3;         // miętówki dla kierowcy na cały kurs
const MINT_HEAL = 35;    // o ile miętówka zbija mdłości
const DOOR_HEAL = 25;    // o ile spadają mdłości na przystanku (otwarte drzwi, świeże powietrze)
const WRONG_WINDOW = 8;  // w ilu sekundach dwa psiknięcia niewinnych kończą się kłótnią
const ARGUE_T = 2;       // ile sekund kłótnia trzyma bohatera w miejscu
const ANNOUNCE_T = 4;    // ile sekund przed przystankiem gong i zapowiedź na wyświetlaczu
const MOB_LUFCIK_Y = WIN_TOP + 20; // tryb telefonu: pas samych lufcików (ponad głowami/rękami pasażerów)
const MOB_REACH = 32;     // tryb telefonu: jak daleko od palca (px sceny) szukamy czegoś do zrobienia
const MOB_SPEED = 1.35;   // tryb telefonu: bohater chodzi szybciej
const MOB_WARN = 1.3;     // tryb telefonu: dłuższe ostrzeżenie przed smrodem
const MOB_NAUSEA = .75;   // tryb telefonu: smrodek słabiej mdli kierowcę
const MOB_SLOW = .25;     // tryb telefonu: spowolnienie gry podczas rozmowy ze strażą
const MOB_QUEUE = 3;      // tryb telefonu: ile kliknięć można zakolejkować naraz
const MUSIC_UP = .3;      // jaką część przyspieszenia gry dostaje muzyka (1 = tyle samo co gra, 0 = stałe tempo)

const STOPS = ['Plac Wspólnego Oddechu', 'Rondo Wstydu', 'Aleja Antyperspirantów', 'Dworzec Pachowy',
  'Osiedle Ulgi', 'Skład Butelek', 'Most Bliskości', 'Pętla Sumienia', 'Zajezdnia Szlam'];
const QUOTES = ['Nigdy nie jest za późno na mycie pach.', 'Zrób to dla siebie.', 'Zrób to dla pach.',
  'Zrób to dla mas ludzkich w komunikacji miejskiej.', 'Zrób to dla nas.', 'Umyj pachy, człowiek.'];

const cv = document.getElementById('cv'), mainCtx = cv.getContext('2d');
let ctx = mainCtx;   // R() rysuje tam, gdzie wskazuje ctx: na ekran albo na pomocnicze płótno postaci
ctx.imageSmoothingEnabled = false;
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
// kolor pomiędzy a i b (t = 0 → a, 1 → b), oba jako #rrggbb
function mixC(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = s => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = s => clamp(Math.round(((n >> s) & 255) * f), 0, 255);
  return `rgb(${c(16)},${c(8)},${c(0)})`;
}

/* ---------- mały font 3×5 (szyldy, reklamy, dymki) ---------- */
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '111101101101101', O: '111101101101111',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', 0: '010101101101010', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010',
  9: '010101011001110', '.': '000000000000010', '!': '010010010000010', '?': '111001010000010',
  '*': '000101010101000', '-': '000000111000000',
};
function text(x, y, s, c) {
  for (const ch of s) {
    const g = FONT[ch];
    if (g) for (let i = 0; i < 15; i++) if (g[i] === '1') R(x + i % 3, y + (i / 3 | 0), 1, 1, c);
    x += 4;
  }
}

/* ---------- kontur: postać rysujemy na boku, obwodzimy ciemną kreską i dopiero wklejamy do sceny ---------- */
const OUT = '#1d1a26';
const SPR_W = 96, SPR_H = 136;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const sprC = mk(SPR_W, SPR_H), sprX = sprC.getContext('2d');
const silC = mk(SPR_W, SPR_H), silX = silC.getContext('2d');
const cmpC = mk(SPR_W, SPR_H), cmpX = cmpC.getContext('2d');
function outlined(ox, oy, fn, alpha = 1, col = OUT, haze = null) {
  const prev = ctx;
  ox = Math.round(ox); oy = Math.round(oy);
  sprX.setTransform(1, 0, 0, 1, 0, 0); sprX.globalAlpha = 1; sprX.clearRect(0, 0, SPR_W, SPR_H); sprX.translate(-ox, -oy);
  ctx = sprX;
  try { fn(); } finally { ctx = prev; }
  if (haze) { sprX.setTransform(1, 0, 0, 1, 0, 0); sprX.globalCompositeOperation = 'source-atop'; sprX.fillStyle = haze; sprX.fillRect(0, 0, SPR_W, SPR_H); sprX.globalCompositeOperation = 'source-over'; }
  silX.globalCompositeOperation = 'copy'; silX.drawImage(sprC, 0, 0);
  silX.globalCompositeOperation = 'source-in'; silX.fillStyle = col; silX.fillRect(0, 0, SPR_W, SPR_H);
  cmpX.clearRect(0, 0, SPR_W, SPR_H);
  cmpX.drawImage(silC, 1, 0); cmpX.drawImage(silC, -1, 0); cmpX.drawImage(silC, 0, 1); cmpX.drawImage(silC, 0, -1);
  cmpX.drawImage(sprC, 0, 0);
  ctx.globalAlpha = alpha; ctx.drawImage(cmpC, ox, oy); ctx.globalAlpha = 1;
}

/* ---------- obsada: stali pasażerowie warszawskiego autobusu ----------
   type: 'pot' (poci się: stojąc łapie uchwyt, siedząc przeciąga się), 'czysty' (czyta, nigdy nie śmierdzi),
         'perfumy' (psika się: różowa chmura też mdli kierowcę), 'kebab' (je: czosnkowy smród)
   quip: co mówi po udanej interwencji (czytający: gdy psikniesz go niesłusznie) */
const CAST = [
  { id: 'seba', name: 'Seba', type: 'pot', quip: 'DZIĘKI, MORDO',
    look: { H: 72, skin: '#f1c7a5', hair: '#4a3a2a', hairStyle: 'buzz', top: '#f4f4f0', topStyle: 'tank', bottom: '#1f2a4a',
      bottomLen: 'shorts', stripes: 1, shoes: '#f4f4f0', acc: ['chain'] } },
  { id: 'krzysiek', name: 'Krzysiek z Mordoru', type: 'pot', quip: 'ASAP DZIĘKUJĘ',
    look: { H: 70, skin: '#f5d6bd', hair: '#5a3a1e', hairStyle: 'side', glasses: 'round', top: '#a9c8ee', topStyle: 'shirt',
      sleeves: 'rolled', bottom: '#3a4256', bottomLen: 'long', shoes: '#5a3a22', acc: ['tie', 'lanyard'] } },
  { id: 'mati', name: 'Kurier Mati', type: 'pot', quip: 'PIĘĆ GWIAZDEK!',
    look: { H: 68, skin: '#c68a62', hair: '#15151c', hairStyle: 'short', hat: 'helmet', hatC: '#f4f4f0', top: '#22b8a8',
      topStyle: 'tee', bottom: '#2a2a3a', bottomLen: 'shorts', shoes: '#e5533b', acc: ['cube'] } },
  { id: 'zdzisiek', name: 'Pan Zdzisiek', type: 'pot', quip: 'ZA GIERKA TEŻ BYŁO GORĄCO',
    look: { H: 66, skin: '#e0a982', hair: '#9a9a9a', hairStyle: 'bald', beard: 'wasy', hat: 'bucket', hatC: '#8a9a5a',
      top: '#e4d6b0', topStyle: 'shirt', pattern: 'plaid', pat: '#b0603a', bottom: '#6b6e4e', bottomLen: 'shorts',
      shoes: '#8a5a2a', shoeStyle: 'sandal', socks: 1, carry: 'siatka' } },
  { id: 'ola', name: 'Biegaczka Ola', type: 'pot', quip: 'ŻYCIÓWKA!',
    look: { H: 67, skin: '#f1c7a5', hair: '#c9a15a', hairStyle: 'ponytail', hat: 'headband', hatC: '#ff5a8a', top: '#d8f03a',
      topStyle: 'tank', pattern: 'bib', bottom: '#2a2a3a', bottomLen: 'shorts', shoes: '#ff5a8a', acc: ['earbuds'], blush: 1 } },
  { id: 'john', name: 'Turysta John', type: 'pot', quip: 'DŻENKUJE BARDZO!',
    look: { H: 74, skin: '#f6c8b4', hair: '#c9a15a', hairStyle: 'short', hat: 'straw', top: '#3aa8d8', topStyle: 'shirt',
      pattern: 'hawaii', pat: '#ffd84a', bottom: '#d8c49a', bottomLen: 'shorts', shoes: '#8a5a2a', shoeStyle: 'sandal',
      socks: 1, acc: ['camera'], sunburn: 1, carry: 'mapa' } },
  { id: 'darek', name: 'Mroczny Darek', type: 'pot', quip: 'DZIĘKI, STARY',
    look: { H: 73, skin: '#f5e4d8', hair: '#15151c', hairStyle: 'long', beard: 'goatee', top: '#1c1c22', topStyle: 'tee',
      pattern: 'band', bottom: '#1c1c22', bottomLen: 'long', shoes: '#15151c', shoeStyle: 'glany' } },
  { id: 'grazyna', name: 'Pani Grażyna', type: 'perfumy', quip: 'TO BYŁY DROGIE PERFUMY!',
    look: { H: 65, skin: '#e8b090', hair: '#8a3aa0', hairStyle: 'curly', glasses: 'big', top: '#d8a85a', topStyle: 'tee',
      pattern: 'leopard', bottom: '#2a2a3a', bottomLen: 'long', shoes: '#e8c547', acc: ['pearls'], lips: '#d02a4a', carry: 'handbag' } },
  { id: 'wiki', name: 'Wiki', type: 'perfumy', quip: 'EJ, TO BYŁA MGIEŁKA!',
    look: { H: 66, skin: '#f1c7a5', hair: '#ff7ab8', hairStyle: 'bob', top: '#f4f4f0', topStyle: 'crop', bottom: '#8fb8e8',
      bottomLen: 'shorts', shoes: '#f4f4f0', lips: '#ff5a8a', blush: 1, carry: 'phone' } },
  { id: 'kuba', name: 'Student Kuba', type: 'kebab', quip: 'NO DOBRA, ZAWIJAM',
    look: { H: 71, skin: '#f1c7a5', hair: '#5a3a1e', hairStyle: 'messy', beard: 'stubble', top: '#6c8fe0', topStyle: 'tee',
      pattern: 'logo', bottom: '#3a3a44', bottomLen: 'shorts', shoes: '#f4f4f0', acc: ['headphones'], tired: 1, carry: 'torba' } },
  { id: 'janusz', name: 'Pan Janusz', type: 'kebab', quip: 'TYLKO ŻONIE NIE MÓWIĆ',
    look: { H: 67, skin: '#e8b090', hair: '#5a3a1e', hairStyle: 'bald', beard: 'wasy', top: '#f4f4f0', topStyle: 'polo',
      pattern: 'stripes', pat: '#3a6ab0', bottom: '#8a8f6a', bottomLen: 'shorts', shoes: '#8a5a2a', shoeStyle: 'sandal',
      socks: 1, belly: 1, food: 'zapiekanka', carry: 'torba' } },
  { id: 'zosia', name: 'Pani Zosia', type: 'czysty', quip: 'CIII, CZYTAM',
    look: { H: 64, skin: '#f5d6bd', hair: '#8a6a4a', hairStyle: 'bun', glasses: 'round', top: '#3a7a68', topStyle: 'tee',
      pattern: 'dots', bottom: '#3a7a68', bottomLen: 'skirt', shoes: '#8a2a2a', acc: ['pearls'], book: '#7a3a8a' } },
  { id: 'borys', name: 'Borys ze Zbawixa', type: 'czysty', quip: 'CZYTAM „ŚCIEK”, PROSZĘ NIE PSIKAĆ',
    look: { H: 72, skin: '#f1c7a5', hair: '#b3472b', hairStyle: 'short', beard: 'full', hat: 'beanie', hatC: '#e8a040',
      glasses: 'round', top: '#f4f0e0', topStyle: 'tee', pattern: 'stripes', pat: '#2a3a5a', bottom: '#6b4a3a',
      bottomLen: 'long', shoes: '#f4f4f0', acc: ['tote'], book: 'zin' } },
  { id: 'rafal', name: 'Rafał Trzaskowski', type: 'czysty', quip: 'BEZ PRZESADY, PROSZĘ PANA',
    look: { H: 75, skin: '#f1c7a5', hair: '#2b1d14', hairStyle: 'side', temples: '#9a9a9a', top: '#ffffff', topStyle: 'shirt',
      sleeves: 'rolled', bottom: '#2a3a5a', bottomLen: 'long', shoes: '#3a2a1c', book: '#c0392b' } },
];
// reklamy nad oknami
const ADS = [{ t: 'UMYJ', bg: '#f2c230', fg: '#1d1a26' }, { t: 'PACHY', bg: '#d8323a', fg: '#ffffff' }, { t: 'SZLAM', bg: '#3a7a3a', fg: '#d8f03a' },
  { t: '18.12', bg: '#2a3a6a', fg: '#ffd84a' }, { t: 'KEBAB', bg: '#e87a2a', fg: '#ffffff' }, { t: 'ZOO', bg: '#7a5ac8', fg: '#ffffff' }];

/* ---------- Warszawa za oknem: generowana w locie, zmienia się z przystankami ---------- */
const HZ = 69, NEARF = 1.7, SKYLINE_W = 420;
const SKY = ['#3f9fe6', '#55abe9', '#6db8ec', '#8ac6ee', '#a9d5ef', '#c9e4ee'];
const ZONES = ['centrum', 'centrum', 'aleja', 'centrum', 'bloki', 'praga', 'most', 'bloki', 'zajezdnia'];
const SCN = { mid: [], near: [], midX: 0, nearX: 0, sklad: false, stadion: false, mostN: 0 };
function resetScenery() { Object.assign(SCN, { mid: [], near: [], midX: -10, nearX: 0, sklad: false, stadion: false, mostN: 0 }); }
let rafalSeen = false;

/* ---------- stan gry ---------- */
let S, P, best = 0, state = 'title';
try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (e) {}

function reset() {
  S = { time: 0, speed: 1, stop: 0, stopT: STOP_EVERY, halt: 0, v: 1, scroll: 0, score: 0, combo: 0,
    nausea: 0, shake: 0, clouds: [], parts: [], endT: 0, shelterX: 150, shelterSet: false,
    win: WINS.map(() => ({ open: 0, shut: 9 })), winHint: true, babcia: null, bum: null, ps: [], bg: BGX.map(makeBg),
    dog: null, poops: [], piwo: null, straz: null, reqT: 0, reqUsed: false, reqHalt: false,
    gruby: { mode: 'sit', ask: 0, askT: -99, free: 0, x: SEAT_X, dir: -1, emit: 0, fresh: 0 } };
  rafalSeen = false; resetScenery();
  SLOTS.forEach((cx, i) => S.ps.push(newPass({ cx, k: i + 1, sit: SEATED[i] }, rand(1.5, 3.5) + i * .5)));
  // do testów: ?obsada=seba,grazyna,... ustawia pasażerów po kolei, ?rafal wsadza Rafała
  const q = new URLSearchParams(location.search), ids = (q.get('obsada') || (q.has('rafal') ? 'rafal' : '')).split(',').filter(Boolean);
  ids.forEach((id, i) => { const c = CAST.find(c => c.id === id); if (c && S.ps[i]) setCast(S.ps[i], c); });
  if (!S.ps.some(p => p.type === 'pot')) setCast(S.ps[0], pick(CAST.filter(c => c.type === 'pot')));   // ktoś musi się pocić
  S.line = pick(LINES); S.mints = MINTS; S.mintT = 0; S.wrong = 0; S.wrongT = -99;
  P = { x: 160, tx: null, dir: 1, spray: 0, cd: 0, walk: 0, moving: false, onArrive: null, track: null, queue: [], taps: [], reach: 0, lane: 0, ly: LANE_Y[0], sorry: -9 };
}
reset();

const mult = () => 1 + Math.floor(S.combo / 4);
const maxActive = () => Math.min(5, 1 + Math.floor(S.stop * .5));
const armX = p => p.look.side > 0 ? p.cx + 8 : p.cx - 12;
const torsoTop = p => geo(p).tt;

/* ---------- pasażerowie ---------- */
// gdzie pasażer ma biodra (tb), barki (tt) i czubek głowy (hy): zależy od wzrostu i od tego, czy siedzi
function geo(p) {
  const H = p.look.H, LH = Math.round(H * .34), tb = p.sit ? SEAT_Y : FY - LH, tt = tb - (H - 13 - LH);
  return { tb, tt, hy: tt - 13 };
}
// kto wsiada: losujemy typ zachowania, a potem wolną postać tego typu (nikt nie jedzie dwa razy naraz)
function pickCast(on, sit) {
  const free = CAST.filter(c => !on.some(q => q.cast === c) && !(sit && c.type === 'pot') && !(!sit && c.type === 'czysty'));
  const r = Math.random();
  // na fotelach: czytający, perfumy, jedzący; na stojąco: spoceni, perfumy, jedzący (nikt nie czyta na stojąco)
  let type = sit ? (r < .45 ? 'czysty' : r < .75 ? 'perfumy' : 'kebab') : r < .58 ? 'pot' : r < .8 ? 'perfumy' : 'kebab';
  if (type === 'czysty' && on.filter(q => q.type === 'czysty').length >= MAX_CZYSTY) type = sit ? 'perfumy' : 'pot';   // za dużo czytających = za łatwo
  let pool = free.filter(c => c.type === type);
  if (type === 'czysty') {                                 // Rafał Trzaskowski: najwyżej raz na kurs
    const rafal = !rafalSeen && Math.random() < .3;
    pool = pool.filter(c => (c.id === 'rafal') === rafal);
    if (!pool.length) pool = free.filter(c => c.type === 'czysty' && c.id !== 'rafal');
  }
  if (!pool.length) pool = free.filter(c => c.type === (sit ? 'kebab' : 'pot'));
  if (!pool.length) pool = free.filter(c => c.type !== 'czysty');
  return pool.length ? pick(pool) : null;               // nikt nie pasuje: miejsce zostaje puste
}
function setCast(p, c) {
  const look = Object.assign({ side: Math.random() < .5 ? -1 : 1 }, c.look);
  Object.assign(p, { cast: c, type: c.type, look, rafal: c.id === 'rafal' });
  if (p.rafal) rafalSeen = true;
  return p;
}
function newPass(p, t) {
  Object.assign(p, { st: 'idle', t, emit: 0, closing: 0, fade: 1, leave: false, empty: false, argue: 0, argueT: 0 });
  const c = pickCast(S.ps.filter(q => q !== p && !q.empty && q.cast), p.sit);
  if (!c) return Object.assign(p, { empty: true, cast: null, type: null, rafal: false });
  setCast(p, c);
  if (p.rafal && state === 'run') setTimeout(() => pop('WSIADA RAFAŁ TRZASKOWSKI'), 900);
  return p;
}
function sauceCloud(p) {
  const y = geo(p).hy + 10;
  S.clouds.push({ x: p.cx - 3, y, by: y, r: rand(2.5, 3.5), vx: -(12 + rand(0, 5)) * S.speed, ph: rand(0, 6), kebab: true });
}
function pinkCloud(p) {
  const x = p.cx + (p.look.side > 0 ? 6 : -6), y = torsoTop(p) - 2;
  S.clouds.push({ x, y, by: y, r: rand(3, 4), vx: -(13 + rand(0, 5)) * S.speed, ph: rand(0, 6), pink: true });
}

/* ---------- logika ---------- */
function updPass(p, dt) {
  // przystanek: wysiadanie (zanikanie) i wsiadanie nowego
  if (p.leave) {
    p.fade -= dt * 1.6;
    if (p.fade <= 0) { newPass(p, rand(1.5, 3.5) / S.speed); p.fade = 0; if (!p.empty) p.empty = Math.random() < .2; }
    return;
  }
  if (p.fade < 1) p.fade = Math.min(1, p.fade + dt * 1.6);
  if (p.empty) return;
  p.t -= dt; p.closing = Math.max(0, p.closing - dt);
  if (p.argueT > 0 && (p.argueT -= dt) <= 0) p.argue = 0;   // za długo zwlekałeś z drugim upomnieniem
  if (p.st === 'idle' && p.t <= 0) {
    if (p.type === 'czysty') { p.t = 99; return; }
    const active = S.ps.filter(q => q.st === 'warn' || q.st === 'up' || q.st === 'spritz' || q.st === 'eat').length;
    if (active < maxActive()) { p.st = 'warn'; p.t = (p.type === 'pot' ? .9 : 1.2) * (MOBILE ? MOB_WARN : 1) / Math.sqrt(S.speed); sfx.warn(); maybeTip('start'); }
    else p.t = rand(.3, .8);
  } else if (p.st === 'warn' && p.t <= 0) {
    if (p.type === 'perfumy') { p.st = 'spritz'; p.t = .7; p.emit = 0; }
    else if (p.type === 'kebab') { p.st = 'eat'; p.emit = .1; }
    else { p.st = 'up'; p.emit = .1; }
  } else if (p.st === 'eat') {
    p.emit -= dt;
    if (p.emit <= 0) { p.emit = 1 / S.speed; sauceCloud(p); }
  } else if (p.st === 'spritz') {
    p.emit -= dt;
    if (p.emit <= 0) { p.emit = .22; pinkCloud(p); sfx.perfume(); }
    if (p.t <= 0) { p.st = 'idle'; p.t = rand(5, 9) / S.speed; }
  } else if (p.st === 'up') {
    p.emit -= dt;
    if (p.emit <= 0) {
      p.emit = .95 / S.speed;
      if (S.winHint && !S.winPop) { S.winPop = true; pop('SMRODEK? UCHYL LUFCIK!'); }
      S.clouds.push({ x: armX(p) + 2, y: torsoTop(p) + 3, by: torsoTop(p) + 3, r: rand(2.5, 3.5),
        vx: -(12 + rand(0, 6)) * S.speed, ph: rand(0, 6) });
    }
  } else if (p.st === 'clean' && p.t <= 0) {
    p.st = 'idle'; p.t = rand(2.5, 5) / S.speed;
  } else if (p.st === 'angry' && p.t <= 0) {
    p.st = 'idle'; p.t = rand(.4, 1);   // obrażony szybciej się poci
  }
}

/* przeszkody w przejściu: bagaże, śpiący Pan Henio (bliższy pas), chodząca Pani Halinka (dalszy pas) */
function obstacles() {
  const o = [];
  if (S.bum && !S.bum.out) o.push({ x: S.bum.x, w: 38, lane: 0 });
  if (S.gruby.mode !== 'sit') o.push({ x: S.gruby.x, w: 22, lane: 1 });
  for (const p of S.poops) o.push({ x: p.x, w: 8, lane: 0 });
  const B = S.babcia; if (B && B.mode !== 'sit' && B.mode !== 'out') o.push({ x: B.x, w: 14, lane: 1 });
  return o;
}
// czy krok z x do nx w danym pasie wchodzi na przeszkodę (oddalanie się od niej zawsze wolno)
function blocked(obs, x, nx, lane) {
  return obs.some(o => {
    if (o.lane !== lane) return false;
    const r = o.w / 2 + 6, d0 = Math.abs(x - o.x), d1 = Math.abs(nx - o.x);
    return d1 < r && (x === nx || d1 < d0);
  });
}

function burst(x, y, n, cols, spd = 60) {
  for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: rand(-spd, spd), vy: rand(-spd, spd * .4), l: rand(.3, .6), c: pick(cols), g: 60 });
}

// gracz idzie do x i na miejscu robi akcję ('spray', { win: k }, itp.)
function resolveTask(t) {
  if (!t) return null;
  const tr = t.track;
  if (!tr) return clamp(t.x, CAB + 14, W - 10);
  if (tr === 'mint') return S.mints > 0 ? CAB + 14 : null;
  if (tr === 'babcia') {
    const B = S.babcia;
    if (!B || B.mode === 'out' || B.mode === 'toSeat') return null;
    return clamp(B.mode === 'sit' ? SEAT_X : B.x, CAB + 14, W - 10);
  }
  if (tr === 'dog') {
    const D = S.dog;
    if (!D || D.mode === 'out') return null;
    if (D.mode !== 'squat' && !(S.halt > 0 && !D.justIn)) return null;
    return clamp(D.x, CAB + 14, W - 10);
  }
  if (tr === 'gruby') {
    const G = S.gruby;
    if (t.what === 'gruby') return G.mode === 'sit' ? clamp(SEAT_X, CAB + 14, W - 10) : null;
    return G.mode !== 'sit' && !(G.fresh > 0) ? clamp(G.x, CAB + 14, W - 10) : null;
  }
  if (tr.pass) {
    const p = tr.pass;
    if (p.empty || p.leave || (MOBILE && !['warn', 'up', 'eat', 'spritz'].includes(p.st))) return null;
    return clamp(p.cx, CAB + 14, W - 10);
  }
  if (tr.poop) return S.poops.includes(tr.poop) ? clamp(tr.poop.x, CAB + 14, W - 10) : null;
  if (tr.win !== undefined) return S.win[tr.win] && !(S.win[tr.win].open > 0) ? clamp(WIN_X(tr.win) + 20, CAB + 14, W - 10) : null;
  return clamp(t.x, CAB + 14, W - 10);
}
function sameTask(a, b) {
  if (!a || !b) return false;
  if (a.what !== b.what && !(a.what && b.what && ((a.what.win !== undefined && a.what.win === b.what.win) || (a.what.poop && a.what.poop === b.what.poop)))) return false;
  if (a.track && b.track) {
    if (a.track === b.track) return true;
    if (a.track.pass && b.track.pass) return a.track.pass === b.track.pass;
    if (a.track.poop && b.track.poop) return a.track.poop === b.track.poop;
    if (a.track.win !== undefined && b.track.win !== undefined) return a.track.win === b.track.win;
  }
  return Math.abs((a.x || 0) - (b.x || 0)) < 10;
}
function clearQueue() { P.tx = null; P.onArrive = null; P.track = null; P.queue.length = 0; }
function startTask(t) {
  const rx = resolveTask(t);
  if (rx === null) return false;
  if (Math.abs(rx - P.x) < 5 && !(P.busy > 0 || P.argue > 0)) {
    P.tx = null; P.onArrive = null; P.track = null;
    act(t.what);
    return true;
  }
  P.tx = rx; P.onArrive = t.what; P.track = t;
  return true;
}
function nextQueued() {
  while (P.queue.length) {
    const t = P.queue.shift();
    if (startTask(t)) {
      if (P.tx !== null) return;   // idzie do tego celu; jeśli wykonał od razu, idzie po następny
    }
  }
}
function addRipple(x, y, col = '#ffd84a') { P.taps.push({ x, y, t: .4, col }); }
function enqueue(task, urgent = false) {
  if (task.what === 'straz') { addRipple(task.x, task.y ?? 120, '#4fc3f7'); callStraz(); return; }
  addRipple(task.x, task.y ?? 120, task.col || '#ffd84a');
  if (!MOBILE || urgent || task.what === null) {
    clearQueue();
    startTask(task);
    return;
  }
  const cur = P.tx !== null ? P.track : null;
  if (!cur && !(P.busy > 0 || P.argue > 0)) { startTask(task); return; }
  if (cur && sameTask(cur, task)) return;
  if (P.queue.some(q => sameTask(q, task))) return;
  const maxWait = cur ? MOB_QUEUE - 1 : MOB_QUEUE;
  if (P.queue.length >= maxWait) P.queue[P.queue.length - 1] = task;
  else P.queue.push(task);
}
function goDo(x, what) {
  x = clamp(x, CAB + 14, W - 10);
  P.track = null;
  if (Math.abs(x - P.x) < 4) { P.tx = null; P.onArrive = null; act(what); }
  else { P.tx = x; P.onArrive = what; }
}
// ustąp miejsca Pani Halince: idzie usiąść i przez chwilę nie zamyka okien
// na przystanku (drzwi otwarte) można Panią Halinkę grzecznie wyprosić; wraca po kilku przystankach
// kogo da się wyprosić, gdy otworzą się drzwi (nie tego, kto wsiadł na tym samym przystanku)
function doorsHint() {
  const B = S.babcia, D = S.dog;
  const h = B && !B.justIn && (B.mode === 'walk' || B.mode === 'sit'), d = D && !D.justIn && D.mode !== 'out';
  return h && d ? 'WYPROŚ PANIĄ HALINKĘ I WYPROWADŹ PIKUSIA' : h ? 'MOŻNA WYPROSIĆ PANIĄ HALINKĘ' : d ? 'MOŻNA WYPROWADZIĆ PIKUSIA' : '';
}
function babciaAct() {
  const B = S.babcia;
  if (!B || B.mode === 'out' || B.mode === 'toSeat') return;
  const bx = B.mode === 'sit' ? SEAT_X : B.x;
  if (Math.abs(P.x - bx) > 16) { goDo(bx, 'babcia'); return; }
  if (S.halt > 0 && B.justIn) { sfx.stuck(); pop('DOPIERO WSIADŁAM, MŁODY CZŁOWIEKU!'); }
  else if (S.halt > 0) {
    B.mode = 'out'; B.out = 0; B.x = bx; B.dir = 1; S.babciaBack = S.stop + BABCIA_BACK;
    const pts = 30 * mult(); S.score += pts; sfx.record(); pop(`PANI HALINKO, TO PANI PRZYSTANEK! +${pts}`);
  } else if (B.mode === 'walk') offerSeat();
}
function offerSeat() {
  const B = S.babcia;
  if (!B || B.mode !== 'walk') return;
  if (Math.abs(P.x - B.x) > 16) { goDo(B.x, 'seat'); return; }   // odeszła kawałek: dogoń ją
  if (S.time - (B.stoodT ?? -99) < RESTED_T) { sfx.stuck(); pop('DOPIERO CO SIEDZIAŁAM'); return; }
  if (S.gruby.mode === 'sit') { sfx.stuck(); pop('A GDZIE? PRZECIEŻ ZAJĘTE!'); return; }   // najpierw trzeba zgonić Wieśka
  B.mode = 'toSeat'; B.hook = 0;
  const pts = 20 * mult(); S.score += pts; sfx.ding(3); pop(`DZIĘKUJĘ, SYNKU +${pts}`);
}
// poproś Wieśka, żeby ustąpił miejsca dla seniora: za pierwszym razem się wykręca
function askGruby() {
  const G = S.gruby, B = S.babcia;
  if (G.mode !== 'sit') return;
  if (Math.abs(P.x - SEAT_X) > 18) { goDo(SEAT_X, 'gruby'); return; }
  if (!B || B.mode === 'out') { sfx.stuck(); pop('WIESIEK: A DLA KOGO? NIE WIDZĘ TU STARSZYCH'); return; }
  if (S.time - G.askT > ASK_AGAIN) G.ask = 0;
  G.askT = S.time; P.reach = .3;
  if (++G.ask < (MOBILE ? 1 : 2)) { sfx.stuck(); pop(pick(['CHRRR… (WIESIEK UDAJE, ŻE ŚPI)', 'WIESIEK: NOGA MNIE BOLI', 'WIESIEK: JA ZARAZ WYSIADAM'])); return; }
  Object.assign(G, { mode: 'walk', ask: 0, free: FREE_T, x: SEAT_X - 8, dir: -1, emit: 1, fresh: 0 });
  const pts = 10 * mult(); S.score += pts; sfx.ding(2); pop(`WIESIEK: NO JUŻ, IDĘ SIĘ PRZEJŚĆ +${pts}`);
}
// miętówka dla kierowcy: trzeba podejść pod samą kabinę
function giveMint() {
  if (P.x > CAB + 20) { goDo(CAB + 14, 'mint'); return; }
  if (S.mints <= 0) { sfx.stuck(); pop('MIĘTÓWKI SIĘ SKOŃCZYŁY'); return; }
  S.mints--; S.mintT = 1.2; S.nausea = Math.max(0, S.nausea - MINT_HEAL); P.reach = .35;
  sfx.ding(5); pop('MIĘTÓWKA DLA PANA MIRKA');
}
function act(what) {
  if (what === 'spray') spray();
  else if (what === 'seat') offerSeat();
  else if (what === 'babcia') babciaAct();
  else if (what === 'gruby') askGruby();
  else if (what === 'dog') dogAct();
  else if (what && what.poop) cleanPoop(what.poop);
  else if (what === 'mint') giveMint();
  else if (what && S.win[what.win]) { P.reach = .35; openWindow(what.win); }
}

/* tryb telefonu: trafienie w ramkę celu (ludzie/podłoga) ma pierwszeństwo przed oknem; pas samego lufcika zawsze otwiera okno */
function mobileTap(gx, gy) {
  if (gx < CAB + 6) { enqueue({ x: CAB + 14, y: 110, what: 'mint', track: 'mint', col: '#9ccc3c' }, true); return; }
  // sam górny pas lufcików (ponad głowami i podniesionymi rękami)
  if (gy <= MOB_LUFCIK_Y && gx >= 52) {
    const k = clamp(Math.floor((gx - 54) / 44), 0, 5);
    enqueue({ x: WIN_X(k) + 20, y: WIN_TOP + 12, what: { win: k }, track: { win: k }, col: '#ffd84a' });
    return;
  }
  const cands = mobileTargets().filter(r => !r.win);
  // 1. bezpośrednie trafienie w ramkę aktywnego celu (z marginesem pod palec)
  let best = null, bs = 1e9;
  const pad = 8;
  for (const r of cands) {
    if (gx >= r.x0 - pad && gx <= r.x1 + pad && gy >= r.y0 - pad && gy <= r.y1 + pad) {
      const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
      const d = Math.hypot(gx - cx, (gy - cy) * .5) - (r.prio || 0);
      if (d < bs) { bs = d; best = r; }
    }
  }
  if (best) { enqueue(best.task); return; }
  // 2. klik w szybę (gdy pod palcem nie ma aktywnego pasażera) otwiera okno
  if (gy <= WIN_BOT + 4 && gx >= 52) {
    const k = clamp(Math.floor((gx - 54) / 44), 0, 5);
    enqueue({ x: WIN_X(k) + 20, y: WIN_TOP + 12, what: { win: k }, track: { win: k }, col: '#ffd84a' });
    return;
  }
  // 3. najbliższy aktywny cel w zasięgu palca w poziomie
  for (const r of cands) {
    const d = Math.abs(gx - r.task.x);
    if (d <= MOB_REACH && d - (r.prio || 0) < bs) { bs = d - (r.prio || 0); best = r; }
  }
  if (best) { enqueue(best.task); return; }
  enqueue({ x: gx, y: Math.min(gy, 174), what: null, track: null, col: '#ffffff' });   // nic tu do zrobienia: podejdź, bez psikania na oślep
}
function openWindow(k) {
  const w = S.win[k];
  if (!w || w.open > 0) return;
  w.open = 1; sfx.creak(); S.winHint = false;                         // otwarte, dopóki Pani Halinka go nie zamknie
}
function closeWindow(k, p) {
  const w = S.win[k];
  w.open = 0; w.shut = 0; w.suck = null; sfx.clack();
  if (p) p.closing = .45;                         // ręka w górę do okna
}

/* Pan Henio: wsiada na przystanku, śpi na podłodze i pachnie stale.
   Dezodorant na niego nie działa. Albo go wyprowadzasz na przystanku (drzwi otwarte),
   albo dzwonisz po straż miejską, która zabiera go na następnym przystanku. */
function henioBoards() {
  const x = 290;                                  // zawsze na końcu autobusu
  S.bum = { x, emit: 1.5, out: 0 };
  pop('WSIADA PAN HENIO');
  maybeTip('straz', 'PAN HENIO');
}
function henioLeaves(pts, msg) {
  S.bum.out = 1; S.score += pts; pop(`${msg} +${pts}`);
}
/* Telefon do straży miejskiej: numer 986, potem co zgłaszamy, linia (wyświetlacz w autobusie) i następny przystanek.
   Straż zabiera Pana Henia albo Pikusia na następnym przystanku. Złe zgłoszenie = przyjadą po coś, czego nie ma.
   Gra toczy się dalej: w trakcie rozmowy można chodzić, psikać i otwierać okna. */
const REPORTS = [['AUTOBUS JEDZIE MENELEM', 'henio'], ['PICIE PIWA', 'piwo'], ['BEZPAŃSKI PIES', 'pies']];
const NOT_OURS = ['KEBAB W AUTOBUSIE', 'ŚMIERDZĄCE PACHY', 'ZA DUŻO PERFUM', 'OTWARTE OKNO', 'ZAJĘTE MIEJSCE SENIORA'];
const strazNeeded = () => !!((S.bum && !S.bum.out) || (S.piwo && !S.piwo.out) || (S.dog && S.dog.mode !== 'out'));
const PH = { open: false, num: '', timer: null };
const nextStop = () => STOPS[(S.stop + 1) % STOPS.length];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
function callStraz() {
  if (state !== 'run' || PH.open || S.straz || !strazNeeded()) return;
  PH.open = true; PH.num = '';
  $('phone').hidden = false;
  $('phoneBg').hidden = !MOBILE;
  if (MOBILE) {
    sfx.ring();
    music.rate(musicRate() * .75);
    phStage('what');
  } else phStage('dial');
}
function phoneClose() {
  PH.open = false; clearTimeout(PH.timer);
  $('phone').hidden = true; $('phoneBg').hidden = true;
  if (state === 'run') music.rate(musicRate());
}
function phMsg(html, next, ms) { phStage('msg', html); clearTimeout(PH.timer); PH.timer = setTimeout(next, ms); }
function phStage(stage, html) {
  PH.stage = stage;
  const s = $('phS'), k = $('phK');
  k.innerHTML = ''; k.className = 'ph-keys ' + stage;
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; b.onclick = fn; k.appendChild(b); };
  if (stage === 'dial') {
    s.innerHTML = `WYBIERZ NUMER<br><b>${PH.num || '_'}</b>`;
    for (const d of '123456789*0#') btn(d, '', () => phDigit(d));
    btn('☎', 'call', phCall); btn('⌫', '', () => { PH.num = PH.num.slice(0, -1); phStage('dial'); }); btn('✕', 'hang', phoneClose);
  } else if (stage === 'msg') {
    s.innerHTML = html; btn('✕', 'hang', phoneClose);
  } else if (stage === 'what') {
    s.innerHTML = MOBILE ? `<small>☎ 986 · LINIA ${S.line} (ZWOLNIONE TEMPO)</small>CO ZGŁASZAMY?` : 'STRAŻ MIEJSKA, SŁUCHAM.<br>CO ZGŁASZAMY?';
    shuffle([...REPORTS, ...shuffle(NOT_OURS).slice(0, 1).map(d => [d, null])]).forEach(([label, kind]) => btn(label, 'wide', () => {
      if (!kind) phMsg('TYM SIĘ NIE ZAJMUJEMY.<br>COŚ JESZCZE?', () => phStage('what'), 1300);
      else { PH.kind = kind; phStage(MOBILE ? 'stop' : 'line'); }
    }));
    btn('✕', 'hang', phoneClose);
  } else if (stage === 'line') {
    s.innerHTML = 'KTÓRA LINIA?';
    shuffle([S.line, ...shuffle(LINES.filter(n => n !== S.line)).slice(0, 3)]).forEach(n => btn(String(n), '', () => {
      if (n === S.line) phStage('stop');
      else phMsg(`LINIA ${n}? NIE MA JEJ<br>NA TEJ TRASIE.`, () => phStage('line'), 1500);
    }));
    btn('✕', 'hang', phoneClose);
  } else if (stage === 'stop') {
    s.innerHTML = MOBILE ? `<small>☎ 986 · LINIA ${S.line}</small>NA KTÓRY PRZYSTANEK?` : 'NA KTÓRY PRZYSTANEK<br>MAMY PRZYJECHAĆ?';
    const right = nextStop();
    shuffle([right, ...shuffle(STOPS.filter(n => n !== right)).slice(0, 2)]).forEach(n => btn(n.toUpperCase(), 'wide', () => {
      if (n === nextStop()) {
        S.straz = { kind: PH.kind }; sfx.siren();
        phMsg('PRZYJĘŁAM.<br>JEDZIEMY.', phoneClose, 1000);
      } else phMsg(`STRAŻ POJECHAŁA NA<br>${n.toUpperCase()}.<br>DZWOŃ JESZCZE RAZ.`, phoneClose, 1600);
    }));
    btn('✕', 'hang', phoneClose);
  }
}
function phDigit(d) { if (PH.stage !== 'dial') return; if (PH.num.length < 6) { PH.num += d; sfx.key(d); } phStage('dial'); }
function phCall() {
  if (PH.stage !== 'dial') return;
  const n = PH.num, again = () => { PH.num = ''; phStage('dial'); };
  if (n === '986') { sfx.ring(); phMsg('DZWONI…', () => phStage('what'), 1600); }
  else if (n === '112') phMsg('112, PROSZĘ CZEKAĆ…<br>…<br>TO NIE JEST NAGŁY WYPADEK.<br>STRAŻ MIEJSKA: 986.', again, 2800);
  else if (n === '997') phMsg('POLICJA. NIE NASZA SPRAWA.<br>PROSZĘ DO STRAŻY MIEJSKIEJ.', again, 2200);
  else if (n === '') return;
  else phMsg('NIE MA TAKIEGO NUMERU.', again, 1200);
}

// psiknięcie kogoś, kto nie śmierdzi: pierwsze to pudło, drugie w krótkim czasie to kłótnia
const ARGUE_LINES = ['CO PAN, ŚMIERDZI MI PAN?!', 'JA SIĘ MYJĘ CODZIENNIE!', 'PROSZĘ MNIE NIE PSIKAĆ!', 'PAN SOBIE PSIKNIE!', 'ZARAZ ZADZWONIĘ NA POLICJĘ!'];
function wrongTap(p) {
  S.combo = 0; p.st = 'angry'; p.t = 1;
  if (p.rafal) { S.wrong = 0; sfx.buzz(); pop(p.cast.quip); return; }
  if (S.time - S.wrongT > WRONG_WINDOW) S.wrong = 0;
  S.wrong++; S.wrongT = S.time;
  if (S.wrong >= 2) {
    S.wrong = 0; P.busy = ARGUE_T; P.argue = ARGUE_T; p.t = ARGUE_T; clearQueue();
    pop('KŁÓTNIA: ' + pick(ARGUE_LINES)); sfx.argue();
  } else { sfx.buzz(); pop(p.type === 'czysty' ? p.cast.quip : 'PUDŁO'); }
}

function spray() {
  if (P.cd > 0 || P.argue > 0) return;
  if (S.piwo && !S.piwo.out && Math.abs(P.x - PIWO_X) < 14) {
    P.cd = .4; sfx.stuck(); pop(S.straz ? 'PAN Z PIWKIEM: A NIECH SOBIE JADĄ!' : 'PAN Z PIWKIEM: NA ZDROWIE! (RUSZY GO TYLKO STRAŻ)'); return;
  }
  const poop = S.poops.find(p => Math.abs(P.x - p.x) < 12);
  if (poop) { P.cd = .4; cleanPoop(poop); return; }
  if (S.dog && S.dog.mode !== 'out' && Math.abs(P.x - S.dog.x) < 16 && (S.dog.mode === 'squat' || (S.halt > 0 && !S.dog.justIn))) { P.cd = .4; dogAct(); return; }
  if (S.bum && !S.bum.out && Math.abs(P.x - S.bum.x) < 14) {
    P.cd = .4;
    sfx.stuck(); pop(S.straz ? 'PAN HENIO ŚPI. STRAŻ JUŻ JEDZIE' : 'PAN HENIO ŚPI JAK KAMIEŃ. RUSZY GO TYLKO STRAŻ MIEJSKA');
    return;
  }
  P.cd = .22; P.spray = .25; sfx.psik();
  let target = null, bd = 15;
  for (const p of S.ps) { if (p.empty || p.leave) continue; const d = Math.abs(p.cx - P.x); if (d < bd) { bd = d; target = p; } }
  const G = S.gruby, urgent = target && ['up', 'warn', 'spritz', 'eat'].includes(target.st);
  if (G.mode !== 'sit' && !urgent && Math.abs(P.x - G.x) < 16) {
    P.dir = G.x >= P.x ? 1 : -1;
    burst(G.x, LANE_Y[1] - 40, 12, ['#ffffff', '#cfe8ff', '#bff0ff'], 50);
    if (G.fresh > 0) { pop('WIESIEK JUŻ PACHNIE'); return; }
    G.fresh = 5; const pts = 5 * mult(); S.score += pts; sfx.ding(2); pop(`WIESIEK ODŚWIEŻONY NA CHWILĘ +${pts}`);
    return;
  }
  if (target) P.dir = target.look.side > 0 ? 1 : -1;
  if (target && target.type === 'perfumy' && (target.st === 'warn' || target.st === 'spritz')) {
    if (target.st === 'warn') {                    // zdążyłeś: flakon skonfiskowany
      S.combo++; const pts = 15 * mult(); S.score += pts;
      target.st = 'idle'; target.t = rand(6, 10) / S.speed;
      burst(target.cx, torsoTop(target), 8, ['#f49ac1', '#ffffff'], 50); sfx.ding(S.combo);
      pop(`KONFISKATA +${pts} · ${target.cast.quip}`);
    } else pop('ZA PÓŹNO, JUŻ PSIKNĘŁA');
    P.spray = .25; return;
  }
  if (target && target.type === 'kebab' && (target.st === 'warn' || target.st === 'eat')) {
    P.spray = 0; P.cd = .35;
    if (target.st === 'warn') {                    // zanim zaczął jeść: wystarczy poprosić
      S.combo++; const pts = 15 * mult(); S.score += pts; sfx.ding(S.combo);
      target.st = 'idle'; target.t = rand(6, 10) / S.speed; pop(`PROSZĘ NIE JEŚĆ W AUTOBUSIE +${pts}`);
    } else if (!MOBILE && ++target.argue < 2) {    // już je: na komputerze pierwszy raz się stawia
      target.argueT = 3; sfx.stuck(); pop('ALE JA GŁODNY!');
    } else {
      S.combo++; const pts = 20 * mult(); S.score += pts; sfx.ding(S.combo);
      target.st = 'idle'; target.t = rand(6, 10) / S.speed; target.argue = 0; pop(`${target.cast.quip} +${pts}`);
    }
    return;
  }
  const sx = P.dir > 0 ? P.x + 10 : P.x - 10, sy = P.ly - 72;
  const tx = target ? armX(target) + 2 : sx + P.dir * 10, ty = target ? torsoTop(target) + 3 : sy - 20;
  for (let i = 0; i < 14; i++) {
    const l = rand(.2, .32);
    S.parts.push({ x: sx, y: sy, vx: (tx - sx) / l * rand(.6, 1.1) + rand(-12, 12), vy: (ty - sy) / l * rand(.7, 1.1), l, c: pick(['#ffffff', '#cfe8ff', '#a8d8ff']), g: 0 });
  }
  if (!target) return;
  if (target.type === 'pot' && (target.st === 'up' || target.st === 'warn')) {
    const prev = target.st === 'warn';
    S.combo++;
    const pts = (prev ? 15 : 10) * mult();
    S.score += pts;
    target.st = 'clean'; target.t = 1.1;
    burst(armX(target) + 2, torsoTop(target), 10, ['#ffffff', '#ffd84a', '#bff0ff'], 50);
    sfx.ding(S.combo);
    pop(prev ? `PREWENCJA +${pts}` : `+${pts} · ${target.cast.quip}`);
  } else wrongTap(target);
}

/* Pikuś: bezpański kundel. Biega po przejściu, obwąchuje, a co jakiś czas kuca.
   Kucającego można przegonić. Kupę trzeba zebrać do woreczka, bo smrodzi i leży w przejściu.
   Wyprowadzić go można tylko przy otwartych drzwiach: na przystanku albo gdy Pan Mirek stanie na żądanie. */
function dogBoards() {
  S.dog = { x: 312, tx: rand(120, 260), dir: -1, mode: 'walk', t: 0, next: ri(3, 4), out: 0, justIn: S.halt > 0 };
  sfx.bark(); setTimeout(() => pop('WBIEGA PIKUŚ'), 600);
  maybeTip('dog');
}
function updDog(dt) {
  for (const p of S.poops) if ((p.emit -= dt) <= 0) {
    p.emit = POOP_EVERY / Math.sqrt(S.speed);
    S.clouds.push({ x: p.x + rand(-3, 3), y: 166, by: 166, r: rand(4, 5.5), vx: -(11 + rand(0, 6)) * S.speed, ph: rand(0, 6), big: true });
  }
  const D = S.dog; if (!D) return;
  if (D.mode === 'out') { D.dir = 1; D.x += 110 * dt; D.out += dt; if (D.out > 1.1) S.dog = null; return; }
  D.t -= dt;
  if (D.mode === 'walk') {
    const d = D.tx - D.x; D.dir = d < 0 ? -1 : 1; D.x += D.dir * 36 * dt;
    if (Math.abs(d) < 2) { D.mode = 'sniff'; D.t = rand(.8, 1.8); }
  } else if (D.mode === 'sniff' && D.t <= 0) {
    if (--D.next <= 0 && S.poops.length < 2) { D.mode = 'squat'; D.t = SQUAT_T / Math.sqrt(S.speed); sfx.warn(); }
    else { D.mode = 'walk'; D.tx = rand(70, 300); }
  } else if (D.mode === 'squat' && D.t <= 0) {
    S.poops.push({ x: Math.round(D.x - D.dir * 6), emit: .6 });
    Object.assign(D, { mode: 'walk', tx: rand(70, 300), next: ri(4, 6) }); sfx.plop(); pop('PIKUŚ ZROBIŁ SWOJE');
  }
}
function dogAct() {
  const D = S.dog;
  if (!D || D.mode === 'out') return;
  if (Math.abs(P.x - D.x) > 16) { goDo(D.x, 'dog'); return; }
  if (S.halt > 0 && D.justIn) { sfx.bark(); pop('PIKUŚ DOPIERO WBIEGŁ. NIE NA TYM PRZYSTANKU'); }
  else if (S.halt > 0) {                                // drzwi otwarte: wyprowadź
    D.mode = 'out'; D.out = 0; const pts = 30 * mult(); S.score += pts; sfx.bark(); sfx.record(); pop(`PIKUŚ WYSIADA +${pts}`);
  } else if (D.mode === 'squat') {                      // przegoniony w ostatniej chwili
    Object.assign(D, { mode: 'walk', tx: D.x < 180 ? rand(220, 300) : rand(70, 140), next: ri(3, 5) });
    S.combo++; const pts = 10 * mult(); S.score += pts; sfx.bark(); sfx.ding(S.combo); pop(`SIO, PIKUŚ! +${pts}`);
  } else { sfx.bark(); pop('PIKUŚ MERDA. WYPROWADZISZ GO, GDY OTWORZĄ SIĘ DRZWI'); }
}
function cleanPoop(p) {
  if (!S.poops.includes(p)) return;
  if (Math.abs(P.x - p.x) > 12) { goDo(p.x, { poop: p }); return; }
  S.poops = S.poops.filter(q => q !== p); P.busy = .7; P.bend = .7;
  const pts = 15 * mult(); S.score += pts; sfx.ding(2); burst(p.x, 170, 8, ['#ffffff', '#bff0ff'], 40); pop(`SPRZĄTNIĘTE DO WORECZKA +${pts}`);
}
// prośba do kierowcy o postój na żądanie: raz między przystankami, i tylko gdy w autobusie jest pies
function requestStop() {
  if (state !== 'run' || !S.dog || S.dog.mode === 'out') return;
  if (S.halt > 0) return;
  if (S.reqUsed) { sfx.stuck(); pop('PAN MIREK: JUŻ RAZ STAWAŁEM, TERAZ DO PRZYSTANKU'); return; }
  if (S.stopT < 4) { sfx.stuck(); pop('PAN MIREK: ZARAZ PRZYSTANEK'); return; }
  S.reqUsed = true; S.reqT = 1.4; sfx.bell(); pop('PANIE MIRKU, PIES! PROSZĘ STANĄĆ');
}

/* Pan z Piwkiem: stoi tuż za kabiną, popija z puszki i chucha piwem w stronę kierowcy.
   Zwykły śmierdziel, tyle że nie da się go ani psiknąć, ani wyprosić: ruszy go tylko straż miejska (zgłoszenie „picie piwa”).
   Do przyjazdu straży pomaga uchylone okno nad nim. */
function piwoBoards() { S.piwo = { emit: 2, out: 0 }; setTimeout(() => pop('WSIADA PAN Z PIWKIEM'), 900); maybeTip('straz', 'PAN Z PIWKIEM'); }
function updPiwo(dt) {
  const b = S.piwo; if (!b) return;
  if (b.out) { b.out += dt; if (b.out > 1.5) S.piwo = null; return; }
  if ((b.emit -= dt) <= 0) {
    b.emit = 3.6 / Math.sqrt(S.speed);
    const y = geo({ look: PIWO_LOOK, sit: false }).hy + 9;
    S.clouds.push({ x: PIWO_X - 6, y, by: y, r: rand(3, 4), vx: -(6 + rand(0, 3)) * S.speed, ph: rand(0, 6), beer: true });
  }
}

function update(dt) {
  S.time += dt;
  S.shake = Math.max(0, S.shake - dt);
  if (state === 'end') {
    S.endT -= dt; S.v += (0 - S.v) * Math.min(1, dt * 3); S.scroll += S.v * 45 * S.speed * dt;
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.l -= dt; }
    S.parts = S.parts.filter(q => q.l > 0);
    if (S.endT <= 0) showOver();
    return;
  }
  // przystanki
  if (S.halt > 0) {
    S.halt -= dt;
    if (S.halt <= 1.2 && !S.swapped) {
      S.swapped = true;
      // część wysiada, na ich miejsce wsiadają nowi (albo miejsce zostaje puste); spoceni z ręką w górze jadą dalej
      for (const p of S.ps) if ((p.st === 'idle' || p.st === 'clean' || p.st === 'angry') && (p.empty ? Math.random() < .75 : Math.random() < .45)) p.leave = true;
      for (const b of S.bg) if (Math.random() < .4) b.leave = true;
    }
    if (S.halt <= 0) {
      for (const e of [S.bum, S.babcia, S.dog]) if (e) e.justIn = false;   // odjazd: od następnego postoju można ich wyprosić
      if (S.reqHalt) S.reqHalt = false;                  // postój na żądanie: jedziemy dalej tam, gdzie przerwaliśmy
      else { S.stopT = STOP_EVERY; S.shelterSet = false; if (S.stop === STOPS.length - 1) winGame(); }
    }
  } else {
    S.stopT -= dt;
    if (!S.announced && S.stopT < ANNOUNCE_T) {           // zapowiedź: gong, mrugający wyświetlacz, podpowiedź
      S.announced = true; sfx.gong();
      const hint = doorsHint(); if (hint) pop('ZARAZ PRZYSTANEK: ' + hint, true);
    }
    if (!S.shelterSet && S.stopT < 3) {                  // wiata przystanku: ustaw ją tam, gdzie autobus się zatrzyma
      S.shelterSet = true;
      S.shelterX = (S.scroll + S.stopT * 45 * S.speed + 30 * Math.min(2.3, 1 + (S.stop + 1) * .12)) * NEARF + 170;
    }
    if (S.stopT <= 0) {
      S.stop++; S.halt = S.stop === STOPS.length - 1 ? 3.5 : 2.6; S.swapped = false; S.announced = false;
      S.speed = Math.min(2.3, 1 + S.stop * .12);
      music.rate(musicRate());
      sfx.bell(); sfx.hiss();
      const dh = doorsHint(); banner(STOPS[S.stop % STOPS.length], dh ? 'DRZWI OTWARTE: ' + dh : '');
      if (S.nausea > 1) { S.nausea = Math.max(0, S.nausea - DOOR_HEAL); setTimeout(() => pop('ŚWIEŻE POWIETRZE'), 700); }
      if (S.straz) {                                     // przyjechała straż miejska: zabiera to, co zgłoszono
        const k = S.straz.kind; S.straz = null; sfx.siren();
        if (k === 'henio' && S.bum && !S.bum.out) henioLeaves(40, 'STRAŻ ZABRAŁA PANA HENIA');
        else if (k === 'pies' && S.dog && S.dog.mode !== 'out') { S.dog.mode = 'out'; S.dog.out = 0; S.score += 40; pop('STRAŻ ZABRAŁA PIKUSIA +40'); }
        else if (k === 'piwo' && S.piwo && !S.piwo.out) { S.piwo.out = .01; S.score += 40; pop('STRAŻ ZABRAŁA PANA Z PIWKIEM: MANDAT! +40'); }
        else { S.combo = 0; sfx.buzz(); pop({ pies: 'STRAŻ: A GDZIE TEN PIES? FAŁSZYWE WEZWANIE!', piwo: 'STRAŻ: NIKT TU NIE PIJE. FAŁSZYWE WEZWANIE!', henio: 'STRAŻ: NIKT TU NIE ŚPI. FAŁSZYWE WEZWANIE!' }[k]); }
      }
      let babciaNow = false;
      if (S.stop === BABCIA_FROM || (!S.babcia && S.babciaBack && S.stop >= S.babciaBack)) {
        const back = S.stop !== BABCIA_FROM; S.babciaBack = 0; babciaNow = true;
        S.babcia = { x: 300, dir: -1, v: 16, hook: 0, hk: 0, mode: 'walk', sit: 0, justIn: true };
        setTimeout(() => pop(back ? 'PANI HALINKA WRÓCIŁA' : 'PANI HALINKA PILNUJE OKIEN'), 1200);
        if (!back) maybeTip('babcia');
      }
      // Henio nie wsiada na tym samym przystanku co Halinka
      if (!babciaNow && !S.bum && !S.piwo && S.stop >= HENIO_FROM && Math.random() < .55) henioBoards();
      S.reqUsed = false;
      if (!S.dog && S.stop >= DOG_FROM && S.stop < STOPS.length - 1 && Math.random() < .5) dogBoards();
      if (!S.piwo && !S.bum && S.stop >= PIWO_FROM && S.stop < STOPS.length - 1 && Math.random() < .4) piwoBoards();
      if (S.babcia) S.babcia.v = 16 + (S.stop - BABCIA_FROM) * 4;
    }
  }
  S.v += ((S.halt > 0 ? 0 : 1) - S.v) * Math.min(1, dt * 1.5);
  S.scroll += S.v * 45 * S.speed * dt;

  // Pan Henio
  if (S.bum) {
    if (S.bum.out) { S.bum.out += dt; if (S.bum.out > 2) S.bum = null; }
    else if ((S.bum.emit -= dt) <= 0) {
      S.bum.emit = 1.1 / Math.sqrt(S.speed);
      S.clouds.push({ x: S.bum.x - 6, y: 146, by: 146, r: rand(4, 5), vx: -(9 + rand(0, 4)) * S.speed, ph: rand(0, 6), big: true });
    }
  }

  // gracz
  P.cd = Math.max(0, P.cd - dt); P.spray = Math.max(0, P.spray - dt);
  if (P.busy > 0) { P.busy -= dt; P.tx = null; P.onArrive = null; P.track = null; }
  P.reach = Math.max(0, P.reach - dt); P.argue = Math.max(0, (P.argue || 0) - dt); P.bend = Math.max(0, (P.bend || 0) - dt);
  if (P.taps.length) { for (const tp of P.taps) tp.t -= dt; P.taps = P.taps.filter(tp => tp.t > 0); }
  let mv = 0;
  const ty = LANE_Y[P.lane];
  if (P.ly !== ty) {                                  // przechodzi na drugi pas: wtedy nie idzie w bok
    P.ly += Math.sign(ty - P.ly) * Math.min(Math.abs(ty - P.ly), LANE_SPEED * dt); mv = 1;
  } else if (P.busy > 0) { /* schylony / kłótnia */ } else {
    if (keys.left) mv -= 1;
    if (keys.right) mv += 1;
    if (mv) { clearQueue(); }
    else {
      if (P.tx === null && P.queue.length) nextQueued();
      if (P.tx !== null) {
        if (P.track) {
          const rx = resolveTask(P.track);
          if (rx === null) { P.tx = null; P.onArrive = null; P.track = null; nextQueued(); }
          else P.tx = rx;
        }
        if (P.tx !== null) {
          const d = P.tx - P.x, tol = P.track && (P.track.track === 'babcia' || P.track.track === 'dog' || P.track.track === 'gruby') ? 8 : 3;
          if (Math.abs(d) <= tol) {
            P.x = P.tx; const actNow = P.onArrive;
            P.tx = null; P.onArrive = null; P.track = null;
            act(actNow);
            if (!(P.busy > 0 || P.argue > 0) && P.tx === null) nextQueued();
          } else mv = Math.sign(d);
        }
      }
    }
    if (mv) {
      P.dir = mv;
      const step = mv * Math.min(PSPEED * (MOBILE ? MOB_SPEED : 1) * dt, P.tx !== null ? Math.abs(P.tx - P.x) : 99), nx = P.x + step;
      const obs = obstacles(), other = 1 - P.lane;
      if (!blocked(obs, P.x, nx, P.lane)) P.x = nx;
      else if (!blocked(obs, P.x, P.x, other) && !blocked(obs, P.x, nx, other)) { P.lane = other; sfx.step(); }   // omija bokiem
      else {                                          // oba pasy zastawione
        mv = 0;
        if (S.time - P.sorry > 1.6) { P.sorry = S.time; pop('PRZEPRASZAM!'); sfx.stuck(); }
      }
    }
  }
  P.x = clamp(P.x, CAB + 14, W - 10);
  P.moving = mv !== 0;
  if (P.moving) P.walk += dt;

  for (const p of S.ps) updPass(p, dt);
  updDog(dt);
  updPiwo(dt);
  if (S.reqT > 0 && (S.reqT -= dt) <= 0 && S.halt <= 0 && S.stopT > 2) {   // Pan Mirek staje na żądanie
    S.halt = 2.6; S.reqHalt = true; sfx.hiss(); pop('PAN MIREK STAJE NA ŻĄDANIE: DRZWI OTWARTE');
  }
  {   // Wiesiek zgoniony z fotela chodzi po całym autobusie i smrodzi; wraca, gdy miejsce jest wolne
    const G = S.gruby, bm = S.babcia && S.babcia.mode, taken = bm === 'sit' || bm === 'toSeat';
    if (G.mode !== 'sit') {
      G.fresh = Math.max(0, G.fresh - dt);
      if (bm === 'sit') G.free = 1.2; else if (!taken) G.free -= dt;
      if (G.mode === 'walk' && G.free <= 0 && !taken) G.mode = 'back';
      if (G.mode === 'back' && taken) G.mode = 'walk';
      if (G.mode === 'back') {
        G.dir = 1; G.x += 42 * dt;
        if (G.x >= SEAT_X - 3) { G.mode = 'sit'; G.ask = 0; pop('WIESIEK ZNÓW SIEDZI'); }
      } else {
        G.x += G.dir * 24 * dt;
        if (G.x < 66) { G.x = 66; G.dir = 1; }
        if (G.x > SEAT_X - 16) { G.x = SEAT_X - 16; G.dir = -1; }
      }
      if (G.mode !== 'sit' && G.fresh <= 0 && (G.emit -= dt) <= 0) {
        G.emit = 1.3 / Math.sqrt(S.speed);
        S.clouds.push({ x: G.x - 8, y: LANE_Y[1] - 38, by: LANE_Y[1] - 38, r: rand(3, 4), vx: -(11 + rand(0, 5)) * S.speed, ph: rand(0, 6) });
      }
    }
  }
  for (const b of S.bg) {                              // tło też wysiada i wsiada
    if (b.leave) { b.fade -= dt * 1.6; if (b.fade <= 0) { Object.assign(b, makeBg(b.x)); b.fade = 0; } }
    else if (b.fade < 1) b.fade = Math.min(1, b.fade + dt * 1.6);
  }

  // Pani Halinka: od 4. przystanku chodzi po autobusie i zamyka okna laską
  const B = S.babcia;
  if (B && B.mode === 'out') {                        // wysiada
    B.out += dt; B.x += 30 * dt; if (B.out > 2) S.babcia = null;
  } else if (B && B.mode === 'toSeat') {                     // idzie usiąść
    B.dir = B.x > SEAT_X ? -1 : 1; B.x += B.dir * 45 * dt;
    if (Math.abs(B.x - SEAT_X) < 2) { B.x = SEAT_X; B.mode = 'sit'; B.sit = SIT_T / (1 + (S.stop - BABCIA_FROM) * .1); }
  } else if (B && B.mode === 'sit') {
    B.sit -= dt;
    if (B.sit <= 0) { B.mode = 'walk'; B.dir = -1; B.x = SEAT_X - 4; B.stoodT = S.time; pop('NO, POSIEDZIAŁAM'); }
  } else if (B) {
    if (B.hook > 0) { B.hook -= dt; if (!B.shut && B.hook < HOOK_T * .5) { B.shut = true; closeWindow(B.hk, null); } }   // lufcik zamyka się w połowie ruchu
    else {
      B.x += B.dir * B.v * dt;
      if (B.x < 64) { B.x = 64; B.dir = 1; } if (B.x > 300) { B.x = 300; B.dir = -1; }
      const k = Math.floor((B.x - 54) / 44), w = S.win[k];
      if (w && w.open > 0 && Math.abs(B.x - (WIN_X(k) + 20)) < 8) { B.hook = HOOK_T; B.hk = k; B.shut = false; pop('PRZECIĄG!'); }
    }
  }
  for (const c of S.clouds) {
    const k = Math.floor((c.x - 56) / 44), w = S.win[k];
    const under = w && w.open > 0 && c.x >= WIN_X(k) - 2 && c.x <= WIN_X(k) + WIN_W + 2;
    // przeciąg: szpara w uchylonym oknie jest mała, więc wciąga tylko jeden smrodek naraz; reszta przelatuje dołem
    if (under && (!w.suck || w.suck === c || w.suck.dead)) {
      w.suck = c;
      c.x += c.vx * .25 * dt; c.by -= SUCK_UP * dt; c.y = c.by;
      if (c.y < WIN_TOP + 14) {
        c.dead = true; w.suck = null; S.score += 3 * mult();
        burst(c.x, c.y, 6, ['#ffffff', '#d8f4ff']); sfx.whoosh();
      }
      continue;
    }
    if (w && w.suck === c) w.suck = null;   // wypadł spod okna
    c.x += c.vx * dt; c.by += (76 - c.by) * dt * .25;
    c.y = c.by + Math.sin(S.time * 3 + c.ph) * 2;
    c.r = Math.min(7, c.r + dt * 1.1);
    if (c.x < CAB + 4) {
      c.dead = true; S.nausea += NAUSEA_HIT * (MOBILE ? MOB_NAUSEA : 1); S.shake = .18; sfx.cough();
      burst(CAB + 2, c.y, 6, ['#9ccc3c', '#6b8f2a']);
    }
  }
  S.clouds = S.clouds.filter(c => !c.dead);
  S.nausea = Math.max(0, S.nausea - dt * NAUSEA_HEAL);

  for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.l -= dt; }
  S.parts = S.parts.filter(q => q.l > 0);

  if (S.nausea >= 100) endGame();
}

/* ---------- rysowanie ---------- */
function bubble(x, y, s, bg, fg) {
  const w = s.length * 4 + 3;
  R(x - (w >> 1) - 1, y - 1, w + 2, 9, OUT);
  R(x - (w >> 1), y, w, 7, bg);
  R(x - 1, y + 7, 3, 2, OUT); R(x, y + 7, 1, 1, bg);
  text(x - (w >> 1) + 2, y + 1, s, fg);
}

/* --- za oknem --- */
function zoneNow() { return ZONES[Math.min(S.stop, ZONES.length - 1)]; }
function makeMid(z, x) {
  const it = { x, seed: ri(1, 999), gap: ri(0, 3) };
  it.kind = pick({ centrum: ['office', 'office', 'mdm', 'kamienica'], aleja: ['kamienica', 'kamienica', 'kamienica', 'mdm'],
    bloki: ['blok', 'blok', 'pawilon'], praga: ['cegla', 'cegla', 'kamienica', 'pawilon'], most: ['river'],
    zajezdnia: ['hala', 'garaze', 'las'] }[z]);
  if (z === 'praga' && !SCN.sklad && x > S.scroll + W) { SCN.sklad = true; it.kind = 'cegla'; it.sign = 'SKLAD BUTELEK'; }
  switch (it.kind) {
    case 'office': it.w = ri(22, 34); it.h = ri(28, 38); it.c = pick(['#5fb3c8', '#6c9fd8', '#58a89a', '#7fb8d8']); break;
    case 'mdm': it.w = ri(40, 56); it.h = ri(24, 30); it.c = pick(['#e6d8ba', '#dccfb0', '#e8dcc8']); break;
    case 'kamienica': it.w = ri(26, 38); it.h = ri(20, 29); it.c = pick(['#f0d9a0', '#e8b8a0', '#cfe0b0', '#f2e4c8', '#e0c8e0', '#f5c8a8']);
      it.roof = pick(['#a8453a', '#7a5a4a', '#5a6a7a']); it.awn = pick([null, '#d8323a', '#3a7a3a', '#2a6ad8']); break;
    case 'blok': it.w = ri(54, 78); it.h = ri(28, 38); it.c = '#ecebe4'; it.acc = pick(['#f0a860', '#8cc8a0', '#f0d060', '#e89090', '#90b8e0']); break;
    case 'pawilon': it.sign = pick(['KEBAB', 'PIWO', 'LOMBARD', 'WARZYWA', 'PIEROGI', 'KSERO', 'LODY', '24H']);
      it.w = Math.max(26, it.sign.length * 4 + 8); it.h = ri(9, 12); it.c = pick(['#e8dcc8', '#cfe0b0', '#e0c8e0']);
      it.neon = pick(['#ffd84a', '#ff7ab8', '#6fe0c0', '#ffffff']); it.gap = ri(4, 14); break;
    case 'cegla': it.w = it.sign ? 62 : ri(28, 40); it.h = it.sign ? 30 : ri(22, 32); it.c = pick(['#a8563e', '#9a4a36', '#b0624a']);
      it.mural = !it.sign && Math.random() < .4; break;
    case 'river': it.w = 48; it.gap = 0; it.umb = pick([null, '#e5533b', '#ffd84a', '#3aa8d8']); it.boat = Math.random() < .2;
      if (!SCN.stadion && x > S.scroll + W + 60) { SCN.stadion = true; it.stadion = true; } break;
    case 'hala': it.w = 72; it.h = 18; it.c = '#b8bcc0'; it.gap = ri(6, 20); break;
    case 'garaze': it.w = 40; it.h = 9; it.c = '#c8c0b0'; break;
    case 'las': it.w = 40; it.h = 20; it.c = '#3d8030'; it.gap = 0; break;
  }
  return it;
}
function drawMid(it, x) {
  const w = it.w, h = it.h, c = it.c, y = HZ - h, d = c && shade(c, .82), l = c && shade(c, 1.1);
  switch (it.kind) {
    case 'office':
      R(x, y, w, h, c); R(x, y, 2, h, d); R(x + w - 3, y, 2, h, l);
      for (let yy = y + 3; yy < HZ; yy += 4) R(x, yy, w, 1, d);
      for (let xx = 5; xx < w - 3; xx += 6) R(x + xx, y, 1, h, d);
      R(x + 3, y + 1, 2, h - 1, 'rgba(255,255,255,.2)');
      if (it.seed % 3 === 0) { R(x + (w >> 1), y - 6, 1, 6, '#667788'); R(x + (w >> 1), y - 6, 1, 1, '#e5533b'); }
      break;
    case 'mdm':
      R(x, y, w, h, c); R(x, y, 2, h, d);
      R(x - 1, y, w + 2, 2, d); R(x + 2, y - 3, w - 4, 3, c); R(x + 2, y - 3, w - 4, 1, l);
      for (let yy = y + 4; yy < HZ - 10; yy += 6) for (let xx = 4; xx <= w - 6; xx += 5)
        R(x + xx, yy, 2, 3, ((xx * 13 + yy * 7 + it.seed) % 7) < 2 ? '#f8f0c8' : '#5a6a80');
      R(x, HZ - 9, w, 1, d);
      for (let xx = 2; xx < w - 4; xx += 6) R(x + xx, HZ - 7, 4, 7, '#4a4038');           // podcienia
      break;
    case 'kamienica':
      R(x, y, w, h, c); R(x, y, 2, h, d);
      R(x - 1, y - 1, w + 2, 2, l); R(x, y - 5, w, 4, it.roof); R(x + 1, y - 6, w - 2, 1, it.roof);
      for (let xx = 5; xx < w - 6; xx += 9) { R(x + xx, y - 5, 3, 3, l); R(x + xx + 1, y - 4, 1, 2, '#3a4658'); }   // lukarny
      for (let yy = y + 3; yy < HZ - 12; yy += 7) for (let xx = 4; xx <= w - 7; xx += 7) {
        R(x + xx - 1, yy - 1, 5, 6, l); R(x + xx, yy, 3, 4, ((xx + yy + it.seed) % 5) ? '#4a5a70' : '#f8f0c8');
        if ((xx + yy + it.seed) % 3 === 0) R(x + xx - 2, yy + 5, 7, 1, '#3a3a40');       // balkon
      }
      R(x, HZ - 8, w, 8, d); R(x + 2, HZ - 6, w - 4, 6, '#3a4658');                     // witryna
      if (it.awn) for (let xx = 2; xx < w - 2; xx += 2) R(x + xx, HZ - 8, 2, 3, (xx >> 1) % 2 ? it.awn : '#f8f8f0');
      break;
    case 'blok':
      R(x, y, w, h, c); R(x, y, w, 1, '#b8b8b0'); R(x, y, 2, h, d);
      for (let xx = 6; xx < w - 8; xx += 14) R(x + xx, y + 2, 6, h - 2, it.acc);         // kolorowe piony balkonów
      for (let yy = y + 3; yy < HZ - 2; yy += 5) {
        R(x, yy + 3, w, 1, '#d4d4cc');                                                 // łączenia wielkiej płyty
        for (let xx = 6; xx < w - 8; xx += 14) {
          R(x + xx + 1, yy, 4, 2, '#4a5a70'); R(x + xx, yy + 2, 6, 1, shade(it.acc, .7));
          R(x + xx + 8, yy, 3, 2, ((xx + yy + it.seed) % 6) ? '#55657a' : '#f8f0c8');
        }
      }
      R(x + 4, y - 4, 1, 4, '#667788'); R(x + 2, y - 4, 5, 1, '#667788'); R(x + w - 10, y - 2, 3, 2, '#aaaaaa');   // antena, talerz
      break;
    case 'pawilon':
      R(x, y, w, h, c); R(x - 1, y, w + 2, 2, d); R(x + 2, y + 4, w - 4, h - 4, '#3a4658'); R(x + 4, y + 5, 3, h - 5, '#55657a');
      R(x + 1, y - 7, it.sign.length * 4 + 3, 7, '#22222c'); text(x + 3, y - 6, it.sign, it.neon);
      break;
    case 'cegla': {
      R(x, y, w, h, c); R(x, y, 2, h, d);
      for (let yy = y + 1; yy < HZ; yy += 2) for (let xx = (yy & 2) ? 0 : 2; xx < w - 1; xx += 5) R(x + xx, yy, 2, 1, d);   // cegły
      R(x - 1, y - 1, w + 2, 2, '#6a3a2e');
      let wy = y + 4;
      if (it.sign) { R(x + 3, y + 3, it.sign.length * 4 + 3, 7, '#1c1c24'); text(x + 5, y + 4, it.sign, '#ffd84a'); wy = y + 13; }
      if (it.mural) {                                                                  // mural na ślepej ścianie
        R(x + 4, y + 4, w - 8, h - 14, '#e8dcc0'); R(x + 7, y + 7, 6, 6, '#e5533b'); R(x + 12, y + 10, w - 20, 3, '#2a6ad8');
        R(x + w - 12, y + 6, 4, h - 18, '#f2c230');
      } else for (let yy = wy; yy < HZ - 11; yy += 7) for (let xx = 4; xx <= w - 8; xx += 8) {
        R(x + xx - 1, yy - 1, 5, 6, '#d8c8a8'); R(x + xx, yy, 3, 4, ((xx + yy + it.seed) % 5) ? '#3a4050' : '#f8f0c8');
      }
      R(x + (w >> 1) - 3, HZ - 9, 7, 9, '#2a2228'); R(x + (w >> 1) - 2, HZ - 10, 5, 1, '#2a2228');     // brama
      break; }
    case 'river':
      R(x, 51, w, 5, '#6fae5c'); for (let i = 0; i < w; i += 6) R(x + i, 50 - ((i + it.seed) % 3), 5, 3, '#6fae5c');   // drugi brzeg
      R(x, 55, w, 2, '#ead9a0');                                                        // plaża
      if (it.stadion) {                                                                // biało-czerwony stadion
        R(x + 2, 42, 42, 10, '#f4f4f0'); for (let i = 0; i < 42; i += 4) R(x + 2 + i, 42, 2, 10, '#d8323a');
        R(x + 4, 40, 38, 2, '#e4e4e4'); R(x + 22, 33, 1, 7, '#b8b8b8');
      }
      if (it.umb) { R(x + 12, 53, 1, 3, '#f4f4f0'); R(x + 9, 52, 7, 1, it.umb); R(x + 10, 51, 5, 1, it.umb); }
      R(x, 57, w, 12, '#3f93c0'); R(x, 57, w, 1, '#6fb8dc');
      for (let i = 0; i < 4; i++) R(x + ((i * 13 + it.seed + (S.time * 5 | 0)) % (w - 4)), 59 + (i * 3) % 9, 4, 1, '#8fd0ea');
      if (it.boat) { R(x + 20, 62, 10, 2, '#f4f4f0'); R(x + 24, 57, 1, 5, '#f4f4f0'); R(x + 25, 58, 3, 3, '#e5533b'); }
      break;
    case 'hala':
      R(x, y, w, h, c); for (let i = 0; i < w; i += 12) { R(x + i, y - 3, 12, 3, d); R(x + i, y - 4, 4, 1, d); }
      for (let i = 4; i < w - 14; i += 22) { R(x + i, y + 4, 16, h - 4, '#3a4050'); R(x + i + 1, y + 6, 14, 5, '#f2c230'); R(x + i + 1, y + 11, 14, 3, '#d8323a'); R(x + i + 3, y + 7, 10, 2, '#2a3442'); }
      break;
    case 'garaze':
      R(x, y, w, h, c); R(x, y, w, 1, d);
      for (let i = 1; i < w - 8; i += 10) R(x + i, y + 2, 8, h - 2, ['#8a9a5a', '#6a8ab0', '#b07a5a', '#9a9a9a'][(i + it.seed) % 4]);
      break;
    case 'las':
      for (let i = 0; i < w; i += 8) { const t = 8 + ((i * 7 + it.seed) % 9); R(x + i, HZ - t, 9, t, (i / 8) % 2 ? '#3d8030' : '#4a9238'); R(x + i + 2, HZ - t - 2, 5, 2, '#4a9238'); }
      break;
  }
}
function makeNear(z, x) {
  const it = { x, gap: ri(44, 88), seed: ri(1, 999) };
  if (z === 'most') { it.kind = 'rail'; it.gap = 24; it.tower = SCN.mostN === 5 || SCN.mostN === 34; SCN.mostN++; return it; }
  SCN.mostN = 0;
  it.kind = pick({ centrum: ['lamp', 'tree', 'lamp', 'bus', 'znak'], aleja: ['tree', 'tree', 'tree', 'lamp'],
    bloki: ['tree', 'trzepak', 'lamp', 'tree'], praga: ['lamp', 'kapliczka', 'tree', 'lamp'], zajezdnia: ['tree', 'lamp', 'bus'] }[z]);
  if (z === 'aleja') it.gap = ri(28, 50);
  return it;
}
function drawNear(it, x) {
  switch (it.kind) {
    case 'tree': { const r = 6 + it.seed % 4, ty = 60 - r * 2;
      R(x, 58, 2, 11, '#6a4a2e');
      R(x - r + 2, ty, r * 2 - 2, r * 2 - 1, '#4f9a3c'); R(x - r, ty + 3, r * 2 + 2, r * 2 - 7, '#4f9a3c');
      R(x - r + 4, ty - 2, r * 2 - 6, 2, '#62b04a'); R(x - r + 3, ty + 1, 5, 3, '#7cc85e'); R(x - r + 2, 57, r * 2 - 2, 2, '#3d8030');
      break; }
    case 'lamp': R(x, 38, 1, 31, '#4a4f58'); R(x - 4, 37, 5, 1, '#4a4f58'); R(x - 5, 38, 3, 2, '#f8f0c8'); break;
    case 'trzepak': R(x, 57, 1, 12, '#3a6a4a'); R(x + 11, 57, 1, 12, '#3a6a4a'); R(x, 57, 12, 1, '#3a6a4a'); R(x, 62, 12, 1, '#3a6a4a'); break;
    case 'kapliczka': R(x, 60, 1, 9, '#8a6a4a'); R(x - 3, 52, 7, 8, '#f4f4f0'); R(x - 4, 50, 9, 2, '#a8453a'); R(x - 1, 54, 3, 4, '#6aa0e0');
      R(x - 2, 60, 1, 1, '#e5533b'); R(x + 2, 60, 1, 1, '#ffd84a'); break;
    case 'znak': R(x, 50, 1, 19, '#8a8f96'); R(x - 3, 44, 7, 7, '#2a6ad8'); R(x - 1, 46, 3, 3, '#ffffff'); break;
    case 'bus': R(x, 53, 46, 16, '#f2c230'); R(x, 53, 46, 1, '#f8dc70'); R(x + 1, 56, 44, 7, '#2a3442');
      for (let i = 9; i < 44; i += 9) R(x + i, 56, 1, 7, '#f2c230'); R(x, 66, 46, 3, '#d8323a'); R(x + 2, 54, 10, 1, '#ff9a2a'); break;
    case 'rail':
      R(x, 61, 24, 2, '#59606a'); for (let i = 1; i < 24; i += 4) R(x + i, 63, 1, 6, '#59606a');
      if (it.seed % 3 === 0) { R(x + 11, 36, 2, 25, '#3e444e'); R(x + 8, 34, 8, 2, '#3e444e'); R(x + 10, 31, 4, 3, '#f8f0c8'); }
      if (it.tower) {                                                                  // wieżyca mostu
        R(x, 32, 20, 37, '#cfc6ae'); R(x, 32, 3, 37, '#b0a890'); R(x - 1, 30, 22, 3, '#b0a890');
        for (let i = 0; i < 5; i++) R(x + 9 - i * 2, 20 + i * 2, 2 + i * 4, 2, '#6a4a3a');
        R(x + 9, 15, 2, 5, '#6a4a3a');
        R(x + 8, 40, 4, 7, '#3a4050'); R(x + 8, 54, 4, 7, '#3a4050');
      }
      break;
  }
}
function genScenery() {
  const z = zoneNow();
  while (SCN.midX < S.scroll + W + 90) { const it = makeMid(z, SCN.midX); SCN.mid.push(it); SCN.midX += it.w + it.gap; }
  while (SCN.nearX < S.scroll * NEARF + W + 60) { const it = makeNear(z, SCN.nearX); SCN.near.push(it); SCN.nearX += it.gap; }
  if (SCN.mid.length > 40) SCN.mid = SCN.mid.filter(i => i.x + i.w > S.scroll - 20);
  if (SCN.near.length > 40) SCN.near = SCN.near.filter(i => i.x > S.scroll * NEARF - 80);
}
function drawSkyline(off) {                               // daleka panorama Śródmieścia w letniej mgiełce
  const a = '#8fb9de', b = '#7dabd6', c = '#a8c9e6';
  for (const k of [0, SKYLINE_W]) {
    const x = Math.round(k - off);
    if (x > W || x + SKYLINE_W < 0) continue;
    for (let i = 0; i < SKYLINE_W; i += 14) R(x + i, HZ - 7 - (i * 7 % 5), 10, 8 + (i * 7 % 5), c);
    R(x + 22, HZ - 14, 7, 14, c); R(x + 30, HZ - 20, 8, 20, a);
    const p = x + 60;                                     // Pałac Kultury
    R(p, HZ - 13, 30, 13, b); R(p + 1, HZ - 17, 5, 4, b); R(p + 24, HZ - 17, 5, 4, b);
    R(p + 9, HZ - 26, 12, 13, b); R(p + 11, HZ - 31, 8, 5, b); R(p + 13, HZ - 35, 4, 4, b); R(p + 14, HZ - 40, 2, 5, b);
    R(p + 14, HZ - 29, 2, 2, '#e4eef6');
    R(x + 110, HZ - 31, 9, 31, a); R(x + 114, HZ - 38, 1, 7, a);                        // wieżowiec z iglicą
    R(x + 126, HZ - 24, 10, 24, c);
    for (let i = 0; i < 5; i++) R(x + 142 + i * 2, HZ - 20 - i * 2, 2, 20 + i * 2, a);   // „żagiel”
    R(x + 170, HZ - 27, 8, 27, c); R(x + 173, HZ - 30, 2, 3, c);
    R(x + 250, HZ - 24, 1, 24, b); R(x + 243, HZ - 24, 18, 1, b); R(x + 245, HZ - 22, 1, 4, b);   // żuraw budowlany
    R(x + 300, HZ - 16, 12, 16, a); R(x + 340, HZ - 12, 16, 12, c);
  }
}
function drawShelter(x) {                                 // wiata przystankowa
  R(x - 26, 46, 1, 23, '#4a4e58'); R(x + 27, 46, 1, 23, '#4a4e58');
  R(x - 25, 48, 36, 21, 'rgba(210,235,248,.5)'); R(x - 22, 49, 2, 20, 'rgba(255,255,255,.35)');
  R(x + 12, 48, 14, 21, '#f4f4f0'); R(x + 13, 49, 12, 13, '#ff7ab8'); R(x + 15, 51, 8, 4, '#ffd84a'); R(x + 16, 57, 6, 3, '#ffffff');   // citylight
  R(x - 21, 63, 28, 2, '#8a6a4a'); R(x - 19, 65, 1, 4, '#4a4e58'); R(x + 4, 65, 1, 4, '#4a4e58');                                  // ławka
  R(x - 14, 51, 5, 5, '#e0a982'); R(x - 14, 50, 5, 2, '#5a3a1e'); R(x - 15, 56, 7, 9, '#e5533b');                                   // czekający
  R(x - 2, 53, 5, 5, '#f1c7a5'); R(x - 2, 52, 5, 2, '#c9a15a'); R(x - 3, 58, 7, 11, '#3a7a68');
  R(x - 28, 43, 58, 2, '#4a4e58'); R(x - 28, 45, 58, 1, '#2e3138');                                                              // dach
  R(x + 36, 38, 1, 31, '#8a8f96'); R(x + 32, 34, 9, 9, '#d8323a'); R(x + 32, 34, 9, 3, '#f2c230'); R(x + 34, 38, 5, 3, '#ffffff');   // słupek
}

/* --- wnętrze autobusu: statyczne, więc rysowane raz do pamięci --- */
const intC = mk(W, H), intX = intC.getContext('2d'), frontC = mk(W, H), frontX = frontC.getContext('2d');
let intReady = false;
const POLES = [142, 185, 230, 273];
// fotel przodem do kierunku jazdy (czyli w lewo, do kierowcy), widziany z boku: oparcie za plecami po prawej
function seatArt(cx, senior) {
  const c = senior ? '#2f6f8f' : '#27376b', d = shade(c, .72), l = shade(c, 1.3), T = SEAT_Y - 37;
  R(cx + 14, T - 4, 2, 5, '#f2c230'); R(cx + 12, T - 4, 4, 1, '#f2c230');                 // uchwyt na rogu oparcia
  R(cx + 10, T, 7, SEAT_Y + 5 - T, c); R(cx + 15, T, 2, SEAT_Y + 5 - T, d); R(cx + 10, T, 7, 1, l); R(cx + 9, T + 8, 1, SEAT_Y - T - 8, c);
  for (let i = 0; i < 9; i++) R(cx + 11 + (i * 2) % 4, T + 4 + i * 4, 1, 1, ['#f2c230', '#e5533b', '#6fc3e0', '#f4f4f0'][i % 4]);   // wzorek tapicerki
  R(cx - 14, SEAT_Y, 28, 5, l); R(cx - 14, SEAT_Y + 5, 28, 3, d); R(cx - 14, SEAT_Y, 1, 5, c);   // siedzisko
  R(cx - 1, SEAT_Y + 8, 6, 4, '#7c828c'); R(cx - 6, FY - 2, 16, 2, '#646a74');               // noga fotela
}
// fotel w tle widziany z boku: oparcie za plecami pasażera, który patrzy w lewo (do przodu)
function bgSeatArt(x) {
  const c = '#3d4c7e', d = '#2f3c66', l = '#52639a';
  R(x + 7, 87, 2, 4, '#d9ae2c');                                      // uchwyt
  R(x + 5, 90, 5, 31, c); R(x + 8, 90, 2, 31, d); R(x + 5, 90, 5, 1, l); R(x + 4, 96, 1, 22, c);
  R(x - 8, 119, 17, 4, l); R(x - 8, 123, 17, 2, d);
  R(x - 1, 125, 4, 9, '#878d97'); R(x - 4, 132, 10, 2, '#6a6f79');
  R(x - 9, WALL_BOT, 20, 2, 'rgba(0,0,0,.18)');
}
function buildInterior() {
  const prev = ctx; ctx = intX; ctx.clearRect(0, 0, W, H);
  // sufit: lampy i klapa dachowa
  R(0, 0, W, 16, '#d5d8da'); R(0, 14, W, 2, '#b4b8bd');
  for (const x of [58, 128, 250]) { R(x, 5, 44, 4, '#fbf8e6'); R(x, 9, 44, 1, '#e4dfc4'); }
  R(190, 2, 28, 11, '#c2c6ca'); R(192, 4, 24, 7, '#aeb3b8'); R(202, 6, 4, 3, '#d8323a');
  // pas z reklamami nad oknami
  R(0, 16, W, WIN_TOP - 16, '#c8ccd0'); R(0, 26, W, 1, '#b4b8bd');
  for (let x = CAB + 6; x < W; x += 5) R(x, 28, 3, 1, '#9aa0a6');   // nawiewy
  if (!MOBILE) ADS.forEach((a, i) => { const x = WIN_X(i) + 3; R(x, 16, 34, 8, a.bg); R(x, 16, 34, 1, shade(a.bg, 1.2)); text(x + ((35 - a.t.length * 4) >> 1), 17, a.t, a.fg); });
  // ściana pod oknami: szary laminat, pasek w barwach miasta, kratka nagrzewnicy
  R(CAB, WIN_BOT, W, 2, '#34373e');
  R(CAB, WIN_BOT + 2, W, 96 - WIN_BOT, '#e3e6e8'); R(CAB, WIN_BOT + 2, W, 1, '#f4f6f7');
  R(CAB, 98, W, 2, '#d8323a'); R(CAB, 100, W, 1, '#f2c230');
  R(CAB, 101, W, WALL_BOT - 101, '#c6cbd0'); R(CAB, WALL_BOT - 9, W, 9, '#aab0b7'); R(CAB, WALL_BOT - 9, W, 1, '#9298a0');
  for (let x = CAB + 3; x < W; x += 3) R(x, WALL_BOT - 7, 1, 5, '#8e949c');
  // podłoga: antypoślizgowa wykładzina i żółta krawędź
  R(CAB, WALL_BOT, W, H - WALL_BOT, '#3b3d46'); R(CAB, WALL_BOT, W, 14, '#44464f'); R(CAB, WALL_BOT, W, 6, '#4b4d57');   // dalej = jaśniej
  R(CAB, WALL_BOT, W, 1, '#f2c230'); R(CAB, WALL_BOT + 1, W, 2, '#2c2e36');
  for (let y = WALL_BOT + 5, s = 4; y < H; y += s, s += .35) for (let x = CAB + 1 + ((y * 5 | 0) % 7); x < W; x += 7) R(x, y | 0, 1, 1, (x + (y | 0)) % 3 ? '#484b55' : '#565a66');
  R(CAB, 157, W, 1, '#34363e');                          // spoina wykładziny wzdłuż przejścia
  // plamy słońca wpadającego przez okna
  WINS.forEach(k => { const x = WIN_X(k) + 12; R(x, WIN_BOT + 3, 30, 95 - WIN_BOT, 'rgba(255,236,160,.25)'); R(x + 6, 101, 30, WALL_BOT - 101, 'rgba(255,226,140,.15)'); R(x + 14, WALL_BOT + 3, 32, H - WALL_BOT - 3, 'rgba(255,230,150,.09)'); });
  // słupki okienne, lufciki, refleksy na szybach
  for (let k = 0; k <= 6; k++) R(52 + 44 * k, WIN_TOP, 4, WIN_BOT - WIN_TOP, '#34373e');
  R(CAB, WIN_TOP, 4, WIN_BOT - WIN_TOP, '#34373e'); R(CAB, WIN_TOP - 1, W, 1, '#34373e');
  WINS.forEach(k => { const x = WIN_X(k);
    R(x, WIN_TOP + 13, WIN_W, 2, '#34373e'); R(x + 18, WIN_TOP + 12, 4, 1, '#f2c230');
    R(x + 5, WIN_TOP + 16, 3, 24, 'rgba(255,255,255,.13)'); R(x + 10, WIN_TOP + 16, 1, 24, 'rgba(255,255,255,.13)');
    R(x + 5, WIN_TOP + 1, 3, 11, 'rgba(255,255,255,.13)'); });
  for (let k = 1; k <= 6; k++) { const x = 52 + 44 * k; R(x, WIN_BOT + 4, 4, 7, '#f2c230'); R(x + 1, WIN_BOT + 5, 2, 3, '#d8323a'); }   // przyciski STOP
  // miejsce dla seniora: piktogram
  ctx.translate(0, WIN_BOT - 71);
  R(SEAT_X - 5, 75, 10, 11, '#2a5ab0'); R(SEAT_X - 2, 77, 2, 2, '#ffffff'); R(SEAT_X - 3, 79, 4, 4, '#ffffff'); R(SEAT_X + 2, 80, 1, 5, '#ffffff'); R(SEAT_X - 3, 83, 1, 2, '#ffffff'); R(SEAT_X, 83, 1, 2, '#ffffff');
  ctx.translate(0, 71 - WIN_BOT);
  for (const x of BGX) bgSeatArt(x);                     // fotele pod oknami (przodem do kierunku jazdy)
  ctx = frontX; ctx.clearRect(0, 0, W, H);
  for (const x of [SEAT_X, ...SLOTS.filter((_, i) => SEATED[i])]) R(x - 16, FY - 1, 32, 3, 'rgba(0,0,0,.25)');
  // siedzenia
  outlined(SEAT_X - 48, 60, () => seatArt(SEAT_X, true));
  SLOTS.forEach((cx, i) => { if (SEATED[i]) outlined(cx - 48, 60, () => seatArt(cx, false)); });
  // żółte poręcze i kasownik
  R(CAB, RAILY, W, 2, '#f2c230'); R(CAB, RAILY + 2, W, 1, '#c9981a');
  for (const x of POLES) { R(x, RAILY + 2, 2, 144 - RAILY, '#f2c230'); R(x + 2, RAILY + 2, 1, 144 - RAILY, '#c9981a'); R(x - 1, 143, 5, 3, '#6a6e78'); }
  const kx = POLES[1]; R(kx - 4, 86, 10, 14, OUT); R(kx - 3, 87, 8, 12, '#f2a020'); R(kx - 2, 89, 6, 3, '#22262e'); R(kx - 1, 94, 4, 1, '#22262e'); R(kx + 3, 96, 1, 1, '#6fe06f');
  ctx = prev;
}

/* --- pasażerowie w tle: siedzą pod oknami, żyją własnym życiem, nie biorą udziału w grze --- */
function makeBg(x) {
  return { x, fade: 1, leave: false, empty: Math.random() < .2, ph: rand(0, 9),
    kind: pick(['przod', 'przod', 'okno', 'telefon', 'spi', 'sluchawki', 'dziecko']),
    skin: pick(['#f1c7a5', '#e0a982', '#c68a62', '#8d5a3b', '#f5d6bd']), hair: pick(['#2b1d14', '#5a3a1e', '#c9a15a', '#8a8a8a', '#b3472b', '#15151c']),
    top: pick(['#f2c14e', '#ef6f6c', '#56c5d0', '#7ac36a', '#f49ac1', '#f4f4f0', '#f08a3c', '#6c8fe0', '#c9a0e8']),
    pants: pick(['#3a5a9a', '#d8c49a', '#2a2a3a', '#6b8e4e']), hairStyle: pick(['short', 'short', 'long', 'bun', 'cap', 'bald']),
    hatC: pick(['#d8323a', '#2a6ad8', '#f4f4f0', '#3a7a3a']) };
}
function bgPersonArt(b) {
  const x = b.x, t = S.time, kid = b.kind === 'dziecko', skin = b.skin, skD = shade(skin, .84), top = b.top, topD = shade(top, .78), hair = b.hair;
  const bob = b.kind === 'sluchawki' ? Math.floor(t * 3 + b.ph) % 2 : S.v > .5 ? Math.floor(t * 4 + x) % 2 : 0;
  const ty = (kid ? 102 : 91) + bob, hy = ty - 11, away = b.kind === 'okno' || kid, down = b.kind === 'telefon', sleep = b.kind === 'spi';
  // nogi z profilu
  if (!kid) { R(x - 9, 116, 13, 5, b.pants); R(x - 9, 120, 4, 12, b.pants); R(x - 9, 120, 1, 12, shade(b.pants, .78)); R(x - 12, 131, 7, 3, '#2a2a34'); }
  else { R(x - 5, 116, 9, 4, b.pants); R(x - 8, 117, 4, 3, skin); R(x - 10, 117, 3, 3, '#e5533b'); }
  // tułów i ręka
  R(x - 4, ty, 9, 120 - ty, top); R(x + 3, ty, 2, 120 - ty, topD); R(x - 3, ty - 1, 7, 1, top);
  if (down) { R(x - 2, ty + 3, 4, 9, topD); R(x - 7, ty + 10, 7, 3, skin); R(x - 9, ty + 6, 3, 6, '#22262e'); R(x - 8, ty + 7, 1, 3, '#9fd0f0'); }
  else if (kid) { R(x - 2, ty + 2, 3, 3, topD); R(x - 1, ty - 4, 2, 6, skin); }                       // rączka z balonem
  else { R(x - 2, ty + 3, 4, 12, topD); R(x - 2, ty + 14, 4, 3, skin); }
  // głowa
  const hx = x + (sleep ? 2 : down ? -1 : 0), hh = hy + (sleep ? 2 : down ? 1 : 0);
  R(x - 1, ty - 2, 4, 2, skD);
  if (away) { R(hx - 4, hh, 8, 10, hair); R(hx - 5, hh + 2, 10, 6, hair); R(hx - 3, hh + 9, 6, 1, skD); R(hx - 5, hh + 4, 1, 2, skin); }   // patrzy przez okno: widać tył głowy
  else {
    R(hx - 4, hh, 8, 10, skin); R(hx - 5, hh + 2, 1, 6, skin); R(hx - 6, hh + 4, 1, 2, skin); R(hx - 4, hh + 9, 7, 1, skD);              // profil z nosem
    R(hx + 1, hh + 4, 2, 2, skD);                                                                                                     // ucho
    const blink = sleep || ((t * 1000 + x * 91) % 4100) < 140;
    if (blink) R(hx - 4, hh + 4, 2, 1, OUT); else R(hx - 4, hh + 3, 1, 2, OUT);
    R(hx - 5, hh + 7, 2, 1, '#9a4a3a');
    if (b.hairStyle !== 'bald') { R(hx - 4, hh - 1, 9, 3, hair); R(hx + 2, hh + 1, 3, 6, hair); } else R(hx + 2, hh + 3, 3, 3, hair);
    if (b.hairStyle === 'long') R(hx + 2, hh + 1, 4, 13, hair);
    if (b.hairStyle === 'bun') R(hx + 4, hh - 2, 3, 3, hair);
    if (b.hairStyle === 'cap') { R(hx - 4, hh - 2, 9, 3, b.hatC); R(hx - 8, hh, 4, 1, shade(b.hatC, .7)); }
    if (b.kind === 'sluchawki') { R(hx - 1, hh - 2, 5, 1, '#e5533b'); R(hx, hh + 2, 3, 5, '#e5533b'); R(hx + 1, hh + 3, 1, 3, '#22262e'); }
  }
  if (kid) { const sw = Math.round(Math.sin(t * 1.7 + b.ph) * 1.5); R(x, ty - 18, 1, 14, '#f4f4f0'); R(x - 2 + sw, ty - 26, 6, 7, '#e5533b'); R(x - 3 + sw, ty - 25, 8, 5, '#e5533b'); R(x - 1 + sw, ty - 25, 2, 2, '#ff9a8a'); }
  if (sleep) { const k = (t * 1.5 + b.ph | 0) % 3; for (let i = 0; i <= k; i++) R(hx - 8 - i * 3, hh - 3 - i * 4, 2, 1, '#ffffff'), R(hx - 8 - i * 3, hh - 1 - i * 4, 2, 1, '#ffffff'), R(hx - 7 - i * 3, hh - 2 - i * 4, 1, 1, '#ffffff'); }
}
function drawBgRow() {
  for (const b of S.bg) if (!b.empty && b.fade > 0) outlined(b.x - 48, 40, () => bgPersonArt(b), b.fade, '#4a5066', 'rgba(206,216,228,.26)');
}
function drawBackground() {
  if (!intReady) { buildInterior(); intReady = true; }
  // niebo, słońce, obłoki (cały widok za oknem jest przesunięty tak, by horyzont wypadał na dolnej krawędzi okien)
  const dy = WIN_BOT - HZ;
  R(0, WIN_TOP, W, dy + 2, SKY[0]);
  ctx.translate(0, dy);
  const sh = 41 / SKY.length;
  SKY.forEach((c, i) => R(0, 28 + i * sh, W, Math.ceil(sh), c));
  R(283, 29, 13, 13, 'rgba(255,244,170,.35)'); R(281, 31, 17, 9, 'rgba(255,244,170,.35)');
  R(286, 32, 7, 7, '#fff8cc'); R(285, 33, 9, 5, '#fff8cc');
  for (let i = 0; i < 3; i++) { const cx = ((i * 150 + 60 - S.scroll * .05) % 460 + 460) % 460 - 60, cy = 32 + i * 5;
    R(cx, cy, 22, 4, '#ffffff'); R(cx + 4, cy - 2, 9, 2, '#ffffff'); R(cx + 12, cy - 1, 6, 1, '#ffffff'); R(cx + 2, cy + 4, 18, 1, '#e4f0f8'); }
  drawSkyline((S.scroll * .18) % SKYLINE_W);
  genScenery();
  if (!MOBILE) for (const it of SCN.mid) { const x = Math.round(it.x - S.scroll); if (x < W && x + it.w > 44) drawMid(it, x); }
  if (!MOBILE) for (const it of SCN.near) { const x = Math.round(it.x - S.scroll * NEARF); if (x < W + 20 && x > -10) drawNear(it, x); }
  const sx = Math.round(S.shelterX - S.scroll * NEARF); if (sx > -20 && sx < W + 40) drawShelter(sx);
  if (!MOBILE) for (let x = (S.time * 7 | 0) % 6; x < W; x += 6) R(x, 66 + (((x / 6) | 0) + (S.time * 5 | 0)) % 2, 3, 1, 'rgba(255,255,255,.22)');   // rozgrzane powietrze
  ctx.translate(0, -dy);
  ctx.drawImage(intC, 0, 0);
  // uchylone lufciki: szyba pochylona do środka, przez nią i przez szparę u góry widać miasto
  S.win.forEach((w, k) => { if (w.open > 0) lufcikOpen(WIN_X(k)); });
  if (!MOBILE && S.winHint && S.stop < 2 && state === 'run') {   // na początku kursu: migający lufcik nad smrodkiem (albo nad bohaterem) i napis UCHYL
    const c = S.clouds.find(c => !c.pink && !c.dead && c.x > WIN_X(0));
    const k = clamp(Math.floor(((c ? c.x : P.x) - 54) / 44), 0, 5), x = WIN_X(k);
    if (!(S.win[k].open > 0)) {
      const on = Math.floor(S.time * 4) % 2, b = Math.floor(S.time * 3) % 2, Y = '#ffd84a';
      if (on) { R(x - 1, WIN_TOP - 1, WIN_W + 2, 2, Y); R(x - 1, WIN_TOP + 13, WIN_W + 2, 2, Y); R(x - 1, WIN_TOP - 1, 2, 16, Y); R(x + WIN_W - 1, WIN_TOP - 1, 2, 16, Y); }
      R(x + 16, WIN_TOP + 11, 8, 3, on ? '#ffffff' : Y);
      const ay = WIN_TOP + 17 + b;
      R(x + 8, ay - 1, 24, 14, 'rgba(12,14,24,.88)');
      R(x + 19, ay, 2, 1, Y); R(x + 18, ay + 1, 4, 1, Y); R(x + 17, ay + 2, 6, 1, Y); R(x + 19, ay + 3, 2, 3, Y);
      text(x + 10, ay + 7, 'UCHYL', Y);
    }
  }
  if (!MOBILE) drawBgRow();
  ctx.drawImage(frontC, 0, 0);
  drawStraps();
}
// uchwyty nad miejscami stojącymi: wolny wisi na STRAP_Y, złapany jest tam, gdzie dłoń pasażera
function drawStraps() {
  SLOTS.forEach((cx, i) => {
    if (SEATED[i]) return;
    const p = S.ps[i], held = p && !p.empty && !p.leave && p.st === 'up' ? armX(p) + 2 : null;
    for (const sx of [cx - 10, cx + 10]) {
      const y = held === sx ? geo(p).tt - REACH - 4 : STRAP_Y;
      R(sx, RAILY + 2, 2, y - RAILY - 2, '#5a5e68'); R(sx - 2, y, 6, 1, '#f2c230'); R(sx - 2, y + 5, 6, 1, '#c9981a'); R(sx - 3, y + 1, 1, 4, '#f2c230'); R(sx + 4, y + 1, 1, 4, '#c9981a');
    }
  });
}

/* --- kabina kierowcy (pan Mirek) --- */
function drawCab() {
  R(0, 0, CAB, H, '#3c4049'); R(0, 0, CAB, 16, '#d5d8da'); R(0, 14, CAB, 2, '#b4b8bd'); R(0, 146, CAB, 34, '#2c2e36');
  // szyba czołowa: widok na trasę
  R(1, 23, 21, 68, '#22262e');
  SKY.forEach((c, i) => R(3, 25 + i * 6, 17, 6, c));
  R(9, 49, 5, 10, '#8fb9de'); R(10, 45, 3, 4, '#8fb9de'); R(11, 41, 1, 4, '#8fb9de');      // Pałac na horyzoncie
  R(3, 58, 17, 3, '#6fae5c'); R(3, 61, 17, 28, '#8f949a');
  const t = (S.scroll * .25) % 10;
  for (let y = 62 + t; y < 87; y += 10) R(11, y, 2, 4, '#f4f4f0');
  R(3, 25, 17, 4, '#22262e');                                                          // osłona przeciwsłoneczna
  const sw = Math.round(Math.sin(S.time * 3) * (S.v > .3 ? 1.3 : .3));                 // choinka zapachowa
  R(16, 29, 1, 5, '#8a8f96'); R(15 + sw, 34, 3, 2, '#3fae5a'); R(14 + sw, 36, 5, 2, '#3fae5a'); R(13 + sw, 38, 7, 2, '#3fae5a'); R(16 + sw, 40, 1, 2, '#6a4a2a');
  // deska rozdzielcza, wiatraczek
  R(0, 91, 27, 8, '#2a2d34'); R(0, 91, 27, 1, '#4a4e58'); R(3, 94, 3, 2, '#e5533b'); R(8, 94, 3, 2, '#6fe06f'); R(13, 94, 3, 2, '#f2c230');
  R(23, 85, 1, 6, '#22262e'); (Math.floor(S.time * 16) % 2) ? R(20, 81, 7, 2, '#dddddd') : R(22, 79, 3, 6, '#dddddd');
  // fotel
  R(34, 90, 7, 44, OUT); R(35, 91, 5, 42, '#27376b'); R(35, 91, 1, 42, '#1c2850');
  R(22, 128, 18, 7, OUT); R(23, 129, 16, 5, '#27376b'); R(29, 135, 5, 11, '#5a5f68');
  // kierowca
  const sick = clamp(S.nausea / 100, 0, 1);
  const sk = [236, 190, 152], gr = [143, 191, 74];
  const face = `rgb(${sk.map((v, i) => Math.round(v + (gr[i] - v) * sick)).join(',')})`;
  const faceD = `rgb(${sk.map((v, i) => Math.round((v + (gr[i] - v) * sick) * .84)).join(',')})`;
  outlined(-20, 60, () => {
    R(18, 126, 15, 6, '#2a3350'); R(15, 130, 6, 13, '#2a3350'); R(11, 142, 10, 3, '#15151c');   // nogi
    R(20, 99, 13, 28, '#bcd6f0'); R(30, 99, 3, 28, '#9cbadc'); R(20, 99, 13, 1, '#d8e8f8');     // koszula
    R(20, 100, 2, 11, '#27376b'); R(21, 111, 2, 2, '#27376b');                                  // krawat
    R(27, 102, 4, 3, '#f2c230');                                                                // plakietka
    R(17, 103, 6, 5, '#bcd6f0'); R(11, 105, 7, 4, face); R(8, 104, 5, 5, face); R(8, 108, 5, 1, faceD);   // ręka na kierownicy
    R(23, 96, 5, 4, faceD);                                                                     // szyja
    R(20, 84, 11, 13, face); R(21, 83, 9, 1, face); R(19, 89, 1, 3, face); R(20, 96, 10, 1, faceD);   // głowa z profilu, nos
    R(28, 89, 2, 4, faceD);                                                                     // ucho
    R(25, 82, 6, 7, '#7a7a7a'); R(21, 82, 8, 2, '#7a7a7a'); R(30, 86, 1, 6, '#7a7a7a');           // siwiejące włosy
    R(19, 93, 6, 2, '#5a4a3a'); R(19, 95, 2, 1, '#5a4a3a');                                       // wąsy
    R(21, 86, 4, 1, '#5a4a3a');                                                                 // brew
    if (sick > .7) { R(22, 88, 1, 1, OUT); R(24, 90, 1, 1, OUT); R(24, 88, 1, 1, OUT); R(22, 90, 1, 1, OUT); R(23, 89, 1, 1, OUT); }
    else { R(22, 88, 3, 2, '#fdfdfb'); R(22, 88, 1, 2, OUT); }
    if (sick > .5) { R(20, 96, 4, 1, '#5a7a2a'); R(18, 94, 2, 3, face); }                         // nadęte policzki
  });
  R(31, 86 + (S.time * 12 | 0) % 6, 1, 2, '#7fd0ff');                                            // pot, bo upał
  if (sick > .5 && Math.floor(S.time * 3) % 2) R(17, 86, 1, 3, '#7fd0ff');
  if (S.mintT > 0) { S.mintT -= 1 / 60; for (let i = 0; i < 3; i++) R(14 - i * 3, 90 - i * 3 - ((S.time * 20 | 0) % 3), 1, 1, '#bff0d0'); }   // miętowy oddech
  // kierownica
  R(6, 100, 12, 2, OUT); R(4, 102, 2, 9, OUT); R(18, 102, 2, 9, OUT); R(6, 111, 12, 2, OUT); R(11, 102, 2, 9, '#4a4e58'); R(11, 113, 3, 12, '#4a4e58');
  // drzwi kabiny z szybą
  R(CAB - 5, 16, 5, 130, '#4a4e58'); R(CAB - 4, 30, 3, 64, '#7fa8bc'); R(CAB - 3, 34, 1, 26, '#cfe6f2'); R(CAB - 5, 96, 5, 50, '#5a5f68'); R(CAB - 4, 100, 3, 1, '#f2c230');
}

/* --- postacie --- */
function drawPerson(cx, F, L, o) {
  const sit = o.sit, pose = o.pose, face = o.face, side = L.side, has = a => !!L.acc && L.acc.includes(a);
  const H = L.H, LH = Math.round(H * .34), torso = H - 13 - LH;
  const tb = sit ? SEAT_Y : F - LH, tt = tb - torso + (o.bob | 0), hy = tt - 13;
  const skin = L.skin, skD = shade(skin, .84), top = L.top, topD = shade(top, .8), topL = shade(top, 1.1);
  const bot = L.bottom, botD = shade(bot, .76), long = L.bottomLen === 'long', skirt = L.bottomLen === 'skirt';
  const legC = long ? bot : skin, legD = shade(legC, .84), hair = L.hair, hairL = shade(hair, 1.4), sh = L.shoes || '#3a3a44';
  const lx = cx - 12, rx = cx + 8, ax = side > 0 ? rx : lx, bx = side > 0 ? lx : rx;

  // to, co wystaje zza pleców
  if (has('cube')) { R(cx - 11, tt - 6, 22, 22, '#ff6fae'); R(cx - 11, tt - 6, 22, 2, '#ff9ac8'); R(cx - 11, tt - 6, 2, 22, '#d84a8a'); }
  if (L.hairStyle === 'long') R(cx - 7, hy + 2, 14, 18, hair);
  if (L.hairStyle === 'curly') { R(cx - 8, hy - 2, 16, 13, hair); R(cx - 9, hy + 1, 18, 7, hair); }
  if (L.hairStyle === 'bob') R(cx - 7, hy, 14, 12, hair);
  if (L.hairStyle === 'ponytail') { R(side > 0 ? cx - 9 : cx + 6, hy + 2, 3, 9, hair); R(side > 0 ? cx - 8 : cx + 6, hy + 11, 2, 3, hair); }
  if (has('tote')) { const x = bx === lx ? cx - 15 : cx + 9; R(x + 3, tt + 1, 1, tb - tt - 8, '#cfc6a8'); R(x, tb - 8, 7, 10, '#efe6cc'); R(x + 1, tb - 5, 5, 1, OUT); R(x + 2, tb - 3, 3, 1, OUT); }

  // nogi
  if (!sit) {
    const ll = F - 2 - tb;
    R(cx - 7, tb, 6, ll, legC); R(cx + 1, tb, 6, ll, legC); R(cx - 7, tb, 2, ll, legD); R(cx + 1, tb, 1, ll, legD);
    if (long) { R(cx - 8, tb, 16, 5, bot); R(cx - 8, tb, 2, 5, botD); if (L.stripes) { R(cx - 7, tb, 1, ll, '#f4f4f0'); R(cx + 6, tb, 1, ll, '#f4f4f0'); } }
    else {
      const SH = skirt ? ll - 6 : Math.round(ll * .5);
      R(cx - 8, tb, 16, SH, bot); R(cx - 8, tb, 2, SH, botD);
      if (skirt) R(cx - 9, tb + SH - 3, 18, 3, bot); else R(cx, tb + 3, 1, SH - 3, botD);
      if (L.stripes) { R(cx - 8, tb, 1, SH, '#f4f4f0'); R(cx + 7, tb, 1, SH, '#f4f4f0'); }
      R(cx - 7, tb + SH, 6, 1, legD); R(cx + 1, tb + SH, 6, 1, legD);
    }
  } else {
    const ll = F - 2 - tb - 4, kx = cx - 12;              // kolana wysunięte do przodu
    R(kx, tb + 4, 5, ll, legC); R(kx + 6, tb + 4, 5, ll, legC); R(kx, tb + 4, 1, ll, legD); R(kx + 6, tb + 4, 1, ll, legD);
    R(kx, tb - 3, 20, 8, bot); R(kx, tb + 3, 20, 2, botD); R(kx + 5, tb - 1, 1, 6, botD); R(kx, tb - 3, 1, 8, botD);
    if (skirt) R(kx - 1, tb + 3, 14, 4, bot);
    if (L.stripes) R(kx, tb - 2, 20, 1, '#f4f4f0');
  }
  // buty
  const fl = sit ? cx - 14 : cx - 8, fR = sit ? cx - 7 : cx + 1, fw = sit ? 6 : 7;
  if (L.shoeStyle === 'sandal') {
    if (L.socks) { R(fl + 1, F - 8, fw - 2, 6, '#f4f4f0'); R(fR + 1, F - 8, fw - 2, 6, '#f4f4f0'); R(fl + 1, F - 8, fw - 2, 1, '#d8d8d0'); R(fR + 1, F - 8, fw - 2, 1, '#d8d8d0'); }
    R(fl, F - 2, fw, 2, sh); R(fR, F - 2, fw, 2, sh); R(fl + 1, F - 5, fw - 2, 1, sh); R(fR + 1, F - 5, fw - 2, 1, sh);
  } else if (L.shoeStyle === 'glany') {
    R(fl, F - 8, fw, 8, sh); R(fR, F - 8, fw, 8, sh); R(fl, F - 1, fw + 1, 1, '#3a3a44'); R(fR, F - 1, fw + 1, 1, '#3a3a44');
    R(fl + 2, F - 7, 3, 1, '#8a8a8a'); R(fR + 2, F - 7, 3, 1, '#8a8a8a'); R(fl + 2, F - 5, 3, 1, '#8a8a8a'); R(fR + 2, F - 5, 3, 1, '#8a8a8a');
  } else { R(fl, F - 3, fw, 3, sh); R(fR, F - 3, fw, 3, sh); R(fl, F - 1, fw, 1, shade(sh, .7)); R(fR, F - 1, fw, 1, shade(sh, .7)); }

  // tułów
  const th = tb - tt + (sit ? 0 : 1), crop = L.topStyle === 'crop', tH = crop ? th - 8 : th;
  if (crop) { R(cx - 8, tt + 1, 16, th - 1, skin); R(cx - 8, tt + 1, 2, th - 1, skD); R(cx - 1, tb - 5, 1, 1, skD); }
  R(cx - 7, tt, 14, 1, top); R(cx - 8, tt + 1, 16, tH - 1, top); R(cx - 8, tt + 1, 2, tH - 1, topD); R(cx + 7, tt + 1, 1, tH - 1, topL);
  if (L.belly) { R(cx - 9, tb - 11, 18, 9, top); R(cx - 9, tb - 11, 2, 9, topD); }
  const y0 = tt + 2, y1 = tt + tH - 1, P2 = L.pat || topD;
  switch (L.pattern) {
    case 'stripes': for (let y = y0; y < y1; y += 3) R(cx - (L.belly && y > tb - 11 ? 9 : 8), y, L.belly && y > tb - 11 ? 18 : 16, 1, P2); break;
    case 'plaid': for (let y = y0; y < y1; y += 4) R(cx - 8, y, 16, 1, P2); for (let x = cx - 6; x < cx + 8; x += 4) R(x, tt + 1, 1, tH - 1, P2); break;
    case 'hawaii': for (let y = y0; y < y1 - 1; y += 4) for (let x = cx - 6 + ((y - y0) % 8 ? 2 : 0); x < cx + 6; x += 5) { R(x, y, 2, 2, P2); R(x + 1, y + 1, 1, 1, '#ff6a6a'); R(x - 1, y + 1, 1, 1, '#2f8f4a'); } break;
    case 'leopard': for (let y = y0; y < y1 - 1; y += 3) for (let x = cx - 7 + ((y - y0) % 6 ? 2 : 0); x < cx + 7; x += 4) { R(x, y, 2, 2, '#6a4420'); R(x, y, 1, 1, '#22160c'); } break;
    case 'dots': for (let y = y0; y < y1; y += 3) for (let x = cx - 6 + ((y - y0) % 6 ? 2 : 0); x < cx + 7; x += 4) R(x, y, 1, 1, '#f4f4f0'); break;
    case 'band': R(cx - 4, tt + 5, 8, 6, '#d8d8d8'); R(cx - 3, tt + 11, 6, 2, '#d8d8d8'); R(cx - 3, tt + 7, 2, 2, '#1c1c22'); R(cx + 1, tt + 7, 2, 2, '#1c1c22');
      R(cx - 2, tt + 11, 1, 2, '#1c1c22'); R(cx, tt + 11, 1, 2, '#1c1c22'); R(cx + 2, tt + 11, 1, 2, '#1c1c22'); R(cx - 5, tt + 15, 10, 1, '#b03030'); break;
    case 'bib': R(cx - 5, tt + 7, 10, 7, '#f4f4f0'); text(cx - 3, tt + 8, '42', OUT); break;
    case 'logo': R(cx - 3, tt + 5, 6, 5, '#ffd84a'); R(cx - 2, tt + 6, 4, 3, '#e5533b'); break;
  }
  if (L.topStyle === 'tank') { R(cx - 8, tt, 3, 5, skin); R(cx + 5, tt, 3, 5, skin); R(cx - 3, tt, 6, 2, skin); R(cx - 8, tt + 1, 1, 4, skD); }
  else if (L.topStyle === 'shirt' || L.topStyle === 'polo') { R(cx - 4, tt, 3, 2, topL); R(cx + 1, tt, 3, 2, topL); R(cx - 1, tt, 2, 2, skin); R(cx, tt + 2, 1, L.topStyle === 'polo' ? 5 : tH - 3, topD); }
  else R(cx - 2, tt, 4, 1, skin);
  if (o.sweat) {                                                       // plamy potu pod pachami: 1 = dopiero się robią, 2 = mokro
    const wet = mixC(top, '#8a9418', .72), wetD = mixC(top, '#5a6210', .8), rim = '#e0f040', big = o.sweat > 1;
    for (const d of sit ? [-1, 1] : [side > 0 ? 1 : -1]) {
      const px = d > 0 ? cx + 3 : cx - 8, inner = d > 0 ? px - 1 : px + 5;
      if (L.topStyle === 'tank') { R(d > 0 ? cx + 5 : cx - 8, tt + 1, 3, 3, '#3a2418'); R(d > 0 ? cx + 6 : cx - 7, tt + 2, 1, 1, '#5a3a24'); }
      if (!big) { R(d > 0 ? px + 2 : px, tt + 4, 3, 5, wet); continue; }
      R(px, tt + 3, 5, 9, wet); R(d > 0 ? px + 1 : px, tt + 12, 4, 2, wet); R(d > 0 ? px + 2 : px, tt + 14, 2, 1, wet);
      R(d > 0 ? px + 3 : px, tt + 4, 2, 6, wetD);
      R(inner, tt + 4, 1, 9, rim); R(d > 0 ? px : px + 4, tt + 13, 1, 2, rim); R(d > 0 ? px + 1 : px + 2, tt + 15, 2, 1, rim);
      const dr = (S.time * 9 + cx) % 9 | 0;                                   // kropla spływa po boku
      R(d > 0 ? px + 3 : px + 1, tt + 15 + dr, 1, 2, '#7fd0ff');
    }
  }
  if (has('tie')) { R(cx - 1, tt + 2, 3, 2, '#8a2a3a'); R(cx - 1, tt + 4, 2, 9, '#a8343f'); R(cx - 2, tt + 12, 2, 2, '#a8343f'); }
  if (has('lanyard')) { R(cx - 4, tt + 1, 1, 8, '#2a6ad8'); R(cx + 3, tt + 1, 1, 8, '#2a6ad8'); R(cx + 2, tt + 9, 1, 2, '#2a6ad8');
    R(cx + 1, tt + 11, 6, 6, '#f4f4f0'); R(cx + 2, tt + 12, 2, 2, skD); R(cx + 2, tt + 15, 4, 1, '#8a8a8a'); }
  if (has('chain')) { R(cx - 3, tt + 1, 1, 2, '#f2c230'); R(cx + 2, tt + 1, 1, 2, '#f2c230'); R(cx - 2, tt + 3, 4, 1, '#f2c230'); }
  if (has('pearls')) for (let i = 0; i < 4; i++) R(cx - 4 + i * 2, tt + 1 + (i === 1 || i === 2 ? 1 : 0), 2, 1, '#f8f4ea');
  if (has('camera')) { R(cx - 4, tt + 1, 1, 9, '#22262e'); R(cx + 3, tt + 1, 1, 9, '#22262e'); R(cx - 5, tt + 10, 10, 6, '#22262e');
    R(cx - 2, tt + 11, 4, 4, '#55606e'); R(cx - 1, tt + 12, 2, 2, '#9fd0f0'); R(cx + 3, tt + 9, 2, 1, '#8a8a8a'); }
  if (has('cube')) { R(cx - 6, tt, 2, 11, '#2a2a34'); R(cx + 4, tt, 2, 11, '#2a2a34'); }

  // szyja i głowa
  R(cx - 2, hy + 11, 4, 3, skD);
  R(cx - 4, hy, 8, 12, skin); R(cx - 5, hy + 1, 10, 10, skin); R(cx - 5, hy + 2, 1, 8, skD); R(cx - 4, hy + 11, 8, 1, skD);
  R(cx - 6, hy + 5, 1, 3, skD); R(cx + 5, hy + 5, 1, 3, skin);
  if (L.sunburn) { R(cx - 4, hy + 6, 8, 3, '#f09a8a'); R(cx - 1, hy + 6, 2, 3, '#e87a6a'); }
  if (L.blush) { R(cx - 5, hy + 8, 2, 1, '#f09aa0'); R(cx + 3, hy + 8, 2, 1, '#f09aa0'); }
  switch (L.hairStyle) {
    case 'buzz': R(cx - 4, hy, 8, 2, hair); R(cx - 5, hy + 1, 10, 2, hair); break;
    case 'short': case 'side': case 'messy': case 'ponytail':
      R(cx - 4, hy - 1, 8, 2, hair); R(cx - 5, hy, 10, 3, hair); R(cx - 5, hy + 3, 1, 2, hair); R(cx + 4, hy + 3, 1, 2, hair); R(cx + 1, hy, 2, 1, hairL);
      if (L.hairStyle === 'side') R(cx - 5, hy + 3, 4, 1, hair);
      if (L.hairStyle === 'messy') { R(cx - 2, hy - 3, 2, 2, hair); R(cx + 2, hy - 2, 2, 1, hair); R(cx - 6, hy - 1, 2, 2, hair); }
      break;
    case 'long': R(cx - 4, hy - 1, 8, 2, hair); R(cx - 5, hy, 10, 3, hair); R(cx - 6, hy + 1, 2, 17, hair); R(cx + 4, hy + 1, 2, 17, hair); R(cx, hy - 1, 1, 3, hairL); break;
    case 'bun': R(cx - 4, hy - 1, 8, 2, hair); R(cx - 5, hy, 10, 3, hair); R(cx - 2, hy - 5, 5, 4, hair); R(cx - 1, hy - 5, 2, 1, hairL); break;
    case 'curly': R(cx - 6, hy - 3, 12, 6, hair); R(cx - 8, hy - 1, 3, 9, hair); R(cx + 5, hy - 1, 3, 9, hair);
      for (let i = 0; i < 5; i++) R(cx - 6 + i * 3, hy - 3 + (i % 2), 2, 1, hairL); break;
    case 'bob': R(cx - 4, hy - 1, 8, 2, hair); R(cx - 6, hy, 12, 3, hair); R(cx - 6, hy + 3, 2, 8, hair); R(cx + 4, hy + 3, 2, 8, hair); R(cx - 4, hy + 3, 8, 1, hair); R(cx - 2, hy, 3, 1, hairL); break;
    case 'bald': R(cx - 5, hy + 3, 1, 4, hair); R(cx + 4, hy + 3, 1, 4, hair); R(cx + 1, hy + 1, 2, 1, '#fff6e8'); break;
  }
  if (L.temples) { R(cx - 5, hy + 3, 1, 2, L.temples); R(cx + 4, hy + 3, 1, 2, L.temples); }
  const hc = L.hatC || '#8a8a8a', hd = shade(hc, .75);
  switch (L.hat) {
    case 'cap': R(cx - 5, hy - 2, 10, 4, hc); R(cx - 4, hy - 3, 8, 1, hc); R(side > 0 ? cx - 9 : cx + 3, hy + 1, 6, 1, hd); break;
    case 'bucket': R(cx - 5, hy - 3, 10, 4, hc); R(cx - 8, hy + 1, 16, 2, hd); R(cx - 5, hy, 10, 1, hd); break;
    case 'beanie': R(cx - 5, hy - 3, 10, 5, hc); R(cx - 4, hy - 4, 8, 1, hc); R(cx - 5, hy + 1, 10, 2, hd); break;
    case 'helmet': R(cx - 6, hy - 3, 12, 5, hc); R(cx - 5, hy - 4, 10, 1, hc); for (let i = 0; i < 3; i++) R(cx - 4 + i * 3, hy - 3, 2, 3, hd);
      R(cx - 5, hy + 2, 1, 9, '#22262e'); R(cx + 4, hy + 2, 1, 9, '#22262e'); break;
    case 'headband': R(cx - 5, hy + 1, 10, 2, hc); break;
    case 'straw': R(cx - 6, hy - 4, 12, 5, '#e8cf7a'); R(cx - 10, hy + 1, 20, 2, '#e8cf7a'); R(cx - 6, hy - 1, 12, 1, '#c0392b'); R(cx - 10, hy + 2, 20, 1, '#c8a850'); break;
  }
  // twarz
  const ey = hy + 5, lip = L.lips || '#9a4a3a', brow = shade(hair, .7), gz = o.gaze | 0;
  const eye = x => {
    if (o.blink) R(x, ey + 1, 2, 1, OUT);
    else if (face === 'happy') R(x, ey, 2, 1, OUT);
    else if (face === 'strain') { R(x, ey + 1, 2, 1, OUT); R(x, ey, 2, 1, skD); }
    else if (face === 'read') { R(x, ey, 2, 1, skD); R(x, ey + 1, 2, 1, OUT); }
    else { R(x, ey, 2, 2, '#fdfdfb'); R(x + (gz > 0 ? 1 : 0), ey, 1, 2, OUT); }
  };
  eye(cx - 4); eye(cx + 2);
  if (face === 'angry') { R(cx - 4, ey - 2, 1, 1, brow); R(cx - 3, ey - 1, 2, 1, brow); R(cx + 3, ey - 2, 1, 1, brow); R(cx + 1, ey - 1, 2, 1, brow); }
  else if (face === 'strain' || face === 'uhoh') { R(cx - 4, ey - 1, 1, 1, brow); R(cx - 3, ey - 2, 1, 1, brow); R(cx + 2, ey - 2, 1, 1, brow); R(cx + 3, ey - 1, 1, 1, brow); }
  else { R(cx - 4, ey - 2, 2, 1, brow); R(cx + 2, ey - 2, 2, 1, brow); }
  if (L.tired) { R(cx - 4, ey + 2, 2, 1, skD); R(cx + 2, ey + 2, 2, 1, skD); }
  R(cx - 1, hy + 7, 2, 1, skD);
  if (L.beard === 'full') { R(cx - 5, hy + 7, 10, 4, hair); R(cx - 4, hy + 11, 8, 2, hair); R(cx - 1, hy + 7, 2, 1, skD); }
  if (L.beard === 'stubble') R(cx - 4, hy + 8, 8, 4, 'rgba(60,40,30,.3)');
  if (L.beard === 'goatee') R(cx - 2, hy + 10, 4, 3, hair);
  if (face === 'happy') { R(cx - 2, hy + 9, 4, 1, lip); R(cx - 3, hy + 8, 1, 1, lip); R(cx + 2, hy + 8, 1, 1, lip); }
  else if (face === 'strain') { R(cx - 2, hy + 9, 4, 1, '#fdfdfb'); R(cx - 2, hy + 10, 4, 1, lip); }
  else if (face === 'angry') R(cx - 2, hy + 9, 4, 2, '#5a1e1e');
  else if (face === 'uhoh') R(cx - 1, hy + 9, 2, 2, '#5a1e1e');
  else if (face === 'eat') { if (o.chew) R(cx - 2, hy + 9, 4, 1, lip); else R(cx - 1, hy + 9, 2, 2, '#5a1e1e'); }
  else R(cx - 1, hy + 9, 2, 1, lip);
  if (L.beard === 'wasy') { R(cx - 3, hy + 8, 6, 1, hair); R(cx - 4, hy + 9, 2, 1, hair); R(cx + 2, hy + 9, 2, 1, hair); }
  const fr = '#2a2a34';
  if (L.glasses === 'round') { for (const x of [cx - 5, cx + 1]) { R(x, ey - 1, 4, 1, fr); R(x, ey + 2, 4, 1, fr); R(x, ey, 1, 2, fr); R(x + 3, ey, 1, 2, fr); } R(cx - 1, ey, 2, 1, fr); }
  if (L.glasses === 'shades') { R(cx - 5, ey - 1, 10, 3, '#15151c'); R(cx - 4, ey - 1, 1, 1, '#6a8aa8'); R(cx + 2, ey - 1, 1, 1, '#6a8aa8'); }
  if (L.glasses === 'big') { R(cx - 6, ey - 2, 5, 5, '#f2c230'); R(cx + 1, ey - 2, 5, 5, '#f2c230'); R(cx - 5, ey - 1, 3, 3, '#3a2a3a'); R(cx + 2, ey - 1, 3, 3, '#3a2a3a'); R(cx - 1, ey - 1, 2, 1, '#f2c230'); R(cx - 5, ey - 1, 1, 1, '#b090b0'); R(cx + 2, ey - 1, 1, 1, '#b090b0'); }
  if (has('headphones')) { R(cx - 6, hy + 10, 3, 4, '#e5533b'); R(cx + 3, hy + 10, 3, 4, '#e5533b'); R(cx - 3, hy + 13, 6, 1, '#22262e'); }
  if (has('earbuds')) { R(cx - 6, hy + 6, 1, 2, '#f4f4f0'); R(cx + 5, hy + 6, 1, 2, '#f4f4f0'); R(cx - 6, hy + 8, 1, 5, '#f4f4f0'); }
  if (o.drop) R(side > 0 ? cx - 6 : cx + 5, hy + 2 + o.drop, 1, 2, '#7fd0ff');            // pot, bo upał

  if (has('scarf')) { R(cx - 6, tt - 1, 12, 3, '#d8323a'); R(cx - 2, tt - 1, 2, 3, '#f4f4f0'); R(cx + 3, tt + 2, 4, 9, '#d8323a'); R(cx + 3, tt + 5, 4, 2, '#f4f4f0'); R(cx + 3, tt + 10, 4, 1, '#f4f4f0'); }
  // ręce
  const sleeve = L.topStyle === 'tank' || crop ? 0 : L.sleeves === 'rolled' ? 10 : 5;
  const AL = Math.min(tb - tt + 1, 24);
  const arm = (x, kind) => {
    const left = x === lx, sc = left ? topD : top;
    if (kind === 'up') { const G = tt - REACH; R(x, G + 3, 4, tt + 1 - G, skin); R(x, G + 3, 1, tt + 1 - G, skD); if (sleeve) R(x, tt - 2, 4, sleeve + 1, sc); R(x - 1, G, 6, 4, skin); R(x - 1, G + 3, 6, 1, skD); }
    else if (kind === 'stretch') { R(x, tt - 13, 4, 17, skin); R(x, tt - 13, 1, 17, skD); if (sleeve) R(x, tt - 2, 4, sleeve + 1, sc); R(left ? x - 1 : x, tt - 17, 5, 5, skin); }
    else if (kind === 'half') { R(x, tt - 8, 4, 12, skin); R(x, tt - 8, 1, 12, skD); if (sleeve) R(x, tt - 2, 4, sleeve + 1, sc); R(x, tt - 11, 4, 3, skin); }
    else if (kind === 'bent') { R(x, tt + 1, 4, 11, skin); R(x, tt + 1, 1, 11, skD); if (sleeve) R(x, tt, 4, sleeve + 1, sc); R(left ? x + 1 : x - 3, tt + 10, 6, 4, skin); R(left ? x + 1 : x - 3, tt + 13, 6, 1, skD); }
    else { R(x, tt + 1, 4, AL, skin); R(x, tt + 1, 1, AL, skD); if (sleeve) R(x, tt, 4, sleeve + 1, sc); R(x, tt + AL - 3, 4, 1, skD); }
  };
  switch (pose) {
    case 'up': arm(bx, 'down'); arm(ax, 'up'); break;
    case 'stretch': arm(lx, 'stretch'); arm(rx, 'stretch'); break;
    case 'half': arm(bx, 'down'); arm(ax, 'half'); break;
    case 'half2': arm(lx, 'half'); arm(rx, 'half'); break;
    case 'hold': arm(lx, 'bent'); arm(rx, 'bent'); break;
    case 'flakon': arm(bx, 'down'); arm(ax, 'half'); R(ax, tt - 18, 4, 7, '#f49ac1'); R(ax + 1, tt - 20, 2, 2, '#e8c547'); R(ax, tt - 16, 1, 3, '#ffd0e8'); break;
    default: arm(lx, 'down'); arm(rx, 'down');
  }
  // to, co trzymają
  if (o.item === 'book') {
    if (L.book === 'zin') { R(cx - 7, tt + 7, 14, 10, '#efe6cc'); R(cx - 1, tt + 7, 2, 10, '#cfc6a8'); R(cx - 5, tt + 9, 3, 3, '#6a4420'); R(cx + 2, tt + 9, 3, 1, OUT); R(cx + 2, tt + 11, 3, 1, OUT); R(cx - 5, tt + 14, 3, 1, OUT); R(cx + 2, tt + 14, 3, 1, OUT); }
    else { const bc = L.book || '#3a6ab0'; R(cx - 7, tt + 7, 14, 10, bc); R(cx - 6, tt + 7, 12, 1, '#f4f0e0'); R(cx - 1, tt + 7, 2, 10, shade(bc, .7)); R(cx - 5, tt + 10, 3, 1, '#f2c230'); R(cx + 2, tt + 10, 3, 1, '#f2c230'); R(cx - 5, tt + 12, 3, 1, shade(bc, 1.4)); }
    R(cx - 8, tt + 12, 2, 3, skin); R(cx + 6, tt + 12, 2, 3, skin);
  }
  if (o.item === 'kebab') {
    if (L.food === 'zapiekanka') {                       // pół bagietki trzymane poziomo, gryzione z lewego końca
      const zy = o.eat ? hy + 9 : tt + 7, zx = o.eat ? cx - 2 : cx - 8;
      R(zx, zy, 17, 4, '#d8882e'); R(zx, zy + 3, 17, 1, '#9a5418'); R(zx + 16, zy, 1, 4, '#b86a22');
      R(zx, zy - 2, 16, 2, '#ffd23a'); R(zx + 1, zy - 3, 14, 1, '#ffe27a');
      for (let i = 0; i < 5; i++) R(zx + 1 + i * 3, zy - 3 + (i % 2), 2, 1, '#e8202a');      // keczup zygzakiem
      R(zx + 4, zy - 2, 2, 1, '#f4ead8'); R(zx + 10, zy - 2, 2, 1, '#f4ead8'); R(zx + 13, zy - 2, 1, 1, '#4ab83a');
      R(zx + 12, zy + 1, 4, 3, '#f4f4f0'); R(zx + 11, zy + 2, 3, 3, skin); R(o.eat ? zx - 3 : zx - 1, zy + 2, 3, 3, skin);
      if (o.eat) R(zx + 3, zy + 4 + (S.time * 10 | 0) % 5, 1, 2, '#e8202a');               // kapie keczup
    } else {                                             // kebab w picie, w czerwono-białej serwetce
      const ky = o.eat ? hy + 12 : tt + 7;
      R(cx - 5, ky, 10, 5, '#f0c070'); R(cx - 5, ky, 1, 5, '#c89040'); R(cx + 4, ky, 1, 5, '#c89040');
      R(cx - 5, ky + 4, 10, 7, '#e8322a'); R(cx - 5, ky + 6, 10, 1, '#ffffff'); R(cx - 5, ky + 9, 10, 1, '#ffffff'); R(cx - 5, ky + 4, 10, 1, '#b01c18');
      R(cx - 4, ky - 3, 8, 3, '#8a3a14'); R(cx - 3, ky - 4, 6, 1, '#a84a1c');
      R(cx - 4, ky - 3, 2, 1, '#5fd04a'); R(cx + 2, ky - 4, 2, 1, '#5fd04a'); R(cx - 1, ky - 3, 2, 1, '#f03a2a'); R(cx + 2, ky - 2, 2, 1, '#fffaf0'); R(cx - 3, ky - 1, 1, 1, '#b060c0');
      R(cx - 7, ky + 5, 2, 3, skin); R(cx + 5, ky + 5, 2, 3, skin);
      if (o.eat) R(cx + 2, ky + 11 + (S.time * 10 | 0) % 5, 1, 2, '#fffaf0');             // kapie sos czosnkowy
    }
  }
  if (o.carry) {
    const hx = sit ? cx - 3 : bx - 1, hy2 = sit ? tb - 10 : tt + AL - 1;
    switch (o.carry) {
      case 'torba': R(hx, hy2, 6, 7, '#c8a070'); R(hx, hy2, 6, 1, '#a88050'); R(hx + 2, hy2 + 3, 2, 2, '#e5533b'); break;
      case 'handbag': R(hx + 1, hy2 - 3, 1, 3, '#8a1a30'); R(hx + 4, hy2 - 3, 1, 3, '#8a1a30'); R(hx, hy2, 6, 6, '#d02a4a'); R(hx + 2, hy2 + 1, 2, 1, '#f2c230'); break;
      case 'siatka': R(hx + 1, hy2 - 2, 1, 2, '#f4f4f0'); R(hx + 4, hy2 - 2, 1, 2, '#f4f4f0'); R(hx, hy2, 6, 7, '#f4f4f0'); R(hx + 1, hy2 + 2, 2, 2, '#e03a2e'); R(hx + 3, hy2 + 4, 2, 2, '#e03a2e'); break;
      case 'phone': R(hx + 1, hy2 - 4, 4, 7, '#22262e'); R(hx + 2, hy2 - 3, 2, 4, '#9fd0f0'); break;
      case 'mapa': R(hx - 1, hy2 - 3, 8, 6, '#f4f0e0'); R(hx, hy2 - 2, 3, 1, '#e5533b'); R(hx + 2, hy2, 4, 1, '#2a6ad8'); R(hx + 3, hy2 - 3, 1, 6, '#d8d0b8'); break;
    }
  }
}
function drawPass(p) {
  const L = p.look, cx = p.cx, sit = p.sit, g = geo(p), t = S.time, flick = Math.floor(t * 10) % 2;
  let pose = 'idle', face = 'idle', item = null, eat = false, sweat = 0;
  if (p.type === 'czysty') { pose = 'hold'; item = 'book'; face = 'read'; }
  if (p.st === 'up') { pose = sit ? 'stretch' : 'up'; face = 'strain'; sweat = 2; }
  else if (p.st === 'warn' && p.type === 'pot') { pose = flick ? (sit ? 'half2' : 'half') : 'idle'; face = 'uhoh'; sweat = 1; }
  else if (p.type === 'perfumy' && (p.st === 'warn' || p.st === 'spritz')) { pose = 'flakon'; face = p.st === 'spritz' ? 'happy' : 'idle'; }
  else if (p.type === 'kebab' && (p.st === 'warn' || p.st === 'eat')) { pose = 'hold'; item = 'kebab'; eat = p.st === 'eat'; face = eat ? 'eat' : 'happy'; }
  if (p.st === 'angry') face = 'angry';
  if (p.st === 'clean') face = 'happy';
  const bob = p.st === 'up' ? 0 : S.v > .5 ? Math.floor(t * 4 + cx) % 2 : (Math.sin(t * 2 + cx) > .6 ? 1 : 0);
  const blink = ((t * 1000 + cx * 137) % 3700) < 130;
  const gaze = P.x > cx + 12 ? 1 : 0;                       // zerkają na bohatera
  const drop = (Math.floor(t * 1.5 + cx) % 4) === 0 ? 1 + ((t * 14 | 0) % 7) : 0;
  outlined(cx - 48, 18, () => drawPerson(cx, FY, L, { sit, pose, face, item, eat, sweat, blink, gaze, bob, drop,
    chew: Math.floor(t * 6) % 2, carry: pose === 'idle' ? L.carry : null }), p.fade);
  if (p.fade < 1) return;
  // dymki i efekty (bez konturu)
  const bubY = g.hy - (L.hat || L.hairStyle === 'curly' || L.hairStyle === 'bun' ? 17 : 13);
  if (!MOBILE && p.st === 'warn') bubble(cx, bubY, '!', p.type === 'perfumy' ? '#f49ac1' : p.type === 'kebab' ? '#e8a040' : '#ffd84a', OUT);
  if (p.st === 'angry' || p.argue) bubble(cx, bubY, '?!', '#e5533b', '#ffffff');
  if (p.st === 'up') stinkLines(cx, g.tt, sit ? [-1, 1] : [L.side > 0 ? 1 : -1], '#c8ff3a', '#2f4a0a', true);
  if (p.st === 'eat') stinkLines(cx, g.hy + 8, [-1, 1], '#ffb84a', '#6a3410', false);
  if (p.st === 'spritz') for (let i = 0; i < 4; i++) R(armX(p) + 2 + rand(-6, 6), g.tt - 21 + rand(-4, 4), 1, 1, pick(['#f49ac1', '#ffffff']));
  if (p.st === 'clean' && flick) for (const [dx, dy] of [[-10, -3], [10, 2], [-8, 9], [9, -7]]) { R(cx + dx, g.hy + dy, 1, 3, '#ffffff'); R(cx + dx - 1, g.hy + dy + 1, 3, 1, '#ffffff'); }
}

// falujące smugi zapachu po bokach (pacha albo jedzenie) i mucha, która krąży przy spoconej pasze
function stinkLines(cx, y0, dirs, col, sh, fly) {
  const t = S.time;
  for (const d of dirs) {
    const bx = d > 0 ? cx + 14 : cx - 15;
    for (let i = 0; i < 2; i++) {
      const ph = (t * 1.6 + i * .5 + (d > 0 ? .25 : 0)) % 1, x = bx + d * i * 4, y = Math.round(y0 + 2 - ph * 14);
      for (let j = 0; j < 4; j++) { const wx = x + (((j + (t * 6 | 0)) % 2) ? 1 : 0); R(wx, y - j * 2, 1, 2, col); R(wx + 1, y - j * 2, 1, 2, sh); }
    }
    if (fly) {
      const fx = Math.round(cx + d * 8 + Math.cos(t * 7 + cx) * 7), fy = Math.round(y0 + 4 + Math.sin(t * 11 + cx) * 5);
      R(fx, fy, 2, 1, '#101014'); R(fx + ((t * 30 | 0) % 2), fy - 1, 1, 1, '#e8f4ff');
    }
  }
}
function lufcikOpen(x) {
  const t = WIN_TOP, fr = '#5a5e68', frL = '#9aa0ac';
  R(x + 1, t + 4, WIN_W - 2, 2, frL); R(x + 1, t + 6, WIN_W - 2, 1, fr);              // górna krawędź szyby wysunięta do środka
  R(x + 1, t + 15, WIN_W - 2, 2, fr);                                                   // dolna krawędź (zawias)
  R(x + 1, t + 6, 1, 9, fr); R(x + WIN_W - 2, t + 6, 1, 9, fr);
  R(x + 2, t + 7, WIN_W - 4, 8, 'rgba(225,242,255,.16)');                               // szkło: lekko przyciemnia, widać przez nie
  for (let i = 0; i < 6; i++) R(x + 8 + i, t + 13 - i, 1, 1, 'rgba(255,255,255,.45)');  // odblask
  R(x, t + 1, 2, 4, frL); R(x + WIN_W - 2, t + 1, 2, 4, frL);                           // ramki-nożyczki po bokach
  R(x + 18, t + 17, 4, 2, '#f2c230');                                                   // klamka
  for (let i = 0; i < 3; i++) R(x + 7 + i * 12, WIN_BOT + 6 - ((S.time * 45 + i * 11) % 30), 1, 4, 'rgba(255,255,255,.55)');   // przeciąg
}
/* ---------- ekran „Kto jedzie?”: karty postaci rysowane tym samym kodem co gra ---------- */
const look = id => CAST.find(c => c.id === id).look;
function person(L, o, cx = 100) {
  outlined(cx - 48, 18, () => drawPerson(cx, FY, L, Object.assign({ sit: false, pose: 'idle', face: 'idle', blink: false, gaze: 0, bob: 0, drop: 0, chew: Math.floor(S.time * 6) % 2 }, o)));
}
const CARDS = [
  { name: 'PAN MIREK', desc: 'Kierowca. Chronisz go przed smrodem. Zielony? Daj mu miętówkę (są 3).', r: [0, 60],
    draw() { S.nausea = 75; drawCab(); } },
  { name: 'SMRODEK', desc: 'Leci do kierowcy? Uchyl lufcik nad nim: wciąga po jednym.', r: [WIN_X(1) - 6, WIN_TOP - 6],
    draw() {
      const x = WIN_X(1);
      R(x, WIN_TOP, WIN_W, WIN_BOT - WIN_TOP, '#9fd8ff'); R(x + 3, WIN_TOP + 22, 14, 20, '#e8d0a8'); R(x + 22, WIN_TOP + 16, 12, 26, '#c8b8d8');
      for (let i = 0; i < 3; i++) R(x + 6 + i * 4, WIN_TOP + 26, 2, 3, '#6a88b0');
      ctx.drawImage(intC, 0, 0); lufcikOpen(x);
      const k = (S.time * .8) % 1;
      drawCloud({ x: x + 20, y: 62 - k * 14, r: 2.6 - k });
      drawCloud({ x: x + 22, y: 100, r: 4.4 });
      R(x + 21, 82, 1, 8, '#ffd84a'); R(x + 20, 83, 3, 1, '#ffd84a'); R(x + 19, 84, 5, 1, '#ffd84a');
    } },
  { name: 'SPOCONY', desc: 'Łapie za uchwyt i wali spod pachy. Psiknij dezodorantem.', r: [74, 60],
    draw() { const L = look('seba'); person(L, { pose: 'up', face: 'strain', sweat: 2 }); stinkLines(100, geo({ look: L, sit: false }).tt, [L.side > 0 ? 1 : -1], '#c8ff3a', '#2f4a0a', true); } },
  { name: 'GRAŻYNA I WIKI', desc: 'Psikają się perfumami. Skonfiskuj flakon w porę.', r: [74, 60],
    draw() {
      const L = look('grazyna'), g = geo({ look: L, sit: false }), ax = L.side > 0 ? 108 : 88;
      person(L, { pose: 'flakon', face: 'happy' });
      drawCloud({ pink: true, x: ax + 3, y: g.tt - 25, r: 3 }); drawCloud({ pink: true, x: ax - 5, y: g.tt - 31, r: 4 });
    } },
  { name: 'KUBA I JANUSZ', desc: 'Kebab, zapiekanka, czosnek. Upomnij, czasem dwa razy.', r: [74, 60],
    draw() { const L = look('kuba'); person(L, { pose: 'hold', item: 'kebab', eat: true, face: 'eat' }); stinkLines(100, geo({ look: L, sit: false }).hy + 8, [-1, 1], '#ffb84a', '#6a3410', false); } },
  { name: 'CZYTAJĄCY', desc: 'Kto czyta, nie śmierdzi. Nie psikaj go!', r: [74, 60],
    draw() { outlined(52, 60, () => seatArt(100, false)); person(look('borys'), { sit: true, pose: 'hold', item: 'book', face: 'read' }); } },
  { name: 'PANI HALINKA', desc: 'Laską zamyka lufciki. Posadź ją (najpierw zgoń Wieśka) albo wyproś na przystanku.', r: [74, 77],
    draw() { S.babcia = { mode: 'walk', x: 100, dir: 1, hook: 0, hk: 0 }; drawBabcia(); } },
  { name: 'WIESIEK', desc: 'Zajął miejsce dla seniora. Gdy wstanie, chodzi i śmierdzi: psiknij.', r: [74, 60],
    draw() { outlined(52, FY - 110, () => wiesiekArt(100, FY, false, false, Math.floor(S.time * 6) % 2)); stinkLines(101, FY - 50, [-1, 1], '#c8ff3a', '#2f4a0a', false); } },
  { name: 'PAN HENIO', desc: 'Śpi na podłodze. Ruszy go tylko straż miejska, ☎ 986.', r: [74, 124],
    draw() { S.bum = { x: 100, out: 0 }; drawHenio(); } },
  { name: 'PAN Z PIWKIEM', desc: 'Chucha piwem na kierowcę. Też tylko straż, ☎ 986.', r: [PIWO_X - 26, 60],
    draw() { S.piwo = { emit: 2, out: 0 }; drawPiwo(); } },
  { name: 'PIKUŚ', desc: 'Kuca? Przegoń go. Kupę zbierz. Na przystanku wyprowadź.', r: [74, 116],
    draw() { drawPoop({ x: 114 }); outlined(44, 112, () => dogArt(92, 172, 1, 'squat', S.time)); bubble(92, 142, '!', '#c89050', OUT); } },
  { name: 'TY', desc: 'Z dezodorantem. Stukaj w ludzi, okna i podłogę. Lepiej nie psikać na oślep.', r: [74, 60],
    draw() {
      const keep = Object.assign({}, P);
      Object.assign(P, { x: 100, ly: FY, dir: 1, bend: 0, moving: false, walk: 0, reach: 0, spray: 0, argue: 0 });
      try { drawPlayer(); } finally { Object.assign(P, keep); }
    } },
];
const CARD_W = 52, CARD_H = 88;
let introSeen = false;
function showIntro() {
  const g = $('castG');
  if (!g.children.length) CARDS.forEach(c => {
    const d = document.createElement('div'), t = document.createElement('div'), b = document.createElement('b'), sp = document.createElement('span');
    c.cv = document.createElement('canvas'); c.cv.width = CARD_W; c.cv.height = CARD_H;
    b.textContent = c.name; sp.textContent = c.desc; t.append(b, sp); d.className = 'card'; d.append(c.cv, t); g.append(d);
  });
  state = 'intro'; $('title').hidden = true; $('intro').hidden = false; renderIntro();
}
function renderIntro() {
  const keep = { babcia: S.babcia, bum: S.bum, piwo: S.piwo, nausea: S.nausea }, prev = ctx;
  try {
    for (const c of CARDS) {
      const x = c.cv.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.fillStyle = '#1c2030'; x.fillRect(0, 0, CARD_W, CARD_H);
      x.translate(-c.r[0], -c.r[1]); ctx = x; c.draw();
    }
  } finally { ctx = prev; Object.assign(S, keep); }
}
/* ---------- kontekstowe podpowiedzi na telefonie (raz na typ zagrożenia) ---------- */
const TIPS = {
  start: { card: 'SPOCONY', h: 'JAK GRAĆ NA TELEFONIE', p: 'Stukaj w pasażerów z kolorową etykietą — możesz zakolejkować do 3 ruchów naraz. Stuknij w żółty lufcik u góry, żeby wciągnąć smrodek!' },
  babcia: { card: 'PANI HALINKA', h: 'PANI HALINKA I WIESIEK', p: 'Halinka zamyka lufciki! Stuknij Wieśka z tyłu (FOTEL), a potem Halinkę, żeby usiadła — albo wyproś ją przy otwartych drzwiach.' },
  straz: { card: 'PAN HENIO', h: 'WEZWIJ STRAŻ (986)', p: 'Na Pana Henia i Pana z Piwkiem dezodorant nie działa. Stuknij w nich albo w przycisk ☎ STRAŻ — podczas rozmowy czas zwalnia!' },
  dog: { card: 'PIKUŚ', h: 'WBIEGA PIKUŚ!', p: 'Gdy kuca — stuknij go (SIO!). Kupę zbierz, a przy otwartych drzwiach (lub przyciskiem STOP) wyprowadź go z autobusu.' },
};
const seenTips = new Set((() => { try { return JSON.parse(localStorage.getItem(TIPS_KEY) || '[]'); } catch (e) { return []; } })());
let tipQueue = [], activeTip = null;
function saveTips() { try { localStorage.setItem(TIPS_KEY, JSON.stringify([...seenTips])); } catch (e) {} }
function maybeTip(id, cardOverride) {
  if (!MOBILE || seenTips.has(id) || !TIPS[id]) return;
  seenTips.add(id); saveTips();
  tipQueue.push({ ...TIPS[id], card: cardOverride || TIPS[id].card });
  if (state === 'run' && !PH.open) openNextTip();
}
function openNextTip() {
  if (!tipQueue.length || state !== 'run') return;
  activeTip = tipQueue.shift();
  state = 'tip';
  $('tipH').textContent = activeTip.h;
  $('tipP').textContent = activeTip.p;
  $('tip').hidden = false;
  renderTip();
}
function renderTip() {
  if (!activeTip) return;
  const c = CARDS.find(k => k.name === activeTip.card) || CARDS[0];
  const keep = { babcia: S.babcia, bum: S.bum, piwo: S.piwo, nausea: S.nausea }, prev = ctx;
  try {
    const x = $('tipCv').getContext('2d');
    x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.fillStyle = '#1c2030'; x.fillRect(0, 0, CARD_W, CARD_H);
    x.translate(-c.r[0], -c.r[1]); ctx = x; c.draw();
  } finally { ctx = prev; Object.assign(S, keep); }
}
function closeTip() {
  if (state !== 'tip') return;
  activeTip = null; $('tip').hidden = true; state = 'run'; last = performance.now();
  if (tipQueue.length) openNextTip();
}
function applyMode() {
  $('game').classList.toggle('mobile', MOBILE);
  for (const k in hudCache) delete hudCache[k];
  $('modeB').textContent = MOBILE ? 'TRYB: TELEFON' : 'TRYB: KOMPUTER';
  $('ctrlT').textContent = MOBILE ? 'Stukaj w cele z etykietą (możesz zakolejkować do 3 ruchów) i w lufciki u góry.'
    : 'Stukaj w ludzi i okna. Klawisze: ← → · spacja · ↓ okno · F miejsce · G miętówka · Q telefon';
  $('introTip').textContent = MOBILE ? 'Na przystanku drzwi się otwierają i wpada świeże powietrze. Telefon 986 zwalnia czas.'
    : 'Na przystanku drzwi się otwierają i wpada świeże powietrze.';
}
function fromTitle() { if (MOBILE || introSeen) startGame(); else showIntro(); }
// narożniki celownika (tryb telefonu)
function bracket(x0, y0, x1, y1, col) {
  const L = 4;
  for (const [c, o] of [[OUT, 1], [col, 0]]) {
    R(x0 + o, y0 + o, L, 1, c); R(x0 + o, y0 + o, 1, L, c); R(x1 - L + 1 + o, y0 + o, L, 1, c); R(x1 + o, y0 + o, 1, L, c);
    R(x0 + o, y1 + o, L, 1, c); R(x0 + o, y1 - L + 1 + o, 1, L, c); R(x1 - L + 1 + o, y1 + o, L, 1, c); R(x1 + o, y1 - L + 1 + o, 1, L, c);
  }
}
function mobileTargets() {
  const t = [], halt = S.halt > 0, B = S.babcia, D = S.dog, G = S.gruby;
  for (const p of S.ps) {
    if (p.empty || p.leave || p.fade < .5 || !['warn', 'up', 'eat', 'spritz'].includes(p.st)) continue;
    const g = geo(p);
    const col = p.type === 'perfumy' ? '#f49ac1' : p.type === 'kebab' ? '#ffb84a' : '#e0ff3a';
    const tag = p.type === 'perfumy' ? 'STOP' : p.type === 'kebab' ? 'EJ!' : 'PSIK';
    const y0 = p.st === 'up' ? g.tt - REACH - 6 : g.hy - 6;
    const y1 = p.sit ? SEAT_Y + 8 : FY + 2;
    t.push({ x0: p.cx - 15, y0, x1: p.cx + 15, y1, col, tag, prio: 8,
      task: { x: p.cx, y: (y0 + y1) / 2, what: 'spray', track: { pass: p }, col } });
  }
  const want = new Set();                                       // lufciki, pod którymi leci smrodek
  for (const c of S.clouds) if (!c.dead && c.x >= WIN_X(0) - 2 && c.x <= WIN_X(5) + WIN_W + 2) want.add(clamp(Math.floor((c.x - 54) / 44), 0, 5));
  for (const k of want) if (!(S.win[k].open > 0)) {
    const x = WIN_X(k);
    t.push({ x0: x - 1, y0: WIN_TOP - 2, x1: x + WIN_W + 1, y1: WIN_TOP + 17, col: '#ffd84a', win: true, k,
      task: { x: x + 20, y: WIN_TOP + 10, what: { win: k }, track: { win: k }, col: '#ffd84a' } });
  }
  if (D && D.mode !== 'out' && (D.mode === 'squat' || (halt && !D.justIn))) {
    const dx = Math.round(D.x), col = D.mode === 'squat' ? '#ffb84a' : '#4fc3f7';
    t.push({ x0: dx - 14, y0: 146, x1: dx + 14, y1: 178, col, tag: D.mode === 'squat' ? 'SIO!' : 'DRZWI!', prio: 12,
      task: { x: D.x, y: 162, what: 'dog', track: 'dog', col } });
  }
  for (const p of S.poops) {
    t.push({ x0: p.x - 10, y0: 160, x1: p.x + 10, y1: 178, col: '#c89050', tag: 'ZBIERZ', prio: 10,
      task: { x: p.x, y: 170, what: { poop: p }, track: { poop: p }, col: '#c89050' } });
  }
  if (B && (B.mode === 'walk' || B.mode === 'sit')) {
    const bx = B.mode === 'sit' ? SEAT_X : Math.round(B.x);
    if (halt && !B.justIn) {
      t.push({ x0: bx - 14, y0: 96, x1: bx + 14, y1: 166, col: '#4fc3f7', tag: 'DRZWI!', prio: 12,
        task: { x: bx, y: 130, what: 'babcia', track: 'babcia', col: '#4fc3f7' } });
    } else if (B.mode === 'walk' && G.mode !== 'sit' && S.time - (B.stoodT ?? -99) >= RESTED_T) {
      t.push({ x0: bx - 14, y0: 100, x1: bx + 14, y1: 166, col: '#9ccc3c', tag: 'FOTEL', prio: 5,
        task: { x: bx, y: 132, what: 'babcia', track: 'babcia', col: '#9ccc3c' } });
    }
  }
  if (G.mode === 'sit' && B && B.mode === 'walk') {
    t.push({ x0: SEAT_X - 18, y0: 84, x1: SEAT_X + 14, y1: FY + 2, col: '#ffd84a', tag: 'FOTEL', prio: 5,
      task: { x: SEAT_X, y: 118, what: 'gruby', track: 'gruby', col: '#ffd84a' } });
  } else if (G.mode !== 'sit' && !(G.fresh > 0)) {
    const gx = Math.round(G.x);
    t.push({ x0: gx - 16, y0: 94, x1: gx + 16, y1: LANE_Y[1] + 2, col: '#e0ff3a', tag: 'PSIK', prio: 3,
      task: { x: G.x, y: 128, what: 'spray', track: 'gruby', col: '#e0ff3a' } });
  }
  if (S.bum && !S.bum.out && !S.straz) {
    const bx = Math.round(S.bum.x);
    t.push({ x0: bx - 20, y0: 152, x1: bx + 20, y1: 178, col: '#4fc3f7', tag: '986', prio: 4,
      task: { x: bx, y: 164, what: 'straz', track: null, col: '#4fc3f7' } });
  }
  if (S.piwo && !S.piwo.out && !S.straz) {
    t.push({ x0: PIWO_X - 14, y0: 66, x1: PIWO_X + 14, y1: FY + 2, col: '#4fc3f7', tag: '986', prio: 4,
      task: { x: PIWO_X, y: 106, what: 'straz', track: null, col: '#4fc3f7' } });
  }
  return t;
}
function drawMarks(t) {
  const b = Math.floor(S.time * 4) % 2;
  for (const r of t) {
    if (r.win) {
      // wyraźne podświetlenie samego lufcika + animowana strzałka w górę
      R(r.x0, r.y0, r.x1 - r.x0, 2, r.col); R(r.x0, r.y1 - 1, r.x1 - r.x0, 2, r.col);
      R(r.x0, r.y0, 2, r.y1 - r.y0, r.col); R(r.x1 - 1, r.y0, 2, r.y1 - r.y0, r.col);
      const x = Math.round((r.x0 + r.x1) / 2), y = WIN_TOP + 5 - b;
      R(x - 2, y + 1, 4, 8, OUT); R(x - 1, y + 2, 2, 6, r.col);
      R(x - 4, y + 2, 8, 2, OUT); R(x - 3, y + 2, 6, 1, r.col); R(x - 2, y + 1, 4, 1, r.col);
    } else {
      bracket(r.x0, r.y0, r.x1, r.y1, r.col);
      if (r.tag) {
        const cx = clamp(Math.round((r.x0 + r.x1) / 2), CAB + 18, W - 18);
        const by = Math.max(WIN_TOP + 18, Math.round(r.y0) - 9 - b);
        bubble(cx, by, r.tag, r.col, OUT);
      }
    }
  }
  // wskaźniki zakolejkowanych akcji (1, 2, 3)
  const queued = [];
  if (P.tx !== null && P.onArrive) queued.push(P.track || { x: P.tx, y: 140, col: '#ffd84a' });
  for (const q of P.queue) queued.push(q);
  queued.forEach((q, i) => {
    const rx = resolveTask(q);
    if (rx === null) return;
    const x = Math.round(rx), y = Math.round(q.y ?? 140);
    R(x - 5, y - 5, 10, 9, OUT); R(x - 4, y - 4, 8, 7, i === 0 ? '#ffffff' : '#ffd84a');
    text(x - 1, y - 3, String(i + 1), OUT);
  });
  // kręgi po dotknięciu ekranu (feedback dotykowy)
  for (const tp of P.taps) {
    const p = 1 - tp.t / .4, rad = Math.round(3 + p * 9);
    ctx.globalAlpha = clamp(1 - p, 0, 1);
    R(tp.x - rad, tp.y - rad, rad * 2, 1, tp.col); R(tp.x - rad, tp.y + rad, rad * 2, 1, tp.col);
    R(tp.x - rad, tp.y - rad, 1, rad * 2, tp.col); R(tp.x + rad, tp.y - rad, 1, rad * 2, tp.col);
    ctx.globalAlpha = 1;
  }
}
function drawCloud(c) {
  const r = Math.round(c.r), cx = Math.round(c.x), cy = Math.round(c.y);
  const fill = c.beer ? '#e8c84a' : c.kebab ? '#e8a040' : c.pink ? '#f49ac1' : c.big ? '#b3b04a' : '#9ccc3c';
  const edge = c.beer ? '#f4f0dc' : c.kebab ? '#b06a20' : c.pink ? '#c0608f' : c.big ? '#7a7a2a' : '#6b8f2a';
  const hi = c.beer ? '#fff4c0' : c.kebab ? '#f8c878' : c.pink ? '#ffd0e8' : c.big ? '#d0cc70' : '#c4e86a';
  ctx.globalAlpha = .92;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) {
    const d = (dx * dx) / 1.4 + dy * dy;
    if (d <= r * r) R(cx + dx, cy + dy, 1, 1, d > (r - 1.3) * (r - 1.3) ? edge : (dx < 0 && dy < 0 && d > (r - 2.6) * (r - 2.6)) ? hi : fill);
  }
  ctx.globalAlpha = 1;
  if (c.pink) { if (r >= 4) { R(cx - 1, cy - 2, 1, 3, '#ffffff'); R(cx - 2, cy - 1, 3, 1, '#ffffff'); } return; }
  if (r >= 4) { R(cx - 2, cy - 1, 1, 2, OUT); R(cx + 2, cy - 1, 1, 2, OUT); R(cx - 1, cy + 2, 3, 1, OUT); }
}

function drawBabcia() {
  const B = S.babcia; if (!B) return;
  const coat = '#8a5aa0', coatD = '#6a4280', skin = '#f0cdb4', skD = '#d0a890';
  const head = (x, top, smile) => {
    R(x - 4, top, 8, 12, skin); R(x - 5, top + 1, 10, 10, skin); R(x - 5, top + 2, 1, 8, skD);
    R(x - 6, top + 3, 2, 6, '#d8d8d8'); R(x + 4, top + 3, 2, 6, '#d8d8d8');                   // siwe loki
    R(x - 6, top - 3, 12, 5, '#a02858'); R(x - 5, top - 4, 10, 1, '#a02858'); R(x - 6, top + 1, 12, 1, '#7a1c40'); R(x, top - 6, 1, 2, '#a02858');   // moherowy beret
    R(x - 3, top - 2, 2, 1, '#c85080'); R(x + 2, top - 3, 2, 1, '#c85080');
    for (const gx of [x - 5, x + 1]) { R(gx, top + 4, 4, 1, '#6a6a74'); R(gx, top + 7, 4, 1, '#6a6a74'); R(gx, top + 5, 1, 2, '#6a6a74'); R(gx + 3, top + 5, 1, 2, '#6a6a74'); R(gx + 1, top + 5, 2, 2, '#fdfdfb'); R(gx + 1, top + 5, 1, 2, OUT); }
    R(x - 1, top + 5, 2, 1, '#6a6a74');
    R(x - 2, top + 9, 4, 1, '#a0505a'); if (smile) { R(x - 3, top + 8, 1, 1, '#a0505a'); R(x + 2, top + 8, 1, 1, '#a0505a'); }
  };
  if (B.mode === 'sit') {                               // siedzi na miejscu dla seniora, okna jej nie obchodzą
    const x = SEAT_X, top = SEAT_Y - 42;
    outlined(x - 48, 40, () => {
      R(x - 7, SEAT_Y + 4, 5, FY - SEAT_Y - 6, '#d8b8a0'); R(x + 2, SEAT_Y + 4, 5, FY - SEAT_Y - 6, '#d8b8a0'); R(x - 8, FY - 3, 6, 3, '#3a2a2a'); R(x + 2, FY - 3, 6, 3, '#3a2a2a');
      R(x - 8, top + 13, 16, SEAT_Y - top - 13, coat); R(x - 8, top + 13, 2, SEAT_Y - top - 13, coatD); R(x - 9, SEAT_Y - 3, 18, 9, coat); R(x - 9, SEAT_Y + 4, 18, 2, coatD);
      R(x - 1, top + 16, 2, 2, '#e8cf7a'); R(x - 1, top + 22, 2, 2, '#e8cf7a');
      R(x - 12, top + 14, 4, 16, coat); R(x + 8, top + 14, 4, 16, coat); R(x - 11, top + 30, 3, 3, skin); R(x + 8, top + 30, 3, 3, skin);
      R(x - 4, SEAT_Y - 10, 8, 8, '#3a2a2a'); R(x - 2, SEAT_Y - 12, 4, 2, '#3a2a2a'); R(x - 1, SEAT_Y - 7, 2, 1, '#e8cf7a');   // torebka na kolanach
      R(x - 16, top + 22, 1, FY - top - 22, '#6b4a2a'); R(x - 17, top + 21, 3, 1, '#6b4a2a');                                 // laska oparta o fotel
      head(x, top, true);
    });
    const k = Math.ceil(B.sit);                         // ile jeszcze posiedzi
    for (let i = 0; i < Math.min(k, 12); i++) R(x - 8 + i * 2, top - 12, 1, 2, '#ffd84a');
    if (!MOBILE && S.halt > 0 && !B.justIn && Math.floor(S.time * 6) % 2) bubble(x, top - 24, '!', '#4fc3f7', OUT);
    return;
  }
  const x = Math.round(B.x), d = B.dir, hooking = B.hook > 0;
  const ph = hooking ? 1 - B.hook / HOOK_T : 0;                              // przebieg zamykania 0..1
  const near = hooking ? clamp(Math.min(ph, 1 - ph) / .22, 0, 1) : 0;       // podchodzi pod okno, potem wraca
  const fy = Math.round(LANE_Y[1] + (FY + 2 - LANE_Y[1]) * near), top = fy - 56;
  const up = hooking && near >= 1;                                           // laska w górze
  const step = hooking ? (near < 1 ? Math.floor(S.time * 9) % 2 : 0) : Math.floor(S.time * 4) % 2;
  R(x - 7, fy - 1, 14, 2, 'rgba(0,0,0,.25)');
  outlined(x - 48, fy - 116, () => {
    R(x - 5, fy - 12, 4, 10, '#d8b8a0'); R(x + 1, fy - 12 + step, 4, 10 - step, '#d8b8a0');          // rajstopy
    R(x - 6, fy - 3, 6, 3, '#3a2a2a'); R(x + 1, fy - 3, 6, 3, '#3a2a2a');
    R(x - 7, top + 13, 14, 1, coat); R(x - 8, top + 14, 16, 31, coat); R(x - 8, top + 14, 2, 31, coatD); R(x - 8, top + 32, 16, 1, coatD);   // płaszczyk
    R(x - 1, top + 17, 2, 2, '#e8cf7a'); R(x - 1, top + 23, 2, 2, '#e8cf7a'); R(x - 1, top + 29, 2, 2, '#e8cf7a');
    R(x - 2, top + 11, 4, 3, skD);
    head(x, top, false);
    R(x - d * 12 + (d > 0 ? 0 : -3), top + 15, 4, 14, coat); R(x - d * 12 + (d > 0 ? 0 : -3), top + 29, 4, 3, skin);      // ręka z torebką
    R(x - d * 13 + (d > 0 ? -1 : -3), top + 32, 7, 7, '#3a2a2a'); R(x - d * 12 + (d > 0 ? 0 : -2), top + 30, 4, 2, '#3a2a2a'); R(x - d * 11 + (d > 0 ? 0 : -2), top + 34, 2, 1, '#e8cf7a');
    const cx2 = x + d * 12 + (d > 0 ? -4 : 0);                                // ręka z laską
    if (up) {                                           // ręka w górę, laska zaczepiona o klamkę lufcika; w połowie ruchu ciągnie ją do góry
      const wx = WIN_X(B.hk) + 20, wy = WIN_TOP + (B.shut ? 13 : 19), hx = cx2 + 1, hy = top + 2;
      R(cx2, top + 4, 4, 12, coat); R(cx2, top + 1, 4, 4, skin);
      const n = Math.max(Math.abs(wx - hx), Math.abs(wy - hy));
      for (let i = 0; i <= n; i++) R(Math.round(hx + (wx - hx) * i / n), Math.round(hy + (wy - hy) * i / n), 2, 2, '#6b4a2a');
      R(wx - 2, wy - 1, 5, 2, '#6b4a2a'); R(wx - 2, wy + 1, 1, 2, '#6b4a2a');
    } else {
      R(cx2, top + 15, 4, 14, coat); R(cx2, top + 29, 4, 3, skin);
      R(x + d * 11 + (d > 0 ? -1 : 0), top + 30, 1, fy - top - 30, '#6b4a2a'); R(x + d * 11 + (d > 0 ? -2 : 0), top + 29, 3, 1, '#6b4a2a');
    }
  }, B.mode === 'out' ? clamp(1 - B.out / 2, 0, 1) : 1);
  if (!MOBILE && S.halt > 0 && !B.justIn && B.mode === 'walk' && Math.floor(S.time * 6) % 2) bubble(x, top - 18, '!', '#4fc3f7', OUT);   // drzwi otwarte: można wyprosić
}

/* --- Wiesiek: rozsiadł się na miejscu dla seniora i udaje, że śpi --- */
function wiesiekArt(x, F, sit, peek, step) {
  const skin = '#eab892', skD = '#c8946e', shirt = '#d8553a', shD = '#b03e28', sh = '#3a4256', shDk = '#2a3142';
  const hip = sit ? SEAT_Y : F - 22, top = hip - 27, hy = top - 13;
  if (sit) {
    R(x - 15, hip + 4, 6, F - hip - 6, skin); R(x - 8, hip + 4, 6, F - hip - 6, skin); R(x - 15, hip + 4, 1, F - hip - 6, skD);
    R(x - 16, hip - 4, 25, 9, sh); R(x - 16, hip + 3, 25, 2, shDk); R(x - 9, hip - 2, 1, 7, shDk);
    R(x - 17, F - 3, 8, 3, '#8a5a2a'); R(x - 9, F - 3, 8, 3, '#8a5a2a');
  } else {
    const a = step ? 2 : 0, b2 = step ? 0 : 2;          // człapie
    R(x - 9, hip, 8, F - hip - 2 - a, skin); R(x + 1, hip, 8, F - hip - 2 - b2, skin); R(x - 9, hip, 2, F - hip - 2 - a, skD);
    R(x - 10, hip - 2, 20, 12, sh); R(x, hip + 3, 1, 7, shDk); R(x - 10, hip - 2, 2, 12, shDk);
    R(x - 10, F - 3 - a, 9, 3, '#8a5a2a'); R(x + 1, F - 3 - b2, 9, 3, '#8a5a2a');
  }
  R(x - 10, top, 20, 4, shirt); R(x - 12, top + 3, 24, 22, shirt); R(x - 13, top + 9, 26, 12, shirt); R(x - 12, top + 3, 3, 22, shD); R(x - 13, top + 9, 2, 12, shD);   // brzuch
  R(x - 10, top + 25, 20, 2, skin); R(x - 1, top + 25, 2, 1, skD);                      // koszulka jest za krótka
  text(x - 5, top + 5, 'XXL', '#f4f4f0');
  R(x - 14, top + 2, 5, 13, shD); R(x + 9, top + 2, 5, 13, shirt); R(x - 14, top + 8, 5, 7, skin); R(x + 9, top + 8, 5, 7, skin);   // ręce skrzyżowane na brzuchu
  R(x - 12, top + 13, 24, 5, skin); R(x - 12, top + 17, 24, 1, skD); R(x - 1, top + 13, 1, 4, skD);
  R(x - 3, hy + 11, 6, 3, skD);
  R(x - 5, hy, 10, 12, skin); R(x - 6, hy + 2, 12, 9, skin); R(x - 6, hy + 3, 1, 7, skD); R(x - 5, hy + 11, 10, 2, skD);   // głowa i drugi podbródek
  R(x - 5, hy - 1, 10, 3, '#5a4030'); R(x - 6, hy + 1, 1, 3, '#5a4030'); R(x + 5, hy + 1, 1, 3, '#5a4030');
  R(x - 5, hy + 8, 2, 1, '#e89a8a'); R(x + 3, hy + 8, 2, 1, '#e89a8a'); R(x - 1, hy + 7, 2, 2, skD);
  if (sit) {
    R(x - 4, hy + 6, 3, 1, OUT); R(x + 1, hy + 6, 3, 1, OUT);
    if (peek) { R(x + 1, hy + 5, 3, 2, '#fdfdfb'); R(x + 1, hy + 5, 1, 2, OUT); }       // zerka jednym okiem, czy ktoś patrzy
    R(x - 1, hy + 10, 2, 1, '#7a3b2e');
  } else {                                             // stoi obrażony
    R(x - 4, hy + 5, 3, 2, '#fdfdfb'); R(x + 1, hy + 5, 3, 2, '#fdfdfb'); R(x - 3, hy + 5, 1, 2, OUT); R(x + 2, hy + 5, 1, 2, OUT);
    R(x - 4, hy + 3, 1, 1, '#5a4030'); R(x - 3, hy + 4, 2, 1, '#5a4030'); R(x + 3, hy + 3, 1, 1, '#5a4030'); R(x + 1, hy + 4, 2, 1, '#5a4030');
    R(x - 2, hy + 10, 4, 1, '#5a1e1e');
  }
}
function drawGruby() {
  const G = S.gruby, tt = S.time;
  if (G.mode === 'sit') {
    const x = SEAT_X, peek = ((tt * 1000) % 3300) < 450;
    outlined(x - 48, 40, () => wiesiekArt(x, FY, true, peek, 0));
    if (!peek) { const k = (tt * 2 | 0) % 3; for (let i = 0; i <= k; i++) { const zx = x - 14 - i * 4, zy = SEAT_Y - 46 - i * 5; R(zx, zy, 3, 1, '#ffffff'); R(zx + 1, zy + 1, 1, 1, '#ffffff'); R(zx, zy + 2, 3, 1, '#ffffff'); } }
    return;
  }
  const x = Math.round(G.x), F = LANE_Y[1];
  R(x - 11, F - 1, 22, 3, 'rgba(0,0,0,.25)');
  outlined(x - 48, F - 110, () => wiesiekArt(x, F, false, false, Math.floor(tt * 6) % 2));
  if (G.fresh > 0) { if (Math.floor(tt * 10) % 2) for (const [dx, dy] of [[-15, -58], [15, -52], [-13, -40]]) { R(x + dx, F + dy, 1, 3, '#ffffff'); R(x + dx - 1, F + dy + 1, 3, 1, '#ffffff'); } }
  else { const k = Math.floor(tt * 8) % 4; for (const sx of [x - 15, x + 14]) for (let i = 0; i < 3; i++) R(sx + (i % 2) + (k > 1 ? 1 : 0), F - 52 - i * 5 - k, 1, 2, '#8fc23a'); }
}

function dogArt(x, y, dir, mode, t) {
  const c = '#b8804a', d = '#8a5a30', w = '#f0e0c8';
  const X = (dx, wd) => dir > 0 ? x + dx : x - dx - wd;     // odbicie lustrzane względem kierunku
  const sq = mode === 'squat', sn = mode === 'sniff', tr = sq ? Math.floor(t * 14) % 2 : 0, st = mode === 'walk' || mode === 'out' ? Math.floor(t * 9) % 2 : 0;
  const by = y - (sq ? 7 : 9) + tr;
  // ogon
  if (sq) R(X(-8, 2), by - 6, 2, 6, d); else R(X(-8, 2), by - 3 + (Math.floor(t * 8) % 2), 2, 4, d);
  // tułów
  R(X(-6, 12), by, 12, 6, c); R(X(-6, 12), by + 4, 12, 2, d); R(X(-3, 6), by + 4, 6, 2, w); R(X(-2, 4), by, 4, 2, d);
  if (sq) R(X(-7, 5), by + 4, 5, 4, c);                     // przykucnięty zad
  // łapy
  if (sq) { R(X(-6, 3), y - 2, 3, 2, d); R(X(3, 2), y - 4, 2, 4, c); }
  else { R(X(-5, 2), y - 3, 2, 3 - st, d); R(X(-2, 2), y - 3, 2, 3 - (1 - st), c); R(X(2, 2), y - 3, 2, 3 - st, c); R(X(4, 2), y - 3, 2, 3 - (1 - st), d); }
  // głowa
  const hy = by - (sn ? -2 : 4);
  R(X(4, 7), hy, 7, 6, c); R(X(9, 3), hy + 2, 3, 3, w); R(X(11, 1), hy + 2, 1, 1, OUT);        // pysk i nos
  R(X(4, 2), hy - 1, 2, 4, d);                                                            // ucho
  if (sq) R(X(7, 2), hy + 2, 2, 1, OUT); else R(X(7, 1), hy + 1, 1, 2, OUT);                // oko (przy kucaniu zaciśnięte)
  if (mode === 'out' || (mode === 'walk' && st)) R(X(10, 2), hy + 5, 2, 2, '#e5533b');      // jęzor
}
function drawDog() {
  const D = S.dog; if (!D) return;
  const x = Math.round(D.x), y = 172;
  R(x - 8, y - 1, 16, 2, 'rgba(0,0,0,.25)');
  outlined(x - 48, y - 60, () => dogArt(x, y, D.dir, D.mode, S.time), D.mode === 'out' ? clamp(1 - D.out / 1.1, 0, 1) : 1);
  if (!MOBILE && D.mode === 'squat') bubble(x, y - 30, '!', '#c89050', OUT);
  else if (!MOBILE && S.halt > 0 && !D.justIn && D.mode !== 'out' && Math.floor(S.time * 6) % 2) bubble(x, y - 30, '!', '#4fc3f7', OUT);   // drzwi otwarte: można wyprowadzić
}
function drawPoop(p) {
  const x = p.x, y = 175;
  outlined(x - 48, y - 60, () => {
    R(x - 4, y - 2, 8, 2, '#6a4420'); R(x - 3, y - 4, 6, 2, '#7a5028'); R(x - 2, y - 6, 4, 2, '#8a5c30'); R(x - 1, y - 7, 2, 1, '#8a5c30'); R(x - 2, y - 5, 1, 1, '#b08050');
  });
  const k = S.time * 5 + x;                               // muchy
  R(x + Math.round(Math.cos(k) * 6), y - 9 + Math.round(Math.sin(k * 1.3) * 2), 1, 1, OUT); R(x + Math.round(Math.cos(k + 2.5) * 5), y - 11 + Math.round(Math.sin(k) * 2), 1, 1, OUT);
}

const PIWO_LOOK = { side: 1, H: 72, skin: '#e8a888', hair: '#6a5040', hairStyle: 'buzz', beard: 'stubble', top: '#e8a888', topStyle: 'tank',
  bottom: '#22262e', bottomLen: 'long', stripes: 1, shoes: '#15151c', shoeStyle: 'sandal', socks: 1, acc: ['chain'], sunburn: 1, belly: 1 };
function drawPiwo() {
  const b = S.piwo; if (!b) return;
  const x = PIWO_X, t2 = S.time, sip = !b.out && (t2 % 3) < 1.4, g = geo({ look: PIWO_LOOK, sit: false }), tt = g.tt, tb = g.tb, hy = g.hy;
  const ink = '#2a4a7a', skD = '#c4886a';
  R(x - 10, FY - 1, 20, 3, 'rgba(0,0,0,.24)');
  outlined(x - 48, 18, () => {
    drawPerson(x, FY, PIWO_LOOK, { sit: false, pose: sip ? 'half' : 'idle', face: sip ? 'happy' : 'idle', blink: ((t2 * 1000) % 3900) < 130, gaze: 0, bob: 0 });
    // goła klata: sutki, pępek, tatuaż (kotwica na piersi, „drut kolczasty” na ramieniu)
    R(x - 5, tt + 6, 1, 1, '#b86a5a'); R(x + 4, tt + 6, 1, 1, '#b86a5a'); R(x, tb - 6, 1, 2, skD); R(x - 7, tb - 3, 14, 1, skD);
    R(x + 2, tt + 9, 1, 5, ink); R(x + 1, tt + 10, 3, 1, ink); R(x, tt + 13, 1, 1, ink); R(x + 4, tt + 13, 1, 1, ink); R(x + 1, tt + 14, 3, 1, ink);
    if (!sip) { R(x + 8, tt + 9, 4, 1, ink); R(x + 9, tt + 8, 1, 3, ink); R(x + 11, tt + 8, 1, 3, ink); }
    R(x - 12, tt + 5, 4, 1, ink); R(x - 11, tt + 7, 2, 2, ink);
    // nerka przez ramię
    for (let i = 0; i < 15; i++) R(x - 7 + i, tt + 1 + i, 2, 2, '#15151c');
    R(x - 8, tt + 9, 9, 6, '#15151c'); R(x - 7, tt + 10, 7, 1, '#6a7480'); R(x - 2, tt + 12, 2, 2, '#d8323a');
    // podbite oko i blizna na łysej głowie
    R(x + 1, hy + 7, 3, 1, '#7a4a8a'); R(x - 3, hy, 1, 3, '#f4c8b8');
    // butelka piwa: zielone szkło, żółta etykieta, kapsel
    const gl = '#2f9a4a', glD = '#1f6a36', lab = '#f2d860';
    if (sip) {                                          // przechylona do ust: dno przy dłoni obok głowy, szyjka w ustach
      R(x + 6, hy - 2, 7, 6, gl); R(x + 5, hy + 2, 6, 4, gl); R(x + 6, hy - 2, 7, 1, glD); R(x + 12, hy - 2, 1, 6, glD); R(x + 7, hy, 4, 3, lab);
      R(x + 3, hy + 6, 4, 2, gl); R(x + 1, hy + 8, 3, 2, gl);
      R(x + 10, hy + 3, 3, 3, PIWO_LOOK.skin);                                           // palce na butelce
      if (Math.floor(t2 * 8) % 2) R(x - 1, hy + 12, 2, 1, skD);                           // grdyka chodzi
    } else {                                            // w opuszczonej ręce
      R(x + 7, tt + 18, 6, 11, gl); R(x + 12, tt + 18, 1, 11, glD); R(x + 9, tt + 13, 2, 5, gl); R(x + 9, tt + 12, 2, 1, '#d8c040'); R(x + 7, tt + 21, 6, 4, lab); R(x + 8, tt + 22, 4, 1, '#d8323a');
      if ((t2 % 3) > 1.4 && (t2 % 3) < 1.9) R(x - 2, hy + 9, 4, 1, '#f4f4f0');           // piana tuż po łyku
    }
  }, b.out ? clamp(1 - b.out / 1.5, 0, 1) : 1);
  if (sip && !b.out) text(x + 14, hy - 6 - (Math.floor(t2 * 6) % 2), 'GUL', '#ffffff');   // słychać, że pije
}

function drawHenio() {
  const b = S.bum; if (!b) return;
  const x = Math.round(b.x);
  if (b.out) {                         // wstaje i wysiada
    const hx = x + Math.round(b.out * 30), top = PFY - 60;
    outlined(hx - 48, PFY - 100, () => {
      R(hx - 5, PFY - 16, 4, 14, '#3a3a2a'); R(hx + 1, PFY - 16, 4, 14, '#3a3a2a'); R(hx - 6, PFY - 3, 6, 3, '#22262e'); R(hx + 1, PFY - 3, 6, 3, '#22262e');
      R(hx - 7, top + 14, 15, 31, '#6b5a3a'); R(hx - 7, top + 14, 2, 31, '#56482e');
      R(hx - 4, top, 9, 12, '#e0b08a'); R(hx - 5, top - 2, 11, 4, '#b03a3a'); R(hx - 4, top + 8, 9, 5, '#9a9a90'); R(hx - 2, top + 5, 2, 1, OUT); R(hx + 2, top + 5, 2, 1, OUT);
      R(hx + 8, top + 26, 7, 9, '#e8e8e0'); R(hx + 9, top + 24, 1, 2, '#e8e8e0'); R(hx + 13, top + 24, 1, 2, '#e8e8e0');   // reklamówka
    }, clamp(1 - b.out / 2, 0, 1));
    return;
  }
  const y = PFY - 8;
  R(x - 19, y + 6, 40, 2, 'rgba(0,0,0,.25)');
  outlined(x - 48, y - 60, () => {
    R(x - 10, y - 3, 22, 9, '#6b5a3a'); R(x - 10, y + 3, 22, 3, '#56482e'); R(x - 2, y - 3, 1, 6, '#56482e');     // płaszcz (śpi na boku)
    R(x + 12, y - 1, 6, 6, '#3a3a2a'); R(x + 17, y - 1, 3, 7, '#22262e');                                         // nogi, buty
    R(x - 18, y - 4, 9, 9, '#e0b08a'); R(x - 18, y + 3, 9, 2, '#c89872');                                         // głowa
    R(x - 19, y - 6, 10, 3, '#b03a3a'); R(x - 19, y - 4, 2, 4, '#b03a3a');                                        // czapka
    R(x - 18, y + 1, 8, 4, '#9a9a90'); R(x - 15, y - 1, 2, 1, OUT); R(x - 13, y + 1, 2, 1, '#c87a6a');             // broda, oko, nos
    R(x + 3, y - 8, 8, 6, '#e8e8e0'); R(x + 4, y - 10, 1, 2, '#e8e8e0'); R(x + 9, y - 10, 1, 2, '#e8e8e0'); R(x + 5, y - 6, 3, 2, '#7ab85a');   // reklamówka
  });
  const k = (S.time * 2 | 0) % 3;                          // zzz
  for (let i = 0; i <= k; i++) { const zx = x - 16 + i * 5, zy = y - 12 - i * 5; R(zx, zy, 3, 1, '#ffffff'); R(zx + 1, zy + 1, 1, 1, '#ffffff'); R(zx, zy + 2, 3, 1, '#ffffff'); }
}

function drawPlayer() {
  const x = Math.round(P.x), F = Math.round(P.ly), top = F - 64 + (P.bend > 0 ? 9 : 0), d = P.dir;   // schylony po kupę
  const skin = '#e8b58f', skD = '#c8946e', step = P.moving ? Math.floor(P.walk * 10) % 2 : 0;
  R(x - 9, F - 1, 18, 2, 'rgba(0,0,0,.28)');
  outlined(x - 48, F - 110, () => {
    R(x - 6, F - 20, 5, 18 - (step ? 3 : 0), '#33508f'); R(x + 1, F - 20, 5, 18 - (step ? 0 : 3), '#33508f'); R(x - 6, F - 20, 1, 15, '#27407a');
    R(x - 7, F - 3 - (step ? 3 : 0), 6, 3, '#f2f2f2'); R(x + 1, F - 3 - (step ? 0 : 3), 6, 3, '#f2f2f2'); R(x - 7, F - 1 - (step ? 3 : 0), 6, 1, '#e5533b'); R(x + 1, F - 1 - (step ? 0 : 3), 6, 1, '#e5533b');
    R(x - 7, top + 14, 14, 1, '#f2f2f2'); R(x - 8, top + 15, 16, 30, '#f2f2f2'); R(x - 8, top + 15, 2, 30, '#d0d0d4');      // biała koszulka na ramiączkach
    R(x - 8, top + 14, 3, 4, skin); R(x + 5, top + 14, 3, 4, skin); R(x - 3, top + 14, 6, 2, skin);
    R(x - 8, top + 42, 16, 3, '#33508f'); R(x - 1, top + 42, 2, 3, '#f2c230');
    R(x - 2, top + 11, 4, 3, skD);
    R(x - 4, top, 8, 12, skin); R(x - 5, top + 1, 10, 10, skin); R(x - 5, top + 2, 1, 8, skD);
    R(x - 4, top - 1, 8, 2, '#3a2414'); R(x - 5, top, 10, 2, '#3a2414');
    R(x - 5, top + 2, 10, 2, '#e53935'); R(x - d * 6 - (d > 0 ? 1 : 0), top + 3, 2, 5, '#e53935'); R(x - d * 7 - (d > 0 ? 1 : 0), top + 6, 2, 3, '#b02a28');   // czerwona opaska
    const ex = d > 0 ? 1 : -1;
    R(x - 4 + ex, top + 5, 2, 2, '#fdfdfb'); R(x + 2 + ex, top + 5, 2, 2, '#fdfdfb'); R(x - 4 + ex + (d > 0 ? 1 : 0), top + 5, 1, 2, OUT); R(x + 2 + ex + (d > 0 ? 1 : 0), top + 5, 1, 2, OUT);
    R(x - 4 + ex, top + 4, 2, 1, '#3a2414'); R(x + 2 + ex, top + 4, 2, 1, '#3a2414');
    R(x - 1 + ex, top + 9, 3, 1, '#7a3b2e');
    const hx = d > 0 ? x + 8 : x - 12, bx = d > 0 ? x - 12 : x + 8;
    if (PH.open) { R(bx, top + 6, 4, 12, skin); R(x - d * 5 - 1, top + 2, 3, 8, '#22262e'); R(x - d * 5 - 1, top + 3, 3, 2, '#7fd0ff'); }   // telefon przy uchu
    else if (P.reach > 0) { R(bx, top - 14, 4, 30, skin); R(bx - 1, top - 17, 6, 4, skin); }   // sięga do okna albo podaje miętówkę
    else { R(bx, top + 16, 4, 20, skin); R(bx, top + 16, 1, 20, skD); }
    if (P.spray > 0) {
      R(hx, top + 2, 4, 15, skin);
      R(hx - 1, top - 8, 6, 10, '#d32f2f'); R(hx - 1, top - 8, 2, 10, '#a82424'); R(hx, top - 4, 4, 2, '#f2f2f2'); R(hx, top - 10, 4, 2, '#dddddd'); R(hx + (d > 0 ? 3 : 0), top - 11, 1, 1, '#8a8a8a');
    } else {
      R(hx, top + 16, 4, 18, skin); R(hx, top + 16, 1, 18, skD);
      R(hx - 1, top + 31, 6, 10, '#d32f2f'); R(hx - 1, top + 31, 2, 10, '#a82424'); R(hx, top + 35, 4, 2, '#f2f2f2'); R(hx, top + 29, 4, 2, '#dddddd');
    }
  });
  if (P.argue > 0 && Math.floor(S.time * 6) % 2) bubble(x, top - 14, '?!', '#e5533b', '#ffffff');   // kłótnia
}

function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (S.shake > 0) ctx.translate(ri(-1, 1), ri(-1, 1));
  drawBackground();
  if (S.gruby.mode === 'sit') drawGruby();
  drawPiwo();
  for (const p of S.ps) if (!p.empty && !p.sit) R(p.cx - 10, FY - 1, 20, 3, `rgba(0,0,0,${.24 * p.fade})`);
  for (const p of S.ps) if (!p.empty) drawPass(p);
  for (const c of S.clouds) drawCloud(c);
  // przejście rysujemy od dalszego pasa do bliższego, żeby się dobrze zasłaniały
  const items = [];
  if (S.babcia) items.push({ y: S.babcia.mode === 'sit' ? 150 : LANE_Y[1] + .5, f: drawBabcia });
  if (S.gruby.mode !== 'sit') items.push({ y: LANE_Y[1] + .3, f: drawGruby });
  for (const p of S.poops) items.push({ y: 173, f: () => drawPoop(p) });
  if (S.dog) items.push({ y: 172, f: drawDog });
  if (S.bum) items.push({ y: LANE_Y[0] - .5, f: drawHenio });
  if (state !== 'title') items.push({ y: P.ly + .2, f: drawPlayer });
  items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  for (const q of S.parts) R(q.x, q.y, 1, 1, q.c);
  if (MOBILE && (state === 'run' || state === 'pause' || state === 'tip')) drawMarks(mobileTargets());
  drawCab();
}

/* ---------- HUD ---------- */
const hudCache = {};
const setT = (id, v) => { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } };
function hud() {
  setT('score', `PUNKTY ${S.score}`);
  setT('combo', S.combo >= 2 ? `SERIA ×${mult()}` : '');
  setT('stop', `PRZYSTANEK ${S.stop + 1} · ${29 + S.stop}°C`);
  const sz = strazNeeded() || S.straz ? (S.straz ? '☎ JADĄ…' : '☎ STRAŻ') : '';
  if (hudCache.sz !== sz) { hudCache.sz = sz; $('straz').hidden = !sz; if (sz) $('straz').textContent = sz; }
  const szUrg = strazNeeded() && !S.straz;
  if (hudCache.szUrg !== szUrg) { hudCache.szUrg = szUrg; $('straz').classList.toggle('urgent', szUrg); }
  const dogOn = !!(S.dog && S.dog.mode !== 'out');
  const stopOn = dogOn && !PH.open; if (hudCache.dog !== stopOn) { hudCache.dog = stopOn; $('stopB').hidden = !stopOn; }
  const mintBtn = MOBILE && S.mints > 0 && !PH.open;
  const mintTxt = `MIĘTÓWKA (${S.mints})`;
  if (hudCache.mintBtn !== mintBtn || hudCache.mintTxt !== mintTxt) {
    hudCache.mintBtn = mintBtn; hudCache.mintTxt = mintTxt;
    $('mintB').hidden = !mintBtn; $('mintB').textContent = mintTxt;
  }
  const mintUrg = S.nausea >= 50 && S.mints > 0;
  if (hudCache.mintUrg !== mintUrg) { hudCache.mintUrg = mintUrg; $('mintB').classList.toggle('urgent', mintUrg); }
  setT('mints', MOBILE ? '' : 'MIĘTÓWKI ' + '●'.repeat(S.mints) + '○'.repeat(MINTS - S.mints));
  setT('led', S.reqHalt ? `${S.line} ▸ POSTÓJ NA ŻĄDANIE` : S.halt > 0 ? `${S.line} ▸ ${STOPS[S.stop % STOPS.length].toUpperCase()}` : S.announced ? `${S.line} ▸ ZARAZ: ${nextStop().toUpperCase()}` : `${S.line} ▸ NASTĘPNY: ${nextStop().toUpperCase()}`);
  const soon = !!S.announced && !(S.halt > 0); if (hudCache.soon !== soon) { hudCache.soon = soon; $('led').classList.toggle('soon', soon); }
  const n = Math.round(clamp(S.nausea, 0, 100));
  if (hudCache.n !== n) { hudCache.n = n; $('barI').style.width = n + '%'; $('bar').classList.toggle('hot', n > 66); }
}
let popTimer;
function pop(t, long = false) { const e = $('pop'); e.textContent = t; e.classList.remove('on'); e.classList.toggle('long', long); void e.offsetWidth; e.classList.add('on'); clearTimeout(popTimer); popTimer = setTimeout(() => e.classList.remove('on'), long ? 2850 : 1600); }
let bannerTimer;
function banner(t, hint = '') { $('bannerT').textContent = t.toUpperCase(); $('bannerH').textContent = hint; $('banner').classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => $('banner').classList.remove('on'), 2600); }

/* ---------- dźwięk ---------- */
let AC, master, sfxG, musG, noise, muted = false;
function ac() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return AC; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = AC.createGain(); master.gain.value = muted ? 0 : 1; master.connect(AC.destination);
  sfxG = AC.createGain(); sfxG.gain.value = .9; sfxG.connect(master);
  musG = AC.createGain(); musG.gain.value = .8; musG.connect(master);
  noise = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return AC;
}
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
function osc(type, f, t, dur, vol, out = sfxG, f2) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.linearRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
}
function nz(t, dur, vol, type, freq, q = 1, out = sfxG, vol2 = .0001) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(Math.max(vol2, .0001), t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5, dur + .02);
}
const sfx = {
  psik() { if (!ac()) return; const t = AC.currentTime; nz(t, .18, .35, 'highpass', 3000); osc('square', 1800, t, .04, .03); },
  ding(c) { if (!ac()) return; const t = AC.currentTime, n = 72 + Math.min(c - 1, 19); osc('square', midi(n), t, .09, .07); osc('square', midi(n + 7), t + .06, .12, .06); },
  buzz() { if (!ac()) return; const t = AC.currentTime; osc('square', 82, t, .25, .09); osc('square', 87, t, .25, .07); },
  warn() { if (!ac()) return; osc('square', 1500, AC.currentTime, .035, .025); },
  cough() { if (!ac()) return; const t = AC.currentTime; nz(t, .11, .5, 'bandpass', 520, 1.5); nz(t + .16, .13, .45, 'bandpass', 460, 1.5); },
  gong() { if (!ac()) return; const t = AC.currentTime; osc('sine', midi(79), t, .7, .13); osc('triangle', midi(79), t, .3, .03); osc('sine', midi(75), t + .4, 1, .13); osc('triangle', midi(75), t + .4, .4, .03); },
  bell() { if (!ac()) return; const t = AC.currentTime; for (const k of [0, .28]) { osc('triangle', 1318, t + k, .5, .1); osc('square', 2637, t + k, .15, .02); } },
  hiss() { if (!ac()) return; const t = AC.currentTime + .5; nz(t, .9, .18, 'highpass', 1800, 1, sfxG, .01); },
  wah() { if (!ac()) return; const t = AC.currentTime; [392, 370, 349].forEach((f, i) => osc('square', f, t + i * .32, .3, .07, sfxG, f * .97)); osc('square', 330, t + .96, .9, .07, sfxG, 300); nz(t, .7, .25, 'bandpass', 2500, 8); },
  phone() { if (!ac()) return; const t = AC.currentTime; for (let i = 0; i < 4; i++) osc('square', i % 2 ? 1320 : 990, t + i * .09, .08, .04); },
  plop() { if (!ac()) return; const t = AC.currentTime; osc('sine', 220, t, .12, .12, sfxG, 90); osc('square', 70, t + .08, .08, .06); },
  bark() { if (!ac()) return; const t = AC.currentTime; for (const k of [0, .16]) { osc('square', 520, t + k, .07, .06, sfxG, 300); nz(t + k, .05, .12, 'bandpass', 900, 2); } },
  siren() { if (!ac()) return; const t = AC.currentTime; for (let i = 0; i < 4; i++) osc('square', 660, t + i * .4, .4, .05, sfxG, 990); },
  perfume() { if (!ac()) return; const t = AC.currentTime; nz(t, .09, .25, 'highpass', 5000); nz(t + .12, .09, .25, 'highpass', 5000); },
  key(d) { if (!ac()) return; const i = '123456789*0#'.indexOf(d); osc('square', 700 + i * 60, AC.currentTime, .07, .04); },
  ring() { if (!ac()) return; const t = AC.currentTime; for (const k of [0, .8]) { osc('sine', 425, t + k, .5, .06); } },
  step() { if (!ac()) return; osc('square', 300, AC.currentTime, .04, .03, sfxG, 200); },
  argue() { if (!ac()) return; const t = AC.currentTime; for (let i = 0; i < 6; i++) osc('square', i % 2 ? 180 : 140, t + i * .12, .1, .05); },
  creak() { if (!ac()) return; const t = AC.currentTime; osc('square', 220, t, .12, .05, sfxG, 330); nz(t + .08, .35, .2, 'lowpass', 900, 1, sfxG, .02); },
  clack() { if (!ac()) return; const t = AC.currentTime; osc('square', 160, t, .05, .06); nz(t, .04, .25, 'bandpass', 1200, 2); },
  stuck() { if (!ac()) return; const t = AC.currentTime; osc('square', 110, t, .08, .05); osc('square', 110, t + .1, .08, .05); },
  whoosh() { if (!ac()) return; const t = AC.currentTime; nz(t, .3, .25, 'bandpass', 900, 1.2, sfxG, .01); osc('sine', 400, t, .25, .04, sfxG, 900); },
  record() { if (!ac()) return; const t = AC.currentTime; [72, 76, 79, 84, 88].forEach((n, i) => osc('square', midi(n), t + i * .08, .14, .06)); },
};

/* muzyka: muzak.mp3 z folderu gry, a jeśli go nie ma, wbudowana pętla chiptune.
   Plik gra przez Web Audio, bo <audio loop> robi przy MP3 słyszalną przerwę na szwie. */
const musicRate = () => 1 + (S.speed - 1) * MUSIC_UP;   // tempo muzyki: rośnie wolniej niż gra
const MUZAK_LOOP = [1.4893, 65.5993];   // s: początek i koniec pętli w muzak.mp3 (128 bitów); null = zapętlaj cały plik
const LEAD = { 0: 76, 2: 76, 4: 79, 6: 76, 8: 74, 10: 72, 16: 67, 18: 69, 20: 72, 22: 69, 24: 67, 26: 64 };
const BASS = { 0: 48, 4: 48, 8: 43, 12: 43, 16: 45, 20: 45, 24: 41, 28: 43 };
const music = {
  buf: null, src: null, pos: 0, t0: 0, r: 1, timer: null, step: 0, next: 0, on: false,
  init() {   // dekodowanie od razu przy ładowaniu strony (OfflineAudioContext nie czeka na kliknięcie)
    fetch('muzak.mp3').then(r => (r.ok ? r.arrayBuffer() : null)).then(raw => {
      if (!raw) return;
      const O = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      new O(2, 1, 48000).decodeAudioData(raw, b => {
        this.buf = b;
        if (this.on) { clearInterval(this.timer); this.timer = null; this.play(0); }   // gra już trwa: podmień chiptune
      }, () => {});
    }).catch(() => {});
  },
  loop() { const L = MUZAK_LOOP; return L && L[1] < this.buf.duration ? L : [0, this.buf.duration]; },
  where() {   // miejsce w pliku, w którym muzyka jest teraz
    const [a, b] = this.loop(), p = this.pos + (AC.currentTime - this.t0) * this.r;
    return p < b ? p : a + (p - a) % (b - a);
  },
  halt() { if (this.src) { try { this.src.stop(); } catch (e) {} this.src.disconnect(); this.src = null; } },
  play(pos) {
    if (!ac()) return;
    this.halt();
    const s = AC.createBufferSource(), [a, b] = this.loop();
    s.buffer = this.buf; s.loop = true; s.loopStart = a; s.loopEnd = b;
    s.playbackRate.value = this.r; s.connect(musG); s.start(0, pos);
    this.src = s; this.pos = pos; this.t0 = AC.currentTime;
  },
  start() { this.on = true; this.r = 1; if (this.buf) this.play(0); else this.proc(); },
  resume() { this.on = true; if (this.buf) this.play(this.pos); else this.proc(); },
  stop() { this.on = false; if (this.src) { this.pos = this.where(); this.halt(); } clearInterval(this.timer); this.timer = null; },
  rate(r) {
    if (this.src) { this.pos = this.where(); this.t0 = AC.currentTime; this.src.playbackRate.value = r; }
    this.r = r;
  },
  proc() {
    if (!ac() || this.timer) return;
    this.next = AC.currentTime + .05;
    this.timer = setInterval(() => {
      while (this.next < AC.currentTime + .15) {
        const st = this.step % 32, semi = Math.min(6, Math.floor(S.stop / 2)), sd = 60 / 132 / 4 / musicRate();
        if (LEAD[st] != null) osc('square', midi(LEAD[st] + semi), this.next, sd * 1.7, .035, musG);
        if (BASS[st] != null) osc('triangle', midi(BASS[st] + semi), this.next, sd * 3.6, .12, musG);
        if (st % 2 === 0) nz(this.next, .03, st % 8 === 0 ? .12 : .04, 'highpass', 7000, 1, musG);
        if (st % 8 === 4) nz(this.next, .08, .1, 'bandpass', 1800, 1, musG);
        this.step++; this.next += sd;
      }
    }, 30);
  },
};
music.init();

/* ---------- przebieg gry ---------- */
/* pełny ekran na telefonie: przeglądarka pozwala o niego prosić tylko przy stuknięciu, więc prosimy przy każdym */
const TOUCH = matchMedia('(pointer:coarse)').matches;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
const fsReq = () => { const e = document.documentElement; return e.requestFullscreen || e.webkitRequestFullscreen; };
function goFull() {
  if (!TOUCH || fsEl() || !fsReq()) return;
  const lock = () => { try { const o = screen.orientation; if (o && o.lock) o.lock('landscape').catch(() => {}); } catch (e) {} };
  try { const r = fsReq().call(document.documentElement, { navigationUI: 'hide' }); if (r && r.then) r.then(lock).catch(() => {}); else lock(); } catch (e) {}
}
addEventListener('touchend', goFull, true);
addEventListener('click', goFull, true);
// gdzie pełnego ekranu nie ma (Messenger, Instagram, Safari na iPhonie), mówimy, jak go dostać
if (TOUCH && !fsReq()) {
  const inApp = /FBAN|FBAV|FB_IAB|FBIOS|Messenger|Instagram/i.test(navigator.userAgent);
  $('fsTip').textContent = inApp ? 'PEŁNY EKRAN: ⋯ U GÓRY → OTWÓRZ W PRZEGLĄDARCE' : 'PEŁNY EKRAN: UDOSTĘPNIJ → DO EKRANU POCZĄTKOWEGO';
  $('fsTip').hidden = false;
}
function startGame() {
  reset(); state = 'run'; ac(); tipQueue = []; activeTip = null;
  $('title').hidden = true; $('intro').hidden = true; $('over').hidden = true; $('pause').hidden = true; $('tip').hidden = true; phoneClose(); introSeen = true;
  goFull();
  const testStop = +new URLSearchParams(location.search).get('przystanek') - 1;   // do testów: ?przystanek=5
  if (testStop > 0) {
    S.stop = testStop; S.speed = Math.min(2.3, 1 + S.stop * .12);
    if (S.stop >= BABCIA_FROM) S.babcia = { x: 300, dir: -1, v: 16 + (S.stop - BABCIA_FROM) * 4, hook: 0, hk: 0, mode: 'walk', sit: 0 };
    if (S.stop >= HENIO_FROM) henioBoards();
  }
  if (location.search.includes('pies')) dogBoards();
  if (location.search.includes('piwo')) piwoBoards();          // do testów: ?piwo          // do testów: ?pies
  music.step = 0; music.start(); music.rate(musicRate());
  sfx.bell(); banner(STOPS[S.stop % STOPS.length]);
}
function endGame() {
  state = 'end'; S.endT = 1.6; S.shake = .5; music.stop(); sfx.wah();
  burst(CAB + 4, 90, 30, ['#9ccc3c', '#6b8f2a', '#c8e67a'], 90);
}
// tytuł na koniec kursu, zależny od wyniku
const RANKS = [[0, 'Pasażer na gapę'], [300, 'Bywalec komunikacji miejskiej'], [800, 'Strażnik świeżości'],
  [1500, 'Pogromca Pach'], [2500, 'Antyperspirant Wszechświata']];
const rankFor = s => RANKS.filter(r => s >= r[0]).pop()[1];
function winGame() {                                   // dojazd do Zajezdni Szlam
  state = 'end'; S.endT = .8; S.won = true; music.stop(); sfx.record();
  S.score += 100 * (S.mints + 1); pop(`ZAJEZDNIA! PREMIA +${100 * (S.mints + 1)}`);
}
function showOver() {
  state = 'over';
  const won = !!S.won, rec = S.score > best, rank = rankFor(S.score);
  if (rec) { best = S.score; try { localStorage.setItem(BEST_KEY, best); } catch (e) {} sfx.record(); }
  $('overH').textContent = won ? 'ZAJEZDNIA SZLAM!' : 'KONIEC KURSU';
  $('overT').innerHTML = (won ? 'Pan Mirek dowiózł wszystkich, wymęczony, ale cały.<br><br>'
    : `Pan Mirek nie wytrzymał przy przystanku<br>${STOPS[S.stop % STOPS.length].toUpperCase()}.<br><br>`) +
    `TYTUŁ: <span class="rec">${rank.toUpperCase()}</span><br>` +
    `PUNKTY ${S.score}` + (rec ? ' <span class="rec">NOWY REKORD!</span>' : ` · REKORD ${best}`);
  $('quote').textContent = pick(QUOTES);   // cudzysłów dodaje sam znacznik <q>
  S.shareText = won
    ? `Dojechałem autobusem do Zajezdni Szlam: ${S.score} pkt, tytuł „${rank}”. Umyj pachy, człowiek!`
    : `Kierowca padł na przystanku ${STOPS[S.stop % STOPS.length]}: ${S.score} pkt, tytuł „${rank}”. Umyj pachy, człowiek!`;
  $('over').hidden = false;
}
async function share() {
  const data = { title: 'Umyj pachy, człowiek', text: S.shareText, url: location.href.split('?')[0] };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(`${data.text} ${data.url}`); $('shareB').textContent = 'SKOPIOWANO!'; setTimeout(() => $('shareB').textContent = 'UDOSTĘPNIJ', 1500); }
  } catch (e) {}
}
function pause() { if (state !== 'run') return; state = 'pause'; music.stop(); $('pause').hidden = false; }
function resume() { if (state !== 'pause') return; state = 'run'; $('pause').hidden = true; music.resume(); last = performance.now(); }

$('go').onclick = fromTitle;
$('castB').onclick = showIntro;
$('modeB').onclick = () => { MOBILE = !MOBILE; intReady = false; try { localStorage.setItem(MODE_KEY, MOBILE ? 'telefon' : 'komputer'); } catch (e) {} applyMode(); };
applyMode();
$('ruszamy').onclick = startGame;
$('again').onclick = startGame;
$('shareB').onclick = share;
$('resume').onclick = resume;
$('mintB').onclick = () => { if (state === 'run') enqueue({ x: CAB + 14, y: 110, what: 'mint', track: 'mint', col: '#9ccc3c' }, true); };
$('straz').onclick = callStraz;
$('phoneBg').onclick = phoneClose;
$('tipOk').onclick = closeTip;
$('tip').onclick = e => { if (e.target === $('tip')) closeTip(); };
$('stopB').onclick = requestStop;
$('pauseB').onclick = () => (state === 'pause' ? resume() : pause());
$('mute').onclick = () => {
  muted = !muted; $('mute').textContent = muted ? '♪ OFF' : '♪ ON';
  if (master) master.gain.value = muted ? 0 : 1;
};
$('bestT').textContent = best ? `REKORD ${best}` : '';
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

/* ---------- sterowanie ---------- */
const keys = { left: false, right: false };
addEventListener('keydown', e => {
  if (PH.open) {                                    // telefon bierze tylko cyfry, Enter, Backspace i Esc; reszta steruje grą
    let used = true;
    if (/^Digit\d$|^Numpad\d$/.test(e.code)) phDigit(e.key.slice(-1));
    else if (e.code === 'Enter' || e.code === 'NumpadEnter') phCall();
    else if (e.code === 'Backspace') { PH.num = PH.num.slice(0, -1); phStage('dial'); }
    else if (e.code === 'Escape') phoneClose();
    else used = false;
    if (used) { e.preventDefault(); return; }
  }
  if (e.repeat && (e.code === 'Space' || e.code === 'ArrowUp')) return;
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (state === 'tip') closeTip(); else if (state === 'run') spray(); else if (state === 'title') fromTitle(); else if (state === 'intro' || state === 'over') startGame(); }
  else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'KeyX') { e.preventDefault(); if (state === 'run') act({ win: Math.floor((P.x - 54) / 44) }); }
  else if (e.code === 'KeyQ' || e.code === 'KeyE') callStraz();
  else if (e.code === 'KeyF') { if (state === 'run') { if (S.gruby.mode === 'sit' && Math.abs(P.x - SEAT_X) < 18) askGruby(); else babciaAct(); } }
  else if (e.code === 'KeyG') { if (state === 'run') giveMint(); }
  else if (e.code === 'KeyR') requestStop();
  else if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'tip') closeTip(); else state === 'pause' ? resume() : pause(); }
  else if (e.code === 'KeyM') $('mute').click();
});
addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
});
cv.addEventListener('pointerdown', e => {
  if (state !== 'run') return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  const gx = (e.clientX - r.left) / r.width * W, gy = (e.clientY - r.top) / r.height * H;
  if (MOBILE) { mobileTap(gx, gy); return; }
  if (gx < CAB + 2) { goDo(CAB + 14, 'mint'); return; }   // stuknięcie w kabinę = miętówka
  const B = S.babcia;
  if (B && (B.mode === 'walk' || B.mode === 'sit')) {   // stuknięcie w Panią Halinkę: miejsce albo (na przystanku) wyproszenie
    const bx = B.mode === 'sit' ? SEAT_X : B.x;
    if (Math.abs(gx - bx) < 14 && gy > 92 && gy < 170) { goDo(bx, 'babcia'); return; }
  }
  if (S.piwo && !S.piwo.out && Math.abs(gx - PIWO_X) < 14 && gy > WIN_TOP + 30 && gy < FY + 4) { goDo(PIWO_X + 2, 'spray'); return; }   // stuknięcie w Pana z Piwkiem
  if (S.dog && S.dog.mode !== 'out' && Math.abs(gx - S.dog.x) < 16 && gy > 148) { goDo(S.dog.x, 'dog'); return; }          // stuknięcie w psa
  const poopT = S.poops.find(p => Math.abs(gx - p.x) < 12 && gy > 156);
  if (poopT) { goDo(poopT.x, { poop: poopT }); return; }                                                                // stuknięcie w kupę
  if (S.gruby.mode === 'sit' && Math.abs(gx - SEAT_X) < 17 && gy > 86 && gy < FY + 4) { goDo(SEAT_X, 'gruby'); return; }   // stuknięcie w Wieśka
  // stuknięcie w okno (cała szyba) = uchyl je; chyba że trafia w głowę albo uniesioną rękę pasażera
  const inPass = S.ps.some(p => !p.empty && p.fade > .5 && Math.abs(gx - p.cx) < 13 && gy >= (p.st === 'up' ? geo(p).tt - REACH - 3 : geo(p).hy - 3));
  if (gy >= WIN_TOP - 14 && gy <= WIN_BOT + 2 && gx >= 52 && !inPass) {
    const k = clamp(Math.floor((gx - 54) / 44), 0, 5);   // trzeba podejść pod okno
    goDo(WIN_X(k) + 20, { win: k });
    return;
  }
  let tx = gx;
  const slot = SLOTS.find(s => Math.abs(gx - s) < 18);
  if (slot !== undefined && gy > WIN_TOP + 26 && gy < FY) tx = slot;
  tx = clamp(tx, CAB + 14, W - 10);
  goDo(tx, 'spray');
});

/* ---------- pętla ---------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (state === 'run' || state === 'end') {
    const effDt = (state === 'run' && MOBILE && PH.open) ? dt * MOB_SLOW : dt;
    update(effDt); hud();
    if (state === 'run' && !PH.open && tipQueue.length) openNextTip();
  }
  else if (state === 'title' || state === 'intro') { S.time += dt; S.scroll += 30 * dt; if (state === 'intro') renderIntro(); }
  else if (state === 'tip') { S.time += dt; renderTip(); }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
