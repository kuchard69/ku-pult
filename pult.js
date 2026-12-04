const RAW=window.RAW;
const BLOG=window.BLOG;
const KO=window.KO;
const MONTHS=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const median=a=>{const b=a.filter(x=>x!=null&&!isNaN(x)).sort((x,y)=>x-y);if(!b.length)return null;const m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2};
const fmt=n=>n==null?'—':Math.round(n).toLocaleString('ru-RU');
const pct=n=>n==null?'—':Math.round(n*100)+'%';
const dec=n=>n==null?'—':n.toFixed(1).replace('.',',');
const xf=v=>v==null?'—':'×'+v.toFixed(1).replace('.',',');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dshort=d=>`${d.getDate()} ${MONTHS[d.getMonth()]}${d.getFullYear()!==2026?' '+d.getFullYear():''}`;
const dt0=s=>new Date(s.replace(' ','T').replace(/T(\d):/,'T0$1:')+':00');
const MINR=200;

/* ===== Шкала одной оценки: во сколько раз лучше обычного ролика этого блога ===== */
const LEVEL=x=>x==null?'na':x<0.7?'low':x<1.5?'norm':x<3?'up':'hit';
const LVL={low:'ниже нормы',norm:'норма',up:'выше нормы',hit:'хит',na:'нет данных'};
const SCORES={att:'Внимание',spr:'Распространение',gro:'Рост'};
const SCORE_Q={att:'Смотрят ли ролик',spr:'Сохраняют и пересылают ли',gro:'Подписываются ли'};
const ST={good:'Зашёл',mid:'Средне',bad:'Не зашёл',none:'Мало показов',wait:'Ждём данные'};
const COL={good:'var(--good)',mid:'var(--mid)',bad:'var(--bad)',none:'var(--none)',wait:'var(--accent)'};
function verdictOf(p){
  if(p.pending)return 'wait';if(p.reach<MINR)return 'none';
  const v=['att','spr','gro'].map(k=>p[k]).filter(x=>x!=null);if(!v.length)return 'none';
  const best=Math.max(...v),worst=Math.min(...v);
  if(best>=1.5&&worst>=0.5)return 'good';if(best<0.9)return 'bad';return 'mid'}
const bestKey=p=>['att','spr','gro'].filter(k=>p[k]!=null).reduce((a,b)=>p[a]>=p[b]?a:b);
const worstKey=p=>['att','spr','gro'].filter(k=>p[k]!=null).reduce((a,b)=>p[a]<=p[b]?a:b);

/* ===== Роберт (@ku_chard) ===== */
function buildKU(){
  const posts=RAW.map(r=>{const [date,code,cap,views,reach,likes,com,sh,sv,avg,skip,dur,th]=r;
    const p={date,dt:dt0(date),code,cap,views,reach,likes,com,sh,sv,avg,skip,dur,img:th?'data:image/jpeg;base64,'+th:''};
    p.dosm=(dur&&avg)?avg/dur:null;p.start=skip==null?null:1-skip/100;p.sr=reach?(sh+sv)/reach*1000:null;p.fr=null;return p});
  const N={dosm:median(posts.map(p=>p.dosm)),start:median(posts.map(p=>p.start)),sr:median(posts.map(p=>p.sr)),reach:median(posts.map(p=>p.reach))};
  posts.forEach(p=>{p.N=N;const a=[p.dosm!=null?p.dosm/N.dosm:null,p.start!=null?p.start/N.start:null].filter(x=>x!=null);
    p.att=a.length?a.reduce((s,x)=>s+x,0)/a.length:null;p.spr=p.sr!=null?p.sr/N.sr:null;p.gro=null;p.xr=p.reach/N.reach;p.v=verdictOf(p)});
  posts.push({date:'2026-10-09 10:36',dt:new Date('2026-10-09T10:36:00'),code:'DeP0q2xAh60',cap:'Я забросил блог. Вот что от него осталось',dur:94.5,img:BLOG.img,pending:true,v:'wait',transcript:BLOG.tr,demo:true,N});
  return {id:'ku',name:'@ku_chard',posts,hasGrowth:false,
    attFrom:'досмотр и старт (доля, кто не пролистал первые 3 секунды)',
    src:'Данные: Instagram Graph API, выгрузка 08.10.2026, 150 рилсов. Подписки с рилса API не отдаёт — оценка «Рост» появится после загрузки выгрузки из Meta Business Suite.',
    stock:null};
}
/* ===== Костя ===== */
function buildKO(){
  const posts=KO.pubs.map(r=>{const [date,code,hook,type,topic,format,dur,views,reach,likes,com,sh,sv,fol,avg,th,tr,bank]=r;
    const p={date,dt:dt0(date),code,cap:hook,type,topic,format,dur,views,reach,likes,com,sh,sv,fol,avg,img:th?'data:image/jpeg;base64,'+th:'',transcript:tr,bank};
    p.dosm=(dur&&avg)?avg/dur:null;p.sr=reach?(sh+sv)/reach*1000:null;p.fr=reach&&fol!=null?fol/reach*1000:null;return p});
  const g=t=>t==='Пробный'?'Пробный':'Основной';const NG={};
  ['Основной','Пробный'].forEach(k=>{const ps=posts.filter(p=>g(p.type)===k&&p.reach);NG[k]={dosm:median(ps.map(p=>p.dosm)),sr:median(ps.map(p=>p.sr)),fr:median(ps.map(p=>p.fr)),reach:median(ps.map(p=>p.reach))}});
  posts.forEach(p=>{const N=NG[g(p.type)];p.N=N;p.att=p.dosm!=null?p.dosm/N.dosm:null;p.spr=p.sr!=null?p.sr/N.sr:null;p.gro=p.fr!=null?p.fr/N.fr:null;p.xr=p.reach?p.reach/N.reach:null;
    if(!p.reach)p.pending=true;p.v=verdictOf(p)});
  return {id:'ko',name:'@konstantin.lyutovich',posts,hasGrowth:true,attFrom:'досмотр (среднее время просмотра ÷ длительность)',
    src:'Данные: таблица Кости (Instagram API + Meta Business Suite), 194 опубликованных рилса и склад из 87 роликов. Нормы отдельно для основных и пробных.',
    stock:KO.bankItems};
}
// статистика клиента собирается, только если его сводка загружена (участник команды получает сводки только своих клиентов)
const PROJ={};if(RAW&&BLOG)PROJ.ku=buildKU();if(KO&&KO.pubs)PROJ.ko=buildKO();
Object.values(PROJ).forEach(P0=>P0.posts.forEach((p,i)=>p.i=i));
const posts=(PROJ.ku||PROJ.ko||{posts:[]}).posts; // для примеров в очереди и обложках
let P,L,SORT='lens',PERIOD=30,RATE=1;

/* ===== общие элементы ===== */
const chip=(x,raw)=>`<span class="sc ${LEVEL(x)}"><b>${x==null?'—':xf(x)}</b><small>${raw==null?'':raw}</small></span>`;
function bar(x,target){const t=target?`<u style="left:${Math.min(target,3)/3*100}%"></u>`:'';
  return `<div class="bg2" aria-hidden="true">${x==null?'':`<b style="width:${Math.min(x,3)/3*100}%"></b>`}<i></i>${t}</div>`}
const help=(id,text)=>`<button type="button" class="q" aria-expanded="false" data-help="${id}" aria-label="Что это">?</button><div class="help" id="h-${id}" hidden>${text}</div>`;

function verdictText(p){
  if(p.pending){const h=(Date.now()-p.dt)/36e5;return h<48?['Ждём данные','Статистика появится через 48 часов после выхода.']:['Статистика не снята','Прошло больше 48 часов, а данных нет: робот не смог их снять (ключ Instagram или выгрузка). Проверить статус робота.']}
  if(p.v==='none')return['Почти не показали','Охват меньше 200. Перезалить пробным в другой день.'];
  const b=bestKey(p),w=worstKey(p);
  if(p.v==='good'){
    if(b==='gro')return['Зашёл по росту','Подписываются в '+dec(p.gro)+' раза чаще обычного. Снять продолжение, повторить подачу.'];
    if(b==='spr')return['Зашёл по распространению','Сохраняют и пересылают в '+dec(p.spr)+' раза чаще обычного. Снять продолжение темы.'];
    return['Зашёл по вниманию','Досматривают в '+dec(p.att)+' раза лучше обычного. Повторить формат и длину.']}
  if(p.v==='bad'){if((p.dur||0)>60&&(p.att||1)<0.8)return['Не зашёл: длинный','Все оценки ниже нормы, ролик длиннее минуты. Не повторять в таком виде или сократить.'];
    return['Не зашёл','Все оценки ниже нормы. Не повторять в таком виде, посмотреть комментарии.']}
  if((p.att||1)<0.8&&(p.dur||0)>60)return['Средне: длинный, теряет внимание','Сократить до 30–45 секунд.'];
  if((p[b]||0)>=1.3)return['Средне, но сильная сторона — '+SCORES[b].toLowerCase(),'Слабее всего '+SCORES[w].toLowerCase()+' ('+xf(p[w])+'). Можно доработать и перезалить пробным.'];
  return['Обычный ролик','Около нормы по всем оценкам. Ничего срочного.']}

