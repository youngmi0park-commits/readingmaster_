const { useState, useCallback, useRef, useEffect } = React;

/* ═══════════════════════════════════════════════════════════
   Daily Reading — B Mode Integrated (GitHub Pages Demo)
   동화책 느낌 + 마스코트 + 레벨/뱃지 + 모험지도
═══════════════════════════════════════════════════════════ */

// 데모 모드: API 없이 샘플 지문으로 동작 (실제 배포시 fetchContent를 API 호출로 교체)
const STORE_PFX = "day:";

// URL ?day=mon|tue|wed|thu|fri|sat|sun 로 요일 강제 가능 (데모용)
const _dayMap = { sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6 };
const _urlDay = new URLSearchParams(location.search).get("day");
const _realToday = new Date();
let today = _realToday;
if (_urlDay && _dayMap[_urlDay.toLowerCase()] !== undefined) {
  const target = _dayMap[_urlDay.toLowerCase()];
  today = new Date(_realToday);
  today.setDate(_realToday.getDate() + (target - _realToday.getDay()));
}
const WEEKDAY = today.getDay();
const IS_WEEKEND = WEEKDAY === 0 || WEEKDAY === 6;
const seed = today.getDate() + today.getMonth() * 31 + today.getFullYear();

/* ─── 지문 풀 ─── */
const FICTION_POOL = [
  { genre:"Adventure / Magic Tree House style", style:"Mary Pope Osborne", ar:"2.8",
    instruction:"Write in the style of Magic Tree House: two child protagonists (Jack and Annie) travel through time. Fast-paced, short chapters, mix of action and discovery. Short punchy sentences. End with a cliffhanger.",
    topic:"ancient Japan — ninja villages and samurai castles" },
  { genre:"Humor / Diary style", style:"Junie B. Jones", ar:"2.7",
    instruction:"Write in the style of Junie B. Jones: first-person narration by a funny, slightly confused child. Incorrect grammar on purpose, very funny misunderstandings, warm heart beneath the comedy.",
    topic:"a chaotic first day at a new school" },
  { genre:"Mystery / Detective", style:"Nate the Great", ar:"2.8",
    instruction:"Write in the style of Nate the Great: first-person child detective solving a small neighborhood mystery. Methodical, calm tone. Short declarative sentences.",
    topic:"the case of the missing birthday cake" },
  { genre:"Classic Adventure", style:"The Boxcar Children", ar:"3.0",
    instruction:"Write in the style of The Boxcar Children: four siblings working together. Warm family tone, resourceful children, simple clear sentences, mild suspense.",
    topic:"a mysterious locked cabin found in the woods" },
  { genre:"Humor / Fantasy", style:"Flat Stanley", ar:"2.9",
    instruction:"Write in the style of Flat Stanley: absurd but matter-of-fact situation treated seriously. Light humor, simple language, clever wordplay.",
    topic:"Stanley discovers he can fly — but only on Tuesdays" },
  { genre:"Fantasy / Talking Animals", style:"Charlotte's Web", ar:"3.1",
    instruction:"Write in the style of E.B. White: lyrical, warm, descriptive prose. Talking animals with distinct personalities.",
    topic:"a spider and a young crow form an unlikely friendship" },
  { genre:"Fantasy Adventure", style:"My Father's Dragon", ar:"3.0",
    instruction:"Write in the style of Ruth Stiles Gannett: a brave child on a quest in a fantastical land. Clear direct prose, charming detail.",
    topic:"rescuing a small dragon trapped on a cloud island" },
  { genre:"Realistic Fiction / Friendship", style:"Ivy and Bean", ar:"2.8",
    instruction:"Write in the style of Annie Barrows: two very different girls who become best friends. Funny, dialogue-heavy, school/neighborhood setting.",
    topic:"two girls try to build the world's largest mud pie" },
  { genre:"Humor / School Life", style:"Clementine", ar:"2.9",
    instruction:"Write in the style of Sara Pennypacker: spirited creative girl causing chaos. First-person full of tangents and funny observations.",
    topic:"Clementine tries to win the school art contest with disastrous results" },
  { genre:"Humor / Supernatural", style:"The Zack Files", ar:"3.0",
    instruction:"Write in the style of Dan Greenburg: ordinary 10-year-old encountering supernatural events. First-person, very funny, self-aware narrator.",
    topic:"Zack finds a pair of glasses that lets him see ghosts" },
  { genre:"Classic / Gentle Fantasy", style:"Stuart Little", ar:"3.0",
    instruction:"Write in the style of E.B. White (Stuart Little): tiny mouse-like boy. Witty elegant prose, gentle adventures, dignity in a small hero.",
    topic:"Stuart tries to cross the city to find his missing friend" },
  { genre:"Adventure / Animal", style:"Poppy (Avi)", ar:"3.1",
    instruction:"Write in the style of Avi: a brave small animal on a big journey. Short chapters, vivid nature, real danger and courage.",
    topic:"a young deer mouse crosses a dangerous meadow alone" },
];

const NONFICTION_POOL = [
  { genre:"Science / Animals", style:"National Geographic Kids Level 3", ar:"2.9",
    instruction:"Write in the style of Nat Geo Kids Level 3: bold, enthusiastic, fact-packed. 'Did you know?' energy. Short paragraphs. Each sentence is a wow-fact.",
    topic:"great white sharks — hunting, senses, and surprising facts" },
  { genre:"Biography / Who Was", style:"Who Was? series", ar:"3.0",
    instruction:"Write in the style of the Who Was? series: narrative biography that reads like a story. Vivid childhood scene. Conversational but informative.",
    topic:"young Amelia Earhart and her first flight lessons" },
  { genre:"Science / How Things Work", style:"DK Readers Level 3", ar:"2.8",
    instruction:"Write in the style of DK Readers Level 3: clear, organized, factual. Step-by-step explanation. Bold key vocabulary in context.",
    topic:"how volcanoes form and what happens during an eruption" },
  { genre:"History / Narrative Nonfiction", style:"You Wouldn't Want To… series", ar:"3.0",
    instruction:"Write in the style of 'You Wouldn't Want To Be...' second-person address, darkly funny, vivid historical detail with humor.",
    topic:"life as a gladiator in ancient Rome" },
  { genre:"Science / Nature", style:"Let's Read and Find Out Science", ar:"2.7",
    instruction:"Write in the style of Let's Read and Find Out: simple, clear, wonder-filled. Gentle explanations building from what the child already knows.",
    topic:"why leaves change color in autumn" },
  { genre:"Biography / Narrative", style:"I Am… (Brad Meltzer)", ar:"3.0",
    instruction:"Write in the style of I Am… by Brad Meltzer: first-person narration by the historical figure. Simple, direct, inspiring.",
    topic:"I am Jane Goodall — how I learned to observe chimpanzees" },
  { genre:"History / Eyewitness style", style:"Magic Tree House Research Guide", ar:"2.9",
    instruction:"Write in the style of Magic Tree House Fact Trackers: organized friendly nonfiction. Facts connected by wonder. Digestible paragraphs.",
    topic:"ancient Egypt — mummies, pyramids, and the pharaohs" },
  { genre:"Science / Space", style:"National Geographic Kids Level 3", ar:"3.0",
    instruction:"Write in Nat Geo Kids style: vivid, exciting, awe-inspiring. Space topic with real mission as hook.",
    topic:"living and working on the International Space Station" },
];

// 평일: 목·금 = NF / 주말: 일 = NF, 토 = Fiction
const IS_WEEKEND_NF = WEEKDAY === 0;
const IS_NONFICTION = IS_WEEKEND ? IS_WEEKEND_NF : [4, 5].includes(WEEKDAY);
const pool          = IS_NONFICTION ? NONFICTION_POOL : FICTION_POOL;
const todayType     = pool[seed % pool.length];
const BONUS_XP      = 15; // 주말 보너스 XP

