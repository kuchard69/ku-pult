/* KU Пульт — привычные приёмы из приложений, которыми все пользуются (закон Якоба, NN/g: люди ждут, что новое работает как знакомое):
   · меню разделов группами со счётчиками, как папки в Почте и Telegram;
   · «хлебные крошки» Клиент › Раздел, как в Google Диске;
   · поиск по всему пульту на ⌘K или «/», как Spotlight, Slack и Telegram;
   · «+ Добавить карточку» внизу каждой колонки сценариев, как в Trello;
   · шапка таблицы Кабины не уезжает при прокрутке, как закреплённая строка в Excel */
(function(){
const $=s=>document.querySelector(s);
const today=()=>new Date().toISOString().slice(0,10);
const NAMES={youtube:'YouTube',leads:'Лиды и продажи',overview:'Обзор',passport:'Паспорт проекта',library:'Библиотека мозга',tasks:'Задачи',notes:'Встречи и заметки',scripts:'Сценарии',cockpit:'Статистика',formats:'Форматы',queue:'Склад и выкладка',calendar:'Календарь',pipe:'Конвейер роликов',gloss:'Словарь',settings:'Настройки',reflib:'Библиотека референсов',fixes:'Правки монтажёру',method:'Методология',refs:'Конкуренты и референсы',today:'Сегодня',carousels:'Карусели',reports:'Отчёты',unpack:'Распаковка и биография'};

/* ---------- 1. меню группами со счётчиками ---------- */
const GROUPS=[['Работа',['overview','tasks','notes','scripts']],['Контент',['calendar','queue','pipe','cockpit','youtube','formats']],['Проект',['passport','gloss']],['Мой бизнес',['leads']],['Общее для всех клиентов',['library']],['',['settings']]];
function groupNav(){const nav=$('#nav');if(!nav||nav.dataset.grouped)return;nav.dataset.grouped=1;
  GROUPS.forEach(([t,ks])=>{if(t){const h=document.createElement('div');h.className='navgrp';h.textContent=t;nav.append(h)}else{const h=document.createElement('div');h.className='navgrp sep';nav.append(h)}
    ks.forEach(k=>{const b=nav.querySelector(`[data-v="${k}"]`);if(b)nav.append(b)})});
  // всё, что не вошло в группы, — в конец
  [...nav.querySelectorAll('[data-v]')].forEach(b=>{if(!GROUPS.some(g=>g[1].includes(b.dataset.v)))nav.append(b)})}
function badges(){const nav=$('#nav');if(!nav)return;const set=(k,n,bad,title)=>{const b=nav.querySelector(`[data-v="${k}"]`);if(!b)return;let i=b.querySelector('.nbd');
    if(!n){if(i)i.remove();return}if(!i){i=document.createElement('span');i.className='nbd';b.append(i)}i.textContent=n;i.classList.toggle('bad',!!bad);i.title=title};
  const tk=(typeof TASKS!=='undefined'?TASKS:[]).filter(t=>t.client===CUR&&!t.done);const late=tk.filter(t=>t.due&&t.due<today()).length;
  set('tasks',late||tk.length,late,late?`Просрочено задач: ${late}`:`Открытых задач: ${tk.length}`);
  const sc=(typeof SCRIPTS!=='undefined'?SCRIPTS:[]).filter(s=>s.client===CUR&&['idea','ready'].includes(s.status||'idea')).length;
  set('scripts',sc,false,`Идей и готовых к съёмке сценариев: ${sc}`);
  const lv=(typeof LIVE!=='undefined'&&LIVE)||[];const over=lv.filter(r=>r.status==='plan'&&r.date&&r.date<today()).length;
  set('queue',over,true,`Просрочено в плане: ${over} — ролик должен был выйти, а отметки «выложен» нет`)}

/* ---------- 2. хлебные крошки ---------- */
function crumbs(){const top=$('main .top > div');if(!top)return;let c=top.querySelector('.crumbs');
  if(!c){c=document.createElement('nav');c.className='crumbs';c.setAttribute('aria-label','Где я');const h1=top.querySelector('h1');top.insertBefore(c,h1)}
  const cl=(typeof CL!=='undefined'&&CL[CUR])||{};const name=VIEW==='leads'?'Мой бизнес':['library','reflib','method'].includes(VIEW)?'Общее для всех клиентов':(cl.name||(typeof PROJ!=='undefined'&&PROJ[CUR]?PROJ[CUR].name:CUR));
  c.innerHTML=`<a href="#" data-cr="client">${esc(name)}</a><span aria-hidden="true">›</span><span>${esc(NAMES[VIEW]||'')}</span>`;
  c.querySelector('[data-cr]').onclick=e=>{e.preventDefault();goView('overview')}}

/* ---------- 3. поиск по всему пульту ---------- */
let pal=null,items=[],sel=0;
function index(){const out=[];const cls=typeof CL!=='undefined'?CL:{};
  Object.entries(cls).forEach(([id,c])=>out.push({k:'Клиент',t:c.name,s:c.handle||'',go:()=>setProject(id)}));
  Object.entries(NAMES).forEach(([v,t])=>out.push({k:'Раздел',t,s:(cls[CUR]||{}).name||'',go:()=>goView(v)}));
  const cn=id=>(cls[id]||{}).name||id;
  // поиск идёт только по открытому клиенту: чужие задачи, встречи и ролики в выдачу не попадают
  const my=x=>(x.client||'ko')===CUR;
  (typeof TASKS!=='undefined'?TASKS:[]).filter(my).forEach(t=>out.push({k:t.done?'Задача · сделана':'Задача',t:t.title,s:cn(t.client)+(t.due?' · '+t.due:''),body:t.notes||'',go:()=>{setProject(t.client);goView('tasks');openTask(t.id)}}));
  (typeof NOTES!=='undefined'?NOTES:[]).filter(my).forEach(n=>out.push({k:n.kind||'Заметка',t:n.title||'Без названия',s:cn(n.client)+(n.date?' · '+n.date:''),body:(n.summary||'').slice(0,4000),go:()=>{setProject(n.client);goView('notes');openNote(n.id)}}));
  (typeof SCRIPTS!=='undefined'?SCRIPTS:[]).filter(my).forEach(s=>out.push({k:'Сценарий',t:s.title||'Без названия',s:cn(s.client)+(s.format?' · '+s.format:''),body:(s.text||'').slice(0,4000),go:()=>{setProject(s.client);goView('scripts');openScript(s.id)}}));
  ((typeof LIVE_ALL!=='undefined'&&LIVE_ALL)||[]).filter(my).forEach(r=>out.push({k:'Ролик '+(r.id||''),t:r.name||r.about||'',s:cn(r.client||'ko')+(r.status==='posted'?' · выложен':r.date?' · в плане '+r.date:''),body:(r.cap||'')+' '+(r.transcript||'').slice(0,2000),go:()=>{setProject(r.client||'ko');if(typeof openLive==='function')openLive(r.key)}}));
  return out}
const norm=s=>String(s||'').toLowerCase().replace(/ё/g,'е');
function search(q){const w=norm(q).split(/\s+/).filter(Boolean);if(!w.length)return index().filter(x=>x.k==='Раздел'||x.k==='Клиент').slice(0,20);
  return index().map(x=>{const head=norm(x.t+' '+x.s+' '+x.k),body=norm(x.body);let sc=0;for(const t of w){if(head.includes(t))sc+=3;else if(body.includes(t))sc+=1;else return null}return{...x,sc}}).filter(Boolean).sort((a,b)=>b.sc-a.sc).slice(0,30)}
function render(){const list=pal.querySelector('.pl');list.innerHTML=items.map((x,i)=>`<button type="button" class="pi${i===sel?' on':''}" data-i="${i}"><small>${esc(x.k)}</small><b>${esc(x.t)}</b><span>${esc(x.s)}</span></button>`).join('')||'<p class="m" style="padding:14px">Ничего не нашлось. Ищу по задачам, встречам, сценариям, роликам, клиентам и разделам</p>';
  const on=list.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
function openPal(){if(!pal){pal=document.createElement('div');pal.className='pal';pal.innerHTML=`<div class="pbox glass" role="dialog" aria-label="Поиск по пульту"><input class="pq" placeholder="Найти задачу, встречу, сценарий, ролик или раздел" autocomplete="off"><div class="pl"></div><p class="phint">↑↓ выбрать · Enter открыть · Esc закрыть</p></div>`;document.body.append(pal);
    const q=pal.querySelector('.pq');q.oninput=()=>{items=search(q.value);sel=0;render()};
    q.onkeydown=e=>{if(e.key==='ArrowDown'){sel=Math.min(items.length-1,sel+1);render();e.preventDefault()}else if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);render();e.preventDefault()}else if(e.key==='Enter'&&items[sel]){const it=items[sel];closePal();it.go()}else if(e.key==='Escape')closePal()};
    pal.onclick=e=>{const b=e.target.closest('[data-i]');if(b){const it=items[+b.dataset.i];closePal();it.go()}else if(e.target===pal)closePal()}}
  pal.hidden=false;const q=pal.querySelector('.pq');q.value='';items=search('');sel=0;render();setTimeout(()=>q.focus(),10)}
function closePal(){if(pal)pal.hidden=true}
window.openSearch=openPal;
document.addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||document.activeElement?.isContentEditable;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openPal()}else if(e.key==='/'&&!typing){e.preventDefault();openPal()}});
function searchBtn(){const side=$('.side');if(!side||side.querySelector('.sbtn'))return;const b=document.createElement('button');b.type='button';b.className='sbtn';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><span>Поиск</span><kbd>⌘K</kbd>';b.onclick=openPal;
  const brand=side.querySelector('.brand');brand?brand.insertAdjacentElement('afterend',b):side.prepend(b)}

