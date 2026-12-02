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
  const shootOf=r=>{const sh=(r.shoot||'').toLowerCase();const mm=sh.match(/(\d+)\s*(?:-й\s*)?день/);return mm?'день '+mm[1]:sh.slice(0,40)};
  const seqAll=rs.filter(r=>r.status==='plan'&&r.date).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));const near={};
  seqAll.forEach((r,i)=>{for(let j=Math.max(0,i-5);j<i;j++){const q=seqAll[j];if(shootOf(r)&&shootOf(r)===shootOf(q)){near[r.key]=`рядом с ${q.id}: один съёмочный день (${shootOf(r)}), между ними ${i-j-1}`;break}}});
  const nearN=Object.keys(near).length;
  const days=range(),m=base.getMonth();const nodate=rs.filter(r=>r.status==='plan'&&!r.date);
  const late=rs.filter(r=>cls(r)==='late').length;
  const title=mode==='week'?`${days[0].getDate()} ${MON[days[0].getMonth()].slice(0,3)} — ${days[6].getDate()} ${MON[days[6].getMonth()].slice(0,3)} ${days[6].getFullYear()}`:`${MON[m]} ${base.getFullYear()}`;
  el.innerHTML=`<div class="panel glass calbar"><div class="calnav"><button class="btn ghost" type="button" data-c="today">Сегодня</button><button class="cbtn" type="button" data-c="prev" aria-label="Назад">‹</button><button class="cbtn" type="button" data-c="next" aria-label="Вперёд">›</button><b>${title}</b></div>
     <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn ghost" type="button" data-arr title="Без Claude, по правилам: ролики одного съёмочного дня, одной рубрики и формата не ближе чем через 5; просроченные со сроком — в ближайший слот">Расставить по правилам</button><button class="btn ghost" type="button" data-plan>Порядок по стратегии</button><button class="btn ghost" type="button" data-cvb title="Основным роликам в плане без обложки, ближайшие первыми, по 12 за раз. Пробным обложка не нужна">Обложки основным</button><span class="m" id="arrst"></span><div class="seg2"><button type="button" data-m="week" class="${mode==='week'?'on':''}">Неделя</button><button type="button" data-m="month" class="${mode==='month'?'on':''}">Месяц</button></div></div></div>${proposalHTML()}
   <p class="m callegend"><i class="ok"></i>вышел <i class="plan"></i>в плане <i class="late"></i>просрочен: дата прошла, а ролик не вышел${late?` — таких ${late}`:''} <i class="task"></i>задача со сроком (красная — просрочена, перетаскивается на другой день) · <i class="warnk"></i>рядом ролик того же съёмочного дня (ближе 5)${nearN?` — таких ${nearN}`:''} · ролик можно перетащить</p>
   <div class="calgrid ${mode}">${WD.map(w=>`<div class="calwd">${w}</div>`).join('')}${days.map(d=>{const k=iso(d),list=(by[k]||[]).sort((a,b)=>(a.time||'').localeCompare(b.time||'')),tl=tby[k]||[];
     return `<div class="calday${d.getMonth()!==m&&mode==='month'?' out':''}${k===today()?' now':''}" data-day="${k}"><div class="cald">${d.getDate()}</div>
      ${list.slice(0,mode==='week'?20:4).map(r=>`<div class="calev ${cls(r)}${near[r.key]?' warn':''}" draggable="${r.status!=='posted'}" data-rk="${esc(r.key)}" title="${esc((r.id||'')+' · '+(r.name||r.about||'')+(r.deadline?'\nВыйти не позже: '+r.deadline:'')+(near[r.key]?'\n'+near[r.key]:'')+(r.planWhy?'\nПочему здесь: '+r.planWhy:''))}"><span>${esc(r.time||'')}</span>${r.deadline?'<em class="dl">до '+esc(r.deadline.slice(8))+'.'+esc(r.deadline.slice(5,7))+'</em>':''}${esc(r.id||'')} ${esc(r.name||r.about||'')}</div>`).join('')}
      ${list.length>(mode==='week'?20:4)?`<div class="calmore">ещё ${list.length-4}</div>`:''}
      ${tl.map(t=>`<div class="caltask${k<today()?' late':''}" draggable="true" data-tid="${esc(t.id)}" title="${esc((t.who?t.who+': ':'')+t.title+(k<today()?'\nПросрочена — перетащи на новый день':''))}">${t.who?'<b>'+esc(t.who)+'</b> ':''}${esc(t.title)}</div>`).join('')}</div>`}).join('')}</div>
   ${nodate.length?`<div class="panel glass"><h3>Без даты: ${nodate.length}</h3><p class="m">Ролики в плане, которым не назначен день. Перетащи на нужную дату в календаре</p><div class="calnod">${nodate.map(r=>`<div class="calev plan" draggable="true" data-rk="${esc(r.key)}">${esc(r.id||'')} ${esc(r.name||r.about||'')}</div>`).join('')}</div></div>`:''}`;
  el.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const c=b.dataset.c;if(c==='today')base=new Date();else{const s=c==='next'?1:-1;if(mode==='week')base.setDate(base.getDate()+7*s);else base=new Date(base.getFullYear(),base.getMonth()+s,1)}render()});
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;render()});
  const pb=el.querySelector('[data-plan]');if(pb)pb.onclick=askPlan;
  const cb=el.querySelector('[data-cvb]');if(cb)cb.onclick=async()=>{if(!isOwner()){cToast('Запускать может только Роберт');return}const jid='cvb_'+Date.now();cb.disabled=true;cb.textContent='Делаю обложки…';
    await FB.set('jobs/'+jid,{type:'coverBatch',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
    const t=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);const st=document.getElementById('arrst');if(!j)return;if(st)st.textContent=j.status==='done'?j.result:j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
      if(j.status==='done'||j.status==='error'){clearInterval(t);cb.disabled=false;cb.textContent='Обложки основным';cToast(j.status==='done'?j.result:'Не получилось')}},2000)};
  const ab=el.querySelector('[data-arr]');if(ab)ab.onclick=async()=>{if(!isOwner()){cToast('Запускать может только Роберт');return}const jid='arr_'+Date.now();ab.disabled=true;ab.textContent='Расставляю…';
    await FB.set('jobs/'+jid,{type:'arrange',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
    const t=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);const st=document.getElementById('arrst');if(!j)return;if(st)st.textContent=j.status==='done'?j.result:j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
      if(j.status==='done'||j.status==='error'){clearInterval(t);cToast(j.status==='done'?j.result:'Не получилось');render()}},1500)};bindProposal(el);
  el.querySelectorAll('[data-rk]').forEach(e=>{e.onclick=()=>typeof openLive==='function'&&openLive(e.dataset.rk);e.ondragstart=ev=>{dragKey=e.dataset.rk;ev.dataTransfer.setData('text/plain',dragKey)}});
  el.querySelectorAll('[data-tid]').forEach(e=>{e.onclick=()=>{goView('tasks');openTask(e.dataset.tid)};e.ondragstart=ev=>{dragKey='task:'+e.dataset.tid;ev.dataTransfer.setData('text/plain',dragKey)}});
  el.querySelectorAll('[data-day]').forEach(c=>{c.ondragover=e=>{e.preventDefault();c.classList.add('drop')};c.ondragleave=()=>c.classList.remove('drop');
    c.ondrop=async e=>{e.preventDefault();c.classList.remove('drop');const k=e.dataTransfer.getData('text/plain')||dragKey;
      if(k&&k.startsWith('task:')){const t=(typeof TASKS!=='undefined'?TASKS:[]).find(x=>x.id===k.slice(5));if(!t)return;await FB.update('tasks/'+t.id,{due:c.dataset.day});cToast('Срок задачи перенесён на '+c.dataset.day.slice(8)+'.'+c.dataset.day.slice(5,7));render();return}
      const r=reels().find(x=>x.key===k);if(!r||r.status==='posted')return;
      const day=c.dataset.day;await FB.update('reels/'+k,{date:day,movedFrom:r.date||'',movedAt:new Date().toISOString()});for(const t of (typeof TASKS!=='undefined'?TASKS:[]).filter(t=>t.reel===k&&!t.done&&t.due!==day))await FB.update('tasks/'+t.id,{due:day});cToast(`${r.id||'Ролик'} перенесён на ${day.slice(8)}.${day.slice(5,7)}`)}})}