/* ===== приборы ===== */
function inPeriod(list){const done=list.filter(p=>!p.pending&&p.v!=='none'&&p.type!=='Коллаб (у соавтора)');return PERIOD==='all'?done:done.slice(-PERIOD)}
function scoreInstr(key){
  const all=P.posts.filter(p=>!p.pending&&p.v!=='none'&&p.type!=='Коллаб (у соавтора)');
  const cur=PERIOD==='all'?all:all.slice(-PERIOD),prev=PERIOD==='all'?[]:all.slice(-2*PERIOD,-PERIOD);
  const m=median(cur.map(p=>p[key])),mp=median(prev.map(p=>p[key]));
  const allNote=PERIOD==='all'?' За всё время типичный ролик и есть норма, поэтому ×1,0 — сравнивать имеет смысл последние 10 или 30.':'';
  if(m==null)return {c:'na',k:SCORES[key]+help(key,glossItem(key)),v:'нет данных',x:'',m:key==='gro'?'Подписки с рилсов Instagram через API не отдаёт. Появится после загрузки выгрузки из Meta Business Suite.':''};
  const trend=mp==null?'':m>mp*1.1?`Растёт: до этого было ${xf(mp)}.`:m<mp*0.9?`Падает: до этого было ${xf(mp)}.`:`Без изменений: до этого было ${xf(mp)}.`;
  const raw=key==='att'?`досмотр ${pct(median(cur.map(p=>p.dosm)))}`:key==='spr'?`${dec(median(cur.map(p=>p.sr)))} сохр.+реп. на 1000 охвата`:`${dec(median(cur.map(p=>p.fr)))} подписки на 1000 охвата`;
  return {c:LEVEL(m),k:SCORES[key]+help(key,glossItem(key)),v:`${xf(m)} <small>${LVL[LEVEL(m)]}</small>`,x:bar(m),m:`${SCORE_Q[key]}. Типичный ролик периода: ${raw}. ${trend}${allNote}`};
}
// Склад — живые цифры из Склада пульта (ролики клиента), а не из старой выгрузки таблицы.
// Готов к выкладке = утверждён (ролик от монтажёра после «Утвердить») или старый ролик из таблицы без пометки «ждём согласования».
// Темп — сколько роликов в день ставит сетка; меняется здесь и сразу пересобирает план на Маке
const PACE=[[1,'1'],[2,'2'],[3,'3'],[4,'4'],['alt','3 и 2 по очереди']];
const paceNum=p=>p==='alt'?2.5:(+p||2.5);
window.reelReady=r=>!r.hold&&(r.approved===true||(!r.auto&&r.approved!==false));
function stockInstr(){
  const rs=(typeof LIVE!=='undefined'&&LIVE?LIVE:[]).filter(r=>(r.client||'ko')===CUR);
  if(!rs.length&&window.__dbDown&&__dbDown())return {c:'na',k:'Склад'+help('stock',glossItem('stock')),v:'нет связи',x:'',m:'База сейчас не отдаёт данные (дневной лимит до 12:00 по Дубаю), а на этом устройстве Склад этого клиента ещё не сохранён. Ролики на месте — появятся сами, когда база ответит'};
  if(!rs.length&&!window.__reelsGot){clearTimeout(window.__stockT);window.__stockT=setTimeout(()=>{if(VIEW==='cockpit')renderInstr()},1500);return {c:'na',k:'Склад'+help('stock',glossItem('stock')),v:'…',x:'',m:'Загружаю Склад этого клиента'}}
  if(!rs.length)return {c:'na',k:'Склад'+help('stock',glossItem('stock')),v:'пусто',x:'',m:'В Складе этого клиента пока нет роликов. Они появятся, когда монтажёр сдаст их в папку и конвейер их разберёт.'};
  const td=todayISO(),plan=rs.filter(r=>r.status==='plan');
  const ready=plan.filter(reelReady),wait=plan.filter(r=>r.auto&&!r.approved&&!r.hold),hold=plan.filter(r=>r.hold),out=rs.filter(r=>r.status==='posted');
  const pace=((CL[CUR]||{}).pipe||{}).perDay||'alt',per=paceNum(pace);
  const daysReady=Math.floor(ready.length/per),daysAll=Math.floor(plan.length/per);
  const last=plan.map(r=>r.date).filter(Boolean).sort().pop()||'';const late=plan.filter(r=>r.date&&r.date<td).length;
  const need=Math.max(0,Math.ceil(7*per)-ready.length),alert=daysReady<7;
  const leg=[[out.length,'var(--good)','вышли'],[ready.length,'var(--accent)','готовы к выкладке'],[wait.length,'var(--mid)','ждут утверждения'],[hold.length,'var(--band3)','ждут согласования']];
  const tot=Math.max(1,leg.reduce((a,x)=>a+x[0],0));
  return {c:alert?'alert':'ok',k:'Склад'+help('stock',glossItem('stock')),
    v:`${ready.length} <small>готовы · хватит на ${daysReady} дн.</small>`,
    x:`<div class="stack">${leg.map(([n,c])=>`<i style="width:${n/tot*100}%;background:${c}"></i>`).join('')}</div><div class="leg">${leg.map(([n,c,t])=>`<span><i style="background:${c}"></i>${t} ${n}</span>`).join('')}</div>`,
    m:`Темп <select id="rate" class="mini" aria-label="Роликов в день">${PACE.map(([v,t])=>`<option value="${v}" ${String(v)===String(pace)?'selected':''}>${t}</option>`).join('')}</select> в день. Всего в плане ${plan.length} — хватит на ${daysAll} дн., план расписан до ${last?ruDate(last):'—'}.${late?` Просрочено ${late}.`:''}${alert?`<span class="warnline">Готовых меньше чем на неделю: утверди ещё ${need} — на утверждении ${wait.length}.</span>`:''}`};
}
function durInstr(){
  let cur=inPeriod(P.posts),wide=false;const B0=[[0,30],[30,45],[45,60],[60,1e4]];
  // в выбранном периоде мало роликов на группу длины — честно берём всю историю блога и пишем об этом
  if(!B0.some(([a,b])=>cur.filter(p=>p.dur>a&&p.dur<=b).length>=5)){cur=P.posts.filter(p=>!p.pending);wide=true}
  const B=[['до 30 с',0,30],['30–45 с',30,45],['45–60 с',45,60],['больше 60 с',60,1e4]];
  const st=B.map(([l,a,b])=>({l,a,b,m:median(cur.filter(p=>p.dur>a&&p.dur<=b).map(p=>p.att)),n:cur.filter(p=>p.dur>a&&p.dur<=b).length}));
  const ok=st.filter(x=>x.n>=5);if(!ok.length)return {c:'na',k:'Хронометраж'+help('dur',glossItem('dur')),v:'мало данных',x:'',m:'Чтобы сравнить длины, нужно хотя бы 5 роликов одной длины. Даже за всю историю их пока меньше — у роликов в Складе не указана длительность или их мало.'};const best=ok.reduce((a,b)=>(a.m||0)>=(b.m||0)?a:b);
  const longStock=P.stock?P.stock.filter(x=>x[1]>60&&x[2]!=='Опубликован').length:null;
  return {c:'ok',k:'Хронометраж'+help('dur',glossItem('dur')),v:`${best.l}`,
    x:`<div class="durs">${st.map(x=>`<span class="${x===best?'on':''}"><b>${x.l}</b>${xf(x.m)}<small>${x.n} шт.</small></span>`).join('')}</div>`,
    m:`${wide?'За выбранный период роликов мало — считаю по всей истории блога. ':''}Лучше всего держит внимание длина ${best.l}.${longStock?` На складе ${longStock===1?'1 ролик длиннее 60 с — кандидат':longStock+' роликов длиннее 60 с — кандидаты'} на сокращение.`:''}`};
}
function renderInstr(){
  const cards=[stockInstr(),scoreInstr('att'),scoreInstr('spr'),scoreInstr('gro'),durInstr()];
  document.getElementById('instr').innerHTML=cards.map(c=>`<div class="ins glass lv-${c.c}"><div class="k">${c.k}</div><div class="v">${c.v}</div>${c.x}<div class="m">${c.m}</div></div>`).join('');
  const r=document.getElementById('rate');if(r)r.onchange=async e=>{const v=e.target.value==='alt'?'alt':+e.target.value;RATE=paceNum(v);PLAN=null;
    try{await FB.update('clients/'+CUR,{'pipe.perDay':v});const jid='arrange_'+Date.now().toString(36);await FB.set('jobs/'+jid,{type:'arrange',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
      cToast('Темп сохранён — мост пересобирает план')}catch(err){cToast('Не сохранилось: '+(err.code||'ошибка'))}renderInstr();renderQueue()};
}
document.getElementById('period').addEventListener('click',e=>{const b=e.target.closest('[data-per]');if(!b)return;PERIOD=b.dataset.per==='all'?'all':+b.dataset.per;
  document.querySelectorAll('#period [data-per]').forEach(x=>x.classList.toggle('on',x===b));renderInstr()});
document.addEventListener('click',e=>{const q=e.target.closest('[data-help]');if(!q)return;const h=document.getElementById('h-'+q.dataset.help);h.hidden=!h.hidden;q.setAttribute('aria-expanded',String(!h.hidden))});

/* ===== линзы: фильтры с порогом ===== */
const LENSES=[
  {id:'all',n:'Все опубликованные',w:'Все вышедшие ролики, новые сверху.',f:p=>true,s:(a,b)=>b.dt-a.dt},
  {id:'good',n:'Зашли',w:'Итог «Зашёл»: хотя бы одна оценка в 1,5 раза выше нормы, и ни одна не ниже половины нормы. Это то, что масштабировать.',f:p=>p.v==='good',s:(a,b)=>Math.max(b.att||0,b.spr||0,b.gro||0)-Math.max(a.att||0,a.spr||0,a.gro||0)},
  {id:'bad',n:'Не зашли',w:'Итог «Не зашёл»: все оценки ниже 0,9 нормы. Разобрать, прежде чем снимать похожее.',f:p=>p.v==='bad',s:(a,b)=>b.dt-a.dt},
  {id:'gro',n:'Растят подписчиков',w:'Рост от ×1,5: подписываются минимум в полтора раза чаще обычного. Темы и подача, после которых люди хотят ещё.',f:p=>(p.gro||0)>=1.5&&p.v!=='none',s:(a,b)=>b.gro-a.gro,need:'gro'},
  {id:'spr',n:'Распространяют',w:'Распространение от ×1,5: сохраняют и пересылают в полтора раза чаще обычного. Репосты приводят новых зрителей.',f:p=>(p.spr||0)>=1.5&&p.v!=='none',s:(a,b)=>b.spr-a.spr},
  {id:'att',n:'Держат внимание',w:'Внимание от ×1,5: досматривают в полтора раза лучше обычного. Удачная длина и подача.',f:p=>(p.att||0)>=1.5&&p.v!=='none',s:(a,b)=>b.att-a.att},
  {id:'trial',n:'Пробные, которые зашли',w:'Пробные ролики с итогом «Зашёл»: неподписчики приняли. Кандидаты выложить основным.',f:p=>p.type==='Пробный'&&p.v==='good',s:(a,b)=>b.dt-a.dt,need:'type'},
  {id:'long',n:'Длинные теряют внимание',w:'Длиннее 60 секунд и внимание ниже ×0,8. Кандидаты на сокращение.',f:p=>(p.dur||0)>60&&p.att!=null&&p.att<0.8,s:(a,b)=>b.dt-a.dt},
  {id:'none',n:'Мало показов',w:'Охват меньше 200: Instagram почти не показал ролик. Перезалить пробным в другой день.',f:p=>p.v==='none',s:(a,b)=>b.dt-a.dt}];
const sorters={date:(a,b)=>b.dt-a.dt,reach:(a,b)=>(b.reach||0)-(a.reach||0),att:(a,b)=>(b.att||0)-(a.att||0),spr:(a,b)=>(b.spr||0)-(a.spr||0),gro:(a,b)=>(b.gro||0)-(a.gro||0),likes:(a,b)=>(b.likes||0)-(a.likes||0),com:(a,b)=>(b.com||0)-(a.com||0)};
function lensesFor(){return LENSES.filter(l=>!(l.need==='gro'&&!P.hasGrowth)&&!(l.need==='type'&&!P.posts.some(p=>p.type==='Пробный')))}
function renderLenses(){const el=document.getElementById('lenses');
  el.innerHTML=lensesFor().map(l=>`<button type="button" class="chip ${l===L?'on':''}" data-l="${l.id}">${l.n} <span class="cn">${P.posts.filter(l.f).length}</span></button>`).join('')+
  `<select class="chip" id="sort2" aria-label="Сортировка"><option value="lens">Порядок линзы</option><option value="date">Сначала новые</option><option value="reach">По охвату</option><option value="att">По вниманию</option><option value="spr">По распространению</option>${P.hasGrowth?'<option value="gro">По росту</option>':''}<option value="likes">По лайкам</option><option value="com">По комментариям</option></select>`;
  document.getElementById('sort2').value=SORT;document.getElementById('lensWhy').innerHTML=`<b>${L.n}.</b> ${L.w}`}
document.getElementById('lenses').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;L=LENSES.find(l=>l.id===b.dataset.l);SORT='lens';renderLenses();renderRows()});
document.getElementById('lenses').addEventListener('change',e=>{if(e.target.id==='sort2'){SORT=e.target.value;renderRows()}});

/* ===== список ===== */
function renderRows(){
  document.querySelector('.lhead').innerHTML=`<span>Ролик</span><span>Охват</span><span>Внимание</span><span>Распространение</span><span>Рост</span><span>Итог</span><span>Вывод и что делать</span>`;
  const l=P.posts.filter(L.f).slice().sort(SORT==='lens'?L.s:sorters[SORT]);
  document.getElementById('rows').innerHTML=l.map(p=>{const[v1,v2]=verdictText(p);
    const tags=[p.type&&p.type!=='Основной'?p.type:'',p.format||''].filter(Boolean).map(t=>`<span class="tag">${esc(t)}</span>`).join('');
    const cells=p.pending?'<span class="sc na"><b>—</b></span>'.repeat(4):
      `${chip(p.xr,fmt(p.reach))}${chip(p.att,'досмотр '+pct(p.dosm))}${chip(p.spr,dec(p.sr)+' на 1000')}${P.hasGrowth?chip(p.gro,dec(p.fr)+' на 1000'):'<span class="sc na"><b>—</b><small>нет данных</small></span>'}`;
    return `<button type="button" class="lrow" data-i="${p.i}">
     <span class="who"><span class="cv">${p.img?`<img loading="lazy" src="${p.img}" alt="">`:''}</span><span style="min-width:0"><b>${esc(p.cap||'Без подписи')}</b><small>${dshort(p.dt)} · ${p.dur?Math.round(p.dur)+' с':'—'}</small>${tags?`<span class="tags">${tags}</span>`:''}</span></span>
     ${cells}<span><span class="pill v-${p.v}">${ST[p.v]}</span></span><span class="verdict"><b>${v1}</b>${v2}</span></button>`}).join('')||'<p class="empty">Нет роликов под это условие.</p>';
  document.getElementById('lcount').textContent=`Показано ${l.length} из ${P.posts.length}`}
