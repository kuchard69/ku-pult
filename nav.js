/* KU Пульт — навигация и сохранение:
   1) карточки (задача, сценарий, встреча) сохраняются сами через долю секунды после любой правки, кнопка «Сохранить» не нужна;
   2) после обновления страницы пульт открывается там же: тот же клиент, раздел и открытая карточка;
   3) кнопка «Назад» и системный жест «назад» ведут на прошлый шаг, а не в начало */
(function(){
const D=()=>document.getElementById('drawer');
const hm=()=>new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});

/* ---------- 1. автосохранение ---------- */
const ct0=window.cToast;window.cToast=function(m){if(window.__quiet&&/^Сохранено/.test(m))return;return ct0(m)};
function autoSave(d,btnSel,patch){const b=d.querySelector(btnSel);if(!b||!b.onclick)return;b.hidden=true;
  const st=document.createElement('p');st.className='m asave';st.textContent='Правки сохраняются сами';b.insertAdjacentElement('afterend',st);
  let tm=null;
  const run=()=>{tm=null;if(patch)try{patch()}catch(_){}window.__quiet=true;let p;try{p=Promise.resolve(b.onclick())}finally{window.__quiet=false}
    let acked=false;p.then(()=>{acked=true;st.textContent='Сохранено в '+hm()}).catch(e=>{st.textContent='Не сохранилось: '+(e.code||e.message)});
    setTimeout(()=>{if(!acked&&st.isConnected)st.textContent='Сохранено в браузере · уйдёт в базу, как только она ответит'},2500)};
  const sched=()=>{st.textContent='Сохраняю…';clearTimeout(tm);tm=setTimeout(run,700)};
  d.querySelectorAll('.ctl input:not([type=file]):not([type=submit]),.ctl textarea,.ctl select').forEach(el=>{el.addEventListener('input',sched);el.addEventListener('change',sched)});
  d._flush=()=>{if(tm){clearTimeout(tm);run()}}}
function flush(){const d=D();if(d&&d._flush){const f=d._flush;d._flush=null;f()}}

const ot=window.openTask;window.openTask=function(id){flush();ot(id);const d=D();
  autoSave(d,'#t_save',()=>{const t=TASKS.find(x=>x.id===id);if(!t)return;const g=x=>document.getElementById(x);
    Object.assign(t,{title:g('t_title').value.trim(),who:g('t_who').value,due:g('t_due').value,notes:g('t_notes').value})});
  // метки, ролик, чек-лист перерисовывают карточку — перед этим сохраняем набранный текст
  d.querySelectorAll('[data-lab],#t_reel,#t_cladd button,[data-ci],[data-cd]').forEach(el=>el.addEventListener('pointerdown',flush,true));
  mark('task:'+id)};
const os=window.openScript;window.openScript=function(id){flush();os(id);const d=D();
  autoSave(d,'#s_save',()=>{const s=SCRIPTS.find(x=>x.id===id);if(!s)return;const g=x=>document.getElementById(x);
    Object.assign(s,{title:g('s_t').value.trim(),format:g('s_f').value.trim(),status:g('s_st').value,hook:g('s_h').value.trim(),text:g('s_x').value})});
  mark('script:'+id)};
const on=window.openNote;window.openNote=function(id){flush();on(id);const d=D();
  autoSave(d,'#n_save',()=>{const n=NOTES.find(x=>x.id===id),e=document.getElementById('n_sum');if(n&&e)n.summary=e.value});
  mark('note:'+id)};
for(const [fn,k] of [['openLive','reel'],['openFmtCard','fmt'],['openRubric','rub']]){const f=window[fn];if(typeof f!=='function')continue;
  window[fn]=function(a,b){flush();const r=f.apply(this,arguments);if(!b)mark(k+':'+a);return r}}
const cc=window.closeCard;window.closeCard=function(){flush();cc();const d=D();if(d)d.dataset.open='';later()};
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});

