/* KU Пульт — «Лиды и продажи»: личный предпринимательский кабинет Роберта. Видит только Роберт (правило базы: leads — только владелец).
   Собрано из проверенных CRM:
   — Pipedrive: воронка-канбан, полоса этапов в карточке с днями на каждом этапе, кнопки «Оплатил» / «Отказ», лента событий;
   — HubSpot: шапка с главным, слева ключевые поля, вкладка вложений (у нас — слоты документов: КП, презентация, смета, созвон, договор);
   — amoCRM / Sostav и Битрикс24: этап = решение клиента, а не действие исполнителя; у каждой открытой сделки — следующий шаг с датой;
     причина отказа — из короткого списка (6–8 пунктов), «Другое» не должно съедать половину отказов; раз в месяц смотреть причины и каналы.
   Списки каналов, услуг и причин отказа правятся прямо здесь (config/leads). */
(function(){
if(!window.FB||!FB.isOwner)return;
const STG=[['pool','Потенциальные','Контакт на будущее, сейчас не в работе'],['new','Заявка','Клиент написал или позвонил'],['call','Созвон назначен','Клиент согласился поговорить'],['brief','Бриф проведён','Задача, бюджет и сроки названы'],
  ['kp','КП показано','Клиент увидел предложение и цену'],['deal','Согласует','Договор, условия, предоплата'],['won','Оплатил','Деньги пришли'],['lost','Отказ','Закрыта с причиной']];
const OPEN=['new','call','brief','kp','deal'];
const DEF={channels:['Instagram @ku_chard','Instagram @dopmp4','Instagram (английский)','YouTube','Telegram @ku_chard','Telegram @bussineskrug','Сайт ku-team.com','Бот Leadteh','Сарафан / рекомендация','Через Антона','Повторный клиент','Другое'],
  services:['Контент-продюсирование','Распаковка','Стратегия','Продакшн / съёмка','Видеовизитка','Монтаж','Курс / обучение','Другое'],
  lost:['Дорого / нет бюджета','Выбрал другого исполнителя','Не наш запрос','Пропал, не отвечает','Отложил проект','Не дозвонились после заявки','Другое']};
const DOCS=[['kp','Коммерческое предложение'],['deck','Презентация'],['estimate','Смета'],['call','Созвон: запись или расшифровка'],['brief','Бриф / анкета'],['contract','Договор'],['invoice','Счёт и оплата'],['other','Другое']];
const CUR$={AED:'AED',RUB:'₽',USD:'$'};
// для сумм по воронке и статистики всё в дирхамах: доллар привязан к дирхаму официально, 1 USD = 3,6725 AED (Центробанк ОАЭ); рубли не пересчитываем — курс плавает
const toAED=l=>{const n=+l.sum||0;return l.cur==='USD'?Math.round(n*3.6725):l.cur==='RUB'?0:n};const paidAED=l=>{const n=+l.paid||+l.sum||0;return l.cur==='USD'?Math.round(n*3.6725):l.cur==='RUB'?0:n};
let HOLD=0,L=[],CFG=null,W=null,WC=null,TAB='board',Q='',FCH='',MONTH=new Date().toISOString().slice(0,7),OPENID=null;
const td=()=>new Date().toISOString().slice(0,10);
const days=(a,b)=>Math.max(0,Math.round((Date.parse(b||new Date().toISOString())-Date.parse(a))/864e5));
const money=(n,c)=>n==null||n===''?'':Number(n).toLocaleString('ru-RU')+' '+(CUR$[c||'AED']||c||'');
const cfg=k=>(CFG&&CFG[k]&&CFG[k].length?CFG[k]:DEF[k]);
const stg=k=>STG.find(s=>s[0]===k)||STG[0];
const stageAt=l=>{const h=(l.hist||[]).filter(x=>x.stage===l.stage).pop();return (h&&h.at)||l.createdAt};
const noStep=l=>OPEN.includes(l.stage)&&!(l.next&&l.next.date);
const late=l=>OPEN.includes(l.stage)&&l.next&&l.next.date&&l.next.date<td();
const inMonth=(iso,m)=>(iso||'').slice(0,7)===m;

function setup(){if(document.getElementById('v-leads'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-leads';sec.hidden=true;sec.innerHTML='<div id="ldwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),b=document.createElement('button');b.type='button';b.dataset.v='leads';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg><span>Лиды и продажи</span>';
  const grp=nav&&[...nav.querySelectorAll('.navgrp')].find(h=>h.textContent==='Мой бизнес'),st=nav&&nav.querySelector('[data-v="settings"]');grp?grp.insertAdjacentElement('afterend',b):st?st.insertAdjacentElement('beforebegin',b):nav&&nav.append(b);b.onclick=()=>goView('leads');
  if(typeof TT2!=='undefined')TT2.leads='Лиды и продажи';try{SHORT.leads='Лиды'}catch(_){}}
function watch(){if(!W)W=FB.watch('leads',l=>{L=l;render();if(OPENID&&!document.getElementById('drawer').hidden&&!editing())openLead(OPENID,true);badge()});
  if(!WC)WC=FB.watchDoc('config/leads',d=>{CFG=d||{};if(VIEW==='leads')render()})}
const editing=()=>{const a=document.activeElement;return a&&document.getElementById('drawer').contains(a)&&a.matches('input,textarea,select')};
function badge(){const nav=document.getElementById('nav'),b=nav&&nav.querySelector('[data-v="leads"]');if(!b)return;const n=L.filter(l=>noStep(l)||late(l)).length;let i=b.querySelector('.nbd');
  if(!n){if(i)i.remove();return}if(!i){i=document.createElement('span');i.className='nbd bad';b.append(i)}i.textContent=n;i.title='Лиды без следующего шага или с просроченным шагом: '+n}

/* ---------- экран ---------- */
function render(){const el=document.getElementById('ldwrap');if(!el||VIEW!=='leads')return;if(Date.now()<HOLD){clearTimeout(render._t);render._t=setTimeout(render,HOLD-Date.now()+10);return}
  const q=Q.toLowerCase();const list=L.filter(l=>(!FCH||l.channel===FCH)&&(!q||[l.name,l.company,l.reason,l.service,l.contact&&JSON.stringify(l.contact)].join(' ').toLowerCase().includes(q)));
  const openN=L.filter(l=>OPEN.includes(l.stage)).length,warn=L.filter(l=>noStep(l)||late(l)).length,pipe=L.filter(l=>OPEN.includes(l.stage)).reduce((s,l)=>s+toAED(l),0);
  el.innerHTML=`<div class="ldtop"><div class="seg2"><button type="button" data-tab="board" class="${TAB==='board'?'on':''}">Воронка</button><button type="button" data-tab="list" class="${TAB==='list'?'on':''}">Список</button><button type="button" data-tab="stats" class="${TAB==='stats'?'on':''}">Статистика</button></div>
    <button class="btn" type="button" id="ldnew">+ Новый лид</button></div>
   ${TAB==='stats'?'':`<div class="ldsum"><span><b>${openN}</b> в работе</span><span><b>${money(pipe,'AED')||0}</b> в воронке</span>${warn?`<span class="bad"><b>${warn}</b> без следующего шага или просрочено</span>`:''}</div>
   <div class="toolbar ldtool"><input id="ldq" placeholder="Поиск: имя, компания, запрос" value="${esc(Q)}"><select id="ldch"><option value="">Все каналы</option>${cfg('channels').map(c=>`<option ${FCH===c?'selected':''}>${esc(c)}</option>`).join('')}</select></div>`}
   <div id="ldbody"></div>`;
  const body=el.querySelector('#ldbody');
  if(TAB==='board')body.innerHTML=boardHTML(list);else if(TAB==='list')body.innerHTML=listHTML(list);else body.innerHTML=statsHTML();
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{TAB=b.dataset.tab;render()});
  el.querySelector('#ldnew').onclick=newLead;
  const qi=el.querySelector('#ldq');if(qi){let t=null;qi.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{Q=qi.value;const p=qi.selectionStart;render();const n=document.getElementById('ldq');n.focus();n.setSelectionRange(p,p)},250)}}
  const ch=el.querySelector('#ldch');if(ch)ch.onchange=()=>{FCH=ch.value;render()};
  el.querySelectorAll('[data-lead]').forEach(c=>c.onclick=e=>{if(e.target.closest('a'))return;openLead(c.dataset.lead)});
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const [y,m]=MONTH.split('-').map(Number);const d=new Date(y,m-1+(+b.dataset.m),1);MONTH=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render()});
  // перетаскивание карточки в другой этап — как в Trello (SortableJS): карточка наклоняется, место вставки подсвечено
  const ls=()=>window.Sortable?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js';sc.onload=ok;sc.onerror=no;document.head.append(sc)});
  ls().then(()=>el.querySelectorAll('.ldcol').forEach(col=>Sortable.create(col,{group:'leads',draggable:'.ldcard',animation:220,easing:'cubic-bezier(.2,.8,.2,1)',forceFallback:true,fallbackOnBody:true,fallbackTolerance:4,delay:150,delayOnTouchOnly:true,touchStartThreshold:4,
    ghostClass:'scghost',chosenClass:'scchosen',dragClass:'scdragging',fallbackClass:'scdragging',
    onEnd:e=>{const id=e.item.dataset.lead,to=e.to.dataset.st;const l=L.find(x=>x.id===id);if(!l||e.from===e.to||l.stage===to)return;
      if(to==='lost'){render();openLead(id);setTimeout(()=>document.getElementById('ldlost')?.click(),50);return}HOLD=Date.now()+260;moveStage(l,to)}}))).catch(()=>{})}