document.getElementById('rows').addEventListener('click',e=>{const r=e.target.closest('.lrow');if(r)openCard(P.posts[+r.dataset.i],r)});

/* ===== форматы ===== */
function fmtStatus(list){const n=list.length;const m={att:median(list.map(p=>p.att)),spr:median(list.map(p=>p.spr)),gro:median(list.map(p=>p.gro))};
  const ks=Object.keys(m).filter(k=>m[k]!=null);const best=ks.reduce((a,b)=>m[a]>=m[b]?a:b),worst=ks.reduce((a,b)=>m[a]<=m[b]?a:b);
  const share=list.filter(p=>p.v==='good').length/n;
  if(n<5)return['test',`В тесте: ${n} из 5`,'Мало роликов для вывода. Выпустить ещё '+(5-n)+'.',m];
  if(share>=0.4&&m[worst]>=0.7)return['scale','Масштабировать',`Зашли ${Math.round(share*100)}% роликов, слабых сторон нет. Снимать больше в этом формате.`,m];
  if(m[best]<0.9)return['stop','Закрыть','Все оценки ниже нормы на '+n+' роликах. Искать замену.',m];
  return['fix','Доработать',`Сильная сторона — ${SCORES[best].toLowerCase()} (${xf(m[best])}), слабая — ${SCORES[worst].toLowerCase()} (${xf(m[worst])}). Зашли ${Math.round(share*100)}%. Попробовать другой хук или концовку с призывом.`,m]}
function renderFormats(){
  const done=P.posts.filter(p=>!p.pending&&p.v!=='none');const by={};done.filter(p=>p.format).forEach(p=>(by[p.format]=by[p.format]||[]).push(p));
  const cards=Object.entries(by).sort((a,b)=>b[1].length-a[1].length).map(([f,l])=>{const[s,t,w,m]=fmtStatus(l);const good=l.filter(p=>p.v==='good').length;
    return `<div class="fcard glass clk" role="button" tabindex="0" data-f="${esc(f)}"><div class="fh"><b>${esc(f)}</b><span class="pill f-${s}">${t}</span></div><div class="fsc"><span>Роликов<b>${l.length}</b></span><span>Зашли<b>${good}</b></span></div>
    <div class="fsc">${['att','spr','gro'].filter(k=>k!=='gro'||P.hasGrowth).map(k=>`<span>${SCORES[k]}${chip(m[k],LVL[LEVEL(m[k])])}</span>`).join('')}</div><p class="m">${w}</p><span class="more">Открыть ролики →</span></div>`}).join('');
  const unl=done.filter(p=>!p.format).length;
  // кандидаты в новые форматы — из того, что уже работает
  const cands=[];
  const q=done.filter(p=>/(Кост|Константин)[^?]*\?|подскаж|спрашивал/i.test(p.cap||''));
  if(q.length>=3){const m=fmtStatus(q)[3];cands.push(['__q','«Вопрос Косте»','Хук — вопрос, который задают Косте («Костя, а подскажи…», «Мне ребята спрашивали…»).',q,m])}
  const tr=done.filter(p=>p.type==='Пробный'&&p.v==='good'&&!p.format);
  if(tr.length)cands.push(['__t','Пробные хиты без формата','Пробные ролики, которые зашли у неподписчиков, но формат не размечен. ИИ найдёт общий приём по расшифровкам.',tr,fmtStatus(tr)[3]]);
  document.getElementById('fmts').innerHTML=(P.id==='ku'?'<p class="empty">Форматы @ku_chard ещё не размечены. Робот разметит их по расшифровкам, человек подтвердит.</p>':cards)+
    `<div class="fnote glass"><h3>Без формата: ${unl} из ${done.length}</h3><p class="m">У этих роликов колонка «Формат» пустая. Робот предложит формат по расшифровке, ты подтвердишь — тогда они попадут в карточки выше.</p></div>`+
    (cands.length?`<h2 class="sub2">Кандидаты в новые форматы</h2><p class="m" style="margin-top:-6px">Откуда берутся: приёмы, которые уже повторяются в хитах; пробные ролики, зашедшие у неподписчиков; вопросы из комментариев (подключим вместе с комментариями).</p><div class="fgrid">`+cands.map(([id,n,d,l,m])=>`<div class="fcard glass cand clk" role="button" tabindex="0" data-f="${id}"><div class="fh"><b>${n}</b><span class="pill f-test">${l.length} шт.</span></div><p class="m">${d}</p><div class="fsc">${['att','spr','gro'].filter(k=>k!=='gro'||P.hasGrowth).map(k=>`<span>${SCORES[k]}${chip(m[k],LVL[LEVEL(m[k])])}</span>`).join('')}</div><span class="more">Открыть ролики →</span></div>`).join('')+'</div>':'');
}

/* ===== словарь ===== */
const GLOSS={
  stock:'<b>Склад</b> — ролики клиента в пульте. <i>Готовы к выкладке</i> — утверждённые (кнопка «Утвердить» в карточке ролика или закрытая задача «Утвердить Б-…») и старые ролики из таблицы без пометки «ждём согласования». <i>Ждут утверждения</i> — пришли от монтажёра, ещё не утверждены: сетка не ставит их на сегодня и завтра. <i>Ждут согласования</i> — коллаборации, пока партнёр не согласовал: не раньше чем через 3 дня. Запас в днях = готовые ÷ темп.',
  att:'<b>Внимание</b> — смотрят ли ролик. Считается из досмотра: среднее время просмотра ÷ длительность (у @ku_chard ещё учитывается старт — доля тех, кто не пролистал первые 3 секунды). Показывается как «во сколько раз лучше обычного ролика этого блога».',
  spr:'<b>Распространение</b> — сохраняют ли и пересылают. Сохранения + репосты на 1000 охвата. Репост приводит новых зрителей, которых алгоритм сам бы не показал; сохранение значит «полезно, вернусь».',
  gro:'<b>Рост</b> — подписываются ли. Подписки на 1000 охвата. Для @ku_chard через API недоступно — нужна выгрузка Meta Business Suite.',
  dur:'<b>Хронометраж</b> — какая длина ролика лучше держит внимание на этом блоге. Под каждой длиной — типичное внимание (медиана) и сколько роликов в выборке.',
  norm:'<b>Норма</b> — типичный ролик этого же блога (медиана: половина роликов лучше, половина хуже). У Кости — отдельно для основных и пробных. ×1,0 = как обычно, ×2,0 = в два раза лучше.',
  level:'<b>Метки:</b> <span class="sc low"><b>ниже нормы</b></span> меньше ×0,7 · <span class="sc norm"><b>норма</b></span> ×0,7–1,5 · <span class="sc up"><b>выше нормы</b></span> ×1,5–3 · <span class="sc hit"><b>хит</b></span> от ×3.',
  verdict:'<b>Итог</b>: <i>Зашёл</i> — хотя бы одна оценка от ×1,5 и ни одна не ниже ×0,5. <i>Не зашёл</i> — все оценки ниже ×0,9. <i>Средне</i> — всё остальное. <i>Мало показов</i> — охват меньше 200. Пока нет стратегии, итог ставится по лучшей оценке; потом — по задаче ролика (охват → распространение, доверие → внимание, рост → подписки).',
  period:'<b>Период</b> — сколько последних роликов берём в приборы. Тренд сравнивает с таким же количеством роликов до них.',
  target:'<b>Цель</b> (оранжевая черта, появится после стратегии) — значение, к которому идём по плану месяца. У каждой ветки контента своя.'};
const glossItem=k=>GLOSS[k];
function renderGloss(){document.getElementById('gloss').innerHTML=['norm','level','att','spr','gro','verdict','stock','dur','period','target'].map(k=>`<div class="gi glass">${GLOSS[k]}</div>`).join('')}

/* ===== карточка ===== */
const ts=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
function retentionDemo(p){
  const T=p.dur,pts=[];for(let s=0;s<=T;s+=1){let v=100*Math.exp(-s/9)*0.45+55*Math.exp(-s/70);if(s>52&&s<62)v-=6*(s-52)/10;if(s>=62)v-=6;pts.push([s,Math.max(v,4)])}
  const w=500,h=140,x=s=>s/T*w,y=v=>h-10-v/100*(h-20);const drops=[[0,6.1],[52.3,61.3]];
  let svg=`<svg viewBox="0 0 ${w} ${h+16}" role="img" aria-label="Пример кривой удержания">`;
  drops.forEach(([a,b])=>svg+=`<rect x="${x(a)}" y="0" width="${x(b)-x(a)}" height="${h}" fill="var(--bad-soft)"/>`);
  [0,50,100].forEach(v=>svg+=`<line x1="0" x2="${w}" y1="${y(v)}" y2="${y(v)}" stroke="var(--hair)"/><text x="2" y="${y(v)-3}">${v}%</text>`);
  svg+=`<path d="M0 ${h-10} ${pts.map(([s,v])=>`L${x(s)} ${y(v)}`).join(' ')} L${w} ${h-10} Z" fill="var(--accent-soft)"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${pts.map(([s,v])=>`${x(s)},${y(v)}`).join(' ')}"/>`;
  [0,15,30,45,60,75,90].filter(s=>s<=T).forEach(s=>svg+=`<text x="${Math.min(x(s),w-18)}" y="${h+12}">${s}с</text>`);svg+='</svg>';
  return `<div class="ret">${svg}</div><div class="words">${p.transcript.map(([t,txt])=>`<span class="${drops.some(([a,b])=>t>=a&&t<b)?'dropw':''}"><span class="t">${ts(t)}</span>${esc(txt)}</span>`).join(' ')}</div>`}
function scoreRow(k,p){const raw=k==='att'?`досмотр ${pct(p.dosm)} · норма ${pct(p.N.dosm)}`:k==='spr'?`${dec(p.sr)} на 1000 · норма ${dec(p.N.sr)}`:`${dec(p.fr)} на 1000 · норма ${p.N.fr==null?'—':dec(p.N.fr)}`;
  return `<div class="srow"><div><b>${SCORES[k]}</b><small>${SCORE_Q[k]}</small></div>${bar(p[k])}${chip(p[k],LVL[LEVEL(p[k])])}<small class="raw">${raw}</small></div>`}