/* ---------- 4. Trello: «+ Добавить карточку» в каждой колонке ---------- */
const SST2=['idea','ready','shot','edited','posted'];
function kanbanAdd(){document.querySelectorAll('#scwrap .sck .col').forEach((c,i)=>{if(c.querySelector('.kadd'))return;const st=c.dataset.st||SST2[i];
  const b=document.createElement('button');b.type='button';b.className='kadd';b.textContent='+ Добавить карточку';c.append(b);
  b.onclick=()=>{const f=document.createElement('form');f.className='kaddf';f.innerHTML='<textarea rows="2" placeholder="Название идеи или сценария"></textarea><div><button class="btn" type="submit">Добавить</button><button class="btn ghost" type="button">Отмена</button></div>';
    b.replaceWith(f);const ta=f.querySelector('textarea');ta.focus();
    const done=()=>{f.replaceWith(b)};f.querySelector('.ghost').onclick=done;
    ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();f.requestSubmit()}else if(e.key==='Escape')done()};
    f.onsubmit=async e=>{e.preventDefault();const t=ta.value.trim();if(!t)return done();await FB.add('scripts',{client:CUR,title:t,status:st,text:'',createdAt:new Date().toISOString()});cToast('Карточка добавлена')}}})}

/* ---------- подключение ---------- */
function refresh(){groupNav();badges();crumbs();searchBtn();if(VIEW==='scripts')kanbanAdd()}
const rc=window.renderCRM;window.renderCRM=function(){rc();refresh()};
const gv=window.goView;window.goView=function(v){gv(v);refresh()};
const rs=window.renderScripts;window.renderScripts=function(){rs();kanbanAdd()};
document.getElementById('nav')?.addEventListener('click',()=>setTimeout(refresh,0));
refresh();setInterval(badges,30000);
})();
