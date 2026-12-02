/* KU Пульт — рабочее место продюсера.
   1) Повестка встречи с клиентом: любую задачу или сценарий можно пометить «Обсудить на встрече».
      Над списком встреч копится повестка по разделам: контент, стратегия, задачи, шоу и проекты, плюс просроченное и то, что ждёт ответа клиента.
      Идея — из книги Эндрю Гроува «Высокоэффективный менеджмент»: вопросы копятся и закрываются пачкой на регулярной встрече по заранее собранному списку.
   2) Раздел «Отчёты»: месячный отчёт кнопкой (цифры считает мост, выводы пишет Claude) и разовая простановка рубрик */
(function(){
const DISC='discuss';
const SECT=[['content','Контент'],['strategy','Стратегия'],['tasks','Задачи'],['show','Шоу и проекты']];
const has=x=>(x.labels||[]).includes(DISC);
const sectOf=x=>x.discussSect||(x._kind==='script'?'content':'tasks');
const who=()=>((CL[CUR]&&CL[CUR].name)||'клиентом').split(' ')[0];

function items(){const T=new Date().toISOString().slice(0,10);
  const t=(TASKS||[]).filter(x=>x.client===CUR&&!x.done).map(x=>({...x,_kind:'task'}));
  const s=(SCRIPTS||[]).filter(x=>x.client===CUR&&x.status!=='posted').map(x=>({...x,_kind:'script'}));
  const marked=[...t,...s].filter(has);
  const late=t.filter(x=>!has(x)&&x.due&&x.due<T);
  const client=t.filter(x=>!has(x)&&/^(Костя|Клиент)/i.test(x.who||''));
  return {marked,late,client}}

function agendaHTML(){const {marked,late,client}=items();const n=marked.length+late.length+client.length;
  const row=x=>`<div class="agrow"><button type="button" class="agt" data-${x._kind==='script'?'sid':'tid'}="${esc(x.id)}">${esc(x.title||'')}<small>${esc([x._kind==='script'?'сценарий':'задача',x.who,x.due].filter(Boolean).join(' · '))}</small></button>${has(x)?`<button type="button" class="agx" data-unmark="${esc(x._kind)}:${esc(x.id)}" title="Убрать из повестки">×</button>`:''}</div>`;
  return `<div class="panel glass" id="agenda"><div class="ph"><h2>Повестка встречи с ${esc(who())}</h2><span class="cn">${n}</span></div>
   <p class="m">Пометь задачу или сценарий «Обсудить на встрече» в их карточке — пункт появится здесь. Просроченное и то, что ждёт ответа ${esc(who())}, попадает само</p>
   ${SECT.map(([k,t])=>{const l=marked.filter(x=>sectOf(x)===k);return l.length?`<h4 class="agh">${t}</h4>${l.map(row).join('')}`:''}).join('')}
   ${late.length?`<h4 class="agh bad">Просрочено</h4>${late.map(row).join('')}`:''}
   ${client.length?`<h4 class="agh">Ждёт ответа ${esc(who())}</h4>${client.map(row).join('')}`:''}
   ${n?'<div class="agbtns"><button class="btn" type="button" id="agnew">Начать встречу по повестке</button><button class="btn ghost" type="button" id="agcopy">Скопировать повестку</button></div>':'<p class="m">Повестка пока пустая</p>'}</div>`}
function agendaText(){const {marked,late,client}=items();const L=[];SECT.forEach(([k,t])=>{const l=marked.filter(x=>sectOf(x)===k);if(l.length){L.push(t+':');l.forEach(x=>L.push('- '+x.title))}});
  if(late.length){L.push('Просрочено:');late.forEach(x=>L.push('- '+x.title+(x.due?' (срок '+x.due+')':'')))}
  if(client.length){L.push('Ждёт ответа:');client.forEach(x=>L.push('- '+x.title))}return L.join('\n')}
function bindAgenda(el){
  el.querySelectorAll('#agenda [data-tid]').forEach(b=>b.onclick=()=>openTask(b.dataset.tid));
  el.querySelectorAll('#agenda [data-sid]').forEach(b=>b.onclick=()=>openScript(b.dataset.sid));
  el.querySelectorAll('#agenda [data-unmark]').forEach(b=>b.onclick=async()=>{const [k,id]=b.dataset.unmark.split(':');const src=k==='script'?SCRIPTS:TASKS;const x=src.find(y=>y.id===id);if(!x)return;
    await FB.update((k==='script'?'scripts/':'tasks/')+id,{labels:(x.labels||[]).filter(l=>l!==DISC)});cToast('Убрано из повестки')});
  const cp=el.querySelector('#agcopy');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(agendaText());cToast('Повестка скопирована')}catch(_){cToast('Не скопировалось')}};
  const nw=el.querySelector('#agnew');if(nw)nw.onclick=async()=>{nw.disabled=true;nw.textContent='Создаю встречу…';
    const r=await FB.add('notes',{client:CUR,title:'Встреча с '+who()+' '+new Date().toLocaleDateString('ru-RU'),date:new Date().toISOString().slice(0,10),kind:'встреча',agenda:agendaText(),summary:'## Повестка\n\n'+agendaText(),text:'',createdAt:new Date().toISOString()});
    cToast('Встреча создана, повестка внутри');if(r&&r.id)setTimeout(()=>openNote(r.id),600)}}