// ---------- порядок по стратегии: Claude раскладывает ролики по тем же слотам и объясняет каждый ----------
let PLAN_JOB=null;
function planJob(){const J=(window.__JOBS||[]).filter(j=>j.type==='plan'&&j.client===CUR&&j.status==='done'&&!j.dismissed&&!j.planApplied).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));return J[0]||null}
function parsePlan(j){try{const m=String(j.result||'').match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}catch(_){return null}}
function proposalHTML(){const pend=(window.__JOBS||[]).find(j=>j.type==='plan'&&j.client===CUR&&(j.status==='queued'||j.status==='running'));
  if(pend)return `<div class="panel glass"><p class="m">Claude раскладывает ролики по стратегии — обычно 2–4 минуты, если Мак включён. Можно закрыть страницу, результат сохранится</p></div>`;
  const j=planJob();if(!j)return '';const p=parsePlan(j);if(!p||!p.order){return `<div class="panel glass"><p class="m">Claude вернул ответ, который не получилось разобрать. Запусти ещё раз</p><button class="btn ghost" type="button" data-pdis="${esc(j.id)}">Скрыть</button></div>`}
  const byId={};reels().forEach(r=>byId[r.id]=r);const rows=p.order.filter(o=>byId[o.id]);
  const changed=rows.filter(o=>{const r=byId[o.id];return (r.date+' '+(r.time||''))!==o.slot});
  return `<div class="panel glass planprop"><div class="ph"><h2>Предложение порядка</h2><span class="cn">${changed.length} переносов</span></div>
   <p>${esc(p.logic||'')}</p>
   <div class="ptab">${rows.map(o=>{const r=byId[o.id],was=r.date+' '+(r.time||''),mv=was!==o.slot;return `<div class="prow${mv?' mv':''}"><b>${esc(o.id)} · ${esc(r.name||r.about||'')}</b><span class="m">${mv?esc(was.slice(5))+' → ':''}<b>${esc(o.slot.slice(5))}</b></span><small>${esc(o.why||'')}</small></div>`}).join('')}</div>
   <div style="display:flex;gap:8px;margin-top:12px"><button class="btn" type="button" data-papply="${esc(j.id)}">Применить порядок</button><button class="btn ghost" type="button" data-pdis="${esc(j.id)}">Отклонить</button></div>
   <p class="m" style="margin-top:8px">Применить — даты роликов и сроки задач «Утвердить» поменяются, всё попадёт в «Историю действий», и там же это можно отменить</p></div>`}