function cardHTML(l){const sd=days(stageAt(l));const n=l.next||{};
  const step=!OPEN.includes(l.stage)?'':noStep(l)?'<span class="ldwarn">нет следующего шага</span>':`<span class="${late(l)?'ldwarn':'ldstep'}">${esc(n.text||'шаг')} · ${new Date(n.date+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}</span>`;
  return `<div class="ldcard" data-lead="${esc(l.id)}"><b>${esc(l.name||'Без имени')}</b>${l.company?`<small>${esc(l.company)}</small>`:''}
    <div class="ldmeta">${l.service?`<span>${esc(l.service)}</span>`:''}${l.sum?`<span class="ldmoney">${money(l.sum,l.cur)}</span>`:''}</div>
    <div class="ldfoot">${l.channel?`<span class="rltag">${esc(l.channel)}</span>`:''}<span class="ldage" title="Дней на этом этапе">${sd} дн.</span></div>${step}</div>`}
function boardHTML(list){return `<div class="ldboard">${STG.map(([k,t,h])=>{const it=list.filter(l=>(l.stage||'new')===k).sort((a,b)=>(stageAt(b)||'').localeCompare(stageAt(a)||''));
    const sum=it.reduce((s,l)=>s+toAED(l),0);const shown=k==='won'||k==='lost'||k==='pool'?it.slice(0,8):it;
    return `<div class="ldcol" data-st="${k}"><div class="ldch"><b>${t}</b><span>${it.length}${sum?' · '+money(sum,'AED'):''}</span><small>${h}</small></div>${shown.map(cardHTML).join('')||'<p class="ldempty">пусто</p>'}${shown.length<it.length?`<p class="ldempty">и ещё ${it.length-shown.length} — во вкладке «Список»</p>`:''}</div>`}).join('')}</div>`}