const rn=window.renderNotes;window.renderNotes=function(){rn();const el=document.getElementById('ntwrap');if(!el||!isOwner())return;el.insertAdjacentHTML('afterbegin',agendaHTML());bindAgenda(el)};

// кнопка «Обсудить на встрече» в карточках задачи и сценария
function markBtn(kind,id){const d=document.getElementById('drawer');if(!d||d.querySelector('#agmark'))return;const src=kind==='script'?SCRIPTS:TASKS;const x=src.find(y=>y.id===id);if(!x)return;
  const on=has(x);const box=document.createElement('div');box.className='sec';box.id='agmark';
  box.innerHTML=`<div class="agmk"><button class="btn ${on?'':'ghost'}" type="button" data-mk>${on?'В повестке встречи':'Обсудить на встрече'}</button>
    <select data-sect ${on?'':'hidden'}>${SECT.map(([k,t])=>`<option value="${k}"${sectOf({...x,_kind:kind})===k?' selected':''}>${t}</option>`).join('')}</select></div>`;
  const head=d.querySelector('.dhead');head?head.insertAdjacentElement('afterend',box):d.prepend(box);
  const b=box.querySelector('[data-mk]'),sel=box.querySelector('[data-sect]');
  b.onclick=async()=>{const now=has(x);const labels=now?(x.labels||[]).filter(l=>l!==DISC):[...(x.labels||[]),DISC];b.disabled=true;
    await FB.update((kind==='script'?'scripts/':'tasks/')+id,{labels,discussSect:sel.value});x.labels=labels;b.disabled=false;
    b.textContent=now?'Обсудить на встрече':'В повестке встречи';b.classList.toggle('ghost',now);sel.hidden=now;cToast(now?'Убрано из повестки':'Добавлено в повестку встречи')};
  sel.onchange=async()=>{await FB.update((kind==='script'?'scripts/':'tasks/')+id,{discussSect:sel.value});cToast('Раздел повестки: '+sel.options[sel.selectedIndex].text)}}
const ot=window.openTask;window.openTask=function(id){ot(id);if(isOwner())markBtn('task',id)};
const os=window.openScript;window.openScript=function(id){os(id);if(isOwner())markBtn('script',id)};