/* ---------- 2–3. где я сейчас, история шагов ---------- */
const OPEN={task:id=>openTask(id),script:id=>openScript(id),note:id=>openNote(id),reel:k=>openLive(k),fmt:id=>window.openFmtCard&&openFmtCard(id),rub:i=>window.openRubric&&openRubric(+i)};
function mark(o){const d=D();if(d){d.dataset.open=o;d._node=d.firstElementChild}later()}
function openNow(){const d=D();if(!d||d.hidden)return'';if(d.dataset.open&&d._node===d.firstElementChild)return d.dataset.open;return d.dataset.fmt?'fmt:'+d.dataset.fmt:''}
const cur=()=>({p:CUR,v:VIEW,o:openNow()});
const same=(a,b)=>a&&b&&a.p===b.p&&a.v===b.v&&a.o===b.o;
const hash=s=>'#'+new URLSearchParams(Object.entries(s).filter(([,v])=>v)).toString();
let applying=false,depth=0,tmr=null;
function later(){if(applying)return;clearTimeout(tmr);tmr=setTimeout(record,60)}
function record(){if(applying)return;const s=cur(),h=history.state;
  try{localStorage.setItem('kp-last',JSON.stringify(s))}catch(_){}
  if(same(s,h))return;
  // закрыли карточку — это не новый шаг, просто текущий шаг без карточки
  if(h&&h.p===s.p&&h.v===s.v&&h.o&&!s.o){history.replaceState({...s,n:h.n},'',hash(s));return}
  depth=(h&&h.n||0)+1;history.pushState({...s,n:depth},'',hash(s));backBtn()}
document.addEventListener('click',later);document.addEventListener('change',later);
const gv=window.goView;window.goView=function(v){gv(v);later()};
const sp=window.setProject;window.setProject=function(id){sp(id);later()};

function apply(s,tries){applying=true;try{
    if(s.p&&s.p!==CUR&&(CL[s.p]||PROJ[s.p]))setProject(s.p);
    if(s.v&&s.v!==VIEW&&document.getElementById('v-'+s.v)){const b=document.querySelector(`#nav [data-v="${s.v}"]`);if(b&&!b.hidden)b.click();else goView(s.v)}
    const d=D();if(s.o){const [k,...r]=s.o.split(':');const id=r.join(':');if(OPEN[k]&&openNow()!==s.o)OPEN[k](id)}else if(d&&!d.hidden)closeCard();
  }catch(e){console.warn('nav',e)}finally{applying=false}
  // данные приходят из базы не сразу — карточку пробуем открыть повторно до 10 секунд
  const d=D();if(s.o&&openNow()!==s.o&&(tries||0)<30)setTimeout(()=>apply(s,(tries||0)+1),350);
  scrollTo(0,0);backBtn()}
addEventListener('popstate',e=>{const s=e.state;if(!s)return;depth=s.n||0;
  if(same(s,cur())&&depth>0){history.back();return}apply(s)});

// кнопка «Назад» в шапке — для приложения на телефоне, где нет кнопки браузера
function backBtn(){let b=document.getElementById('kpBack');const top=document.querySelector('main .top > div');if(!top)return;
  if(!b){b=document.createElement('button');b.id='kpBack';b.type='button';b.className='kpback';b.title='Назад: на прошлый шаг';b.setAttribute('aria-label','Назад');
    b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg><span>Назад</span>';
    b.onclick=()=>{flush();history.back()};top.prepend(b)}
  b.disabled=!(history.state&&history.state.n>0)}

// старт: из адреса страницы, а если его нет — из прошлого визита
let s0=null;try{const q=new URLSearchParams(location.hash.slice(1));if(q.get('v'))s0={p:q.get('p')||'',v:q.get('v'),o:q.get('o')||''}}catch(_){}
if(!s0)try{s0=JSON.parse(localStorage.getItem('kp-last')||'null')}catch(_){}
history.replaceState({...cur(),n:0},'',hash(cur()));
if(s0){const go=(t)=>{if(s0.p&&!CL[s0.p]&&!PROJ[s0.p]&&t<30)return setTimeout(()=>go(t+1),300);apply(s0);history.replaceState({...cur(),o:s0.o,n:0},'',hash({...cur(),o:s0.o}))};go(0)}
backBtn();
})();