function bindProposal(el){el.querySelectorAll('[data-pdis]').forEach(b=>b.onclick=async()=>{await FB.update('jobs/'+b.dataset.pdis,{dismissed:true});render()});
  el.querySelectorAll('[data-papply]').forEach(b=>b.onclick=async()=>{const j=(window.__JOBS||[]).find(x=>x.id===b.dataset.papply),p=j&&parsePlan(j);if(!p)return;b.disabled=true;
    const byId={};reels().forEach(r=>byId[r.id]=r);let n=0;
    for(const o of p.order){const r=byId[o.id];if(!r||r.status==='posted')continue;const [d,t]=o.slot.split(' ');
      if(r.date!==d||(r.time||'')!==(t||'')){await FB.update('reels/'+r.key,{date:d,time:t||r.time||'',movedFrom:(r.date||'')+' '+(r.time||''),movedAt:new Date().toISOString(),planWhy:o.why||''});n++
        for(const tk of (TASKS||[]).filter(x=>x.reel===r.key&&!x.done&&x.due!==d))await FB.update('tasks/'+tk.id,{due:d})}
      else if(o.why&&r.planWhy!==o.why)await FB.update('reels/'+r.key,{planWhy:o.why})}
    await FB.update('jobs/'+j.id,{planApplied:true});cToast(`Порядок применён: перенесено ${n}`);render()})}