function listHTML(list){const s=[...list].sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
  return `<div class="ldlist"><div class="ldrow ldhead"><span>Лид</span><span>Этап</span><span>Канал</span><span>Сумма</span><span>Следующий шаг</span><span>Пришёл</span></div>${s.map(l=>`<div class="ldrow" data-lead="${esc(l.id)}"><span><b>${esc(l.name||'Без имени')}</b><small>${esc(l.service||'')}</small></span><span><span class="ldst st-${l.stage||'new'}">${stg(l.stage)[1]}</span></span><span>${esc(l.channel||'—')}</span><span>${money(l.sum,l.cur)||'—'}</span><span>${noStep(l)?'<span class="ldwarn">нет</span>':l.next&&l.next.date?`<span class="${late(l)?'ldwarn':''}">${esc(l.next.text||'')} ${l.next.date}</span>`:'—'}</span><span>${(l.createdAt||'').slice(0,10)}</span></div>`).join('')||'<p class="m">Пока нет лидов. Нажми «+ Новый лид»</p>'}</div>`}

/* ---------- статистика месяца: всё с формулами, полосы вместо кругов (NN/g: длину глаз сравнивает точнее угла) ---------- */

/* Карта возражений: из разборов созвонов в карточках лидов (пункт «Сомнения и возражения» промпта созвона).
   Карта Роберта на 42 пункта осталась в ChatGPT — эта собирается заново, на реальных лидах. Формат Роберта: возражение → что за ним стоит → чем снимать */
function objHTML(){const items=[];L.forEach(l=>(l.calls||[]).forEach(c=>{const t=String(c.summary||'');const m=t.match(/(?:^|\n)\s*\**5[.)]\**[^\n]*\n?([\s\S]*?)(?=\n\s*\**6[.)]|$)/);if(!m)return;
    m[1].split(/\n+/).map(x=>x.replace(/^[\s\-–—•*]+/,'').replace(/^Сомнения и возражения[^:]*:\s*/i,'').trim()).filter(x=>x&&!/^не обсуждали\.?$/i.test(x)).forEach(x=>items.push({x,l}))}));
  return `<div class="panel glass" style="margin-top:14px"><h3>Возражения из созвонов <span class="cn">${items.length}</span></h3><p class="m">Собирается само из разборов созвонов в карточках лидов. Раз в месяц сводите в карту по формату Роберта: возражение → что за ним стоит → чем снимать (раздел «Методология» → «Продажи и работа с клиентом»)</p>
   ${items.map(o=>`<div class="ldobj"><span>${esc(o.x)}</span><button type="button" class="ldadd" data-lead="${esc(o.l.id)}">${esc(o.l.name||'лид')}</button></div>`).join('')||'<p class="m">Пока пусто: загрузи созвон в карточку лида — после разбора возражения появятся здесь</p>'}</div>`}