function openCard(p,row){document.querySelectorAll('.lrow.sel').forEach(r=>r.classList.remove('sel'));if(row)row.classList.add('sel');
  const[v1,v2]=verdictText(p);const recs=[[v1,v2]];
  if(!p.pending){if(p.v==='good')recs.push(['Найти похожие на складе','Поднять в очереди ролики той же темы или формата.']);
    if(p.type==='Пробный'&&p.v==='good')recs.push(['Выложить основным','Неподписчики приняли ролик. Основная выкладка покажет его подписчикам.']);
    if((p.dur||0)>45&&(p.att||1)<1)recs.push(['Задача: сократить','Убрать повторы и паузы, цель 30–45 секунд.'])}
  const funnel=(!p.pending&&p.fol!=null)?`<div class="sec"><h4>Воронка ролика</h4>${[['Увидели',p.reach,null],['Переслали',p.sh,p.sh/p.reach],['Сохранили',p.sv,p.sv/p.reach],['Подписались',p.fol,p.fol/p.reach]].map(([a,n,r])=>`<div class="frow"><span>${a}</span><b>${fmt(n)}</b><small>${r==null?'':dec(r*100)+'% от увидевших'}</small></div>`).join('')}<div class="frow"><span>Написали, купили</span><b>?</b><small>нужны данные директа или автоворонки</small></div></div>`:'';
  const tr=p.transcript?(p.demo?`<p class="sub" style="margin:0 0 8px"><span class="ex2">пример визуализации</span> Кривая условная, расшифровка настоящая. Красным — фразы, на которых в примере уходят люди.</p>${retentionDemo(p)}`:
    `<p class="sub" style="margin:0 0 8px">Расшифровка с тайм-кодами. Кривой удержания по секундам Instagram через API не отдаёт, поэтому здесь только текст.</p><div class="words">${p.transcript.map(([t,txt])=>`<span><span class="t">${ts(t)}</span>${esc(txt)}</span>`).join(' ')}</div>`):
    `<p class="sub" style="margin:0">Расшифровка появится, когда робот обработает видео.</p>`;
  const d=document.getElementById('drawer');
  d.innerHTML=`<div class="dhead"><div class="cv">${p.img?`<img src="${p.img}" alt="">`:''}</div><div style="min-width:0"><span class="pill v-${p.v}">${ST[p.v]}</span><h3 id="dTitle">${esc(p.cap||'Без подписи')}</h3><div class="sub">${p.dt.toLocaleString('ru-RU',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'})} · ${p.dur?Math.round(p.dur)+' с':'—'}${p.type?' · '+esc(p.type):''}${p.format?' · '+esc(p.format):''} · <a href="https://www.instagram.com/reel/${p.code}/" target="_blank" rel="noopener">Instagram ↗</a></div>${p.topic?`<p class="sub" style="margin:6px 0 0">${esc(p.topic)}</p>`:''}</div><button class="close" type="button" id="dClose" aria-label="Закрыть">×</button></div>
  <div class="sec"><h4>Итог и что делать</h4><div class="recs">${recs.map(([a,b])=>`<div class="rec2"><b>${a}</b>${b}</div>`).join('')}<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button">Создать задачу</button><button class="btn ghost" type="button">Перезалить пробным</button></div></div></div>
  ${p.pending?'':`<div class="sec"><h4>Три оценки против нормы</h4>${['att','spr','gro'].filter(k=>k!=='gro'||P.hasGrowth).map(k=>scoreRow(k,p)).join('')}<p class="mutednote">Полоска: тёмная линия — ролик, синяя черта — норма блога (×1). Охват ${fmt(p.reach)} (${xf(p.xr)} нормы) · просмотры ${fmt(p.views)} · лайки ${fmt(p.likes)} · комментарии ${fmt(p.com)}</p></div>`}
  ${funnel}<div class="sec"><h4>Удержание по словам</h4>${tr}</div>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;document.getElementById('dClose').focus()}
function closeCard(){document.getElementById('drawer').hidden=true;document.querySelectorAll('.lrow.sel').forEach(r=>r.classList.remove('sel'))}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCard()});

/* ===== проект ===== */
function setProjectStats(id){P=PROJ[id];L=LENSES[0];SORT='lens';closeCard();
  document.querySelectorAll('.proj').forEach(b=>b.classList.toggle('on',b.dataset.p===id));
  document.getElementById('srcNote').textContent=P.src;setTitle();
  PLAN=null;renderInstr();renderLenses();renderRows();renderFormats();renderQueue();try{localStorage.setItem('kp-proj',id)}catch(_){}}
document.querySelector('.projects').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)setProject(b.dataset.p)});
let VIEW='cockpit';
const TT={cockpit:['Кабина',()=>`${P.name}: общая картина. Каждая оценка — во сколько раз лучше обычного ролика этого блога.`],formats:['Форматы',()=>`${P.name}: что даёт каждый формат и что с ним делать`],gloss:['Словарь',()=>'Что значит каждая цифра, цвет и слово в Контент-пульте'],queue:['Склад и очередь',()=>`${P.name}: что лежит на складе, что выйдет и когда`]};
function setTitle(){document.getElementById('title').textContent=TT[VIEW][0];document.getElementById('subtitle').textContent=TT[VIEW][1]()}
document.getElementById('nav').onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;VIEW=b.dataset.v;
  document.querySelectorAll('#nav [data-v]').forEach(x=>x.classList.toggle('on',x===b));
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+VIEW);closeCard();setTitle()};
renderGloss();

/* ===== Склад и очередь (живая версия: база страницы) ===== */
let LIVE=null,LDB={doc:p=>({update:d=>FB.update(p,d)})},QF="plan";var PLAN=null;
const RU_M=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'],RU_W=['вс','пн','вт','ср','чт','пт','сб'];
const p2=n=>String(n).padStart(2,'0');
const tKey=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const tHM=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const dRu=k=>{const[y,m,d]=k.split('-').map(Number);return RU_W[new Date(y,m-1,d).getDay()]+', '+d+' '+RU_M[m-1]};
const safeU=u=>(typeof u==='string'&&(u.startsWith('data:image/')||u.startsWith('https://')))?u:'';
const late=r=>r.status==='plan'&&r.date&&(r.date<tKey()||(r.date===tKey()&&r.time<tHM()));
function qToast(t){document.querySelectorAll('.qtoast').forEach(x=>x.remove());const e=document.createElement('div');e.className='qtoast';e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),3200)}
function liveCard(r){const m=r.type==='Основной',img=(r.thumb||'');
  const st=r.status==='posted'?`<span class="need ok3">выложен ${esc(r.postedDate||'')}</span>`:late(r)?'<span class="need">просрочен</span>':`<span class="need ${m?'okm':'ok2'}">${esc(r.type)}</span>`;
  return `<button type="button" class="qi qb" data-r="${esc(r.key)}"><div class="cover">${img?`<img src="${esc(img)}" alt="" loading="lazy">`:''}</div><div><span class="qid">${esc(r.id)}${r.date?' · '+esc(dRu(r.date))+' · '+esc(r.time):''}</span><b>${esc(r.name||r.about||'')}</b><small>${esc((r.w||'')+' '+(r.l||''))}</small>${r.srcName?`<small class="srcn">файл: ${esc(r.srcName)}</small>`:''}${st}${r.note?'<span class="need">есть пометка «Важно»</span>':''}</div></button>`}
function renderQueue(){if(!P)return; /* у клиента без статистики (и у участника без доступа к блогам) кабины нет */
  const el=document.getElementById('qwrap');
  if(!P.stock){el.innerHTML='<div class="fnote glass"><h3>Склад @ku_chard ещё не заведён</h3><p class="m">Когда монтажёр начнёт сдавать ролики в папку на Диске, они появятся здесь со статусами.</p></div>';return}
  if(LIVE===null){el.innerHTML=`<div class="fnote glass"><h3>Загружаю склад…</h3><p class="m" id="qmsg">Подключаюсь к базе…</p></div>`;return}
  if(!LIVE.length){el.innerHTML='<div class="fnote glass"><h3>Склад пуст</h3><p class="m">Claude ещё не загрузил ролики в базу.</p></div>';return}
  const pack=LIVE.filter(r=>r.date).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const today=pack.filter(r=>r.date===tKey()),overdue=pack.filter(late);
  const nowList=pack.filter(r=>r.status==='plan'&&(r.date<=tKey()));
  const ahead=pack.filter(r=>r.status==='plan'&&r.date>tKey());
  const donePack=pack.filter(r=>r.status==='posted').sort((a,b)=>(b.postedAt||'').localeCompare(a.postedAt||''));
  const all=LIVE.slice().sort((a,b)=>a.num-b.num),cnt=s=>LIVE.filter(r=>r.status===s).length;
  const days=[...new Set(pack.map(r=>r.date))];
  const strip=days.map(k=>{const its=pack.filter(r=>r.date===k);return `<button type="button" class="dcol${k===tKey()?' tod':''}" data-day="${esc(k)}" title="${esc(dRu(k))}"><span class="dsl">${its.map(r=>`<i class="${r.type==='Основной'?'m':'t'}${r.status==='posted'?' done':late(r)?' late':''}"></i>`).join('')}</span><small>${+k.slice(8)}.${k.slice(5,7)}</small></button>`}).join('');
  const lib=all.filter(r=>QF==='all'||r.status===QF);
  const lab={posted:'выложен',plan:'в плане',skip:'не берём'};
  el.innerHTML=`<div class="planbar glass">
     <div><h3>План выкладки ${pack.length?esc(dRu(pack[0].date))+' — '+esc(dRu(pack[pack.length-1].date)):''}</h3><p class="m">Выкладываешь сам, по кнопке «Выложил» ролик уходит в «Выложено», и повторно его не выложить. Основной — вечером в профиль и дубль в Facebook, пробный — днём с «Пробным роликом», без Facebook.</p></div>
     <div class="pctl qk"><span><b>${today.filter(r=>r.status==='plan').length}</b> осталось сегодня</span><span><b>${donePack.length}/${pack.length}</b> пачка выложена</span>${overdue.length?`<span class="bad"><b>${overdue.length}</b> просрочено</span>`:''}</div>
     <div class="planout"><div class="dstrip">${strip}</div><div class="leg"><span><i style="background:var(--good)"></i>основной выложен</span><span><i style="background:var(--ink-2)"></i>пробный выложен</span><span><i style="border:1.5px solid var(--ink-3)"></i>в плане (высокий — основной)</span><span><i style="background:var(--bad)"></i>просрочен</span></div></div></div>
   <div class="kanban">
     <div class="col glass"><h4>Сегодня и просрочено<span>${nowList.length}</span></h4><p class="m">Что выложить сейчас</p>${nowList.map(liveCard).join('')||'<p class="m">На сегодня всё выложено</p>'}</div>
     <div class="col glass"><h4>Дальше по плану<span>${ahead.length}</span></h4><p class="m">По дням, в порядке выхода</p>${ahead.map(liveCard).join('')}</div>
     <div class="col glass"><h4>Выложено из пачки<span>${donePack.length}</span></h4><p class="m">Отмечено кнопкой «Выложил»</p>${donePack.map(liveCard).join('')||'<p class="m">Пока ничего</p>'}</div>
     <div class="col glass"><h4>Весь банк<span>${LIVE.length}</span></h4><div class="seg2" id="qf">${[['plan','в плане'],['posted','выложено'],['skip','не берём'],['all','все']].map(([k,t])=>`<button type="button" data-qf="${k}" class="${QF===k?'on':''}">${t} ${k==='all'?LIVE.length:cnt(k)}</button>`).join('')}</div>
       <div class="blist">${lib.map(r=>`<div class="brow${r.status==='plan'?' clk2':''}" ${r.status==='plan'?`data-r="${esc(r.key)}"`:''}><span class="qid">${esc(r.id)}</span><span>${esc(r.name||r.about||'')}${r.status==='skip'&&r.skipReason?`<small>${esc(r.skipReason)}</small>`:''}</span><span class="pill v-${r.status==='posted'?'none':r.status==='plan'?'wait':'bad'}">${lab[r.status]||''}${r.status==='posted'&&r.postedDate?' '+esc(r.postedDate):''}</span></div>`).join('')}</div></div>
   </div>`;
}
function openLive(key){const r=LIVE.find(x=>x.key===key);if(!r)return;const d=document.getElementById('drawer'),m=r.type==='Основной',img=(r.thumb||'');
  d.innerHTML=`<div class="dhead"><div class="cv">${img?`<img src="${esc(img)}" alt="">`:''}</div><div style="min-width:0"><span class="pill v-${r.status==='posted'?'none':m?'good':'wait'}">${r.status==='posted'?'выложен '+esc(r.postedDate||''):esc(r.type)}</span><h3 id="dTitle">${esc(r.id)} · ${esc(r.name||r.about||(r.l||'').replace(/\n/g,' ')||(r.cap||'').split('\n')[0].slice(0,60)||'без названия')}</h3><div class="sub">${r.date?esc(dRu(r.date))+', '+esc(r.time)+' по Дубаю':''}</div></div><button class="close" type="button" id="dClose" aria-label="Закрыть">×</button></div>
  <div class="sec"><h4>Как выкладывать</h4><p class="m">${m?'Обычная публикация в профиль, «Пробный ролик» не включать. Продублировать в Facebook':'В Instagram включить «Пробный ролик». В Facebook не дублировать'}</p>${r.note?`<div class="rec2" style="border-left:3px solid var(--bad)"><b>Важно</b>${esc(r.note)}</div>`:''}</div>
  <div class="sec"><h4>Обложка</h4><div class="covrow"><div class="cv2">${img?`<img src="${esc(img)}" alt="Обложка">`:''}</div><div><p class="m">Текст на обложке: <b>${esc(r.w||'')} ${esc(r.l||'')}</b></p>${img?'<button class="btn ghost" type="button" id="qdl">Скачать обложку</button>':''}</div></div></div>
  <div class="sec"><h4>Подпись</h4><div class="captext">${esc(r.cap||'').replace(/\n/g,'<br>')}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn ghost" type="button" id="qcp">Скопировать подпись</button>${r.status==='posted'?'<button class="btn ghost" type="button" id="qun">Вернуть в план</button>':'<button class="btn" type="button" id="qpo">Выложил</button>'}</div></div>
  <div class="sec"><h4>Где видео</h4><p class="m">Full HD на Mac: ${esc(r.folder||'')}</p>${safeU(r.drive)?`<p class="m"><a href="${esc(safeU(r.drive))}">Исходник на Google Диске</a></p>`:''}</div>
  ${r.core?`<div class="sec"><h4>О чём ролик</h4><p class="m">${esc(r.core)}</p></div>`:''}`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;
  const g=id=>document.getElementById(id);
  g('qcp').onclick=async()=>{try{await navigator.clipboard.writeText(r.cap||'');qToast('Подпись скопирована')}catch(_){qToast('Не скопировалось, выдели текст вручную')}};
  if(g('qpo'))g('qpo').onclick=()=>setLive(r,'posted');
  if(g('qun'))g('qun').onclick=()=>setLive(r,'plan');
  let FULL='';FB.get('covers/'+r.key).then(c=>{if(c&&c.data){FULL=c.data;d.querySelectorAll('.cv img,.cv2 img').forEach(i=>i.src=c.data)}}).catch(()=>{});
  if(g('qdl'))g('qdl').onclick=()=>{const u=FULL||img;if(!u){qToast('Обложка ещё грузится');return}if(window.saveFile&&u.startsWith('data:')){window.saveFile(window.dataFile(u,(r.id||r.key)+' обложка.jpg'),u);return}const a=document.createElement('a');a.href=u;a.download=r.key+'_обложка.jpg';document.body.append(a);a.click();a.remove()};
}
async function setLive(r,st){if(!LDB){qToast('База недоступна');return}
  // отклик сразу: кнопка показывает, что идёт, потом результат; карточка закрывается, ролик уходит из «Сегодня и просрочено»
  const btn=document.getElementById(st==='posted'?'qpo':'qun'),was=btn&&btn.textContent;if(btn){btn.disabled=true;btn.textContent=st==='posted'?'Отмечаю…':'Возвращаю…'}
  const ok=await setLive0(r,st);if(!btn)return;
  if(ok){btn.textContent=st==='posted'?'Выложен':'Снова в плане';btn.classList.add('done');setTimeout(()=>{if(document.getElementById('drawer').contains(btn))closeCard()},900)}
  else{btn.disabled=false;btn.textContent=was}}
async function setLive0(r,st){
  if(st==='posted'&&r.status==='posted'){qToast('Уже выложен '+(r.postedDate||''));return}
  const d=new Date(),pd=p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.'+d.getFullYear();
  try{await LDB.doc('reels/'+r.key).update(st==='posted'?{status:'posted',postedDate:pd,postedAt:d.toISOString()}:{status:'plan',postedDate:'',postedAt:''});qToast(st==='posted'?r.id+' отмечен: выложен':r.id+' снова в плане');return true}catch(e){qToast('Не сохранилось: '+((e&&e.code)||'ошибка'));return false}}
document.getElementById('qwrap').addEventListener('click',e=>{
  const f=e.target.closest('[data-qf]');if(f){QF=f.dataset.qf;renderQueue();return}
  const dy=e.target.closest('[data-day]');if(dy){const c=document.querySelector(`#qwrap .qb[data-r] .qid`);const t=[...document.querySelectorAll('#qwrap .qb[data-r]')].find(b=>{const r=LIVE.find(x=>x.key===b.dataset.r);return r&&r.date===dy.dataset.day});if(t)t.scrollIntoView({behavior:'smooth',block:'center'});return}
  const c=e.target.closest('[data-r]');if(c)openLive(c.dataset.r)});



