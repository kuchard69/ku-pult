/* KU Пульт — календарь контент-плана как Google Календарь: месяц или неделя, «Сегодня», стрелки,
   ролики Склада по дням (перетаскиваются на другую дату), задачи со сроком точками. Цвет — статус, а не украшение */
(function(){
const NAV_AFTER='queue';
let base=new Date(),mode='month',dragKey=null;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date());
const MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const WD=['пн','вт','ср','чт','пт','сб','вс'];

// раздел и пункт меню
function setup(){if(document.getElementById('v-calendar'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-calendar';sec.hidden=true;sec.innerHTML='<div id="calwrap"></div>';
  document.getElementById('v-queue').insertAdjacentElement('afterend',sec);
  const after=document.querySelector(`#nav [data-v="${NAV_AFTER}"]`);const b=document.createElement('button');b.type='button';b.dataset.v='calendar';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg><span>Календарь</span>';
  after?after.insertAdjacentElement('beforebegin',b):document.getElementById('nav').append(b);
  b.onclick=()=>goView('calendar');
  if(typeof TT2!=='undefined')TT2.calendar='Календарь'}

function reels(){return ((typeof LIVE!=='undefined'&&LIVE)||[]).filter(r=>r.status!=='skip')}
function dayOf(r){return r.status==='posted'&&r.postedAt?r.postedAt.slice(0,10):r.date||''}
function cls(r){if(r.status==='posted')return'ok';if(r.date&&r.date<today())return'late';return'plan'}

function range(){const d=new Date(base);if(mode==='week'){const wd=(d.getDay()+6)%7;d.setDate(d.getDate()-wd);return [...Array(7)].map((_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return x})}
  const first=new Date(d.getFullYear(),d.getMonth(),1);const wd=(first.getDay()+6)%7;first.setDate(first.getDate()-wd);
  return [...Array(42)].map((_,i)=>{const x=new Date(first);x.setDate(first.getDate()+i);return x})}

function render(){const el=document.getElementById('calwrap');if(!el)return;const rs=reels(),by={};rs.forEach(r=>{const k=dayOf(r);if(k)(by[k]=by[k]||[]).push(r)});
  const tk=(typeof TASKS!=='undefined'?TASKS:[]).filter(t=>t.client===CUR&&!t.done&&t.due),tby={};tk.forEach(t=>(tby[t.due]=tby[t.due]||[]).push(t));
  const days=range(),m=base.getMonth();const nodate=rs.filter(r=>r.status==='plan'&&!r.date);
  const late=rs.filter(r=>cls(r)==='late').length;
  const title=mode==='week'?`${days[0].getDate()} ${MON[days[0].getMonth()].slice(0,3)} — ${days[6].getDate()} ${MON[days[6].getMonth()].slice(0,3)} ${days[6].getFullYear()}`:`${MON[m]} ${base.getFullYear()}`;
  el.innerHTML=`<div class="panel glass calbar"><div class="calnav"><button class="btn ghost" type="button" data-c="today">Сегодня</button><button class="cbtn" type="button" data-c="prev" aria-label="Назад">‹</button><button class="cbtn" type="button" data-c="next" aria-label="Вперёд">›</button><b>${title}</b></div>
     <div class="seg2"><button type="button" data-m="week" class="${mode==='week'?'on':''}">Неделя</button><button type="button" data-m="month" class="${mode==='month'?'on':''}">Месяц</button></div></div>
   <p class="m callegend"><i class="ok"></i>вышел <i class="plan"></i>в плане <i class="late"></i>просрочен: дата прошла, а ролик не вышел${late?` — таких ${late}`:''} <i class="task"></i>задача со сроком · ролик можно перетащить на другой день</p>
   <div class="calgrid ${mode}">${WD.map(w=>`<div class="calwd">${w}</div>`).join('')}${days.map(d=>{const k=iso(d),list=(by[k]||[]).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),tl=tby[k]||[];
     return `<div class="calday${d.getMonth()!==m&&mode==='month'?' out':''}${k===today()?' now':''}" data-day="${k}"><div class="cald">${d.getDate()}</div>
      ${list.slice(0,mode==='week'?20:4).map(r=>`<div class="calev ${cls(r)}" draggable="${r.status!=='posted'}" data-rk="${esc(r.key)}" title="${esc((r.id||'')+' · '+(r.name||r.about||''))}"><span>${esc(r.time||'')}</span>${esc(r.id||'')} ${esc(r.name||r.about||'')}</div>`).join('')}
      ${list.length>(mode==='week'?20:4)?`<div class="calmore">ещё ${list.length-4}</div>`:''}
      ${tl.map(t=>`<div class="caltask" data-tid="${esc(t.id)}">${esc(t.title)}</div>`).join('')}</div>`}).join('')}</div>
   ${nodate.length?`<div class="panel glass"><h3>Без даты: ${nodate.length}</h3><p class="m">Ролики в плане, которым не назначен день. Перетащи на нужную дату в календаре</p><div class="calnod">${nodate.map(r=>`<div class="calev plan" draggable="true" data-rk="${esc(r.key)}">${esc(r.id||'')} ${esc(r.name||r.about||'')}</div>`).join('')}</div></div>`:''}`;
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c;if(c==='today')base=new Date();else{const s=c==='next'?1:-1;if(mode==='week')base.setDate(base.getDate()+7*s);else base=new Date(base.getFullYear(),base.getMonth()+s,1)}render()});
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;render()});
  el.querySelectorAll('[data-rk]').forEach(e=>{e.onclick=()=>typeof openLive==='function'&&openLive(e.dataset.rk);e.ondragstart=ev=>{dragKey=e.dataset.rk;ev.dataTransfer.setData('text/plain',dragKey)}});
  el.querySelectorAll('[data-tid]').forEach(e=>e.onclick=()=>{goView('tasks');openTask(e.dataset.tid)});
  el.querySelectorAll('[data-day]').forEach(c=>{c.ondragover=e=>{e.preventDefault();c.classList.add('drop')};c.ondragleave=()=>c.classList.remove('drop');
    c.ondrop=async e=>{e.preventDefault();c.classList.remove('drop');const k=e.dataTransfer.getData('text/plain')||dragKey;const r=reels().find(x=>x.key===k);if(!r||r.status==='posted')return;
      const day=c.dataset.day;await FB.update('reels/'+k,{date:day,movedFrom:r.date||'',movedAt:new Date().toISOString()});cToast(`${r.id||'Ролик'} перенесён на ${day.slice(8)}.${day.slice(5,7)}`)}})}

setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='calendar')render()};
const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='calendar')render()};
const rq=window.renderQueue;if(rq)window.renderQueue=function(){rq();if(VIEW==='calendar')render()};
if(VIEW==='calendar')render();
})();
