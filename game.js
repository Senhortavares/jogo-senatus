/* game.js — Engine do Quiz */

// Personagens (use as 6 imagens que você enviou, já renomeadas)
const CHARACTERS = [
  {key:'leader_supremo', name:'Líder Supremo', img:'assets/leader_supremo.png'},
  {key:'grao_mestre', name:'Grão-Mestre', img:'assets/grao_mestre.png'},
  {key:'administradora', name:'Administradora', img:'assets/administradora.png'},
  {key:'engenheiro_ordem', name:'Engenheiro da Ordem', img:'assets/engenheiro_ordem.png'},
  {key:'lider_civis', name:'Líder dos Civis', img:'assets/lider_civis.png'},
  {key:'civis', name:'Civis', img:'assets/civis.png'},
];

const saveKey = "sentatos_quiz_v2";

// Estado
const state = {
  hero: null,
  level: 1,        // 1=fácil, 2=médio, 3=difícil (escala dinamicamente)
  xp: 0,
  faith: 0,
  wrong: 0,        // erros na sessão (max 5)
  askedIds: new Set(), // ids perguntados na sessão para não repetir
  pool: [],        // perguntas do nível atual
  current: null,
  streak: 0        // acertos em sequência (para subir dificuldade)
};

// ---- UI refs
const screenSelect = document.getElementById("screen-select");
const screenQuiz   = document.getElementById("screen-quiz");
const charsGrid    = document.querySelector(".grid.chars");
const startBtn     = document.getElementById("startBtn");
const portrait     = document.getElementById("portrait");
const xpBar        = document.getElementById("xp");
const faithBar     = document.getElementById("faith");
const levelLabel   = document.getElementById("levelLabel");
const livesLabel   = document.getElementById("lives");
const qMeta        = document.getElementById("questionMeta");
const qText        = document.getElementById("questionText");
const answersBox   = document.getElementById("answers");
const feedback     = document.getElementById("feedback");
const nextBtn      = document.getElementById("nextBtn");
const changeBtn    = document.getElementById("changeBtn");
const resetBtn     = document.getElementById("resetBtn");

// ---- helpers
function clamp(v,min,max){ return Math.max(min, Math.min(max, v)); }
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function levelName(n){ return n===1?"Nível 1 — Fase Fácil": n===2?"Nível 2 — Fase Média":"Nível 3 — Fase Difícil"; }
function uid(q){ return `${q.categoria}|${q.pergunta}|${q.opcoes.join("#")}`; }

// ---- render
function updateHUD(){
  portrait.src = state.hero?.img || "";
  xpBar.style.width    = clamp(state.xp,0,100)+"%";
  faithBar.style.width = clamp(state.faith,0,100)+"%";
  levelLabel.textContent = levelName(state.level);
  livesLabel.textContent = `Erros: ${state.wrong}/5`;
}
function renderChars(){
  charsGrid.innerHTML = "";
  CHARACTERS.forEach(ch => {
    const card = document.createElement("button");
    card.className = "char-card";
    card.innerHTML = `<img src="${ch.img}" alt="${ch.name}"><strong>${ch.name}</strong>`;
    card.addEventListener("click", ()=>{
      document.querySelectorAll(".char-card").forEach(el=>el.classList.remove("active"));
      card.classList.add("active");
      state.hero = ch;
      startBtn.disabled = false;
    });
    charsGrid.appendChild(card);
  });
}

// ---- lifecycle
function startGame(){
  screenSelect.classList.remove("visible");
  screenQuiz.classList.add("visible");
  state.wrong = 0; state.streak = 0; state.level = 1; // novo ciclo
  buildPool();
  nextQuestion();
  updateHUD();
  save();
}
startBtn.addEventListener("click", startGame);
changeBtn.addEventListener("click", ()=>{
  screenQuiz.classList.remove("visible");
  screenSelect.classList.add("visible");
  startBtn.disabled = false;
});
resetBtn.addEventListener("click", fullReset);

function fullReset(){
  // reset total (como você pediu)
  localStorage.removeItem(saveKey);
  state.hero=null; state.level=1; state.xp=0; state.faith=0; state.wrong=0; state.streak=0;
  state.askedIds.clear(); state.pool=[];
  screenQuiz.classList.remove("visible");
  screenSelect.classList.add("visible");
  charsGrid.querySelectorAll(".char-card").forEach(c=>c.classList.remove("active"));
  startBtn.disabled = true;
}

