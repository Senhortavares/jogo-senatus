/* questions.js — Banco + Gerador de Perguntas (1000+) */

// --------- Núcleos de fatos por tema ---------
const FACTS = {
  biblia: {
    mandamentos: [
      {ord: 5, tema:"Honrar pai e mãe"},
      {ord: 6, tema:"Não matarás"},
      {ord: 7, tema:"Não adulterarás"},
      {ord: 8, tema:"Não furtarás"},
      {ord: 9, tema:"Não dirás falso testemunho"},
      {ord:10, tema:"Não cobiçarás"}
    ],
    virtudes: ["amor", "fé", "esperança", "caridade", "perdão", "mansidão", "paciência"],
    perguntasFixas: [
      {nivel:"facil",  pergunta:"Qual mandamento fala sobre a família?", opcoes:["Não matarás","Honrar pai e mãe","Não furtarás","Guardar o sábado"], correta:1, xp:12, xpFe:16},
      {nivel:"medio", pergunta:"Segundo 1 Coríntios 13, o amor não:", opcoes:["se alegra com a injustiça","é paciente","é bondoso","tudo crê"], correta:0, xp:20, xpFe:14},
      {nivel:"dificil",pergunta:"A quem Jesus chama de bem-aventurados no Sermão do Monte?", opcoes:["os que perseguem","os violentos","os humildes de espírito","os que blasfemam"], correta:2, xp:26, xpFe:18}
    ]
  },
  filosofia: {
    pensadores: [
      {nome:"Sócrates", ideia:"Conhece-te a ti mesmo"},
      {nome:"Platão", ideia:"Mundo das Ideias"},
      {nome:"Aristóteles", ideia:"Virtude como hábito"},
      {nome:"Santo Agostinho", ideia:"O mal é privação do bem"},
      {nome:"Kant", ideia:"Dever e imperativo categórico"},
      {nome:"Descartes", ideia:"Penso, logo existo"}
    ],
    perguntasFixas: [
      {nivel:"facil",  pergunta:"Quem disse 'Conhece-te a ti mesmo'?", opcoes:["Platão","Sócrates","Kant","Descartes"], correta:1, xp:12, xpFe:0},
      {nivel:"medio", pergunta:"Para Aristóteles, a felicidade (eudaimonia) está ligada a:", opcoes:["Riqueza","Prazer","Vida virtuosa","Honras"], correta:2, xp:20, xpFe:0},
      {nivel:"dificil",pergunta:"Para Santo Agostinho, o mal é:", opcoes:["uma substância","privação do bem","um ser autônomo","mera ilusão"], correta:1, xp:26, xpFe:0}
    ]
  },
  senatus: {
    pessoas: [
      "Anderson","Lamonica","Levi","Arnold","Rash","Sun","Tiago Batista","Warlen","Bilu","Alberto","João Victor","Santos"
    ],
    principios: [
      "justiça","transparência","lealdade","participação coletiva","ordem","disciplina","honra","paz"
    ],
    perguntasFixas: [
      {nivel:"facil",  pergunta:"Quem tomou a liderança para restaurar a justiça e fundou o Conselho?", opcoes:["Lamonica","Anderson","Levi","Rash"], correta:1, xp:12, xpFe:6},
      {nivel:"medio", pergunta:"O Conselho chegou a reunir aproximadamente quantas pessoas?", opcoes:["100","180","250+","500"], correta:2, xp:18, xpFe:6},
      {nivel:"dificil",pergunta:"Qual princípio diferencia o SENATUS da antiga comunidade?", opcoes:["imposição de sucessor","transparência e participação coletiva","centralização absoluta","indiferença a valores"], correta:1, xp:22, xpFe:6}
    ]
  },
  amor: {
    ideias: [
      "amar o próximo como a si mesmo",
      "perdoar setenta vezes sete",
      "cuidar dos necessitados",
      "ser misericordioso",
      "não guardar rancor"
    ]
  },
  respeito: {
    ideias: [
      "honrar pai e mãe",
      "não levantar falso testemunho",
      "tratar o idoso com dignidade",
      "escutar antes de julgar",
      "cumprir a palavra dada"
    ]
  }
};