async function askPlan(){const td=today();const pl=reels().filter(r=>r.status==='plan'&&r.date).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
  if(pl.length<3){cToast('В плане слишком мало роликов');return}
  const slots=pl.filter(r=>r.date>=td).map(r=>({slot:r.date+' '+(r.time||''),type:r.type||'Основной'}));
  // просроченные тоже раскладываем — на свободные будущие слоты такого же типа
  const list=pl.map(r=>({id:r.id,type:r.type||'Основной',rubric:r.rubric||'',format:r.format||'',name:r.name||'',core:(r.core||r.about||'').slice(0,300),late:r.date<td}));
  const P0=(typeof PROJ!=='undefined'&&PROJ[CUR])?PROJ[CUR].posts:[];const perf={};P0.filter(p=>p.xr).forEach(p=>{const k=p.topic||p.format||'';if(!k)return;(perf[k]=perf[k]||[]).push(p.xr)});
  const perfTxt=Object.entries(perf).map(([k,a])=>`${k}: ${a.length} роликов, медианный охват ×${a.sort((x,y)=>x-y)[a.length>>1].toFixed(2)} от нормы`).join('; ');
  const lateN=list.filter(x=>x.late).length;const freeSlots=slots.length;
  if(list.length>freeSlots){cToast(`Роликов ${list.length}, будущих слотов ${freeSlots}: лишние ${list.length-freeSlots} останутся с прежними датами`)}
  const prompt=`Ты контент-продюсер. Разложи ролики клиента по слотам контент-плана так, чтобы последовательность работала на стратегию из паспорта (цель, рубрики и их доли, аудитория), а зритель не получал подряд однотипное.
Правила: используй только эти слоты, каждый один раз; ролик ставь в слот того же типа (Основной или Пробный); просроченные ролики (late:true) тоже распредели; чередуй рубрики и форматы, держи доли рубрик из паспорта; сильные темы по статистике ставь на ключевые дни, слабые — не подряд; если ролики связаны по смыслу (серия, ответ на вопрос, продолжение темы) — ставь их по порядку с разумным интервалом. Ничего не выдумывай о роликах сверх данных.
Статистика блога по рубрикам и форматам: ${perfTxt||'нет данных'}.
Слоты (${slots.length}): ${JSON.stringify(slots)}
Ролики (${list.length}, просрочено ${lateN}): ${JSON.stringify(list)}
Ответ — только JSON: {"logic":"общая логика порядка в 3–5 фразах","order":[{"id":"Б-001","slot":"2026-12-03 12:41","why":"почему этот ролик в этом месте, одна фраза"}]}`;
  const jid=await askBrain({type:'plan',prompt},()=>render());if(jid){cToast('Claude раскладывает ролики по стратегии');setTimeout(render,500)}}

setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='calendar')render()};
const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='calendar')render()};
const rq=window.renderQueue;if(rq)window.renderQueue=function(){rq();if(VIEW==='calendar')render()};
if(VIEW==='calendar')render();
setInterval(()=>{if(VIEW==='calendar'&&window.__JOBS&&window.__JOBS.some(j=>j.type==='plan'&&j.client===CUR&&j.status!=='queued'&&j.status!=='running'&&!j._seen)){window.__JOBS.forEach(j=>j._seen=1);render()}},5000);
})();
