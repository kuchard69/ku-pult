/* KU Пульт — экран «Сегодня»: то, что Роберт открывает каждое утро на iPhone.
   Что выложить сегодня, что просрочено, какие задачи сдаются, какие встречи впереди. По всем клиентам или по текущему.
   Отметка задачи «готово» и «Выложил» — прямо отсюда, с откликом */
(function(){
let ALL=true;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const dd=k=>k?(+k.slice(8))+'.'+k.slice(5,7):'';
const cname=id=>(typeof CL!=='undefined'&&CL[id]&&CL[id].name)||id||'';

function setup(){if(document.getElementById('v-today'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-today';sec.hidden=true;sec.innerHTML='<div id="tdwrap"></div>';
  const first=document.querySelector('.view');first.insertAdjacentElement('beforebegin',sec);
  const nav=document.getElementById('nav');if(nav&&!nav.querySelector('[data-v="today"]')){const b=document.createElement('button');b.type='button';b.dataset.v='today';
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg><span>Сегодня</span>';
    nav.prepend(b);b.onclick=()=>goView('today')}
  try{NAMES.today='Сегодня';SHORT.today='Сегодня';I.today='<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'}catch(_){}
  if(typeof TT2!=='undefined')TT2.today='Сегодня'}

function reelRow(r){const late=r.date<today();return `<button type="button" class="tdrow" data-rk="${esc(r.key)}"><span class="tdcv">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}</span>
  <span class="tdt"><b>${esc(r.time||'')} · ${esc(r.type||'')}${late?' · просрочен с '+esc(dd(r.date)):''}</b><span>${esc(r.id||'')} ${esc(r.name||r.about||'')}</span>${ALL?`<small>${esc(cname(r.client||'ko'))}</small>`:''}</span></button>`}
function taskRow(t){const late=t.due<today(),td=t.due===today();return `<div class="tdtask${late?' late':''}"><button type="button" class="tdchk" data-done="${esc(t.id)}" aria-label="Отметить готовой"></button>
  <button type="button" class="tdtt" data-tid="${esc(t.id)}"><span>${esc(t.title||'')}</span><small>${esc([t.who,late?'просрочена с '+dd(t.due):td?'сегодня':dd(t.due),ALL?cname(t.client):''].filter(Boolean).join(' · '))}</small></button></div>`}

function render(){const el=document.getElementById('tdwrap');if(!el)return;const T=today(),mine=x=>ALL||(x.client||'ko')===CUR;
  const reels=((typeof LIVE_ALL!=='undefined'&&LIVE_ALL)||[]).filter(r=>r.status==='plan'&&r.date&&mine(r));
  const now=reels.filter(r=>r.date===T).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),late=reels.filter(r=>r.date<T).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const tasks=((typeof TASKS!=='undefined'&&TASKS)||[]).filter(t=>!t.done&&t.due&&mine(t)&&t.due<=plus(3)).sort((a,b)=>a.due.localeCompare(b.due));
  const tl=tasks.filter(t=>t.due<T),tt=tasks.filter(t=>t.due===T),tn=tasks.filter(t=>t.due>T);
  const notes=((typeof NOTES!=='undefined'&&NOTES)||[]).filter(n=>n.date&&n.date>=T&&n.date<=plus(7)&&mine(n)).sort((a,b)=>a.date.localeCompare(b.date));
  const d=new Date(),wd=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'][d.getDay()];
  el.innerHTML=`<div data-pushslot></div><div class="tdhead"><div><h2>${d.getDate()} ${['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][d.getMonth()]}, ${wd}</h2><p class="m">${now.length?`выложить ${now.length}`:'сегодня выкладки нет'}${late.length?` · просрочено роликов ${late.length}`:''}${tl.length?` · просрочено задач ${tl.length}`:''}${tt.length?` · задач на сегодня ${tt.length}`:''}</p></div>
    <div class="seg2"><button type="button" data-all="1" class="${ALL?'on':''}">Все клиенты</button><button type="button" data-all="0" class="${ALL?'':'on'}">${esc(cname(CUR))}</button></div></div>
   <div class="panel glass"><h3>Выложить сегодня <span class="cn">${now.length}</span></h3>${now.map(reelRow).join('')||'<p class="m">Ничего не запланировано</p>'}</div>
   ${late.length?`<div class="panel glass tdbad"><h3>Просрочено <span class="cn">${late.length}</span></h3><p class="m">Дата прошла, а «Выложил» не нажато. Если ролик вышел — Instagram отметит его сам в течение часа</p>${late.map(reelRow).join('')}</div>`:''}
   <div class="panel glass"><h3>Задачи <span class="cn">${tasks.length}</span></h3>
    ${tl.length?`<h4 class="tdsub bad">Просрочены</h4>${tl.map(taskRow).join('')}`:''}
    ${tt.length?`<h4 class="tdsub">Сегодня</h4>${tt.map(taskRow).join('')}`:''}
    ${tn.length?`<h4 class="tdsub">Ближайшие 3 дня</h4>${tn.map(taskRow).join('')}`:''}
    ${tasks.length?'':'<p class="m">Задач со сроком на ближайшие дни нет</p>'}</div>
   <div class="panel glass"><h3>Встречи на неделе <span class="cn">${notes.length}</span></h3>${notes.map(n=>`<button type="button" class="tdtt" data-nid="${esc(n.id)}"><span>${esc(n.title||'Встреча')}</span><small>${esc([dd(n.date),n.time,ALL?cname(n.client):''].filter(Boolean).join(' · '))}</small></button>`).join('')||'<p class="m">Встреч с датой нет. Дату встречи можно поставить в её карточке</p>'}</div>`;
  if(window.__pushPaint)window.__pushPaint();
  el.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{ALL=b.dataset.all==='1';render()});
  el.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>{const r=(LIVE_ALL||[]).find(x=>x.key===b.dataset.rk);if(r&&(r.client||'ko')!==CUR&&typeof setProject==='function')setProject(r.client||'ko');openLive(b.dataset.rk)});
  el.querySelectorAll('[data-tid]').forEach(b=>b.onclick=()=>openTask(b.dataset.tid));
  el.querySelectorAll('[data-nid]').forEach(b=>b.onclick=()=>openNote(b.dataset.nid));
  el.querySelectorAll('[data-done]').forEach(b=>b.onclick=async()=>{b.classList.add('on');const row=b.closest('.tdtask');row.classList.add('doing');
    try{await FB.update('tasks/'+b.dataset.done,{done:true,doneAt:new Date().toISOString()});cToast('Задача отмечена готовой');setTimeout(()=>row.remove(),400)}catch(e){b.classList.remove('on');row.classList.remove('doing');cToast('Не сохранилось: '+(e.code||'ошибка'))}});
}
window.renderToday=render;
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='today')render()};
// при обновлении задач, роликов и встреч экран перерисовывается, если открыт
setInterval(()=>{if(typeof VIEW!=='undefined'&&VIEW==='today'&&!document.querySelector('#drawer:not([hidden])'))render()},20000);
// на iPhone пульт открывается на «Сегодня», если в адресе не указан другой раздел
if(innerWidth<900&&(!/[#&]v=/.test(location.hash)||/[#&]v=overview/.test(location.hash))&&!/[#&]o=/.test(location.hash))setTimeout(()=>goView('today'),300);
try{renderTabs()}catch(_){}
})();