/* ===== Формат: список роликов ===== */
function openFormat(name){const l=(name==='__q'?P.posts.filter(p=>!p.pending&&p.v!=='none'&&/(Кост|Константин)[^?]*\?|подскаж|спрашивал/i.test(p.cap||'')):name==='__t'?P.posts.filter(p=>p.type==='Пробный'&&p.v==='good'&&!p.format):P.posts.filter(p=>p.format===name&&!p.pending&&p.v!=='none')).sort((a,b)=>b.dt-a.dt);
  const[s,t,w,m]=fmtStatus(l);const title=name==='__q'?'«Вопрос Косте» (кандидат)':name==='__t'?'Пробные хиты без формата':name;
  const d=document.getElementById('drawer');
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill f-${s}">${t}</span><h3 id="dTitle">${esc(title)}</h3><p class="m">${w}</p></div><button class="close" type="button" id="dClose" aria-label="Закрыть">×</button></div>
  <div class="sec"><h4>Медианы формата</h4><div class="fsc">${['att','spr','gro'].filter(k=>k!=='gro'||P.hasGrowth).map(k=>`<span>${SCORES[k]}${chip(m[k],LVL[LEVEL(m[k])])}</span>`).join('')}<span>Зашли<b>${l.filter(p=>p.v==='good').length} из ${l.length}</b></span></div></div>
  <div class="sec"><h4>Ролики формата — тест по порядку выхода</h4>${l.map((p,i)=>`<button type="button" class="frow2" data-i="${p.i}"><span class="n">${l.length-i}</span><span class="cv">${p.img?`<img src="${p.img}" alt="">`:''}</span><span class="t"><b>${esc(p.cap||'')}</b><small>${dshort(p.dt)} · ${p.dur?Math.round(p.dur)+' с':''}${p.type&&p.type!=='Основной'?' · '+esc(p.type):''}</small></span><span class="s">${chip(p.att,'')}${chip(p.spr,'')}${P.hasGrowth?chip(p.gro,''):''}</span><span class="pill v-${p.v}">${ST[p.v]}</span></button>`).join('')}</div>
  <p class="mutednote">Метки: внимание · распространение · рост. Клик по ролику — его карточка.</p>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard}
document.getElementById('fmts').addEventListener('click',e=>{const c=e.target.closest('[data-f]');if(c)openFormat(c.dataset.f)});
document.getElementById('drawer').addEventListener('click',e=>{const r=e.target.closest('.frow2');if(r)openCard(P.posts[+r.dataset.i])});





/* ===================== CRM: клиенты, задачи, встречи, сценарии ===================== */
var CL={},TASKS=[],NOTES=[],SCRIPTS=[],CUR='ko',TF='open',TWHO='',PEOPLE=['Роберт','Антон','Ирина','Полина','Айхан','Денис','Костя','Клиент'];
const STATS_VIEWS=['cockpit','formats','queue','gloss'];
const SST=[['idea','Идея'],['ready','Готов к съёмке'],['shot','Снят'],['edited','Смонтирован'],['posted','Выложен']];
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ruDate=s=>{if(!s)return '';const[y,m,d]=s.split('-').map(Number);return d+' '+MONTHS[m-1]+(y!==2026?' '+y:'')};
const linkOk=u=>typeof u==='string'&&/^https:\/\//.test(u);
function cToast(t){qToast(t)}
function clientName(){return (CL[CUR]&&CL[CUR].name)||(PROJ[CUR]&&PROJ[CUR].name)||''}
function isOwner(){return window.FB&&FB.isOwner}

/* --- переключение клиента --- */
// Склад показывает ролики только выбранного клиента: у роликов без пометки клиента — Костя
var LIVE_ALL=null;const mineReels=()=>LIVE_ALL?LIVE_ALL.filter(r=>(r.client||'ko')===CUR):null;
function setProject(id){if(window.FB&&FB.can&&!FB.can(id))return;CUR=id;try{localStorage.setItem('kp-proj',id)}catch(_){}if(LIVE_ALL)LIVE=mineReels();if(window.__reelsSub)window.__reelsSub();
  const hasStats=!!PROJ[id];
  if(hasStats) setProjectStats(id);
  document.querySelectorAll('.proj').forEach(b=>b.classList.toggle('on',b.dataset.p===id));
  document.querySelectorAll('#nav [data-v]').forEach(b=>{if(STATS_VIEWS.includes(b.dataset.v))b.hidden=!hasStats});
  if(!hasStats&&STATS_VIEWS.includes(VIEW)) goView('overview');
  document.getElementById('srcNote').textContent=hasStats?P.src:'';
  renderCRM();setTitle();}
function goView(v){if(STATS_VIEWS.includes(v)&&!PROJ[CUR])v='overview';VIEW=v;document.querySelectorAll('#nav [data-v]').forEach(x=>x.classList.toggle('on',x.dataset.v===v));
  document.querySelectorAll('.view').forEach(s=>s.hidden=s.id!=='v-'+v);closeCard();setTitle();renderCRM()}
const TT2={overview:'Обзор',tasks:'Задачи',notes:'Встречи и заметки',scripts:'Сценарии',settings:'Настройки'};
function setTitle(){const t=document.getElementById('title'),s=document.getElementById('subtitle');
  if(TT2[VIEW]){t.textContent=TT2[VIEW];s.textContent=VIEW==='settings'?'Доступ команды, копия данных':VIEW==='leads'?'Мой бизнес: обращения, сделки, документы':['library','reflib','method'].includes(VIEW)?'Общее для всех клиентов':clientName();return}
  t.textContent=TT[VIEW][0];s.textContent=TT[VIEW][1]()}
document.getElementById('nav').addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b&&TT2[b.dataset.v])goView(b.dataset.v)},true);

function renderSidebar(){const el=document.querySelector('.projects');const ids=Object.keys(CL).sort((a,b)=>(CL[a].order||99)-(CL[b].order||99));
  el.innerHTML=ids.map(id=>{const c=CL[id];const open=TASKS.filter(t=>t.client===id&&!t.done).length;
    return `<button class="proj${id===CUR?' on':''}" type="button" data-p="${esc(id)}"><span class="av">${esc(c.initials||c.name.slice(0,2))}</span><span>${esc(c.name)}<small>${esc([c.handle,open?'задач '+open:''].filter(Boolean).join(' · '))}</small></span></button>`}).join('')+
  (isOwner()?'<button class="proj" type="button" id="addClient"><span class="av">+</span><span>Новый клиент</span></button>':'');
  const a=document.getElementById('addClient');if(a)a.onclick=()=>editClient(null);}
function renderCRM(){renderSidebar();
  if(VIEW==='overview')renderOverview();else if(VIEW==='tasks')renderTasks();else if(VIEW==='notes')renderNotes();else if(VIEW==='scripts')renderScripts();else if(VIEW==='settings')renderSettings();else if(VIEW==='today'&&window.renderToday)renderToday();}