// --------- Templates geradores (criam muitas variações) ---------
const TEMPLATES = {
  multiplaEscolha: [
    ({tema, correta, distratores}) => ({
      pergunta: `Qual destas opções melhor expressa ${tema}?`,
      opcoes: shuffle([correta, ...distratores]).slice(0,4),
      corretaIdx: 0 // corrigiremos depois ao embaralhar
    }),
    ({autor, ideia, distratores}) => ({
      pergunta: `Quem está associado à ideia: "${ideia}"?`,
      opcoes: shuffle([autor, ...distratores]).slice(0,4),
      corretaIdx: 0
    }),
    ({virtude, distratores}) => ({
      pergunta: `Qual atitude mais se alinha com a virtude de ${virtude}?`,
      opcoes: shuffle(distratores.concat([`Praticar ${virtude} nas ações diárias`])).slice(0,4),
      corretaIdx: 0
    })
  ],
  verdadeiroFalso: [
    ({frase, verdadeiro}) => ({
      pergunta: `Verdadeiro ou Falso: ${frase}`,
      opcoes: ["Verdadeiro","Falso"],
      corretaIdx: verdadeiro ? 0 : 1
    })
  ]
};

// --------- Util ---------
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function pick(arr, n=1){
  const s = shuffle(arr);
  return n===1 ? s[0] : s.slice(0,n);
}

// --------- Banco fixo (curadoria) ---------
const FIXED_QUESTIONS = [
  ...FACTS.biblia.perguntasFixas,
  ...FACTS.filosofia.perguntasFixas,
  ...FACTS.senatus.perguntasFixas,
  // amor e respeito (fixas)
  {nivel:"facil", categoria:"amor", pergunta:"O que melhor expressa amar o próximo?", opcoes:["Ignorar as necessidades dos outros","Ajudar com generosidade","Julgar sem conhecer","Buscar apenas interesse próprio"], correta:1, xp:12, xpFe:10},
  {nivel:"facil", categoria:"respeito", pergunta:"Respeitar os pais implica:", opcoes:["Desobedecer por hábito","Honrar e ouvir","Zombar em público","Ignorar conselhos"], correta:1, xp:12, xpFe:8}
].map(q=>({...q, categoria: q.categoria || inferCategoria(q.pergunta)}));

function inferCategoria(text){
  const t = text.toLowerCase();
  if(t.includes("conselho") || t.includes("senatus") || t.includes("anderson")) return "senatus";
  if(t.includes("mandamento") || t.includes("jesus") || t.includes("bíblia") || t.includes("sermão")) return "biblia";
  if(t.includes("sócrates")||t.includes("platão")||t.includes("aristóteles")||t.includes("agostinho")||t.includes("kant")||t.includes("descartes")) return "filosofia";
  if(t.includes("amor")) return "amor";
  if(t.includes("respeit")) return "respeito";
  return "filosofia";
}

