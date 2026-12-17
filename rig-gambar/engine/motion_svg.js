// Reka adegan SVG programatis per gerakan showcase.
// Tiap klip dipetakan dari action/title/properti/partner-nya ke pose tubuh,
// pose lengan, properti, partner, dan garis gerak — bukan ikon generik sama semua.

const has = (s, ...words) => words.some((w) => s.includes(w));

export function motionSceneParams(item) {
  const a = `${item.action || ""} ${item.title || ""}`.toLowerCase();
  const p = {
    body: "stand", // stand|sit|lie|crawl|jump|run|kneel|float|quad|bend
    arm: "present", // present|point|explain|rub|wave|hip|carry|push|hold|cheek|balance|dance|down|reach|hug
    prop: null, // ball|yoga|star|chair|stairs|table|book|door|mattress|board|drawing|fence
    partner: item.requiresPartner ? 1 : 0,
    face: "happy", // happy|laugh|cry|angry|fear|shy|sleep|yawn|doubt|plead
    motion: null, // arcs|lines|spin|bounce|zzz|spark
    flip: false,
  };
  if (item.emotion) { p.face = item.emotion; p.arm = item.emotion === "shy" ? "cheek" : "explain"; p.motion = "spark"; return p; }
  if (has(a, "dance")) { p.arm = "dance"; p.motion = "spark"; return p; }

  // Properti dari manifest lebih dulu, lalu kata kunci judul.
  const rp = `${item.requiresProp || ""}`.toLowerCase();
  if (has(rp, "bintang")) p.prop = "star";
  else if (has(rp, "yoga")) p.prop = "yoga";
  else if (has(rp, "bola")) p.prop = "ball";
  else if (has(rp, "kursi")) p.prop = "chair";
  else if (has(rp, "tangga", "pagar")) p.prop = has(rp, "pagar") ? "fence" : "stairs";
  else if (has(rp, "pintu")) p.prop = "door";
  else if (has(rp, "kasur")) p.prop = "mattress";
  else if (has(rp, "buku")) p.prop = "book";
  else if (has(rp, "gambar")) p.prop = "drawing";
  else if (has(rp, "meja", "kolong")) p.prop = "table";
  if (has(a, "papan")) p.prop = "board";
  if (has(a, "dua anak", "kelompok", "kiri & kanan", "dua partner")) p.partner = 2;

  // Pose tubuh.
  if (has(a, "leap", "lompat", "melompat", "pounce", "menerkam", "dodge", "menghindar", "hindari")) { p.body = "jump"; p.motion = "arcs"; }
  else if (has(a, "run", "lari", "sprint", "chase", "dikejar", "menyusul", "pelari", "glide", "luncuran")) { p.body = "run"; p.motion = "lines"; }
  else if (has(a, "crawl", "merangkak", "kolong")) p.body = "crawl";
  else if (has(a, "feline", "empat kaki")) p.body = "quad";
  else if (has(a, "prone", "tengkurap", "rebah", "baringkan", "tidur", "wake", "terbangun")) { p.body = "lie"; if (has(a, "wake", "terbangun")) p.motion = "zzz"; }
  else if (has(a, "float", "melayang", "layang")) { p.body = "float"; p.motion = "arcs"; }
  else if (has(a, "kneel", "berlutut", "jongkok", "low_rise", "bangkit dari rendah")) p.body = "kneel";
  else if (has(a, "chair", "kursi", "seated", "duduk", "cheek_talk", "pipi menempel")) p.body = "sit";
  else if (has(a, "pickup", "ambil", "mengintai")) p.body = "bend";
  if (has(a, "spin", "berputar", "putar")) p.motion = "spin";
  if (has(a, "bounce", "pantulan", "memantul")) p.motion = "bounce";
  if (has(a, "sway", "berayun", "mengayun badan")) p.motion = "arcs";

  // Pose lengan.
  if (has(a, "point", "menunjuk")) p.arm = "point";
  else if (has(a, "rub", "mengusap")) p.arm = "rub";
  else if (has(a, "explain", "menjelaskan", "bicara", "berbicara", "menjawab", "talk")) p.arm = has(a, "hip", "pinggang") ? "hip" : "explain";
  else if (has(a, "present", "mempersembahkan", "menawarkan", "invite", "ajakan", "palms", "telapak")) p.arm = "present";
  else if (has(a, "cradle", "gendong", "carry", "angkat", "lift", "swing_child", "mengayun anak")) p.arm = "carry";
  else if (has(a, "hug", "pelukan", "merangkul")) p.arm = "hug";
  else if (has(a, "push", "mendorong")) p.arm = "push";
  else if (has(a, "catch", "tangkap", "hold", "menahan", "memegang", "book")) p.arm = "hold";
  else if (has(a, "plead", "memohon", "cheek", "pipi")) { p.arm = "cheek"; p.face = "plead"; }
  else if (has(a, "balance", "keseimbangan", "ball_stand", "berdiri dari bola")) p.arm = "balance";
  else if (has(a, "wash", "membersihkan wajah")) p.arm = "cheek";
  else if (has(a, "stretch", "menggeliat")) { p.arm = "wave"; p.face = "yawn"; }
  else if (has(a, "glance", "melirik", "gaze", "tatapan", "fokus", "mengintip", "peek", "menoleh")) { p.arm = "down"; p.face = has(a, "ragu", "doubt") ? "doubt" : "happy"; }
  else if (has(a, "laugh", "tertawa")) { p.arm = "explain"; p.face = "laugh"; }
  else if (has(a, "kicks", "tendangan", "kick", "menendang")) { p.arm = "balance"; p.motion = "arcs"; }
  else if (has(a, "soften", "melembutkan", "menunggu", "wait", "diam", "pass", "lewat")) p.arm = "down";
  if (has(a, "high_arm", "tangan tetap tinggi")) p.arm = "wave";
  if (has(a, "star", "bintang") && has(a, "pose")) p.arm = "balance";
  return p;
}