/* --- обзор --- */
function renderOverview(){const c=CL[CUR]||{name:clientName()},el=document.getElementById('ovwrap');
  const tk=TASKS.filter(t=>t.client===CUR),open=tk.filter(t=>!t.done),late=open.filter(t=>t.due&&t.due<todayISO());
  const sc=SCRIPTS.filter(s=>s.client===CUR),inwork=sc.filter(s=>s.status!=='posted'),nt=NOTES.filter(n=>n.client===CUR).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  let reels='';if(LIVE&&LIVE.length){const pk=LIVE.filter(r=>r.date);const today=pk.filter(r=>r.date===tKey());reels=`<div class="kpi glass clk" data-go="queue"><div class="k">Выкладка сегодня</div><div class="v">${today.filter(r=>r.status==='plan').length}</div><div class="s">${today.length?'осталось из '+today.length:'на сегодня ничего'}${(()=>{const late=pk.filter(r=>r.status==='plan'&&r.date<tKey()).length;return late?` · <span style="color:var(--bad)">просрочено ${late}</span>`:''})()}</div></div>`}
  const links=(c.links||[]).filter(l=>linkOk(l.url));
  el.innerHTML=`<div class="kpis"><div class="kpi glass clk" data-go="tasks"><div class="k">Открытых задач</div><div class="v">${open.length}</div><div class="s">${late.length?'<span style="color:var(--bad)">просрочено '+late.length+'</span>':'просрочек нет'}</div></div>
   <div class="kpi glass clk" data-go="scripts"><div class="k">Сценарии в работе</div><div class="v">${inwork.length}</div><div class="s">идей ${sc.filter(s=>s.status==='idea').length}</div></div>
   <div class="kpi glass clk" data-go="notes"><div class="k">Встречи и заметки</div><div class="v">${nt.length}</div><div class="s">${nt[0]?'последняя '+esc(ruDate(nt[0].date)):'пока нет'}</div></div>${reels}</div>
  <div class="grid2"><div class="panel glass"><div class="ph"><div><h2>${esc(c.name||'')}</h2><div class="sub">${esc(c.handle||'')}</div></div>${isOwner()?'<button class="btn ghost" type="button" id="edc">Изменить</button>':''}</div>
     ${c.about?`<p class="m" style="white-space:pre-wrap;margin:0 0 12px">${esc(c.about)}</p>`:''}
     <div class="lbl" style="padding:0;margin:6px 0">Материалы</div>${links.length?`<div class="links">${links.map(l=>`<a class="lnk" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.t||l.url)}</a>`).join('')}</div>`:'<p class="m">Ссылок пока нет: стратегия, папка на Диске, Trello, таблица</p>'}</div>
   <div class="panel glass"><div class="ph"><h2>Ближайшие задачи</h2><button class="btn ghost" type="button" data-go="tasks">Все задачи</button></div>
     ${open.sort(byDue).slice(0,7).map(taskRow).join('')||'<p class="m">Открытых задач нет</p>'}</div></div>
  <div class="grid2"><div class="panel glass"><div class="ph"><h2>Последние встречи</h2><button class="btn ghost" type="button" data-go="notes">Все</button></div>${nt.slice(0,4).map(noteCard).join('')||'<p class="m">Пока пусто</p>'}</div>
   <div class="panel glass"><div class="ph"><h2>Сценарии в работе</h2><button class="btn ghost" type="button" data-go="scripts">Все</button></div>${inwork.slice(0,6).map(scriptCard).join('')||'<p class="m">Пока пусто</p>'}</div></div>`;
  const e=document.getElementById('edc');if(e)e.onclick=()=>editClient(CUR);}
document.addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g&&!e.target.closest('[data-t],[data-n],[data-s]')){goView(g.dataset.go)}});

function editClient(id){const c=id?CL[id]:{name:'',handle:'',about:'',links:[]};const d=document.getElementById('drawer');
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${id?'Клиент':'Новый клиент'}</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="c_name" value="${esc(c.name||'')}"></label><label>Аккаунт или подпись<input id="c_handle" value="${esc(c.handle||'')}"></label>
   <label>Коротко о проекте<textarea id="c_about" rows="5">${esc(c.about||'')}</textarea></label>
   <label>Материалы — по строке: Название | https://ссылка<textarea id="c_links" rows="8">${esc((c.links||[]).map(l=>(l.t||'')+' | '+l.url).join('\n'))}</textarea></label>
   <button class="btn" type="button" id="c_save">Сохранить</button></div>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;
  document.getElementById('c_save').onclick=async()=>{const v=k=>document.getElementById(k).value.trim();
    const links=v('c_links').split('\n').map(s=>s.split('|')).filter(p=>p.length>=2).map(p=>({t:p[0].trim(),url:p.slice(1).join('|').trim()})).filter(l=>linkOk(l.url));
    const data={name:v('c_name')||'Без названия',handle:v('c_handle'),about:v('c_about'),links};
    if(!data.initials)data.initials=data.name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const nid=id||('c'+Date.now().toString(36));await FB.set('clients/'+nid,{...(id?CL[id]:{order:Object.keys(CL).length+1}),...data});closeCard();cToast('Сохранено');if(!id)setProject(nid)}}