const POS_KO         = { noun:"명사", verb:"동사", adjective:"형용사", adverb:"부사" };
const QUIZ_LABELS_KO = { literal:"내용 확인", inferential:"생각해 봐요", vocabulary:"단어 뜻" };

/* ─── B 모드 팔레트 ─── */
const C = {
  bg: "#FFF9F2", bgSoft: "#FFF3E0", surface: "#FFFFFF",
  border: "#F0E6D6", borderStrong: "#E0D3BC",
  text: "#3D2E20", textSoft: "#6B5842", textMute: "#9B8B75",
  primary: "#FF8A65", primaryDeep: "#E65100", primaryShadow: "#C85A3B",
  fiction: "#C77DFF", fictionSoft:"#F3E5F5", fictionDeep:"#6A1B9A",
  nonfiction: "#4FC3F7", nonfictionSoft:"#E1F5FE", nonfictionDeep:"#01579B",
  success: "#66BB6A", successDeep: "#2E7D32",
  danger: "#EF5350", dangerDeep: "#C62828",
  warning: "#FFB300", warningSoft: "#FFF8E1", warningDeep: "#E65100",
};

/* ═══════════════════════════════════════════════════════════
   storage / streak helpers (원본 유지)
═══════════════════════════════════════════════════════════ */
function dateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

async function loadHistory() {
  try {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORE_PFX)) {
        try { out[k.replace(STORE_PFX, "")] = JSON.parse(localStorage.getItem(k)); } catch {}
      }
    }
    return out;
  } catch { return {}; }
}

async function saveDay(dateStr, record) {
  try {
    const k = `${STORE_PFX}${dateStr}`;
    let prev = {};
    try { const v = localStorage.getItem(k); if (v) prev = JSON.parse(v); } catch {}
    localStorage.setItem(k, JSON.stringify({ ...prev, ...record }));
  } catch (e) { console.error("storage error:", e); }
}

function calcStreak(history) {
  const d = new Date();
  if (!history[dateKey(d)]?.done) d.setDate(d.getDate() - 1);
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const dw = d.getDay();
    if (dw === 0 || dw === 6) { d.setDate(d.getDate()-1); continue; }
    if (history[dateKey(d)]?.done) { n++; d.setDate(d.getDate()-1); }
    else break;
  }
  return n;
}

function getThisWeek() {
  const d = new Date(today);
  const dow = d.getDay() || 7;
  d.setDate(d.getDate() - dow + 1); // 이번 주 월요일
  return Array.from({ length:7 }, (_, i) => {
    const x = new Date(d); x.setDate(d.getDate()+i); return x;
  });
}

/* ─── XP/레벨 계산 (게이미피케이션) ─── */
function calcXP(history) {
  return Object.values(history).reduce((s, r) => {
    if (!r?.done) return s;
    const base = (r.score ?? 0) * 10 + 10;
    const bonus = r.isWeekend ? BONUS_XP : 0;
    return s + base + bonus;
  }, 0);
}
function xpToLevel(xp) {
  // Lv1=0, Lv2=50, Lv3=120, Lv4=210, ... 레벨당 증가폭 커짐
  let lv = 1, need = 50, acc = 0;
  while (xp >= acc + need) { acc += need; lv++; need += 30; }
  return { level: lv, inLevel: xp - acc, forLevel: need };
}

/* ═══════════════════════════════════════════════════════════
   프롬프트 (원본 유지)
═══════════════════════════════════════════════════════════ */
function buildPrompt() {
  const t = todayType;
  return `You create daily English reading passages for a Korean 3rd-grade child. Target: AR level ${t.ar}, suitable for ATOS/AR quiz testing.

GENRE: ${t.genre}
WRITING STYLE: Closely imitate ${t.style}
TOPIC: ${t.topic}
WORD COUNT: 250–300 words

STYLE INSTRUCTIONS:
${t.instruction}

GENERAL RULES:
• Vocabulary matches AR ${t.ar} — mostly common words, 3 slightly challenging target words
• Sentences average 8–14 words
• Paragraphs: 3–5 sentences each
• Engaging opening sentence that hooks the reader

VOCABULARY: Choose exactly 3 words from the passage good for AR-level learning.
Mark each in the text with double asterisks: **word**

Return ONLY raw JSON — no markdown fences:
{
  "passage": { "title":"string", "genre":"${IS_NONFICTION?"nonfiction":"fiction"}", "styleRef":"${t.style}", "text":"string with **word** markers", "wordCount":number },
  "vocab": [{ "word":"string", "definition":"string max 12 words", "pos":"noun|verb|adjective|adverb" }],
  "quiz": [
    { "question":"string", "options":["A","B","C","D"], "answer":0, "explanation":"string", "type":"literal" },
    { "question":"string", "options":["A","B","C","D"], "answer":1, "explanation":"string", "type":"inferential" },
    { "question":"string", "options":["A","B","C","D"], "answer":2, "explanation":"string", "type":"vocabulary" }
  ]
}
Rules: answer=0-based · quiz[0]=literal · quiz[1]=inferential · quiz[2]=vocabulary`;
}

/* ═══════════════════════════════════════════════════════════
   데모용 샘플 콘텐츠 (API 대신 사용)
═══════════════════════════════════════════════════════════ */
const SAMPLE_FICTION = {
  passage: {
    title: "The Midnight Library",
    genre: "fiction",
    styleRef: todayType.style,
    text: "Jack and Annie tiptoed through the **ancient** hallway. The old library was dark and quiet. Moonlight slipped through the tall windows. Annie held the magic book close to her chest.\n\n\"Do you hear that?\" she whispered. A soft scratching sound came from behind a shelf. Jack's heart pounded like a drum. He pointed his flashlight at the corner.\n\nSuddenly, a small gray mouse popped out! It wore tiny glasses and held a piece of cheese. \"Please don't be scared,\" the mouse said politely. \"I am the library guardian. I have been waiting for you.\"\n\nJack and Annie stared with wide eyes. The mouse **vanished** into a crack in the wall. When they followed, they found a hidden door glowing with golden light. Annie reached for the **mysterious** handle. Something amazing was about to happen.",
    wordCount: 145,
  },
  vocab: [
    { word:"ancient", definition:"very old, from long ago", pos:"adjective" },
    { word:"vanished", definition:"disappeared suddenly", pos:"verb" },
    { word:"mysterious", definition:"strange and hard to explain", pos:"adjective" },
  ],
  quiz: [
    { question:"What did Jack and Annie hear behind the shelf?", options:["A loud bang","A scratching sound","Someone singing","The wind blowing"], answer:1, explanation:"지문에 'A soft scratching sound came from behind a shelf' 라고 나와있어요.", type:"literal" },
    { question:"How do you think Jack and Annie felt when they saw the glowing door?", options:["Sleepy and bored","Angry and upset","Curious and excited","Hungry and tired"], answer:2, explanation:"신비한 문을 발견한 상황이라 호기심과 설렘을 느꼈을 거예요.", type:"inferential" },
    { question:"What does 'vanished' mean?", options:["Appeared slowly","Disappeared suddenly","Ran away fast","Jumped up high"], answer:1, explanation:"'vanished'는 '갑자기 사라졌다'는 뜻이에요.", type:"vocabulary" },
  ],
};
const SAMPLE_NONFICTION = {
  passage: {
    title: "Amazing Sharks!",
    genre: "nonfiction",
    styleRef: todayType.style,
    text: "Did you know sharks have lived on Earth for over 400 million years? That's older than dinosaurs! Great white sharks are some of the ocean's top **predators**. They can grow longer than a school bus.\n\nSharks have an amazing sense of smell. They can **detect** one drop of blood in a swimming pool of water! Their teeth are sharp and strong. When one tooth falls out, a new one grows in its place. A single shark can use over 30,000 teeth in its lifetime!\n\nBut sharks are not the scary monsters we see in movies. Most sharks are actually shy. They rarely attack people. In fact, humans are much more dangerous to sharks. We need to **protect** these incredible creatures. The ocean would not be the same without them.",
    wordCount: 142,
  },
  vocab: [
    { word:"predators", definition:"animals that hunt other animals for food", pos:"noun" },
    { word:"detect", definition:"to find or notice something", pos:"verb" },
    { word:"protect", definition:"to keep safe from harm", pos:"verb" },
  ],
  quiz: [
    { question:"How many teeth can a shark use in its lifetime?", options:["Over 3,000","Over 30,000","Exactly 100","Only 32"], answer:1, explanation:"지문에 'over 30,000 teeth in its lifetime' 라고 나와있어요.", type:"literal" },
    { question:"Why does the author say sharks are not scary monsters?", options:["They are very small","Most sharks are shy and rarely attack","They cannot swim fast","They have no teeth"], answer:1, explanation:"지문에서 대부분의 상어는 수줍음이 많고 사람을 거의 공격하지 않는다고 설명해요.", type:"inferential" },
    { question:"What does 'detect' mean?", options:["To hide","To find or notice","To eat","To swim"], answer:1, explanation:"'detect'는 '발견하다, 알아채다'는 뜻이에요.", type:"vocabulary" },
  ],
};
function getSampleContent() {
  return IS_NONFICTION ? SAMPLE_NONFICTION : SAMPLE_FICTION;
}