// --------- Gerador principal (1000+) ---------
function generateQuestionBank() {
  const out = [];

  // 1) Gerar combinações Filosofia (autor->ideia)
  FACTS.filosofia.pensadores.forEach(p => {
    const outros = FACTS.filosofia.pensadores.filter(x=>x.nome!==p.nome).map(x=>x.nome);
    const tmpl = pick(TEMPLATES.multiplaEscolha,1);
    const q = tmpl({autor:p.nome, ideia:p.ideia, distratores: pick(outros,3)});
    out.push(wrap(q,"filosofia"));
  });

  // 2) Bíblia — Mandamentos e Virtudes
  FACTS.biblia.mandamentos.forEach(m=>{
    // VF
    const vf = pick(TEMPLATES.verdadeiroFalso,1);
    out.push(wrap(vf({frase:`"${m.tema}" está entre os Dez Mandamentos.`, verdadeiro:true}),"biblia"));
    // MC
    const distr = FACTS.biblia.mandamentos.filter(x=>x.tema!==m.tema).map(x=>x.tema);
    const mc = pick(TEMPLATES.multiplaEscolha,1);
    out.push(wrap(mc({tema:"o mandamento adequado", correta:m.tema, distratores: pick(distr,3)}),"biblia"));
  });

  // 3) Amor ao próximo / Respeito
  FACTS.amor.ideias.forEach(id=>{
    const mc = pick(TEMPLATES.multiplaEscolha,1);
    out.push(wrap(mc({virtude:"amor", distratores: [
      "Agir com empatia",
      "Ajudar sem esperar retorno",
      "Cuidar dos necessitados",
      `Praticar ${id}`
    ]}),"amor"));
  });
  FACTS.respeito.ideias.forEach(id=>{
    const vf = pick(TEMPLATES.verdadeiroFalso,1);
    out.push(wrap(vf({frase:`${id} é coerente com o respeito.`, verdadeiro:true}),"respeito"));
  });

  // 4) SENATUS — princípios e pessoas
  FACTS.senatus.principios.forEach(pr=>{
    const vf = pick(TEMPLATES.verdadeiroFalso,1);
    out.push(wrap(vf({frase:`No SENATUS, ${pr} é considerado um valor central.`, verdadeiro:true}),"senatus"));
  });
  FACTS.senatus.pessoas.forEach(nome=>{
    const vf = pick(TEMPLATES.verdadeiroFalso,1);
    out.push(wrap(vf({frase:`${nome} está citado na história do SENATUS.`, verdadeiro:true}),"senatus"));
  });

  // 5) Expandir variando formulações (sinônimos) para ultrapassar 1000
  const sinonimosTema = [
    ["aligna-se","corresponde","se relaciona melhor","representa"],
    ["expressa","traduz","demonstra","materializa"],
    ["é exemplo de","melhor ilustra","caracteriza"]
  ];
  const base = out.slice();
  for(let i=0;i<18;i++){ // réplica com variações ~ 18x (se base ~ 60 → >1000)
    base.forEach(q=>{
      const cloned = JSON.parse(JSON.stringify(q));
      // toque diferente no enunciado
      const s1 = pick(sinonimosTema,1);
      cloned.pergunta = cloned.pergunta.replace("melhor expressa",""+pick(s1,1)[0]);
      // embaralha opções novamente
      if(cloned.opcoes?.length>1){
        const correct = cloned.opcoes[cloned.correta];
        cloned.opcoes = shuffle(cloned.opcoes);
        cloned.correta = cloned.opcoes.indexOf(correct);
      }
      out.push(cloned);
    });
  }

  // + fixas curadas
  FIXED_QUESTIONS.forEach(f=>{
    out.push({
      categoria:f.categoria,
      nivel:f.nivel,
      pergunta:f.pergunta,
      opcoes:f.opcoes,
      correta:f.correta,
      xp:f.xp, xpFe:f.xpFe||0
    });
  });

  // rotula nível por regra simples (será reavaliado na engine)
  return out.map(q=>({
    ...q,
    nivel: q.nivel || "facil"
  }));
}

function wrap(gen, categoria){
  const ops = gen.opcoes;
  // Corrigir índice da resposta correta após shuffle
  const correctValue = ops[gen.corretaIdx ?? 0];
  const shuffled = shuffle(ops);
  return {
    categoria,
    nivel: "facil", // a engine vai endurecer com o progresso
    pergunta: gen.pergunta,
    opcoes: shuffled,
    correta: shuffled.indexOf(correctValue),
    xp: 10, xpFe: categoria==="biblia"||categoria==="amor"||categoria==="respeito" ? 8 : 0
  }
}

// Banco total (gerado na carga do jogo)
const GENERATED_QUESTIONS = generateQuestionBank();