function statsHTML(){const m=MONTH,came=L.filter(l=>inMonth(l.createdAt,m)),won=L.filter(l=>l.stage==='won'&&inMonth(l.paidAt||stageAt(l),m)),lost=L.filter(l=>l.stage==='lost'&&inMonth(stageAt(l),m));
  const rev=won.reduce((s,l)=>s+paidAED(l),0),avg=won.length?Math.round(rev/won.length):0,cyc=won.length?Math.round(won.reduce((s,l)=>s+days(l.createdAt,l.paidAt||stageAt(l)),0)/won.length):0;
  const conv=came.length?Math.round(came.filter(l=>l.stage==='won').length/came.length*100):0;
  const mname=new Date(m+'-15').toLocaleDateString('ru-RU',{month:'long',year:'numeric'});
  const by={};cfg('channels').forEach(c=>by[c]={c,n:0,w:0,r:0});L.forEach(l=>{const c=l.channel||'Не указан';by[c]=by[c]||{c,n:0,w:0,r:0};if(inMonth(l.createdAt,m))by[c].n++;});
  won.forEach(l=>{const c=l.channel||'Не указан';by[c]=by[c]||{c,n:0,w:0,r:0};by[c].w++;by[c].r+=paidAED(l)});
  const rows=Object.values(by).filter(x=>x.n||x.w).sort((a,b)=>b.r-a.r||b.n-a.n),mx=Math.max(1,...rows.map(x=>x.n));
  const lr={};lost.forEach(l=>{const k=l.lostReason||'Не указана';lr[k]=(lr[k]||0)+1});const lrs=Object.entries(lr).sort((a,b)=>b[1]-a[1]),lmx=Math.max(1,...lrs.map(x=>x[1]));
  const kpi=(v,t,f)=>`<div class="ldkpi"><b>${v}</b><span>${t}</span><small>${f}</small></div>`;
  return `<div class="ldmonth"><button type="button" class="btn ghost" data-m="-1">‹</button><b>${mname}</b><button type="button" class="btn ghost" data-m="1">›</button></div>
   <div class="ldkpis">${kpi(came.length,'новых лидов','пришли в этом месяце')}${kpi(won.length,'оплатили','этап «Оплатил» с датой оплаты в этом месяце')}${kpi(conv+'%','конверсия в оплату','оплатившие из пришедших в этом месяце ÷ пришедшие в этом месяце × 100')}
     ${kpi(money(rev,'AED')||'0','выручка','сумма оплат за месяц')}${kpi(money(avg,'AED')||'—','средний чек','выручка ÷ число оплат')}${kpi(cyc?cyc+' дн.':'—','срок сделки','в среднем от заявки до оплаты')}</div>
   <div class="ldgrid2"><div class="panel glass"><h3>Каналы</h3><p class="m">Откуда пришли лиды и какой канал приносит деньги. Конверсия = оплаты из канала ÷ лиды из канала × 100</p>
     ${rows.map(x=>`<div class="ldbar"><span class="ldbl">${esc(x.c)}</span><span class="ldbt"><i style="width:${x.n/mx*100}%"></i></span><span class="ldbv">${x.n} лид.${x.w?` · ${x.w} опл. · ${x.n?Math.round(x.w/x.n*100):0}% · ${money(x.r,'AED')}`:''}</span></div>`).join('')||'<p class="m">В этом месяце лидов нет</p>'}</div>
    <div class="panel glass"><h3>Почему отказали</h3><p class="m">Смотреть раз в месяц: если «Другое» больше трети — список причин надо пересобрать</p>
     ${lrs.map(([k,n])=>`<div class="ldbar"><span class="ldbl">${esc(k)}</span><span class="ldbt"><i class="bad" style="width:${n/lmx*100}%"></i></span><span class="ldbv">${n}</span></div>`).join('')||'<p class="m">Отказов в этом месяце нет</p>'}</div></div>
   ${objHTML()}
   <details class="ldcfg"><summary class="btn ghost">Настроить списки: каналы, услуги, причины отказа</summary><div class="ldcfgb">
     ${[['channels','Каналы'],['services','Услуги'],['lost','Причины отказа']].map(([k,t])=>`<label>${t}, по одному в строке<textarea data-cfg="${k}" rows="8">${esc(cfg(k).join('\n'))}</textarea></label>`).join('')}</div></details>`}
document.addEventListener('input',e=>{const t=e.target.closest('[data-cfg]');if(!t)return;clearTimeout(t._t);t._t=setTimeout(()=>FB.set('config/leads',{...(CFG||{}),[t.dataset.cfg]:t.value.split('\n').map(x=>x.trim()).filter(Boolean)}).then(()=>cToast('Сохранено')),800)});

/* ---------- действия ---------- */
async function newLead(){const now=new Date().toISOString();const r=await FB.add('leads',{name:'',stage:'new',createdAt:now,hist:[{stage:'new',at:now}],docs:[],feed:[],cur:'AED',next:{text:'Ответить и договориться о созвоне',date:td()}});openLead(r.id);setTimeout(()=>document.querySelector('#drawer [data-f="name"]')?.focus(),80)}
async function moveStage(l,to,extra){const now=new Date().toISOString();const upd={stage:to,hist:[...(l.hist||[]),{stage:to,at:now}],...(extra||{})};
  if(to==='won'&&!l.paidAt)upd.paidAt=td();if(!OPEN.includes(to))upd.next=null;await FB.update('leads/'+l.id,upd);cToast('Этап: '+stg(to)[1])}