/* ═══════════════════════════════════════════════════════════
   마스코트 — 책벌레 초롱이
═══════════════════════════════════════════════════════════ */
function Bookworm({ size = 80, mood = "happy", hat = false }) {
  const eyes = {
    happy:    <><circle cx="32" cy="42" r="3" fill="#2D1810"/><circle cx="48" cy="42" r="3" fill="#2D1810"/></>,
    excited:  <><path d="M28 42 L36 42 M32 38 L32 46" stroke="#2D1810" strokeWidth="2.5" strokeLinecap="round"/><path d="M44 42 L52 42 M48 38 L48 46" stroke="#2D1810" strokeWidth="2.5" strokeLinecap="round"/></>,
    thinking: <><circle cx="32" cy="42" r="3" fill="#2D1810"/><circle cx="48" cy="42" r="3" fill="#2D1810"/></>,
    sleepy:   <><path d="M28 42 Q32 46 36 42" stroke="#2D1810" strokeWidth="2" fill="none" strokeLinecap="round"/><path d="M44 42 Q48 46 52 42" stroke="#2D1810" strokeWidth="2" fill="none" strokeLinecap="round"/></>,
    reading:  <><circle cx="32" cy="42" r="3" fill="#2D1810"/><circle cx="48" cy="42" r="3" fill="#2D1810"/></>,
  }[mood];
  const mouth = {
    happy:    <path d="M32 52 Q40 58 48 52" stroke="#2D1810" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    excited:  <ellipse cx="40" cy="54" rx="5" ry="4" fill="#E53935"/>,
    thinking: <line x1="36" y1="54" x2="44" y2="54" stroke="#2D1810" strokeWidth="2" strokeLinecap="round"/>,
    sleepy:   <path d="M36 54 Q40 52 44 54" stroke="#2D1810" strokeWidth="2" fill="none" strokeLinecap="round"/>,
    reading:  <path d="M34 54 Q40 57 46 54" stroke="#2D1810" strokeWidth="2" fill="none" strokeLinecap="round"/>,
  }[mood];
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" style={{ display:'block' }}>
      <ellipse cx="58" cy="62" rx="14" ry="10" fill="#81C784" stroke="#2E7D32" strokeWidth="2"/>
      <ellipse cx="40" cy="62" rx="14" ry="11" fill="#A5D6A7" stroke="#2E7D32" strokeWidth="2"/>
      <circle cx="40" cy="44" r="18" fill="#C8E6C9" stroke="#2E7D32" strokeWidth="2.5"/>
      <circle cx="26" cy="48" r="3" fill="#FFAB91" opacity="0.7"/>
      <circle cx="54" cy="48" r="3" fill="#FFAB91" opacity="0.7"/>
      {eyes}{mouth}
      <line x1="34" y1="28" x2="31" y2="20" stroke="#2E7D32" strokeWidth="2" strokeLinecap="round"/>
      <line x1="46" y1="28" x2="49" y2="20" stroke="#2E7D32" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="31" cy="19" r="2.5" fill="#FFB300"/>
      <circle cx="49" cy="19" r="2.5" fill="#FFB300"/>
      <circle cx="33" cy="40.5" r="0.9" fill="#fff"/>
      <circle cx="49" cy="40.5" r="0.9" fill="#fff"/>
      {hat && (
        <g>
          <rect x="28" y="18" width="24" height="6" fill="#5D4037" rx="1"/>
          <path d="M30 18 L50 18 L46 8 L34 8 Z" fill="#8D6E63"/>
          <circle cx="44" cy="13" r="2" fill="#FFB300"/>
        </g>
      )}
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════════
   공통 UI (버튼, 칩)
═══════════════════════════════════════════════════════════ */
const btnBase = (bg, shadow) => ({
  width:"100%", background:bg, color:"#fff", border:"none",
  borderRadius:16, padding:"15px 18px", fontSize:16, fontWeight:800,
  fontFamily:"Nunito, -apple-system, sans-serif", cursor:"pointer",
  boxShadow:`0 4px 0 ${shadow}`, display:"flex", alignItems:"center",
  justifyContent:"center", gap:6, transition:"transform 0.1s, box-shadow 0.1s",
});
const PrimaryBtn = ({ children, onClick, disabled, color="primary" }) => {
  const palette = {
    primary:{bg:C.primary, sh:C.primaryShadow},
    green:{bg:C.success, sh:C.successDeep},
    purple:{bg:"#AB47BC", sh:C.fictionDeep},
    blue:{bg:"#42A5F5", sh:"#1565C0"},
    gold:{bg:"#FFB300", sh:"#E65100"},
  }[color];
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ ...btnBase(palette.bg, palette.sh), opacity:disabled?0.6:1 }}>
      {children}
    </button>
  );
};
const GhostBtn = ({ children, onClick }) => (
  <button onClick={onClick} style={{
    width:"100%", background:"transparent", color:C.textSoft,
    border:`2px solid ${C.borderStrong}`, borderRadius:16,
    padding:"13px 16px", fontSize:14, fontWeight:800,
    fontFamily:"Nunito, sans-serif", cursor:"pointer",
  }}>{children}</button>
);

function GenreChip({ genre, ar }) {
  const isFic = !NONFICTION_POOL.some(p => p.genre === genre);
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5,
      padding:"4px 11px", borderRadius:999, fontSize:11, fontWeight:800,
      background: isFic ? C.fictionSoft : C.nonfictionSoft,
      color:     isFic ? C.fictionDeep : C.nonfictionDeep,
      border: `1.5px solid ${isFic ? "#E1BEE7" : "#B3E5FC"}` }}>
      {isFic ? "📖 이야기" : "🔬 비문학"} · AR {ar}
    </span>
  );
}