const INK = "#8a5a3b", FUR = "#fdf3e3", ACC = "#f59e0b", BLUE = "#38bdf8", PINK = "#f9a8d4";

function face(kind, x, y) {
  const eyes = {
    happy: `<circle cx="${x - 4}" cy="${y}" r="1.6" fill="#333"/><circle cx="${x + 4}" cy="${y}" r="1.6" fill="#333"/>`,
    laugh: `<path d="M${x - 6} ${y} q2 -3 4 0 M${x + 2} ${y} q2 -3 4 0" stroke="#333" fill="none" stroke-width="1.4"/>`,
    cry: `<path d="M${x - 6} ${y - 1} q2 2 4 0 M${x + 2} ${y - 1} q2 2 4 0" stroke="#333" fill="none" stroke-width="1.4"/><path d="M${x - 7} ${y + 2} q-1 5 1 7 M${x + 7} ${y + 2} q1 5 -1 7" stroke="${BLUE}" fill="none" stroke-width="1.6"/>`,
    angry: `<path d="M${x - 7} ${y - 3} l5 2 M${x + 7} ${y - 3} l-5 2" stroke="#333" stroke-width="1.5"/><circle cx="${x - 4}" cy="${y + 1}" r="1.5" fill="#333"/><circle cx="${x + 4}" cy="${y + 1}" r="1.5" fill="#333"/>`,
    fear: `<circle cx="${x - 4}" cy="${y}" r="2.4" fill="#fff" stroke="#333"/><circle cx="${x + 4}" cy="${y}" r="2.4" fill="#fff" stroke="#333"/><circle cx="${x - 4}" cy="${y}" r="1" fill="#333"/><circle cx="${x + 4}" cy="${y}" r="1" fill="#333"/>`,
    shy: `<path d="M${x - 6} ${y} q2 2 4 0 M${x + 2} ${y} q2 2 4 0" stroke="#333" fill="none" stroke-width="1.4"/><circle cx="${x - 8}" cy="${y + 4}" r="2.6" fill="${PINK}" opacity=".8"/><circle cx="${x + 8}" cy="${y + 4}" r="2.6" fill="${PINK}" opacity=".8"/>`,
    yawn: `<path d="M${x - 6} ${y} q2 2 4 0 M${x + 2} ${y} q2 2 4 0" stroke="#333" fill="none" stroke-width="1.4"/>`,
    doubt: `<circle cx="${x - 3}" cy="${y}" r="1.6" fill="#333"/><circle cx="${x + 5}" cy="${y}" r="1.6" fill="#333"/><path d="M${x - 7} ${y - 4} q3 -2 5 0" stroke="#333" fill="none" stroke-width="1.3"/>`,
    plead: `<circle cx="${x - 4}" cy="${y}" r="2.2" fill="#333"/><circle cx="${x + 4}" cy="${y}" r="2.2" fill="#333"/><circle cx="${x - 3.2}" cy="${y - .8}" r=".7" fill="#fff"/><circle cx="${x + 4.8}" cy="${y - .8}" r=".7" fill="#fff"/>`,
    sleep: `<path d="M${x - 6} ${y} q2 2 4 0 M${x + 2} ${y} q2 2 4 0" stroke="#333" fill="none" stroke-width="1.4"/>`,
  }[kind] || "";
  const mouth = {
    laugh: `<path d="M${x - 4} ${y + 5} q4 6 8 0 z" fill="#b3543f"/>`,
    cry: `<path d="M${x - 3} ${y + 8} q3 -3 6 0" stroke="#333" fill="none" stroke-width="1.4"/>`,
    angry: `<path d="M${x - 3} ${y + 7} h6" stroke="#333" stroke-width="1.5"/>`,
    fear: `<ellipse cx="${x}" cy="${y + 6}" rx="2.4" ry="3" fill="#b3543f"/>`,
    yawn: `<ellipse cx="${x}" cy="${y + 6}" rx="3" ry="3.6" fill="#b3543f"/>`,
    plead: `<path d="M${x - 2.5} ${y + 7} q2.5 2 5 0" stroke="#333" fill="none" stroke-width="1.4"/>`,
  }[kind] || `<path d="M${x - 3} ${y + 5} q3 3 6 0" stroke="#333" fill="none" stroke-width="1.4"/>`;
  return eyes + mouth;
}

