const $=id=>document.getElementById(id);
const I18N={
  de:{tagline:"frei üben für den einbürgerungstest — originale fragen, kein konto nötig",modi:"übungsmodi","10 fragen · schnelltest":"10 fragen · schnelltest","runden · nach themen":"runden · nach themen","33 fragen · 60 min simulierte prüfung":"33 fragen · 60 min simulierte prüfung",stats:"versuche lokal speichern (nur zähler, keine antworten)",topics:"thema wählen",next:"weiter →",result:"ergebnis",retry:"nochmal üben",review:"falsche fragen wiederholen",print:"⇩ herausforderung drucken",legal:"impressum & datenschutz","← zurück":"← zurück","← startseite":"← startseite",beenden:"beenden",pass:"bestanden",fail:"nicht bestanden",of:"von",correct:"richtig",wrong:"falsch",examNote:"simulierte prüfung — das ergebnis ist keine offizielle bamf-note."},
  en:{tagline:"free practice for the german citizenship test — original questions, no account needed",modi:"practice modes","10 fragen · schnelltest":"10 questions · quick test","runden · nach themen":"rounds · by topic","33 fragen · 60 min simulierte prüfung":"33 questions · 60 min exam simulation",stats:"save attempts locally (counters only, never answers)",topics:"pick a topic",next:"next →",result:"result",retry:"practice again",review:"retry missed questions",print:"⇩ print review sheet",legal:"imprint & privacy","← zurück":"← back","← startseite":"← home",beenden:"quit",pass:"passed",fail:"failed",of:"of",correct:"correct",wrong:"wrong",examNote:"simulated exam — the result is not an official BAMF score."}
};
let lang='de';
const t=k=>(I18N[lang]||I18N.de)[k]||k;
function applyLang(){
  document.documentElement.lang=lang;
  document.querySelectorAll('[data-i]').forEach(el=>el.textContent=t(el.dataset.i));
  document.querySelectorAll('.lang button').forEach(b=>b.classList.toggle('on',b.dataset.lang===lang));
}
document.querySelectorAll('.lang button').forEach(b=>b.onclick=()=>{lang=b.dataset.lang;applyLang();renderTopics();});

const QB=window.QBANK||[];
const TOPICS=[...new Set(QB.map(q=>q.t))];
const TOPIC_NAMES={staat:"staat & demoskratie",geschichte:"geschichte & nationalsozialismus",gesellschaft:"gesellschaft & integration",recht:"recht & alltag",alltag:"alltag & wissen"};
let useStats=$('stats').checked;
$('stats').onchange=()=>{useStats=$('stats').checked;};
let quiz=[],qi=0,correct=0,wrongIds=[],timer=null,secsLeft=0,examMode=false;

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function show(id){['scr-start','scr-topics','scr-quiz','scr-result'].forEach(s=>$(s).hidden=s!==id);}

function renderTopics(){
  $('topic-list').innerHTML=TOPICS.map(tp=>'<button data-t="'+tp+'">'+(TOPIC_NAMES[tp]||tp)+' <span class="dim">('+QB.filter(q=>q.t===tp).length+')</span></button>').join('');
  $('topic-list').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    quiz=shuffle(QB.filter(q=>q.t===b.dataset.t));startQuiz();
  });
}
function homeStats(){
  if(!useStats){$('home-stats').textContent='';return;}
  const s=JSON.parse(localStorage.getItem('eb-stats')||'{}');
  const done=Object.values(s).reduce((a,b)=>a+b.c+b.w,0);
  $('home-stats').textContent=done?('übungseinträge: '+done):'';
}
function recordStats(ids,cor){
  if(!useStats)return;
  const s=JSON.parse(localStorage.getItem('eb-stats')||'{}');
  for(const id of ids){s[id]=s[id]||{c:0,w:0};s[id][cor?'c':'w']++;}
  localStorage.setItem('eb-stats',JSON.stringify(s));
}

function startQuiz(){
  qi=0;correct=0;wrongIds=[];examMode=false;secsLeft=0;
  show('scr-quiz');nextQ();
}
function nextQ(){
  if(qi>=quiz.length){finish();return;}
  const q=quiz[qi];
  $('q-num').textContent=(qi+1)+'/'+quiz.length;
  $('q-topic').textContent=TOPIC_NAMES[q.t]||q.t;
  $('q-timer').textContent=secsLeft?fmtT(secsLeft):'';
  $('q-text').textContent=q.q;
  $('q-expl').hidden=true;$('q-next').hidden=true;
  $('q-opts').innerHTML='';
  const order=shuffle(q.o.map((o,i)=>({o,i})).map(x=>x.i));
  order.forEach(i=>{
    const b=document.createElement('button');b.className='opt';b.textContent=q.o[i];
    b.onclick=()=>answer(b,i,q);$('q-opts').appendChild(b);
  });
}
function answer(btn,i,q){
  if(btn.disabled)return;
  document.querySelectorAll('.opt').forEach(b=>b.disabled=true);
  const ok=i===q.a;
  if(useStats){const s=JSON.parse(localStorage.getItem('eb-stats')||'{}');const key=quiz.indexOf(q);s[key]=s[key]||{c:0,w:0};s[key][ok?'c':'w']++;localStorage.setItem('eb-stats',JSON.stringify(s));}
  if(ok){correct++;btn.classList.add('correct');}
  else{wrongIds.push(qi);btn.classList.add('wrong');
    [...$('q-opts').children][q.a].classList.add('correct');}
  $('q-expl').textContent=q.e;$('q-expl').hidden=false;
  $('q-next').hidden=false;$('q-next').textContent=qi+1<quiz.length?t('next'):t('result');
}
$('q-next').onclick=()=>{qi++;nextQ();};
$('q-quit').onclick=()=>{stopTimer();show('scr-start');homeStats();};

function fmtT(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function startTimer(){
  stopTimer();secsLeft=3600;
  timer=setInterval(()=>{secsLeft--;$('q-timer').textContent=fmtT(secsLeft);
    if(secsLeft<=0){stopTimer();finish();}},1000);
}
function stopTimer(){if(timer){clearInterval(timer);timer=null;}}

function finish(){
  stopTimer();
  const pct=Math.round(correct/quiz.length*100);
  show('scr-result');
  $('r-score').textContent=pct+'%';
  const passed=pct>=60;
  $('r-score').style.color=passed?'var(--ok)':'var(--acc)';
  $('r-detail').innerHTML=(examMode?t('examNote')+'<br>':'')+correct+' '+t('correct')+' · '+(quiz.length-correct)+' '+t('wrong')+' · '+(passed?t('pass'):t('fail'));
  $('r-review').dataset.ids=wrongIds.join(',');
}
$('m-quick').onclick=()=>{quiz=shuffle(QB).slice(0,10);startQuiz();};
$('m-exam').onclick=()=>{quiz=shuffle(QB).slice(0,33);examMode=true;startQuiz();startTimer();};
$('m-round').onclick=()=>{show('scr-topics');renderTopics();};
$('back1').onclick=()=>{show('scr-start');};
$('r-retry').onclick=()=>{show('scr-start');};
$('r-home').onclick=()=>{show('scr-start');homeStats();};
$('r-review').onclick=()=>{
  const ids=($('r-review').dataset.ids||'').split(',').filter(Boolean).map(Number);
  if(!ids.length)return;
  quiz=ids.map(i=>quiz[i]).filter(Boolean);qi=0;correct=0;wrongIds=[];
  show('scr-quiz');nextQ();
};
$('r-print').onclick=()=>window.print();
applyLang();homeStats();