/* --- задачи --- */
// порядок в группе: сначала метка срочности («Срочно», потом «Важно»), дальше ручной порядок (перетаскивание), новая задача — сверху
const urg=t=>{const l=t.labels||[];return l.includes('urgent')?0:l.includes('important')?1:2};
const byDue=(a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||(a.createdAt||'').localeCompare(b.createdAt||'');
function taskRow(t){const late=!t.done&&t.due&&t.due<todayISO();const cl=(t.checklist||[]);const cd=cl.filter(x=>x.done).length;
  return `<div class="trow${t.done?' done':''}" data-t="${esc(t.id)}"><button type="button" class="tchk${t.done?' on':''}" data-tc="${esc(t.id)}" aria-label="Готово"></button>
   <span class="tt"><b>${esc(t.title)}</b><small>${t.who?esc(t.who)+' · ':''}${t.due?`<span${late?' style="color:var(--bad)"':''}>${esc(ruDate(t.due))}</span>`:'без срока'}${cl.length?` · ${cd}/${cl.length}`:''}${t.source?' · из встречи':''}</small></span></div>`}
function renderTasks(){const el=document.getElementById('tkwrap');const all=TASKS.filter(t=>t.client===CUR&&(!TWHO||t.who===TWHO));
  const list=all.filter(t=>TF==='all'||(TF==='open'?!t.done:t.done));const td=todayISO(),wk=new Date(Date.now()+7*864e5).toISOString().slice(0,10);
  const groups=TF==='done'?[['Сделано',list]]:[['Просрочено',list.filter(t=>!t.done&&t.due&&t.due<td)],['Сегодня',list.filter(t=>!t.done&&t.due===td)],['На неделе',list.filter(t=>!t.done&&t.due>td&&t.due<=wk)],['Позже',list.filter(t=>!t.done&&t.due>wk)],['Без срока',list.filter(t=>!t.done&&!t.due)],['Сделано',list.filter(t=>t.done)]];
  el.innerHTML=`<div class="panel glass"><form class="addrow" id="tkadd"><input id="tk_t" placeholder="Новая задача" required><select id="tk_w"><option value="">Кто</option>${PEOPLE.map(p=>`<option>${esc(p)}</option>`).join('')}</select><input id="tk_d" type="date"><button class="btn" type="submit">Добавить</button></form>
   <div class="toolbar" style="margin-top:12px"><div class="seg2" id="tkf">${[['open','Открытые'],['done','Сделанные'],['all','Все']].map(([k,t])=>`<button type="button" data-tf="${k}" class="${TF===k?'on':''}">${t}</button>`).join('')}</div>
   <select class="chip" id="tkwho"><option value="">Все люди</option>${PEOPLE.map(p=>`<option ${TWHO===p?'selected':''}>${esc(p)}</option>`).join('')}</select></div></div>
   ${groups.filter(g=>g[1].length).map(([h,l])=>`<div class="panel glass tgroup" data-grp="${esc(h)}"><div class="ph"><h2>${h}</h2><span class="cn">${l.length}</span></div>${l.sort((a,b)=>urg(a)-urg(b)||(a.ord??1e12)-(b.ord??1e12)||byDue(a,b)).map(taskRow).join('')}</div>`).join('')||'<div class="panel glass"><p class="m">Задач нет</p></div>'}`;
  document.getElementById('tkadd').onsubmit=async e=>{e.preventDefault();const t=document.getElementById('tk_t').value.trim();if(!t)return;
    const ords=TASKS.filter(x=>x.client===CUR&&typeof x.ord==='number').map(x=>x.ord);
    await FB.add('tasks',{client:CUR,title:t,who:document.getElementById('tk_w').value,due:document.getElementById('tk_d').value,done:false,checklist:[],ord:Math.min(0,...ords)-10,createdAt:new Date().toISOString()});cToast('Задача добавлена — она сверху')};
  document.getElementById('tkf').onclick=e=>{const b=e.target.closest('[data-tf]');if(b){TF=b.dataset.tf;renderTasks()}};
  document.getElementById('tkwho').onchange=e=>{TWHO=e.target.value;renderTasks()};}
document.addEventListener('click',async e=>{const c=e.target.closest('[data-tc]');if(c){e.stopPropagation();const t=TASKS.find(x=>x.id===c.dataset.tc);if(t)await FB.update('tasks/'+t.id,{done:!t.done,doneAt:!t.done?new Date().toISOString():''});return}
  const r=e.target.closest('[data-t]');if(r)openTask(r.dataset.t)});
function openTask(id){const t=TASKS.find(x=>x.id===id);if(!t)return;const d=document.getElementById('drawer');const src=t.source&&NOTES.find(n=>n.id===t.source);
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill ${t.done?'v-good':'v-wait'}">${t.done?'сделано':'в работе'}</span><h3 id="dTitle">Задача</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Задача<textarea id="t_title" rows="2">${esc(t.title)}</textarea></label>
   <div class="grid2" style="gap:10px"><label>Кто<select id="t_who"><option value="">—</option>${PEOPLE.map(p=>`<option ${t.who===p?'selected':''}>${esc(p)}</option>`).join('')}</select></label><label>Срок<input id="t_due" type="date" value="${esc(t.due||'')}"></label></div>
   <label>Заметки<textarea id="t_notes" rows="4">${esc(t.notes||'')}</textarea></label></div>
   <div class="sec"><h4>Чек-лист</h4><div id="t_cl">${(t.checklist||[]).map((x,i)=>`<div class="clrow"><button type="button" class="tchk${x.done?' on':''}" data-ci="${i}"></button><span${x.done?' style="text-decoration:line-through;color:var(--ink-3)"':''}>${esc(x.t)}</span><button type="button" class="q" data-cd="${i}">×</button></div>`).join('')}</div>
   <form class="addrow" id="t_cladd"><input id="t_clt" placeholder="Пункт чек-листа"><button class="btn ghost" type="submit">+</button></form></div>
   ${src?`<div class="sec"><h4>Источник</h4><button type="button" class="btn ghost" data-n="${esc(src.id)}">${esc(src.title||'встреча')} · ${esc(ruDate(src.date))}</button></div>`:''}
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="t_save">Сохранить</button><button class="btn ghost" type="button" id="t_done">${t.done?'Вернуть в работу':'Готово'}</button><button class="btn ghost" type="button" id="t_del">Удалить</button></div>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  g('t_save').onclick=async()=>{await FB.update('tasks/'+id,{title:g('t_title').value.trim(),who:g('t_who').value,due:g('t_due').value,notes:g('t_notes').value});cToast('Сохранено')};
  g('t_done').onclick=async()=>{await FB.update('tasks/'+id,{done:!t.done,doneAt:!t.done?new Date().toISOString():''});closeCard()};
  g('t_del').onclick=async()=>{if(g('t_del').dataset.sure){await FB.del('tasks/'+id);closeCard();cToast('Удалено')}else{g('t_del').dataset.sure=1;g('t_del').textContent='Точно удалить?'}};
  g('t_cladd').onsubmit=async e=>{e.preventDefault();const v=g('t_clt').value.trim();if(!v)return;await FB.update('tasks/'+id,{checklist:[...(t.checklist||[]),{t:v,done:false}]})};
  g('t_cl').onclick=async e=>{const ci=e.target.closest('[data-ci]'),cd=e.target.closest('[data-cd]');const cl=(t.checklist||[]).map(x=>({...x}));
    if(ci){cl[+ci.dataset.ci].done=!cl[+ci.dataset.ci].done;await FB.update('tasks/'+id,{checklist:cl})}if(cd){cl.splice(+cd.dataset.cd,1);await FB.update('tasks/'+id,{checklist:cl})}};}

/* --- встречи и заметки --- */
const FILTER_PROMPT=`Обработай транскрибацию по моему фильтру обработки транскрибаций. Проект: {CLIENT}. Тип записи: {KIND}. Название: {TITLE}. Дата: {DATE}. Люди в команде: {PEOPLE}.
Если чего-то из контекста не хватает, определи из текста и пометь как допущение.

ПОДГОТОВКА: размечай спикеров (неясное — [спикер?]), ошибки распознавания исправляй по смыслу, неуверенные слова — [неразборчиво], в цитатах слова человека не меняй.

ПРАВИЛА:
1. Цитаты только дословно (Voice of Customer).
2. Каждый вывод из четырёх частей: цитата дословно → что с этим делать и как применить → на чём основано (книга, автор, фреймворк) → как это работает сегодня для сайта/SEO, YouTube, Instagram/Reels, форм, возражений.
3. Помечай [факт], [мнение], [гипотеза]. Гипотезы не доказывают спрос (The Mom Test).
4. Ничего не выдумывай. Нет в записи — пиши «в записи не прозвучало».
5. Слабые места, противоречия и пустые обещания называй прямо, в том числе мои.
6. Пустую линзу отмечай одной строкой «не применимо к этой записи».
Глубина по типу: брифинг — линзы 1–5, задачи, применение в КП; презентация КП — возражения, реакция клиента, мои сильные и слабые места; монолог для контента — голос клиента, StoryBrand, Made to Stick, нарезка; рабочий созвон — резюме, решения, задачи, идеи; подкаст/интервью — смыслы, цитаты для Reels, рубрики.

ОТЧЁТ В ТАКОМ ПОРЯДКЕ:
1. Микро-резюме (3–4 строки): проект, клиент, тип записи, задача встречи, дата.
2. Главное в одном абзаце (пирамида Минто).
3. Анализ по линзам, только те, что дали результат: 1 JTBD (Кристенсен, Моеста), 2 Value Proposition Canvas (Остервальдер), 3 Карта эмпатии (Грей), 4 Голос клиента (Вибе), 5 Уровень осведомлённости (Шварц), 6 Позиционирование (Данфорд), 7 Фильтр правды (Фицпатрик), 8 Глубина проблемы SPIN (Рэкхем), 9 Возражения и страхи, 10 StoryBrand (Миллер), 11 Липкие идеи SUCCESs (Хит), 12 Рубрики и нарезка (Вайнерчук). Для брифингов и КП — мои сильные и слабые стороны в разговоре и названные конкуренты.
4. Банк цитат: 10–20 дословных фраз и куда применить (заголовок, рилс, КП, сайт).
5. Решения — только явные договорённости.
6. Задачи: кто — что (следующее физическое действие, GTD) — срок — статус. Ответственный не прозвучал — «не назначен».
7. Идеи «когда-нибудь / может быть»: идея, кто предложил, к чему относится.
8. Открытые вопросы: что не выяснили и у кого уточнить.
9. Применение по каналам: КП, сайт и SEO, YouTube, Instagram/Reels (тексты через мой промпт заголовков, подпись не раскрывает суть ролика), формы, возражения — только то, для чего есть материал.
Перед выдачей проверь по чек-листу: резюме понятно без записи, цитаты сверены, у рекомендаций есть источник, факты/мнения/гипотезы помечены, нет выдуманного, у задач есть ответственный и действие, идеи отделены от задач.

В САМОМ КОНЦЕ добавь блок для пульта строго в таком виде, без оформления:
ДЛЯ ПУЛЬТА
ВЫВОДЫ:
- главный вывод
ЗАДАЧИ:
- Имя: что сделать (Имя из списка людей или «не назначен»)
ИДЕИ ДЛЯ КОНТЕНТА:
- тема ролика или формат
ВОПРОСЫ НА СЛЕДУЮЩУЮ ВСТРЕЧУ:
- вопрос

ТРАНСКРИБАЦИЯ:
`;
function noteCard(n){const tc=TASKS.filter(t=>t.source===n.id).length;return `<div class="nrow" data-n="${esc(n.id)}"><b>${esc(n.title||'Без названия')}</b><small>${esc(ruDate(n.date))} · ${esc(n.kind||'')}${n.summary?' · есть выводы':' · без выводов'}${tc?' · задач '+tc:''}</small></div>`}
function renderNotes(){const el=document.getElementById('ntwrap');const nt=NOTES.filter(n=>n.client===CUR).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  el.innerHTML=`<div class="panel glass"><form id="ntadd" class="ctl" style="margin:0"><div class="addrow"><select id="nt_k"><option>Встреча</option><option>Созвон с клиентом</option><option>Заметка</option></select><input id="nt_d" type="date" value="${todayISO()}"><input id="nt_t" placeholder="Название" required></div>
   <textarea id="nt_x" rows="5" placeholder="Вставь транскрибацию или текст заметки"></textarea><div class="addrow"><label class="btn ghost" style="cursor:pointer">Загрузить файл<input id="nt_f" type="file" accept=".txt,.md,.srt,.vtt,.pdf,.docx,.rtf,.html,.htm,.csv,.json,text/*,audio/*,video/*" hidden></label><button class="btn" type="submit">Сохранить</button></div></form></div>
   <div class="panel glass">${nt.map(noteCard).join('')||'<p class="m">Пока пусто</p>'}</div>`;
  document.getElementById('nt_f').onchange=async e=>{const f=e.target.files[0];if(!f)return;let tx='';try{cToast('Читаю файл…');tx=await readAnyFile(f)}catch(err){cToast(err.message||'Не получилось прочитать файл');e.target.value='';return}document.getElementById('nt_x').value=tx;const t=document.getElementById('nt_t');if(!t.value)t.value=f.name.replace(/\.[^.]+$/,'')};
  document.getElementById('ntadd').onsubmit=async e=>{e.preventDefault();const g=x=>document.getElementById(x);
    await FB.add('notes',{client:CUR,kind:g('nt_k').value,date:g('nt_d').value,title:g('nt_t').value.trim(),text:g('nt_x').value.slice(0,700000),summary:'',createdAt:new Date().toISOString()});cToast('Сохранено')};}
document.addEventListener('click',e=>{const r=e.target.closest('[data-n]');if(r)openNote(r.dataset.n)});
function openNote(id){const n=NOTES.find(x=>x.id===id);if(!n)return;const d=document.getElementById('drawer');const tk=TASKS.filter(t=>t.source===id);
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill v-wait">${esc(n.kind||'')}</span><h3 id="dTitle">${esc(n.title||'')}</h3><div class="sub">${esc(ruDate(n.date))}</div></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="sec"><h4>Выводы</h4><textarea id="n_sum" rows="8" class="wide">${esc(n.summary||'')}</textarea><button class="btn ghost" type="button" id="n_save">Сохранить выводы</button></div>
   <div class="sec"><h4>Разбор через Claude</h4><p class="m">1. Скопируй промпт с текстом и вставь в чат с Claude. 2. Ответ вставь сюда и нажми «Разложить» — выводы, задачи и идеи сами встанут по местам.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn ghost" type="button" id="n_cp">Скопировать промпт</button></div>
    <textarea id="n_ans" rows="6" class="wide" placeholder="Вставь ответ Claude"></textarea><button class="btn" type="button" id="n_parse">Разложить</button></div>
   ${tk.length?`<div class="sec"><h4>Задачи из встречи</h4>${tk.map(taskRow).join('')}</div>`:''}
   <div class="sec"><details><summary>Текст целиком</summary><div class="captext" style="max-height:50vh;overflow:auto;white-space:pre-wrap">${esc(n.text||'')}</div></details></div>
   <button class="btn ghost" type="button" id="n_del">Удалить</button>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  g('n_save').onclick=async()=>{await FB.update('notes/'+id,{summary:g('n_sum').value});cToast('Сохранено')};
  g('n_cp').onclick=async()=>{const p=FILTER_PROMPT.replace('{CLIENT}',clientName()).replace('{PEOPLE}',PEOPLE.join(', ')).replace('{KIND}',n.kind||'').replace('{TITLE}',n.title||'').replace('{DATE}',ruDate(n.date)||'')+(n.text||'');try{await navigator.clipboard.writeText(p);cToast('Промпт скопирован')}catch(_){cToast('Не скопировалось')}};
  g('n_parse').onclick=async()=>{const r=parseAnswer(g('n_ans').value);if(!r.found){cToast('Не нашёл разделы ВЫВОДЫ / ЗАДАЧИ');return}
    const sum=r.report?r.report:[r.sum.length?'Выводы:\n'+r.sum.map(x=>'- '+x).join('\n'):'',r.q.length?'Вопросы на следующую встречу:\n'+r.q.map(x=>'- '+x).join('\n'):''].filter(Boolean).join('\n\n');
    await FB.update('notes/'+id,{summary:sum});
    r.tasks=freshTasks(r.tasks,id);r.ideas=freshIdeas(r.ideas,id);
    for(const t of r.tasks)await FB.add('tasks',{client:CUR,title:t.title,who:t.who,due:t.due||'',done:false,checklist:[],source:id,createdAt:new Date().toISOString()});
    for(const s of r.ideas)await FB.add('scripts',{client:CUR,title:s,status:'idea',text:'',source:id,createdAt:new Date().toISOString()});
    cToast(`Выводы сохранены. Новых задач ${r.tasks.length} — они в «Задачах», новых идей ${r.ideas.length} — в «Сценариях»`);openNote(id)};
  g('n_del').onclick=async()=>{if(g('n_del').dataset.sure){await FB.del('notes/'+id);closeCard()}else{g('n_del').dataset.sure=1;g('n_del').textContent='Точно удалить?'}};}
// срок из текста задачи: «5 декабря», «до 5 декабря», «к 05.12», «до 5.12.2026»
function dueOf(t){const M=['январ','феврал','март','апрел','ма','июн','июл','август','сентябр','октябр','ноябр','декабр'];const y0=new Date().getFullYear(),now=todayISO();let d=null,mo=null,y=null;
  let m=String(t).match(/(?:^|[\s(])(\d{1,2})[.\/](\d{1,2})(?:[.\/](\d{2,4}))?/i);if(m){d=+m[1];mo=+m[2];y=m[3]?(+m[3]<100?2000+ +m[3]:+m[3]):null}
  else{m=String(t).match(/(?:^|[\s(])(\d{1,2})\s+([а-яё]+)/i);if(m){const i=M.findIndex((x,k)=>m[2].toLowerCase().startsWith(x)&&(k!==4||/^ма[яй]/i.test(m[2])));if(i>=0){d=+m[1];mo=i+1}}}
  if(!d||!mo||mo>12||d>31)return'';let iso=`${y||y0}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`;if(!y&&iso<now)iso=`${y0+1}`+iso.slice(4);return iso}
// задачи и идеи из встречи без повторов, если «Разложить» нажали ещё раз
const normT=x=>String(x||'').toLowerCase().replace(/[^а-яёa-z0-9]/g,'');
function freshTasks(list,src){return list.filter(t=>!TASKS.some(x=>x.source===src&&normT(x.title)===normT(t.title)))}
function freshIdeas(list,src){return list.filter(t=>!SCRIPTS.some(x=>x.source===src&&normT(x.title)===normT(t)))}
function parseAnswer(txt){txt=String(txt);const out={sum:[],tasks:[],ideas:[],q:[],found:false,report:''};let sec=null;const mk=txt.search(/^\s*[*#\s]*ДЛЯ ПУЛЬТА/mi);if(mk>=0){out.report=txt.slice(0,mk).trim();txt=txt.slice(mk)}
  for(const raw of String(txt).split('\n')){const l=raw.trim();if(!l)continue;const u=l.toUpperCase().replace(/[*#]/g,'');
    if(u.startsWith('ВЫВОДЫ')){sec='sum';out.found=true;continue}if(u.startsWith('ЗАДАЧИ')){sec='tasks';out.found=true;continue}
    if(u.startsWith('ИДЕИ')){sec='ideas';continue}if(u.startsWith('ВОПРОСЫ')){sec='q';continue}
    const item=l.replace(/\*\*|__|`/g,'').replace(/^[-•*\d.)\s]+/,'').trim();if(!item||!sec)continue;
    if(sec==='tasks'){const m=item.match(/^([А-ЯЁA-Z][\wА-Яа-яЁё]+)\s*:\s*(.+)$/);const t=m?{who:m[1],title:m[2]}:{who:'',title:item.replace(/^не назначен\s*:\s*/i,'')};t.due=dueOf(t.title);out.tasks.push(t)}else out[sec].push(item)}
  return out}

/* --- сценарии --- */
function scriptCard(s){return `<div class="nrow" data-s="${esc(s.id)}"><b>${esc(s.title||'Без названия')}</b><small>${esc((SST.find(x=>x[0]===s.status)||['',''])[1])}${s.format?' · '+esc(s.format):''}</small></div>`}
function renderScripts(){const el=document.getElementById('scwrap');const sc=SCRIPTS.filter(s=>s.client===CUR);
  el.innerHTML=`<div class="panel glass"><form class="addrow" id="scadd"><input id="sc_t" placeholder="Новый сценарий или идея" required><input id="sc_f" placeholder="Формат (необязательно)"><button class="btn" type="submit">Добавить</button></form></div>
   <div class="kanban sck">${SST.map(([k,t])=>{const l=sc.filter(s=>(s.status||'idea')===k);return `<div class="col glass"><h4>${t}<span>${l.length}</span></h4>${l.map(scriptCard).join('')}</div>`}).join('')}</div>`;
  document.getElementById('scadd').onsubmit=async e=>{e.preventDefault();const t=document.getElementById('sc_t').value.trim();if(!t)return;
    await FB.add('scripts',{client:CUR,title:t,format:document.getElementById('sc_f').value.trim(),status:'idea',text:'',createdAt:new Date().toISOString()});cToast('Добавлено')};}
document.addEventListener('click',e=>{const r=e.target.closest('[data-s]');if(r)openScript(r.dataset.s)});
function openScript(id){const s=SCRIPTS.find(x=>x.id===id);if(!s)return;const d=document.getElementById('drawer');
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">Сценарий</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="s_t" value="${esc(s.title||'')}"></label><div class="grid2" style="gap:10px"><label>Формат<input id="s_f" value="${esc(s.format||'')}"></label><label>Статус<select id="s_st">${SST.map(([k,t])=>`<option value="${k}" ${s.status===k?'selected':''}>${t}</option>`).join('')}</select></label></div>
   <label>Хук / вопрос в кадре<input id="s_h" value="${esc(s.hook||'')}"></label><label>Текст сценария<textarea id="s_x" rows="14">${esc(s.text||'')}</textarea></label>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="s_save">Сохранить</button><button class="btn ghost" type="button" id="s_del">Удалить</button></div></div>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  g('s_save').onclick=async()=>{await FB.update('scripts/'+id,{title:g('s_t').value.trim(),format:g('s_f').value.trim(),status:g('s_st').value,hook:g('s_h').value.trim(),text:g('s_x').value});cToast('Сохранено')};
  g('s_del').onclick=async()=>{if(g('s_del').dataset.sure){await FB.del('scripts/'+id);closeCard()}else{g('s_del').dataset.sure=1;g('s_del').textContent='Точно удалить?'}};}

/* --- настройки --- */
function renderSettings(){const el=document.getElementById('stwrap');
  el.innerHTML=`<div class="grid2"><div class="panel glass"><h2>Доступ команды</h2><p class="m">Человек входит через свой Google-аккаунт и видит только отмеченных клиентов: их задачи, встречи, сценарии, ролики и статистику. Чужих клиентов в его пульте нет совсем — база их не отдаёт.</p>
    ${isOwner()?`<div id="st_mem">${membersHTML()}</div><div class="toolbar" style="margin-top:10px"><input id="st_new" placeholder="почта Google" style="flex:1"><button class="btn" type="button" id="st_add">Добавить</button></div>`:`<p class="m">Тебе открыты: ${esc((FB.allowed||[]).map(id=>(CL[id]||{}).name||id).join(', '))}</p>`}
    <h2 style="margin-top:18px">Люди для задач</h2><textarea id="st_pp" rows="4" class="wide">${esc(PEOPLE.join('\n'))}</textarea><button class="btn ghost" type="button" id="st_pps">Сохранить список</button></div>
   <div class="panel glass">${isOwner()?'<h2>Копия данных</h2><p class="m">Скачай всё одним файлом: клиенты, задачи, встречи, сценарии, ролики. Каждую ночь мост сам кладёт копию на Мак и в закрытый репозиторий GitHub.</p><button class="btn" type="button" id="st_exp">Скачать копию</button>':''}
    ${isOwner()?`<h2 style="margin-top:18px">Импорт</h2><p class="m">Загрузка файла, который готовит Claude</p><label class="btn ghost" style="cursor:pointer">Выбрать файл импорта<input id="st_imp" type="file" accept=".json" hidden></label><p class="m" id="st_msg"></p>`:''}
    <p class="mutednote" style="margin-top:14px">Вы вошли как ${esc(FB.email||'')}. <a href="#" id="st_out">Выйти</a></p></div></div>`;
  const g=x=>document.getElementById(x);
  if(isOwner())bindMembers();
  g('st_pps').onclick=async()=>{const pp=g('st_pp').value.split('\n').map(s=>s.trim()).filter(Boolean);await FB.set('config/app',{people:pp});cToast('Сохранено')};
  if(g('st_exp'))g('st_exp').onclick=()=>FB.exportAll();
  if(g('st_imp'))g('st_imp').onchange=async e=>{const f=e.target.files[0];if(!f)return;g('st_msg').textContent='Импортирую…';try{const n=await FB.importAll(JSON.parse(await f.text()),m=>g('st_msg').textContent=m);g('st_msg').textContent='Готово: '+n+' записей. Обновляю страницу…';setTimeout(()=>location.reload(),1500)}catch(err){g('st_msg').textContent='Ошибка: '+err.message}};
  g('st_out').onclick=e=>{e.preventDefault();FB.signOut()};}

/* --- доступ команды по клиентам: members/{почта} = {clients:[id клиентов]} --- */
let MEM=null,MEMW=null;
function membersHTML(){if(!MEMW){MEMW=FB.watch('members',l=>{MEM=l;const b=document.getElementById('st_mem');if(b){b.innerHTML=membersHTML();bindMembers()}});}
  if(!MEM)return '<p class="m">Загружаю…</p>';
  const ids=Object.keys(CL).sort((a,b)=>(CL[a].order||99)-(CL[b].order||99));
  const legacy=(FB.access||[]).filter(e=>!MEM.some(m=>m._doc===e));
  const rows=MEM.map(m=>({e:m._doc,c:m.clients||[]})).concat(legacy.map(e=>({e,c:[],old:true})));
  return rows.length?rows.map(r=>`<div class="memrow" data-em="${esc(r.e)}"><div class="memh"><b>${esc(r.e)}</b>${r.old?'<small class="m">из старого списка — отметь клиентов, иначе доступа нет</small>':r.c.length?'':'<small class="m">клиенты не отмечены — доступа нет</small>'}<button type="button" class="btn ghost sm" data-memdel="${esc(r.e)}">Убрать доступ</button></div>
    <div class="memcl">${ids.map(id=>`<label class="chip${r.c.includes(id)?' on':''}"><input type="checkbox" data-memcl="${esc(id)}" ${r.c.includes(id)?'checked':''}> ${esc(CL[id].name||id)}</label>`).join('')}</div></div>`).join(''):'<p class="m">Пока доступ есть только у тебя</p>'}
function bindMembers(){const box=document.getElementById('st_mem');if(!box)return;
  box.querySelectorAll('.memrow').forEach(row=>{const em=row.dataset.em;
    row.querySelectorAll('[data-memcl]').forEach(cb=>cb.onchange=async()=>{const cl=[...row.querySelectorAll('[data-memcl]:checked')].map(x=>x.dataset.memcl);cb.parentElement.classList.toggle('on',cb.checked);
      try{await FB.set('members/'+em,{clients:cl,at:new Date().toISOString(),by:FB.email});cToast(cl.length?'Доступ: '+cl.map(id=>(CL[id]||{}).name||id).join(', '):'Доступ закрыт')}catch(e){cToast('Не сохранилось: '+(e.code||'ошибка'))}})});
  box.querySelectorAll('[data-memdel]').forEach(b=>b.onclick=async()=>{const em=b.dataset.memdel;try{await FB.del('members/'+em);FB.access=(FB.access||[]).filter(x=>x!==em);await FB.set('config/access',{emails:FB.access});box.innerHTML=membersHTML();bindMembers();cToast('Доступ убран: '+em)}catch(e){cToast('Не сохранилось: '+(e.code||'ошибка'))}});
  const add=document.getElementById('st_add');if(add)add.onclick=async()=>{const i=document.getElementById('st_new'),em=i.value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){cToast('Нужна почта Google');return}
    try{await FB.set('members/'+em,{clients:[],at:new Date().toISOString(),by:FB.email});i.value='';cToast('Добавлен. Отметь, каких клиентов он видит')}catch(e){cToast('Не сохранилось: '+(e.code||'ошибка'))}}}

/* --- данные из базы --- */
window.__crm={clients:l=>{CL={};l.forEach(c=>CL[c.id]=c);if(!CL[CUR]&&!PROJ[CUR])CUR=Object.keys(CL)[0]||'ko';renderCRM()},
  tasks:l=>{TASKS=l;renderCRM();const d=document.getElementById('drawer');if(!d.hidden&&d.querySelector('#t_cl')){/* keep open */}},
  notes:l=>{NOTES=l;renderCRM()},scripts:l=>{SCRIPTS=l;renderCRM()},people:p=>{if(p&&p.length)PEOPLE=p},
  reels:l=>{window.__reelsGot=true;LIVE_ALL=l.map(r=>({...r,key:r._doc,frame:r.thumb,thumb:r.coverThumb||r.thumb}));LIVE=mineReels();renderQueue();if(VIEW==='overview')renderOverview();if(VIEW==='today'&&window.renderToday)renderToday();if(VIEW==='cockpit'&&typeof renderInstr==='function')renderInstr()}};

// Склад грузится только у открытого клиента: ролики других клиентов в память пульта не попадают вообще.
// Это и изоляция клиентов (Антон в проекте Кости не видит чужого), и экономия дневного лимита базы
let RMINE=null,RCLI=null;
window.__reelsSub=function(){
  if(RCLI===CUR&&RMINE)return;if(RMINE)RMINE();RCLI=CUR;LIVE_ALL=[];LIVE=[];window.__reelsGot=false;
  RMINE=FB.watch('reels',l=>window.__crm.reels(l),null,[['client','==',CUR]])};
let start='ko';try{start=localStorage.getItem('kp-proj')||'ko'}catch(_){}
if(!FB.can(start))start=FB.isOwner?'ko':FB.allowed[0];
if(PROJ.ko&&FB.can('ko'))setProjectStats('ko');setProject(start);goView('overview');
/* Кабина пересчитывается при каждом открытии: иначе Склад оставался с состоянием на момент загрузки («…» или «пусто») */
(function(){const g=window.goView;window.goView=function(v){g(v);if(v==='cockpit'&&typeof renderInstr==='function')try{renderInstr()}catch(_){}}})();