// Kucing garis sederhana; (x,y) = titik tanah di bawah badan, s = skala.
function cat(x, y, s, p, fur = FUR) {
  const t = {
    stand: "", sit: "translate(0 6)", jump: "translate(0 -16) rotate(-6)", run: "rotate(10)",
    crawl: "translate(0 14) rotate(38)", quad: "translate(0 12) rotate(30)", lie: "translate(0 16) rotate(72)",
    float: "translate(0 -14) rotate(-14)", kneel: "translate(0 8)", bend: "rotate(18)",
  }[p.body] || "";
  const arms = {
    present: "M-8 -26 L-20 -20 M8 -26 L22 -34", point: "M-8 -26 L-14 -14 M8 -28 L26 -32",
    explain: "M-8 -26 L-20 -34 M8 -26 L20 -34", rub: "M-8 -26 L2 -20 M8 -26 L-2 -18",
    wave: "M-8 -26 L-16 -14 M8 -28 L18 -44", hip: "M-8 -26 L-18 -18 L-10 -12 M8 -26 L16 -14",
    carry: "M-8 -26 L4 -16 M8 -26 L16 -18", push: "M-8 -26 L14 -24 M8 -28 L24 -26",
    hold: "M-8 -26 L6 -20 M8 -26 L14 -20", cheek: "M-8 -26 L-9 -38 M8 -26 L9 -38",
    balance: "M-8 -28 L-24 -32 M8 -28 L24 -32", dance: "M-8 -26 L-20 -40 M8 -26 L20 -16",
    hug: "M-8 -26 L10 -22 M8 -26 L22 -24", down: "M-8 -26 L-13 -12 M8 -26 L13 -12",
    reach: "M-8 -26 L-14 -14 M8 -28 L20 -16",
  }[p.arm] || "M-8 -26 L-13 -12 M8 -26 L13 -12";
  const legs = p.body === "run"
    ? "M-5 -8 L-16 2 M5 -8 L14 -2" : p.body === "jump" || p.body === "float"
      ? "M-5 -8 L-10 4 M5 -8 L12 2" : p.body === "sit" || p.body === "kneel"
        ? "M-5 -6 L-12 2 M5 -6 L12 2" : "M-5 -8 L-6 4 M5 -8 L6 4";
  return `<g transform="translate(${x} ${y}) scale(${s}) ${t}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M-10 -12 q-14 2 -12 -12" fill="none"/>
    <path d="${legs}" fill="none"/>
    <ellipse cx="0" cy="-18" rx="11" ry="14" fill="${fur}"/>
    <path d="${arms}" fill="none"/>
    <path d="M-11 -48 L-13 -60 L-3 -53 M11 -48 L13 -60 L3 -53" fill="${fur}"/>
    <circle cx="0" cy="-42" r="12" fill="${fur}"/>
    ${face(p.face, 0, -43)}
  </g>`;
}