/* Матрица клиентской ясности Роберта: прогретость × осознанность по Юджину Шварцу («Breakthrough Advertising», 1966).
   Что спросить, что показать, какой материал отправить и чем закрыть этап. Источник — чат «Предпринимательский подход к контенту» (2025-03-20), выжимка «Бизнес production». */
const WARM=['Холодный','Тёплый','Горячий','Повторный'];
const WARMH={'Холодный':'Не знаком с тобой. PDF не слать — сначала разговор и интерес','Тёплый':'Видел твой контент или пришёл по рекомендации. Можно сразу звать на созвон','Горячий':'Пришёл с готовым запросом. Не тянуть: условия, диапазон «от», дата встречи','Повторный':'Уже работали. Предложить следующий шаг по итогам прошлого проекта'};
const AWARE=[
 ['1. Не видит проблемы','Спроси: «Как сейчас устроен ваш контент и что он даёт бизнесу?»','Покажи проблему на чужом примере, ничего не продавай','Полезный ролик или статья по его ситуации','В «Потенциальные», следующее касание через месяц'],
 ['2. Знает проблему','Спроси: «Что сейчас мешает? Что уже пробовали?»','Покажи, как такую задачу решают и почему не помогло прошлое','Кейс похожего клиента или лид-магнит','Позвать на созвон-диагностику'],
 ['3. Знает решения','Спроси: «Как видите работу: сами, фрилансер, команда?»','Метод и процесс, честная зона ответственности: что гарантируем и что нет','Презентация метода без цен — показывать вживую на встрече','Назначить встречу'],
 ['4. Знает тебя, сравнивает','Спроси: «Что для вас важно при выборе?»','2–3 релевантных кейса, команда, диапазон цены «от»','После брифа — персональное КП','Бриф → КП → второй созвон с вариантами'],
 ['5. Готов купить','Спроси: «Когда хотите стартовать?»','Условия, договор, график оплаты, дата первой съёмки','КП, смета, договор','Счёт и дата старта']];