// ---- persistência (só para evitar repetir perguntas entre sessões)
function save(){
  const data = {
    askedIds: Array.from(state.askedIds)
  };
  localStorage.setItem(saveKey, JSON.stringify(data));
}
function loadAsked(){
  try{
    const obj = JSON.parse(localStorage.getItem(saveKey) || "{}");
    if(obj.askedIds) state.askedIds = new Set(obj.askedIds);
  }catch(e){}
}

// ---- seleção de perguntas (sem repetir + dific. dinâmica)
function buildPool(){
  // filtrar por "dificuldade" corrente (vamos usar regra: 1: mais simples; 2: média; 3: difícil)
  // como as geradas vêm com 'facil', vamos endurecer pela engine:
  const all = GENERATED_QUESTIONS;
  // classificação heurística por nível baseado na categoria + tamanho de pergunta
  const scored = all.map(q=>{
    let score = q.pergunta.length; // proxy de dificuldade
    if(q.categoria==="filosofia") score += 20;
    if(q.categoria==="senatus")   score += 8;
    if(q.categoria==="biblia")    score += 12;
    return {q,score};
  });

  let slice;
  if(state.level===1)      slice = scored.filter(s=>s.score<100);
  else if(state.level===2) slice = scored.filter(s=>s.score>=80 && s.score<160);
  else                     slice = scored.filter(s=>s.score>=140);

  // tirar perguntas já feitas nesta máquina
  const fresh = slice.map(s=>s.q).filter(q=>!state.askedIds.has(uid(q)));

  // se esgotou, limpa askedIds para renovar a rotação
  const pickFrom = fresh.length>0 ? fresh : all;

  // cria pool aleatório (tamanho moderado por fase)
  state.pool = shuffle(pickFrom).slice(0, 25); // 25 por ciclo de fase
}

function nextQuestion(){
  feedback.textContent = "";
  nextBtn.disabled = true;

  state.current = state.pool.shift();
  if(!state.current){
    // avança de fase
    if(state.level < 3){
      state.level++;
      buildPool();
      nextQuestion();
      updateHUD();
      return;
    } else {
      // ciclo finalizado: recomeça mais difícil (mantém progresso visual)
      state.level = 3;
      buildPool();
      nextQuestion();
      updateHUD();
      return;
    }
  }

  // marca para não repetir
  state.askedIds.add(uid(state.current));
  save();

  // pinta UI
  qMeta.textContent = state.current.categoria.toUpperCase();
  qText.textContent = state.current.pergunta;
  answersBox.innerHTML = "";
  state.current.opcoes.forEach((op,idx)=>{
    const btn = document.createElement("button");
    btn.textContent = op;
    btn.addEventListener("click", ()=>answer(idx));
    answersBox.appendChild(btn);
  });
}

function answer(index){
  const correct = index === state.current.correta;

  if(correct){
    state.streak++;
    const gain = state.level===1? 8 : state.level===2? 12 : 16;
    state.xp   = clamp(state.xp + gain, 0, 100);
    // fé sobe se for bíblia/amor/respeito
    if(["biblia","amor","respeito"].includes(state.current.categoria)){
      state.faith = clamp(state.faith + (state.current.xpFe || 6), 0, 100);
    }
    feedback.innerHTML = `<span class="correct">✔ Correto!</span>`;
    // tornar mais difícil ao manter streak
    if(state.streak>=4 && state.level<3){ state.level++; state.streak=0; }
  } else {
    state.streak = 0;
    state.wrong++;
    // penalidade leve de XP
    state.xp = clamp(state.xp - 4, 0, 100);
    feedback.innerHTML = `<span class="wrong">✖ Errado. (${state.wrong}/5)</span>`;
    if(state.wrong>=5){
      // REINÍCIO TOTAL (como você pediu)
      alert("Você errou 5 perguntas. A jornada recomeça do zero!");
      fullReset();
      return;
    }
  }

  // congelar botões e mostrar gabarito
  answersBox.querySelectorAll("button").forEach((b,i)=>{
    b.disabled = true;
    if(i === state.current.correta) b.style.outline = "2px solid #7df0a3";
    if(i === index && !correct)     b.style.outline = "2px solid #ff8aa1";
  });

  nextBtn.disabled = false;
  updateHUD();
}

// Botões
nextBtn.addEventListener("click", nextQuestion);

// Init
(function init(){
  renderChars();
  loadAsked(); // evita repetir entre sessões
})();