function WeekMap({ weekDays, history, todayKey }) {
  const labels = ["월","화","수","목","금","토","일"];
  return (
    <div style={{ display:"flex", gap:5 }}>
      {weekDays.map((d, i) => {
        const key      = dateKey(d);
        const isToday  = key === todayKey;
        const done     = !!history[key]?.done;
        const score    = history[key]?.score;
        const isWknd   = i >= 5;
        const isFuture = d > new Date(new Date().setHours(23,59,59,999));
        let bg="#FFF3E0", bd=`2px solid ${C.border}`, shadow="";
        let inner;
        if (done) {
          bg = isWknd
            ? "linear-gradient(180deg,#FFF9C4 0%,#FFD54F 100%)"
            : "linear-gradient(180deg,#FFE082 0%,#FFB74D 100%)";
          bd  = `2px solid ${isWknd?"#FBC02D":"#F57F17"}`;
          shadow = `0 2px 0 ${isWknd?"#FBC02D":"#F57F17"}`;
          inner = (<>
            <span style={{ fontSize:isWknd?11:14 }}>{isWknd?"🎁":"⭐"}</span>
            <span style={{ fontSize:9, fontWeight:800, color:"#5D4037" }}>{score}/3</span>
          </>);
        } else if (isToday) {
          bg="#fff"; bd=`3px dashed ${isWknd?"#FFB300":C.primary}`;
          inner = <span style={{ fontSize:10, fontWeight:900, color:isWknd?"#E65100":C.primaryDeep }}>
            {isWknd?"보너스":"오늘"}
          </span>;
        } else if (isWknd && !isFuture) {
          bg="#FFFDE7"; bd=`1.5px dashed #FFD54F`;
          inner = <span style={{ fontSize:13 }}>🎁</span>;
        } else {
          inner = <span style={{ fontSize:14, color:"#C8BFA8" }}>·</span>;
        }
        return (
          <div key={i} style={{ flex:1, textAlign:"center", opacity:isFuture?0.45:1 }}>
            <div style={{ fontSize:10, fontWeight:800,
              color: isWknd ? "#E65100" : C.textSoft, marginBottom:5 }}>
              {labels[i]}
            </div>
            <div style={{ aspectRatio:"1", borderRadius:isWknd?10:14,
              background:bg, border:bd, boxShadow:shadow,
              display:"flex", flexDirection:"column",
              alignItems:"center", justifyContent:"center", gap:1 }}>
              {inner}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function scoreInfo(n) {
  if (n === 3) return { emoji:"🌟", msg:"완벽해요!",     sub:"오늘도 훌륭해요!",         accent:C.primaryDeep };
  if (n === 2) return { emoji:"👏", msg:"잘했어요!",     sub:"거의 다 맞췄어요!",        accent:"#1565C0" };
  if (n === 1) return { emoji:"💪", msg:"좋은 시도!",    sub:"매일 읽으면 늘어요!",      accent:"#E65100" };
  return        { emoji:"📚", msg:"내일 또 도전!",    sub:"꾸준함이 최고예요!",       accent:C.fictionDeep };
}

/* ═══════════════════════════════════════════════════════════
   카드 wrapper
═══════════════════════════════════════════════════════════ */
const card = {
  background: C.surface, borderRadius:22, padding:"16px 18px",
  marginBottom:14, border:`1.5px solid ${C.border}`,
  boxShadow:`0 3px 0 ${C.border}`,
};

/* ═══════════════════════════════════════════════════════════
   지문 텍스트 (툴팁 방식)
═══════════════════════════════════════════════════════════ */
function PassageText({ text, vocab, activeVocab, onVocabClick }) {
  return (
    <>
      {text.split(/\*\*([^*]+)\*\*/g).map((part, i) => {
        if (i % 2 === 1) {
          const idx = vocab.findIndex(v => v.word.toLowerCase() === part.toLowerCase());
          const isActive = idx >= 0 && idx === activeVocab;
          const v = idx >= 0 ? vocab[idx] : null;
          return (
            <span key={i} style={{ position:"relative", display:"inline-block" }}>
              {isActive && v && (
                <span style={{
                  position:"absolute", bottom:"calc(100% + 8px)", left:"50%",
                  transform:"translateX(-50%)", background:"#FFF8E1",
                  border:`2px solid ${C.warning}`, borderRadius:14,
                  padding:"8px 12px", boxShadow:"0 4px 0 #F57F17",
                  minWidth:180, maxWidth:240, zIndex:10, whiteSpace:"normal",
                  textAlign:"left", lineHeight:1.4,
                }}>
                  <span style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                    <b style={{ fontSize:14, color:"#5D4037" }}>{v.word}</b>
                    <span style={{ fontSize:9, background:C.warning, color:"#fff",
                      padding:"1px 6px", borderRadius:999, fontWeight:800 }}>
                      {POS_KO[v.pos]||v.pos}
                    </span>
                  </span>
                  <span style={{ fontSize:12, color:"#5D4037", fontWeight:600, display:"block" }}>
                    {v.definition}
                  </span>
                </span>
              )}
              <span onClick={() => onVocabClick(idx>=0?idx:0)} style={{
                background: isActive
                  ? "linear-gradient(180deg, transparent 55%, #FFB300 55%)"
                  : "linear-gradient(180deg, transparent 55%, #FFE082 55%)",
                padding:"0 3px", fontWeight:800, color:"#5D4037",
                cursor:"pointer", borderRadius:3,
              }}>{part}</span>
            </span>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   메인 컴포넌트
═══════════════════════════════════════════════════════════ */
function DailyReading() {
  const [screen, setScreen]             = useState("init");
  const [content, setContent]           = useState(null);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);
  const [currentQ, setCurrentQ]         = useState(0);
  const [selected, setSelected]         = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answers, setAnswers]           = useState([]);
  const [readSecs, setReadSecs]         = useState(0);
  const [activeVocab, setActiveVocab]   = useState(null);
  const [history, setHistory]           = useState({});
  const t0 = useRef(null);

  const todayKey  = dateKey(today);
  const streak    = calcStreak(history);
  const weekDays  = getThisWeek();
  const todayDone = !!history[todayKey]?.done;
  const xp        = calcXP(history);
  const lvl       = xpToLevel(xp);
  const booksRead = Object.values(history).filter(r => r?.done).length;

  useEffect(() => {
    loadHistory().then(h => { setHistory(h); setScreen("home"); });
  }, []);

  const fetchContent = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      // 데모 모드: 실제 API 대신 샘플 지문 사용 (약 1.2초 지연)
      await new Promise(r => setTimeout(r, 1200));
      setContent(getSampleContent());
      setLoading(false);
      setScreen("reading");
      t0.current = Date.now();
    } catch {
      setError("앗, 오류가 생겼어요. 다시 시도해 주세요.");
      setLoading(false);
    }
  }, []);

  const goQuiz = () => {
    setReadSecs(Math.round((Date.now() - t0.current) / 1000));
    setCurrentQ(0); setAnswers([]); setSelected(null);
    setShowFeedback(false); setActiveVocab(null);
    setScreen("quiz");
  };

  const pick = (idx) => {
    if (showFeedback) return;
    setSelected(idx);
    setShowFeedback(true);
    const ok = idx === content.quiz[currentQ].answer;
    setAnswers(a => [...a, { sel:idx, ans:content.quiz[currentQ].answer, ok }]);
  };

  const nextQ = async () => {
    if (currentQ < 2) {
      setCurrentQ(q => q+1); setSelected(null); setShowFeedback(false);
    } else {
      // pick()이 이미 마지막 답을 answers에 추가했으므로 그대로 집계
      // (이전 코드의 [...answers, {ok:...}]는 Q3 답을 중복 계산하는 버그였음)
      const finalScore = answers.filter(a => a.ok).length;
      await saveDay(todayKey, { done:true, score:finalScore, readSecs, ts:Date.now(),
        genre:todayType.genre, styleRef:todayType.style, isWeekend:IS_WEEKEND });
      setHistory(await loadHistory());
      setScreen("result");
    }
  };

  const reset = () => {
    setScreen("home"); setContent(null); setLoading(false); setError(null);
    setCurrentQ(0); setSelected(null); setShowFeedback(false);
    setAnswers([]); setActiveVocab(null);
  };

  const container = {
    maxWidth:520, margin:"0 auto", padding:"20px 16px 64px",
    fontFamily:"Nunito, -apple-system, sans-serif", color:C.text, fontWeight:600,
    minHeight:"100vh", background: `linear-gradient(180deg, ${C.bg} 0%, ${C.bgSoft} 100%)`,
  };

  /* ══ init ══ */
  if (screen === "init") return (
    <div style={{ ...container, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ fontSize:13, color:C.textSoft }}>불러오는 중…</div>
    </div>
  );

  /* ══ 로딩 ══ */
  if (loading) return (
    <div style={{ ...container, display:"flex", flexDirection:"column",
      alignItems:"center", justifyContent:"center", gap:16 }}>
      <style>{`@keyframes bop{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}`}</style>
      <Bookworm size={100} mood="reading"/>
      <div style={{ fontSize:18, fontWeight:900 }}>오늘의 지문 준비 중…</div>
      <div style={{ fontSize:13, color:C.textSoft, fontWeight:700, textAlign:"center", lineHeight:1.6, maxWidth:280 }}>
        <b>{todayType.genre}</b><br/>
        <span style={{ fontSize:12, opacity:0.7 }}>in the style of {todayType.style}</span>
      </div>
      <div style={{ display:"flex", gap:10, marginTop:4 }}>
        {[0,1,2].map(i=>(
          <div key={i} style={{ width:14, height:14, borderRadius:"50%",
            background:["#FF8A65","#FFB74D","#66BB6A"][i],
            border:"2px solid #3D2E20",
            animation:`bop 1.1s ${i*0.18}s ease-in-out infinite` }}/>
        ))}
      </div>
    </div>
  );

  /* ══ 에러 ══ */
  if (error) return (
    <div style={{ ...container, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", textAlign:"center" }}>
      <Bookworm size={90} mood="thinking"/>
      <div style={{ fontSize:18, fontWeight:900, marginTop:14 }}>앗, 문제가 생겼어요 🙈</div>
      <div style={{ fontSize:13, color:C.textSoft, fontWeight:700, marginTop:6, marginBottom:20 }}>{error}</div>
      <div style={{ width:240 }}><PrimaryBtn onClick={fetchContent}>🔄 다시 시도하기</PrimaryBtn></div>
    </div>
  );

  /* ══ 주말 보너스 홈 ══ */
  if (IS_WEEKEND && screen === "home") {
    const dayName = WEEKDAY === 6 ? "토요일" : "일요일";
    return (
      <div style={container}>
        {/* 보너스 헤더 */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div>
            <div style={{ fontSize:11, fontWeight:800, color:"#E65100", letterSpacing:"0.08em" }}>
              {today.toLocaleDateString("ko-KR",{ month:"long", day:"numeric" })} · {dayName}
            </div>
            <div style={{ fontSize:20, fontWeight:900 }}>주말 보너스 읽기 🎁</div>
          </div>
          <div style={{ display:"inline-flex", alignItems:"center", gap:5,
            background:"#FFE0B2", border:"2px solid #FFB74D", borderRadius:999,
            padding:"5px 12px", boxShadow:"0 2px 0 #F57F17" }}>
            <span style={{ fontSize:14 }}>🔥</span>
            <span style={{ fontSize:13, fontWeight:900, color:"#BF360C" }}>{streak}</span>
          </div>
        </div>

        {/* 마스코트 + 말풍선 */}
        <div style={{ position:"relative", display:"flex", justifyContent:"center", marginBottom:14, paddingTop:44 }}>
          <div style={{ position:"absolute", top:0, left:"50%", transform:"translateX(-30%)",
            background:"#FFFDE7", border:"2px solid #FFB300", borderRadius:14,
            padding:"8px 14px", boxShadow:"0 3px 0 #F57F17", maxWidth:230 }}>
            <div style={{ fontSize:13, fontWeight:800, color:"#5D4037" }}>
              {todayDone
                ? "오늘도 해냈어! 보너스 XP 획득! 🌟"
                : "주말에도 읽으면 +보너스 XP야! 🎁"}
            </div>
            <div style={{ position:"absolute", bottom:-10, left:30, width:0, height:0,
              borderLeft:"8px solid transparent", borderRight:"8px solid transparent",
              borderTop:"10px solid #FFB300" }}/>
            <div style={{ position:"absolute", bottom:-7, left:32, width:0, height:0,
              borderLeft:"6px solid transparent", borderRight:"6px solid transparent",
              borderTop:"8px solid #FFFDE7" }}/>
          </div>
          <Bookworm size={90} mood={todayDone?"excited":"happy"} hat/>
        </div>

        {/* 완료 배너 */}
        {todayDone && (
          <div style={{ ...card, background:"#E8F5E9", border:"2px solid #2E7D32",
            boxShadow:"0 3px 0 #2E7D32", display:"flex", alignItems:"center", gap:12, marginBottom:12 }}>
            <span style={{ fontSize:28 }}>✅</span>
            <div>
              <div style={{ fontSize:14, fontWeight:900, color:"#1B5E20" }}>주말 보너스 완료!</div>
              <div style={{ fontSize:12, color:"#2E7D32", fontWeight:700 }}>
                점수 {history[todayKey]?.score}/3 · +{(history[todayKey]?.score??0)*10+10+BONUS_XP} XP 획득
              </div>
            </div>
          </div>
        )}

        {/* 오늘 지문 카드 */}
        <div style={{ ...card, background:"#FFFDE7",
          border:"2px solid #FFB300", boxShadow:"0 3px 0 #F57F17" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
            <GenreChip genre={todayType.genre} ar={todayType.ar}/>
            <span style={{ fontSize:10, fontWeight:800, color:"#E65100",
              background:"#FFE082", padding:"2px 8px", borderRadius:999,
              border:"1.5px solid #FFB300" }}>
              🎁 +{BONUS_XP} 보너스XP
            </span>
          </div>
          <div style={{ fontSize:13, color:C.textSoft, fontWeight:600, marginBottom:10, lineHeight:1.5 }}>
            {IS_NONFICTION ? "🌍" : "🌲"} {todayType.topic}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:7,
            background:"#FFF8E1", border:"1.5px dashed #FFB300",
            borderRadius:12, padding:"8px 12px", marginBottom:14 }}>
            <span style={{ fontSize:15 }}>✍️</span>
            <div>
              <div style={{ fontSize:9, fontWeight:800, color:"#E65100" }}>오늘의 문체</div>
              <div style={{ fontSize:12, fontWeight:800, color:"#5D4037" }}>{todayType.style} 스타일</div>
            </div>
          </div>
          <PrimaryBtn onClick={fetchContent} color="gold">
            {todayDone ? "다시 읽기 🔄" : "🎁 보너스 읽기 시작 →"}
          </PrimaryBtn>
        </div>

        {/* XP 바 */}
        <div style={{ ...card, padding:14 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6,
            fontSize:12, fontWeight:800 }}>
            <span>경험치 · Lv.{lvl.level}</span>
            <span style={{ color:C.successDeep }}>{xp} XP 총 획득</span>
          </div>
          <div style={{ height:12, background:C.border, borderRadius:999, overflow:"hidden" }}>
            <div style={{ width:`${(lvl.inLevel/lvl.forLevel)*100}%`, height:"100%",
              background:"linear-gradient(90deg,#FFB300,#FF6F00)", borderRadius:999 }}/>
          </div>
          <div style={{ fontSize:10, color:C.textMute, fontWeight:700, textAlign:"right", marginTop:4 }}>
            {lvl.inLevel} / {lvl.forLevel} XP (Lv.{lvl.level+1}까지)
          </div>
        </div>

        {/* 이번 주 7일 캘린더 */}
        <div style={card}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:10 }}>이번 주 학습 현황</div>
          <WeekMap weekDays={weekDays} history={history} todayKey={todayKey}/>
          <div style={{ marginTop:10, fontSize:11, fontWeight:700, color:C.textMute, textAlign:"center" }}>
            🎁 = 주말 보너스 읽기 완료
          </div>
        </div>
      </div>
    );
  }

  /* ══════════════ 홈 (B모드 - 모험지도) ══════════════ */
  if (screen === "home") {
    return (
      <div style={container}>
        {/* 헤더 */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
          <div>
            <div style={{ fontSize:20, fontWeight:900, color:C.text }}>나의 리딩 탐험 🗺️</div>
            <div style={{ fontSize:12, color:C.textSoft, fontWeight:700 }}>
              {today.toLocaleDateString("ko-KR",{ month:"long", day:"numeric", weekday:"long" })}
            </div>
          </div>
          <div style={{ display:"inline-flex", alignItems:"center", gap:5,
            background:"#FFE0B2", border:"2px solid #FFB74D", borderRadius:999,
            padding:"5px 12px", boxShadow:"0 2px 0 #F57F17" }}>
            <span style={{ fontSize:14 }}>🔥</span>
            <span style={{ fontSize:13, fontWeight:900, color:"#BF360C" }}>{streak}</span>
          </div>
        </div>

        {/* 마스코트 + 말풍선 */}
        <div style={{ position:"relative", display:"flex", justifyContent:"center", marginBottom:14, paddingTop:40 }}>
          <div style={{ position:"absolute", top:0, left:"50%", transform:"translateX(-30%)",
            background:"#fff", border:`2px solid ${C.text}`, borderRadius:14,
            padding:"8px 14px", boxShadow:`0 3px 0 ${C.text}`, maxWidth:220 }}>
            <div style={{ fontSize:13, fontWeight:700, color:C.text }}>
              {todayDone ? "오늘 참 잘했어! 🎉" : "오늘도 모험 가볼까? 🌟"}
            </div>
            <div style={{ position:"absolute", bottom:-10, left:30, width:0, height:0,
              borderLeft:"8px solid transparent", borderRight:"8px solid transparent",
              borderTop:`10px solid ${C.text}` }}/>
            <div style={{ position:"absolute", bottom:-7, left:32, width:0, height:0,
              borderLeft:"6px solid transparent", borderRight:"6px solid transparent",
              borderTop:"8px solid #fff" }}/>
          </div>
          <Bookworm size={90} mood={todayDone?"happy":"excited"} hat/>
        </div>

        {/* 모험 지도 */}
        <div style={{ ...card, background:"linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%)", border:"2px solid #FFB74D", boxShadow:"0 3px 0 #FFB74D" }}>
          <div style={{ position:"relative", height:130 }}>
            <svg viewBox="0 0 300 130" width="100%" height="100%">
              <path d="M 20 100 Q 70 30 130 70 T 260 40" stroke="#8D6E63" strokeWidth="3" strokeDasharray="5 5" fill="none"/>
              {weekDays.slice(0,5).map((d, i) => {
                const x = [20, 80, 130, 190, 260][i];
                const y = [100, 70, 70, 55, 40][i];
                const key = dateKey(d);
                const isToday = key === todayKey;
                const done    = !!history[key]?.done;
                const future  = d > new Date(new Date().setHours(23,59,59,999));
                if (done) return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="14" fill={C.success} stroke={C.successDeep} strokeWidth="2"/>
                    <text x={x} y={y+5} textAnchor="middle" fontSize="14" fill="#fff" fontWeight="bold">✓</text>
                  </g>
                );
                if (isToday) return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="20" fill={C.warning} stroke={C.warningDeep} strokeWidth="3"/>
                    <text x={x} y={y+6} textAnchor="middle" fontSize="17">{IS_NONFICTION?"🔬":"📖"}</text>
                    <circle cx={x} cy={y} r="26" fill="none" stroke={C.warning} strokeWidth="2" opacity="0.5"/>
                    <circle cx={x} cy={y} r="30" fill="none" stroke={C.warning} strokeWidth="1.5" opacity="0.3"/>
                  </g>
                );
                return (
                  <g key={i}>
                    <circle cx={x} cy={y} r="14" fill={future?"#E0E0E0":"#FFCCBC"} stroke="#9E9E9E" strokeWidth="2"/>
                    <text x={x} y={y+5} textAnchor="middle" fontSize="13">{future?"🔒":"·"}</text>
                  </g>
                );
              })}
            </svg>
          </div>
          <div style={{ textAlign:"center", fontSize:12, fontWeight:800, color:"#5D4037", marginTop:2 }}>
            이번 주 <b style={{color:"#BF360C"}}>{booksRead}개</b> 완료! {todayDone ? "오늘도 성공! ⭐" : "오늘의 모험이 기다려요 🎯"}
          </div>
        </div>

        {/* 오늘 지문 카드 (문체 강조) */}
        <div style={{ ...card, background:"#fff", border:`2px solid ${IS_NONFICTION?"#4FC3F7":"#CE93D8"}`, boxShadow:`0 3px 0 ${IS_NONFICTION?"#4FC3F7":"#CE93D8"}` }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
            <GenreChip genre={todayType.genre} ar={todayType.ar}/>
            <span style={{ fontSize:10, color:C.textMute, fontWeight:700 }}>250–300 words</span>
          </div>
          <div style={{ fontSize:13, color:C.textSoft, marginBottom:10, lineHeight:1.5, fontWeight:600 }}>
            {IS_NONFICTION ? "🌍" : "🌲"} {todayType.topic}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:7,
            background:"#FFF8E1", border:`1.5px dashed ${C.warning}`,
            borderRadius:12, padding:"8px 12px", marginBottom:14 }}>
            <span style={{ fontSize:15 }}>✍️</span>
            <div>
              <div style={{ fontSize:9, fontWeight:800, color:"#E65100", letterSpacing:"0.05em" }}>오늘의 문체</div>
              <div style={{ fontSize:12, fontWeight:800, color:"#5D4037" }}>{todayType.style} 스타일</div>
            </div>
          </div>
          <PrimaryBtn onClick={fetchContent} color={IS_NONFICTION?"blue":"purple"}>
            {todayDone ? "다시 읽기" : "🏰 오늘의 모험 시작 →"}
          </PrimaryBtn>
        </div>

        {/* 3 스탯 */}
        <div style={{ display:"flex", gap:8, marginBottom:14 }}>
          {[
            { icon:"📚", val:booksRead, lbl:"읽은 책", bg:"#F3E5F5", br:"#CE93D8", c:C.fictionDeep },
            { icon:"📝", val:booksRead*3, lbl:"배운 단어", bg:"#E1F5FE", br:"#4FC3F7", c:C.nonfictionDeep },
            { icon:"⭐", val:`Lv.${lvl.level}`, lbl:`${lvl.inLevel}/${lvl.forLevel}XP`, bg:"#FFF3E0", br:"#FFB74D", c:C.primaryDeep },
          ].map((s,i)=>(
            <div key={i} style={{ flex:1, background:s.bg, borderRadius:14, padding:"10px 8px",
              textAlign:"center", border:`2px solid ${s.br}`, boxShadow:`0 2px 0 ${s.br}` }}>
              <div style={{ fontSize:18 }}>{s.icon}</div>
              <div style={{ fontSize:15, fontWeight:900, color:s.c }}>{s.val}</div>
              <div style={{ fontSize:10, fontWeight:700, color:C.textSoft }}>{s.lbl}</div>
            </div>
          ))}
        </div>

        {/* 이번 주 달력 (7일) */}
        <div style={card}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:10 }}>이번 주 학습 현황</div>
          <WeekMap weekDays={weekDays} history={history} todayKey={todayKey}/>
          <div style={{ marginTop:10, fontSize:11, fontWeight:700, color:C.textMute, textAlign:"center" }}>
            ⭐ 평일 달성 · 🎁 주말 보너스
          </div>
        </div>
      </div>
    );
  }

  /* ══════════════ 읽기 (B모드 - 집중 모드) ══════════════ */
  if (screen === "reading") {
    const { passage, vocab:vlist } = content;
    return (
      <div style={container}>
        {/* 진행 도트 상단 */}
        <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:18 }}>
          <button onClick={reset} style={{ background:"transparent", border:"none", fontSize:18, cursor:"pointer", color:C.textSoft, padding:0 }}>←</button>
          <div style={{ flex:1, display:"flex", gap:4 }}>
            <div style={{ flex:1, height:5, background:C.success, borderRadius:3 }}/>
            <div style={{ flex:1, height:5, background:C.borderStrong, borderRadius:3 }}/>
            <div style={{ flex:1, height:5, background:C.borderStrong, borderRadius:3 }}/>
            <div style={{ flex:1, height:5, background:C.borderStrong, borderRadius:3 }}/>
          </div>
          <span style={{ fontSize:11, fontWeight:800, color:C.textSoft }}>1/4</span>
        </div>

        <div style={{ marginBottom:14 }}>
          <GenreChip genre={todayType.genre} ar={todayType.ar}/>
          <span style={{ marginLeft:8, fontSize:11, color:C.textMute, fontWeight:700 }}>
            ✍️ {passage.styleRef || todayType.style}
          </span>
        </div>

        <h2 style={{ fontSize:24, fontWeight:900, margin:"10px 0 18px", color:C.text, lineHeight:1.25 }}>
          {passage.title}
        </h2>

        {/* 본문 */}
        <div style={{ fontSize:17, lineHeight:2.1, color:C.text,
          background:"#FFFDF5", border:`1.5px solid #E6DCC5`,
          borderRadius:18, padding:"18px 20px", marginBottom:16, fontWeight:500,
          whiteSpace:"pre-wrap" }}>
          <PassageText text={passage.text} vocab={vlist}
            activeVocab={activeVocab}
            onVocabClick={i => setActiveVocab(activeVocab===i?null:i)}/>
        </div>

        {/* 단어 빠른 접근 */}
        <div style={{ marginBottom:16 }}>
          <div style={{ fontSize:12, color:C.textSoft, marginBottom:8, fontWeight:700 }}>
            💡 노란 단어를 탭하면 뜻이 바로 떠요
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            {vlist.map((v, i) => (
              <button key={i} onClick={() => setActiveVocab(activeVocab===i?null:i)} style={{
                background: activeVocab===i ? "#FFB300" : "#FFF8E1",
                color: activeVocab===i ? "#fff" : "#5D4037",
                border:`2px solid ${C.warning}`, borderRadius:999,
                padding:"6px 14px", fontSize:13, fontWeight:800, cursor:"pointer",
                boxShadow:`0 2px 0 ${C.warning}`, fontFamily:"Nunito, sans-serif",
              }}>{v.word}</button>
            ))}
          </div>
        </div>

        {/* 마스코트 힌트 카드 */}
        <div style={{ display:"flex", alignItems:"flex-end", gap:8, marginBottom:14 }}>
          <Bookworm size={56} mood="reading"/>
          <div style={{ flex:1, background:"#E8F5E9", border:`2px solid ${C.success}`,
            borderRadius:"14px 14px 14px 4px", padding:"10px 12px",
            boxShadow:`0 2px 0 ${C.successDeep}` }}>
            <div style={{ fontSize:12, fontWeight:700, color:"#1B5E20", lineHeight:1.5 }}>
              천천히 읽어도 돼요.<br/>
              모르는 단어는 <b style={{ color:"#E65100" }}>노란색</b>이에요!
            </div>
          </div>
        </div>

        <PrimaryBtn onClick={goQuiz} color="green">다 읽었어요! 퀴즈 풀기 →</PrimaryBtn>
      </div>
    );
  }

  /* ══════════════ 퀴즈 (B모드 - 마스코트 말풍선) ══════════════ */
  if (screen === "quiz") {
    const q = content.quiz[currentQ];
    const lastAns = answers[answers.length-1];
    return (
      <div style={container}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16 }}>
          <span style={{ fontSize:12, fontWeight:900, color:C.textSoft }}>
            📝 {QUIZ_LABELS_KO[q.type]}
          </span>
          <div style={{ display:"flex", gap:4 }}>
            {[0,1,2].map(i => (
              <div key={i} style={{ width:22, height:8, borderRadius:999,
                background: i < currentQ ? C.success : i === currentQ ? (showFeedback?C.success:C.primary) : C.borderStrong }}/>
            ))}
          </div>
        </div>

        {/* 마스코트 + 말풍선 */}
        <div style={{ display:"flex", alignItems:"flex-end", gap:8, marginBottom:16 }}>
          <Bookworm size={70} mood={showFeedback ? (lastAns?.ok ? "excited" : "thinking") : "thinking"}/>
          <div style={{ flex:1, background:"#fff", border:`2px solid ${C.text}`,
            borderRadius:"16px 16px 16px 4px", padding:12, boxShadow:`0 3px 0 ${C.text}` }}>
            <div style={{ fontSize:10, fontWeight:800, color:C.textMute, marginBottom:4, fontStyle:"italic" }}>
              "{content.passage.title}"
            </div>
            <div style={{ fontSize:15, fontWeight:800, color:C.text, lineHeight:1.4 }}>
              {q.question}
            </div>
          </div>
        </div>

        {/* 선택지 */}
        <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:14 }}>
          {q.options.map((opt, i) => {
            const isCorrect = i === q.answer;
            const isSelected = selected === i;
            let bg="#fff", bd=C.borderStrong, tc=C.text, dotBg="#fff", dotTc=C.textSoft;
            if (showFeedback) {
              if (isCorrect)      { bg="#E8F5E9"; bd=C.successDeep; tc="#1B5E20"; dotBg=C.successDeep; dotTc="#fff"; }
              else if (isSelected){ bg="#FEECEB"; bd=C.dangerDeep;  tc="#B71C1C"; dotBg=C.dangerDeep;  dotTc="#fff"; }
            } else if (isSelected){ bg="#FFF3E0"; bd=C.primary; }
            return (
              <button key={i} onClick={()=>pick(i)} style={{
                display:"flex", alignItems:"center", gap:10, padding:"11px 14px",
                background:bg, border:`2px solid ${bd}`, borderRadius:14,
                textAlign:"left", cursor: showFeedback?"default":"pointer",
                boxShadow:`0 3px 0 ${bd}`, fontSize:14, color:tc, fontWeight:700,
                width:"100%", fontFamily:"Nunito, sans-serif",
                transition:"all 0.15s",
              }}>
                <span style={{
                  width:26, height:26, borderRadius:8, flexShrink:0,
                  background:dotBg, color:dotTc,
                  border:`2px solid ${isSelected || (showFeedback && isCorrect) ? bd : C.borderStrong}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:12, fontWeight:900,
                }}>
                  {showFeedback && isCorrect ? "✓" : showFeedback && isSelected ? "✗" : String.fromCharCode(65+i)}
                </span>
                <span style={{ flex:1, lineHeight:1.4 }}>{opt}</span>
              </button>
            );
          })}
        </div>

        {showFeedback && lastAns && (
          <div style={{ padding:"12px 14px", marginBottom:12,
            background: lastAns.ok ? "#E8F5E9" : "#FEECEB",
            border: `2px solid ${lastAns.ok ? C.successDeep : C.dangerDeep}`,
            borderRadius:14, boxShadow:`0 3px 0 ${lastAns.ok?C.successDeep:C.dangerDeep}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4 }}>
              <span style={{ fontSize:14 }}>{lastAns.ok?"🎉":"🙈"}</span>
              <span style={{ fontSize:14, fontWeight:900, color: lastAns.ok?"#1B5E20":"#B71C1C" }}>
                {lastAns.ok ? "정답이에요!" : "틀렸어요"}
              </span>
              {lastAns.ok && <span style={{ fontSize:11, color:C.successDeep, fontWeight:800, marginLeft:"auto" }}>+10 XP</span>}
            </div>
            <div style={{ fontSize:12, color: lastAns.ok?"#2E7D32":"#6B5842", lineHeight:1.5, fontWeight:600 }}>
              {q.explanation}
            </div>
          </div>
        )}

        {showFeedback && (
          <PrimaryBtn onClick={nextQ} color="green">
            {currentQ<2 ? "다음 문제 →" : "점수 보기 →"}
          </PrimaryBtn>
        )}
      </div>
    );
  }

  /* ══════════════ 결과 (B모드 - 레벨업 중심) ══════════════ */
  if (screen === "result") {
    const savedScore = history[todayKey]?.score ?? 0;
    const info = scoreInfo(savedScore);
    const elapsed = readSecs>60 ? `${Math.floor(readSecs/60)}분 ${readSecs%60}초` : `${readSecs}초`;
    const perfect = savedScore === 3;

    return (
      <div style={container}>
        {/* 헤더 */}
        <div style={{ textAlign:"center", padding:"10px 0 16px" }}>
          {perfect && <div style={{ fontSize:11, fontWeight:900, color:C.fictionDeep, letterSpacing:"0.15em" }}>PERFECT!</div>}
          <div style={{ position:"relative", display:"inline-block", marginTop:8 }}>
            <Bookworm size={90} mood={perfect?"excited":"happy"} hat={perfect}/>
            <div style={{ position:"absolute", bottom:-4, left:"50%", transform:"translateX(-50%)",
              background:C.warning, color:"#fff", fontSize:13, fontWeight:900,
              padding:"3px 14px", borderRadius:999,
              border:`2px solid ${C.warningDeep}`, boxShadow:`0 2px 0 ${C.warningDeep}` }}>
              Lv.{lvl.level}
            </div>
          </div>
          <div style={{ fontSize:24, marginTop:14 }}>{info.emoji}</div>
          <div style={{ fontSize:22, fontWeight:900, color:info.accent, marginTop:2 }}>{info.msg}</div>
          <div style={{ fontSize:13, color:C.textSoft, fontWeight:700 }}>{info.sub}</div>
        </div>

        {/* XP 바 */}
        <div style={{ ...card, padding:14 }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, fontSize:12, fontWeight:800 }}>
            <span style={{ color:C.text }}>경험치</span>
            <span style={{ color:C.successDeep }}>+{savedScore*10+10+(IS_WEEKEND?BONUS_XP:0)} XP{IS_WEEKEND?" (보너스 포함)":""}</span>
          </div>
          <div style={{ position:"relative", height:14, background:C.border, borderRadius:999, overflow:"hidden" }}>
            <div style={{ width:`${(lvl.inLevel/lvl.forLevel)*100}%`, height:"100%",
              background:"linear-gradient(90deg, #FFB300 0%, #FF6F00 100%)", borderRadius:999 }}/>
          </div>
          <div style={{ fontSize:10, color:C.textMute, fontWeight:700, textAlign:"right", marginTop:4 }}>
            {lvl.inLevel} / {lvl.forLevel} XP (Lv.{lvl.level+1}까지)
          </div>
        </div>

        {/* 3 통계 */}
        <div style={{ display:"flex", gap:8, marginBottom:12 }}>
          {[
            { v:`${savedScore}/3`, l:"점수",  c:C.successDeep, bg:"#E8F5E9", br:C.success },
            { v:elapsed,            l:"시간",  c:"#1565C0",     bg:"#E1F5FE", br:"#4FC3F7" },
            { v:`${streak}일`,      l:"연속",  c:"#BF360C",     bg:"#FFE0B2", br:"#FFB74D" },
          ].map((s,i) => (
            <div key={i} style={{ flex:1, background:s.bg, border:`2px solid ${s.br}`,
              borderRadius:14, padding:"10px 6px", textAlign:"center", boxShadow:`0 2px 0 ${s.br}` }}>
              <div style={{ fontSize:18, fontWeight:900, color:s.c }}>{s.v}</div>
              <div style={{ fontSize:10, color:s.c, fontWeight:800, opacity:0.8 }}>{s.l}</div>
            </div>
          ))}
        </div>
        {IS_WEEKEND && (
          <div style={{ ...card, background:"#FFFDE7", border:"2px solid #FFB300",
            boxShadow:"0 2px 0 #F57F17", textAlign:"center", padding:"10px 14px", marginBottom:12 }}>
            <span style={{ fontSize:13, fontWeight:800, color:"#E65100" }}>
              🎁 주말 보너스 +{BONUS_XP} XP 추가 획득!
            </span>
          </div>
        )}

        {/* 이번 주 */}
        <div style={card}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:10 }}>이번 주 학습 현황</div>
          <WeekMap weekDays={weekDays} history={history} todayKey={todayKey}/>
          <div style={{ marginTop:10, fontSize:11, fontWeight:700, color:C.textMute, textAlign:"center" }}>
            ⭐ 평일 달성 · 🎁 주말 보너스
          </div>
        </div>

        {/* 답 확인 */}
        <div style={card}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:10 }}>✅ 내 답 확인</div>
          {content.quiz.map((q, i) => (
            <div key={i} style={{ display:"flex", gap:9, alignItems:"flex-start",
              padding:"9px 0", borderBottom: i<2 ? `1px dashed ${C.border}` : "none" }}>
              <span style={{ fontSize:16, fontWeight:900, flexShrink:0,
                color: answers[i]?.ok ? C.successDeep : C.dangerDeep }}>
                {answers[i]?.ok ? "✓" : "✗"}
              </span>
              <div>
                <div style={{ fontSize:10, fontWeight:800, color:C.textMute, marginBottom:2 }}>
                  {QUIZ_LABELS_KO[q.type]}
                </div>
                <div style={{ fontSize:13, lineHeight:1.5, fontWeight:700 }}>{q.question}</div>
                {!answers[i]?.ok && (
                  <div style={{ fontSize:12, color:C.successDeep, marginTop:3, fontWeight:700 }}>
                    ✓ 정답: {q.options[q.answer]}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* 오늘 단어 */}
        <div style={card}>
          <div style={{ fontSize:13, fontWeight:900, marginBottom:10 }}>📝 오늘의 새 단어</div>
          {content.vocab.map((v, i) => (
            <div key={i} style={{ padding:"8px 0",
              borderBottom: i<2 ? `1px dashed ${C.border}` : "none" }}>
              <div style={{ display:"flex", gap:6, alignItems:"center", marginBottom:3 }}>
                <span style={{ fontSize:15, fontWeight:900, color:"#5D4037" }}>{v.word}</span>
                <span style={{ fontSize:9, background:"#FFE082", color:"#5D4037",
                  padding:"1px 7px", borderRadius:999, fontWeight:800 }}>
                  {POS_KO[v.pos]||v.pos}
                </span>
              </div>
              <div style={{ fontSize:12, color:C.textSoft, lineHeight:1.5, fontWeight:600 }}>
                {v.definition}
              </div>
            </div>
          ))}
        </div>

        <GhostBtn onClick={reset}>← 홈으로 돌아가기</GhostBtn>
      </div>
    );
  }

  return null;
}

/* ═══════════════════════════════════════════════════════════
   Mount
═══════════════════════════════════════════════════════════ */
ReactDOM.createRoot(document.getElementById("root")).render(<DailyReading/>);