/* ---------- Отчёты ---------- */
let REP=[];
function setup(){if(document.getElementById('v-reports'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-reports';sec.hidden=true;sec.innerHTML='<div id="rpwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&nav.querySelector('[data-v="passport"]');const b=document.createElement('button');b.type='button';b.dataset.v='reports';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V10M12 20V4M19 20v-7"/></svg><span>Отчёты</span>';
  after?after.insertAdjacentElement('beforebegin',b):nav&&nav.append(b);b.onclick=()=>goView('reports');
  try{NAMES.reports='Отчёты';I.reports='<path d="M5 20V10M12 20V4M19 20v-7"/>'}catch(_){}if(typeof TT2!=='undefined')TT2.reports='Отчёты'}
const pct=(a,b)=>b?Math.round(a*100/b)+'%':'—';
function repHTML(r){const n=r.nums||{},c=r.conclusions||{};
  return `<div class="panel glass"><div class="ph"><h2>Отчёт за ${esc(r.month)}</h2><span class="m">${esc((r.at||'').slice(0,10))}</span></div>
   <p>${esc(c.summary||'')}</p>
   <div class="kpis rpk"><div class="kpi"><div class="k">Вышло роликов</div><div class="v">${n.postedReels??'—'}</div><div class="s">основных ${n.main??0} · пробных ${n.trial??0} · норма: ${esc(n.strategyNorm||'')}</div></div>
    <div class="kpi"><div class="k">Просмотры за месяц</div><div class="v">${(n.views||0).toLocaleString('ru-RU')}</div><div class="s">медиана ролика ${n.medViews??'—'} при норме блога ${n.normViews??'—'}</div></div>
    <div class="kpi"><div class="k">Зашли</div><div class="v">${n.hits??0}</div><div class="s">просмотры ≥ 1,5 × норма блога (${n.normViews?Math.round(n.normViews*1.5):'—'})</div></div>
    ${n.followers!=null?`<div class="kpi"><div class="k">Подписчики</div><div class="v">${n.followers.toLocaleString('ru-RU')}</div><div class="s">${n.followersPrev!=null?'было '+n.followersPrev.toLocaleString('ru-RU')+', цель стратегии 50 000':'первый замер, сравнение будет в следующем месяце'}</div></div>`:''}</div>
   <h4>План и факт</h4><p>${esc(c.plan||'')}</p><h4>Рост</h4><p>${esc(c.growth||'')}</p>
   <h4>Рубрики против долей стратегии</h4><div class="histt"><table><tr><th>Рубрика</th><th>Доля по стратегии</th><th>Доля по факту</th><th>Роликов</th><th>Медиана просмотров</th></tr>${(n.rubrics||[]).map(x=>`<tr><td>${esc(x.rubric)}</td><td>${x.planShare||0}%</td><td>${x.factShare}%</td><td>${x.count}</td><td>${x.medViews??'—'}</td></tr>`).join('')}</table></div>
   <p class="m">Доля по факту = роликов рубрики ÷ всех роликов месяца × 100</p><p>${esc(c.rubrics||'')}</p>
   <h4>Форматы</h4><p>${esc(c.formats||'')}</p>
   <h4>Лучшие</h4>${(n.top||[]).map(x=>`<p class="m">${esc(x.date||'')} · ${x.views} просм. · ${esc(x.cap||'')}</p>`).join('')}
   ${(n.bottom||[]).length?`<h4>Слабые</h4>${n.bottom.map(x=>`<p class="m">${esc(x.date||'')} · ${x.views} просм. · ${esc(x.cap||'')}</p>`).join('')}`:''}
   <h4>Задачи</h4><p class="m">Закрыто за месяц: ${n.tasksDone??0} · просрочено сейчас: ${n.tasksLate??0}</p>
   <h4>Что меняем в следующем месяце</h4><ol>${(c.next||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
   ${(c.questions||[]).length?`<h4>Вопросы на встречу</h4><ul>${c.questions.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn ghost" type="button" data-toag="${esc(r.id)}">Добавить вопросы в повестку встречи</button>`:''}</div>`}
function render(){const el=document.getElementById('rpwrap');if(!el)return;const mine=REP.filter(r=>r.client===CUR).sort((a,b)=>b.month.localeCompare(a.month));
  const ym=new Date().toISOString().slice(0,7);
  el.innerHTML=`<div class="panel glass"><div class="ph"><h2>Отчёты по месяцам</h2></div>
   <p class="m">Отчёт отвечает на вопрос, движемся ли мы по стратегии и что меняем. Цифры считает мост на Маке, выводы пишет Claude. У каждой цифры — вывод и действие</p>
   <div class="agbtns"><button class="btn" type="button" data-rep="${ym}">Собрать отчёт за текущий месяц</button><button class="btn ghost" type="button" data-rub>Проставить рубрики роликам без рубрики</button><span class="m" id="rpst"></span></div></div>
   ${mine.map(repHTML).join('')||'<p class="m">Отчётов пока нет</p>'}`;
  const st=el.querySelector('#rpst');
  const go=async(type,extra,btn)=>{if(!isOwner()){cToast('Запускать может только Роберт');return}btn.disabled=true;const jid=type+'_'+Date.now().toString(36);
    await FB.set('jobs/'+jid,{type,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...extra});st.textContent='в очереди';
    const t=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);if(!j)return;st.textContent=j.status==='done'?j.result:j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
      if(j.status==='done'||j.status==='error'){clearInterval(t);btn.disabled=false;cToast(st.textContent)}},2000)};
  el.querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>go('monthReport',{month:b.dataset.rep},b));
  const rb=el.querySelector('[data-rub]');if(rb)rb.onclick=()=>go('fillRubrics',{},rb);
  el.querySelectorAll('[data-toag]').forEach(b=>b.onclick=async()=>{const r=REP.find(x=>x.id===b.dataset.toag);if(!r)return;b.disabled=true;
    for(const q of (r.conclusions||{}).questions||[])await FB.add('tasks',{client:CUR,title:q,who:'Роберт',due:'',done:false,checklist:[],labels:[DISC],discussSect:'strategy',notes:'Из отчёта за '+r.month,createdAt:new Date().toISOString()});
    cToast('Вопросы добавлены в повестку встречи');b.textContent='Добавлено'})}
let WATCHED=false;
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='reports'){if(!WATCHED){WATCHED=true;FB.scoped('reports',l=>{REP=l;if(VIEW==='reports')render()})}render()}};
})();