/* ---------- карточка лида ---------- */
function openLead(id,keep){const l=L.find(x=>x.id===id);if(!l)return;OPENID=id;const d=document.getElementById('drawer');const scroll=keep?d.scrollTop:0;
  const PG=STG.filter(s=>s[0]!=='lost'&&s[0]!=='pool');const i=PG.findIndex(s=>s[0]===(l.stage||'new'));const c=l.contact||{},n=l.next||{};
  const dIn=k=>{const h=l.hist||[];const a=h.findIndex(x=>x.stage===k);if(a<0)return null;const nx=h.slice(a+1).find(x=>x.stage!==k);return days(h[a].at,nx?nx.at:(l.stage===k?null:h[a].at))};
  const F=(k,lab,type='text',ph='')=>`<label class="ldf"><span>${lab}</span><input data-f="${k}" type="${type}" value="${esc(k.split('.').reduce((o,x)=>(o||{})[x],l)??'')}" placeholder="${esc(ph)}"></label>`;
  const S=(k,lab,opts)=>`<label class="ldf"><span>${lab}</span><select data-f="${k}"><option value="">—</option>${opts.map(o=>`<option ${l[k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`;
  const feed=[...(l.feed||[]).map(x=>({...x,t:'note'})),...(l.hist||[]).map(x=>({at:x.at,text:'Этап: '+stg(x.stage)[1],t:'stage'}))].sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div style="min-width:0"><span class="ldst st-${l.stage||'new'}">${stg(l.stage)[1]}</span>
     <textarea class="ldname" data-f="name" rows="1" placeholder="Имя клиента">${esc(l.name||'')}</textarea><input class="ldco" data-f="company" value="${esc(l.company||'')}" placeholder="Компания или проект"></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="sec"><div class="ldprog">${PG.map((s,k)=>{const dd=dIn(s[0]);return `<button type="button" data-stg="${s[0]}" class="${l.stage==='lost'||l.stage==='pool'?'':k<i?'done':k===i?'cur':''}" title="${esc(s[2])}"><b>${s[1]}</b><small>${dd!=null?dd+' дн.':''}</small></button>`}).join('')}</div>
     <div class="ldact">${l.stage!=='won'?'<button class="btn" type="button" id="ldwon">Оплатил</button>':''}${l.stage!=='lost'?'<button class="btn ghost" type="button" id="ldlost">Отказ</button>':''}${!OPEN.includes(l.stage)?`<button class="btn ghost" type="button" data-stg="new">${l.stage==='pool'?'Взять в работу':'Вернуть в работу'}</button>`:''}${OPEN.includes(l.stage)?'<button class="btn ghost" type="button" data-stg="pool">В потенциальные</button>':''}</div>
     <div id="ldlostbox" hidden><div class="ldchips">${cfg('lost').map(r=>`<button type="button" class="chip" data-lr="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>
     ${l.stage==='lost'?`<p class="m">Причина отказа: <b>${esc(l.lostReason||'не указана')}</b></p>`:''}</div>
   ${OPEN.includes(l.stage)?(()=>{const a=AWARE.find(x=>x[0]===l.aware);return `<div class="sec ldclar"><h4>Ясность клиента</h4><p class="m">Матрица клиентской ясности Роберта: насколько клиент прогрет и что он понимает о своей задаче. От этого зависит, что показывать и что отправлять</p><div class="ldrow2">${S('warm','Прогретость',WARM)}${S('aware','Осознанность',AWARE.map(x=>x[0]))}</div>${l.warm?`<p class="ldhint">${esc(WARMH[l.warm]||'')}</p>`:''}${a?`<dl class="ldmx"><dt>Вопрос</dt><dd>${esc(a[1])}</dd><dt>Что показать</dt><dd>${esc(a[2])}</dd><dt>Что отправить</dt><dd>${esc(a[3])}</dd><dt>Чем закрыть этап</dt><dd>${esc(a[4])}</dd></dl>`:'<p class="ldhint">Если не понятно, на каком уровне клиент, попроси рассказать о проекте — по ответу станет ясно. Начинать с «откуда вы обо мне узнали?» не надо</p>'}${['new','call'].includes(l.stage)?'<p class="ldhint">После «да, интересно» — назвать сумму «от» и позвать на встречу. Длинную презентацию заранее не отправлять: показывать вживую</p>':''}</div>`})():''}
   ${OPEN.includes(l.stage)?`<div class="sec ldnext${noStep(l)||late(l)?' warn':''}"><h4>Следующий шаг</h4><p class="m">У каждой открытой сделки должен быть шаг с датой — иначе она зависнет</p><div class="ldrow2">${F('next.text','Что делаем','text','Созвониться, отправить КП…')}${F('next.date','Когда','date')}</div></div>`:''}
   <div class="sec"><h4>Откуда и зачем пришёл</h4><div class="ldrow2">${S('channel','Канал',cfg('channels'))}${F('src','Что именно привело','text','Ролик, пост, кто порекомендовал')}</div>
     <label class="ldf"><span>Запрос клиента своими словами</span><textarea data-f="reason" rows="3" placeholder="Что хочет, какую задачу решает">${esc(l.reason||'')}</textarea></label></div>
   <div class="sec"><h4>Сделка</h4><div class="ldrow2">${S('service','Услуга',cfg('services'))}${F('budget','Бюджет, который назвал клиент','text')}</div>
     <div class="ldrow3">${F('sum','Сумма сделки','number')}<label class="ldf"><span>Валюта</span><select data-f="cur">${Object.keys(CUR$).map(k=>`<option ${(l.cur||'AED')===k?'selected':''}>${k}</option>`).join('')}</select></label>${F('city','Город','text')}</div>
     ${l.stage==='won'?`<div class="ldrow2">${F('paid','Оплачено','number')}${F('paidAt','Дата оплаты','date')}</div>`:''}</div>
   <div class="sec"><h4>Документы</h4><p class="m">Ссылки на Google Диск, Docs, Slides, Zoom — всё по сделке в одном месте</p>
     <div class="lddocs">${DOCS.map(([k,t])=>{const items=(l.docs||[]).filter(x=>x.kind===k);return `<div class="lddoc${items.length?' has':''}"><div class="lddh"><b>${t}</b><button type="button" class="ldadd" data-add="${k}">+ ссылка</button></div>
       ${items.map(x=>`<div class="lditem"><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title||x.url)}</a><small>${(x.at||'').slice(0,10)}</small><button type="button" class="ldx" data-rm="${esc(x.id)}" title="Убрать">×</button></div>`).join('')}
       <form class="ldaddf" data-form="${k}" hidden><input name="url" placeholder="https://…" required><input name="title" placeholder="Название (необязательно)"><button class="btn" type="submit">Добавить</button></form></div>`}).join('')}</div></div>
   <div class="sec"><h4>Созвоны</h4><p class="m">Загрузи запись разговора (аудио или видео) или расшифровку — Мак расшифрует, а Claude выпишет итог: о чём договорились, бюджет, сроки, сомнения клиента и следующий шаг</p>
     <div class="ldcallin"><label class="btn ghost ldfile">Загрузить запись или файл<input type="file" id="ldcf" accept="audio/*,video/*,.txt,.md,.docx,.pdf,.m4a,.mp3,.wav,.mp4,.mov,.webm,.ogg,.opus"></label><button type="button" class="btn ghost" id="ldpaste">Вставить текст</button></div>
     <form id="ldct" class="ldnotef" hidden><textarea name="t" rows="5" placeholder="Вставь расшифровку созвона"></textarea><button class="btn" type="submit">Разобрать</button></form><p class="m" id="ldcst"></p>
     ${(l.calls||[]).slice().reverse().map((c,k)=>`<details class="ldcall"${k===0?' open':''}><summary><b>Созвон ${new Date(c.at).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</b>${c.name?`<small>${esc(c.name)}</small>`:''}</summary><div class="ldsum2">${esc(c.summary||'').replace(/\n/g,'<br>')}</div>${c.transcript?`<details class="ldtr"><summary>Расшифровка</summary><p>${esc(c.transcript).replace(/\n/g,'<br>')}</p></details>`:''}</details>`).join('')}</div>
   <div class="sec"><h4>Контакты</h4><div class="ldrow2">${F('contact.phone','Телефон / WhatsApp','tel')}${F('contact.tg','Telegram','text','@ник')}</div><div class="ldrow2">${F('contact.ig','Instagram','text','@ник')}${F('contact.email','Почта','email')}</div></div>
   <div class="sec"><h4>Лента</h4><form id="ldnote" class="ldnotef"><textarea name="t" rows="2" placeholder="Заметка: итог созвона, договорённость, что важно клиенту"></textarea><button class="btn" type="submit">Добавить</button></form>
     <div class="ldfeed">${feed.map(x=>`<div class="ldev ${x.t}"><small>${new Date(x.at).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</small><p>${esc(x.text)}</p></div>`).join('')}</div></div>
   <div class="sec ldfoot2">${l.stage==='won'?`<button class="btn ghost" type="button" id="ldtoclient">${l.client?'Клиент уже в пульте':'Завести клиентом в пульте'}</button>`:''}<button class="btn ghost" type="button" id="lddel">Удалить лид</button><span class="m" id="ldsv"></span></div>`;
  d.hidden=false;d.scrollTop=scroll;
  d.querySelector('#dClose').onclick=()=>{OPENID=null;closeCard()};
  // автосохранение каждого поля, без кнопки «Сохранить»
  d.querySelectorAll('textarea.ldname').forEach(t=>{const fit=()=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'};fit();t.addEventListener('input',fit);t.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();t.blur()}})});
  d.querySelectorAll('[data-f]').forEach(inp=>{inp.oninput=inp.onchange=()=>{clearTimeout(inp._t);inp._t=setTimeout(async()=>{const k=inp.dataset.f;let v=inp.value;if(inp.type==='number')v=v===''?null:+v;
    const upd={};if(k.includes('.')){const [p,q]=k.split('.');upd[p]={...(l[p]||{}),[q]:v};l[p]=upd[p]}else{upd[k]=v;l[k]=v}await FB.update('leads/'+l.id,upd);const s=document.getElementById('ldsv');if(s)s.textContent='сохранено'},600)}});
  d.querySelectorAll('[data-stg]').forEach(b=>b.onclick=()=>{if(b.dataset.stg!==l.stage)moveStage(l,b.dataset.stg)});
  const won=d.querySelector('#ldwon');if(won)won.onclick=()=>moveStage(l,'won');
  const lo=d.querySelector('#ldlost');if(lo)lo.onclick=()=>{d.querySelector('#ldlostbox').hidden=false};
  d.querySelectorAll('[data-lr]').forEach(b=>b.onclick=()=>moveStage(l,'lost',{lostReason:b.dataset.lr}));
  d.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const f=d.querySelector(`[data-form="${b.dataset.add}"]`);f.hidden=!f.hidden;if(!f.hidden)f.url.focus()});
  d.querySelectorAll('[data-form]').forEach(f=>f.onsubmit=async e=>{e.preventDefault();const url=f.url.value.trim();if(!/^https?:\/\//.test(url)){cToast('Нужна ссылка, начинается с https://');return}
    const item={id:Math.random().toString(36).slice(2,9),kind:f.dataset.form,url,title:f.title.value.trim(),at:new Date().toISOString()};await FB.update('leads/'+l.id,{docs:[...(l.docs||[]),item]});cToast('Документ добавлен')});
  d.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>FB.update('leads/'+l.id,{docs:(l.docs||[]).filter(x=>x.id!==b.dataset.rm)}));
  // созвон: аудио/видео уходит на Мак частями (как записи встреч), текст — сразу; итог мост сам дописывает в карточку (calls)
  const CALLP='Это созвон Роберта (контент-продюсер, продакшн) с потенциальным клиентом. По тексту ниже выпиши по-русски, коротко, без эмодзи:\n1. Итог в 2–3 предложениях.\n2. О чём договорились — списком: кто, что и к какому сроку.\n3. Запрос клиента его словами.\n4. Бюджет и сроки, если называли.\n5. Сомнения и возражения клиента.\n6. Следующий шаг.\nНичего не выдумывай: если чего-то в разговоре не было — пиши «не обсуждали».\n\nРасшифровка:';
  const cst=d.querySelector('#ldcst'),say=t=>{if(cst)cst.textContent=t};
  const queue=async extra=>{const jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await FB.set('jobs/'+jid,{type:'leadcall',client:'',lead:l.id,prompt:CALLP,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...extra});return jid};
  d.querySelector('#ldpaste').onclick=()=>{const f=d.querySelector('#ldct');f.hidden=!f.hidden;if(!f.hidden)f.t.focus()};
  d.querySelector('#ldct').onsubmit=async e=>{e.preventDefault();const t=e.target.t.value.trim();if(t.length<40){cToast('Вставь расшифровку целиком');return}await queue({input:t.slice(0,150000),name:'текст'});e.target.t.value='';e.target.hidden=true;say('Claude разбирает созвон — итог появится здесь через минуту-две')};
  d.querySelector('#ldcf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const ext=(f.name.split('.').pop()||'').toLowerCase();
    if(f.size>150*1024*1024){cToast('Файл больше 150 МБ');return}
    const media=f.type.startsWith('audio/')||f.type.startsWith('video/')||/^(mp3|m4a|wav|aac|ogg|opus|flac|mp4|mov|webm|mkv)$/.test(ext);
    try{if(media){const jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),CH=700000;
        const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});const n=Math.ceil(b64.length/CH);
        for(let i=0;i<n;i++){await FB.set('audio/'+jid+'_'+i,{job:jid,i,n,s:b64.slice(i*CH,(i+1)*CH)});say('Загружаю запись '+Math.round((i+1)/n*100)+'%')}
        await FB.set('jobs/'+jid,{type:'audio',client:'',lead:l.id,ext,name:f.name,prompt:CALLP,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
        say('Мак расшифровывает запись, потом Claude выпишет итог — появится здесь сам, можно закрыть карточку')}
      else{say('Читаю файл…');const t=window.readMaterial?await window.readMaterial(f):await f.text();await queue({input:String(t).slice(0,150000),name:f.name});say('Claude разбирает созвон — итог появится здесь через минуту-две')}}
    catch(err){say('Не получилось: '+(err.message||err))}e.target.value=''};
  d.querySelector('#ldnote').onsubmit=async e=>{e.preventDefault();const t=e.target.t.value.trim();if(!t)return;await FB.update('leads/'+l.id,{feed:[...(l.feed||[]),{at:new Date().toISOString(),text:t}]});e.target.t.value=''};
  const tc=d.querySelector('#ldtoclient');if(tc&&!l.client)tc.onclick=async()=>{const cid=(l.name||'client').toLowerCase().replace(/[^a-zа-я0-9]+/gi,'').slice(0,12)||('c'+Date.now().toString(36));
    await FB.set('clients/'+cid,{name:l.name||cid,handle:l.company||'',createdAt:new Date().toISOString(),fromLead:l.id});await FB.update('leads/'+l.id,{client:cid});cToast('Клиент «'+(l.name||cid)+'» заведён в пульте')};
  d.querySelector('#lddel').onclick=async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно удалить? Нажми ещё раз';return}await FB.del('leads/'+l.id);OPENID=null;closeCard();cToast('Лид удалён')}}

// окно карточки справа можно растянуть или сузить за левый край — на компьютере; ширина запоминается
(function(){const d=document.getElementById('drawer');if(!d||d._rs)return;d._rs=1;let w=0;try{w=+localStorage.getItem('kp-drawer-w')||0}catch(_){}
  const apply=()=>{if(w&&innerWidth>900)d.style.width=Math.min(Math.max(w,420),innerWidth-120)+'px';else d.style.width='';const h=d.querySelector(':scope>.dresize');if(h)h.style.left=d.getBoundingClientRect().left+'px'};apply();addEventListener('resize',apply);
  const add=()=>{if(innerWidth<=900||d.querySelector(':scope>.dresize'))return;const h=document.createElement('div');h.className='dresize';h.title='Потяни, чтобы изменить ширину';d.prepend(h);h.style.left=d.getBoundingClientRect().left+'px';
    h.onpointerdown=e=>{e.preventDefault();h.setPointerCapture(e.pointerId);document.body.classList.add('dresizing');
      h.onpointermove=ev=>{w=innerWidth-ev.clientX;apply()};h.onpointerup=()=>{h.onpointermove=null;document.body.classList.remove('dresizing');try{localStorage.setItem('kp-drawer-w',String(Math.round(w)))}catch(_){}}}};
  new MutationObserver(add).observe(d,{childList:true});add()})();
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='leads'){watch();render()}};
// счётчик «без следующего шага» в меню — один раз при входе (лидов немного, это десятки чтений, а не сотни)
setTimeout(watch,4000);
if(VIEW==='leads'){watch();render()}
})();