function prop(kind) {
  switch (kind) {
    case "ball": return `<circle cx="94" cy="66" r="11" fill="#fca5a5" stroke="${INK}" stroke-width="2"/><path d="M84 60 q10 6 20 0" stroke="#fff" fill="none" stroke-width="2"/>`;
    case "yoga": return `<circle cx="52" cy="64" r="17" fill="#a5b4fc" stroke="${INK}" stroke-width="2"/><path d="M37 56 q15 8 30 0" stroke="#fff" fill="none" stroke-width="2"/>`;
    case "star": return `<path d="M94 52 l3.5 8 8.5 1 -6 6 1.5 8.5 -7.5 -4 -7.5 4 1.5 -8.5 -6 -6 8.5 -1z" fill="#fde68a" stroke="${ACC}" stroke-width="2"/>`;
    case "chair": return `<g stroke="${INK}" stroke-width="2.4" fill="#d6b48c"><rect x="78" y="34" width="6" height="34"/><rect x="78" y="58" width="30" height="6"/><rect x="102" y="64" width="5" height="16"/></g>`;
    case "stairs": return `<path d="M70 80 h14 v-12 h14 v-12 h14" fill="none" stroke="${INK}" stroke-width="3"/>`;
    case "fence": return `<g stroke="${INK}" stroke-width="2.4"><path d="M76 80 V38 M90 80 V38 M104 80 V38 M70 48 H112 M70 64 H112"/></g>`;
    case "table": return `<g stroke="${INK}" stroke-width="2.4" fill="#d6b48c"><rect x="72" y="50" width="42" height="6"/><path d="M78 56 V80 M108 56 V80"/></g>`;
    case "book": return `<path d="M82 58 q10 -6 20 0 v16 q-10 -6 -20 0z M92 52 v16" fill="#bfdbfe" stroke="${INK}" stroke-width="2"/>`;
    case "door": return `<g stroke="${INK}" stroke-width="2.4" fill="#e7c9a9"><rect x="84" y="16" width="28" height="64"/><circle cx="90" cy="50" r="2.4" fill="${INK}"/></g>`;
    case "mattress": return `<rect x="18" y="68" width="84" height="12" rx="5" fill="#fbcfe8" stroke="${INK}" stroke-width="2"/>`;
    case "board": return `<rect x="86" y="40" width="8" height="40" rx="3" transform="rotate(14 90 60)" fill="#93c5fd" stroke="${INK}" stroke-width="2"/>`;
    case "drawing": return `<g stroke="${INK}" stroke-width="2"><rect x="76" y="38" width="36" height="28" fill="#fff"/><circle cx="88" cy="48" r="4" fill="#fde68a"/><path d="M78 64 l10 -8 8 6 6 -5 8 7" fill="none" stroke="#22c55e"/></g>`;
    default: return "";
  }
}

function motionMarks(kind) {
  switch (kind) {
    case "lines": return `<g stroke="${BLUE}" stroke-width="2.4" stroke-linecap="round"><path d="M6 34 H26 M2 48 H24 M8 62 H26"/></g>`;
    case "arcs": return `<g stroke="${ACC}" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M18 70 q14 -26 34 -30" stroke-dasharray="4 5"/><path d="M84 26 q8 4 10 12"/></g>`;
    case "spin": return `<g stroke="${ACC}" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M26 30 a30 22 0 1 1 10 34"/><path d="M34 66 l2 -8 7 5"/></g>`;
    case "bounce": return `<g stroke="${ACC}" stroke-width="2.2" fill="none" stroke-dasharray="4 5"><path d="M16 78 q18 -34 38 -6 q16 22 34 -8"/></g>`;
    case "zzz": return `<text x="86" y="30" font-size="15" font-weight="700" fill="${BLUE}">z z</text>`;
    case "spark": return `<g stroke="${ACC}" stroke-width="2.2" stroke-linecap="round"><path d="M18 22 v8 M14 26 h8 M98 18 v8 M94 22 h8 M104 44 v7 M100 47 h7"/></g>`;
    default: return "";
  }
}

export function motionSceneSvg(item) {
  const p = motionSceneParams(item);
  const onBall = p.prop === "yoga" && ["balance", "hold"].includes(p.arm) || /ball_stand|ball_balance|ball_bounce|ball_peek/.test(item.action || "");
  const mainX = p.prop && !onBall ? 44 : 56;
  const mainY = onBall ? 52 : 78;
  let partners = "";
  if (p.partner >= 1) partners += cat(96, 80, 0.72, { body: "stand", arm: p.arm === "carry" || p.arm === "hug" ? "down" : "explain", face: p.face === "laugh" ? "laugh" : "happy" }, "#e8eef7");
  if (p.partner >= 2) partners += cat(18, 80, 0.64, { body: "stand", arm: "wave", face: "happy" }, "#fde8e8");
  return `<svg viewBox="0 0 120 90" role="img" aria-label="Reka adegan ${item.title || item.action}" xmlns="http://www.w3.org/2000/svg">
    <rect width="120" height="90" rx="8" fill="#fff7ea"/>
    <path d="M0 80 H120" stroke="#e5cfa8" stroke-width="3"/>
    ${motionMarks(p.motion)}
    ${p.prop === "mattress" || onBall ? prop(p.prop) : ""}
    ${cat(mainX, mainY, 1.08, p)}
    ${partners}
    ${p.prop && p.prop !== "mattress" && !onBall ? prop(p.prop) : ""}
  </svg>`;
}

export function motionDescription(item) {
  if (item.description) return item.description;
  const bits = [`${item.title}.`];
  if (item.requiresPartner) bits.push(`Dimainkan bersama partner: ${item.requiresPartner}.`);
  if (item.requiresProp) bits.push(`Memakai properti: ${item.requiresProp}.`);
  if (item.soloClean && !item.requiresPartner && !item.requiresProp) bits.push("Pantomim solo bersih, tanpa properti atau partner.");
  if (item.emotion) bits.push("Tiga fase: sebelum, puncak, lalu pulih — tubuh, kelopak, tatapan, jari, dan mulut bergerak bersama.");
  return bits.join(" ");
}
