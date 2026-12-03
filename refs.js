/* KU Пульт — конкуренты и референсы.
   Методика из библиотеки Роберта (КЛОД → «Контент-стратегия для эксперта», этап «Рынок и конкуренты»: Николай Велижанин и курс «Миллионный рилс»).
   Конкуренты — по клиенту: вставляешь @ник, мост берёт из Instagram API подписчиков, просмотры каждого ролика, частоту, топ по скорости набора,
   Claude разбирает: форматы, чем продаёт, сильные и слабые стороны, золотые темы, чему учиться и в чём превзойти, идеи для клиента.
   Референсы — общая библиотека: ссылка на ролик + ник автора (или файл на Google Диске) → расшифровка, кадры первых секунд,
   разбор по таблице насмотренности (первые 3 секунды, ВИСП, проблема, ступень Ханта, CTA) и категориям Роберта.
   Любую графу можно поправить — правка запоминается, и следующие разборы учитывают твой взгляд.
   Библиотека референсов — отдельно от клиентов (refs с lib:true, без клиента): общая насмотренность Роберта.
   Из неё референс применяется к клиенту (копия у клиента + разбор с его паспортом), а удачный референс клиента отправляется в библиотеку */
(function(){
let COMP=[],REFS=[],WC=null,WCC=null,WR=null,TAB='comp',LIBR=[],WL=null,LQ='',LS='new',FIL={},FOPEN='';
// фильтры библиотеки: поля разбора (Claude выбирает значение из короткого списка) + длина ролика и год сохранения
// Фильтры: Claude иногда пишет в поле не одно слово, а целое описание («Нарезка из подкаста: вопрос женщины у микрофона…»).
// Поэтому каждое значение сводим к короткой категории: сначала берём то, что до скобки или двоеточия, длинное — раскладываем по ключевым словам
const FKIND=[[/сравнени| vs |сплит|разделенн/,'Сравнение'],[/закулис|бэкстейдж|bts/,'Бэкстейдж'],[/подкаст|интервью/,'Подкаст / интервью'],[/опрос/,'Уличный опрос'],[/мем|губк|чужого (видео|мульт)|перезалив/,'Мем / чужое видео'],[/сценк|скетч|в двух ролях/,'Сценка'],
  [/до и после/,'До и после'],[/реакци/,'Реакция'],[/переход|тренд/,'Переход / тренд'],[/анимац|мульт/,'Анимация'],[/влог|день из жизни/,'Влог'],
  [/обучени|урок|по шагам|разбор|инструкц/,'Обучение / разбор'],[/истори/,'История'],[/слайд|список|текстов|текст на экране|шаги/,'Текст на экране'],
  [/цитат|мотивац/,'Мотивация / цитата'],[/говорящ|в камеру|монолог|голова|поет|вокал/,'Говорящая голова'],[/pov|первого лица|на ходу|селфи|из движущ|с дрона/,'POV / на ходу'],[/фуд|предмет|распаков|руками|руки/,'Предметка / руки'],[/эдит|edit|монтаж|клип|нарезк|под музык|лукбук|шоукейс|имиджев|бренд/,'Эдит под музыку'],[/b-?roll|бролл|атмосфер|эстетич|сток|зарисовк|без реч|без слов/,'B-roll / атмосфера']];
const FSHOT=[[/b-?roll/,v=>/текст/.test(v)?'b-roll с текстом':/без голос|музык/.test(v)?'b-roll без голоса':'b-roll с голосом']];
const cap=v=>v?v[0].toUpperCase()+v.slice(1):v;
function shortV(v,key){v=String(v||'').trim().toLowerCase().replace(/ё/g,'е');if(!v)return [];
  if(key==='format'){const k=FKIND.find(x=>x[0].test(v));return [k?k[1]:'Другое']}
  if(/^другое/.test(v))return ['Другое'];
  if(key==='lang'){if(/не определ|речи нет|голоса нет|без слов/.test(v)&&!/титр|текст на экране\)/.test(v))return ['Без речи'];return [/англ/.test(v)?'Английский':/рус/.test(v)?'Русский':'Другой язык']}
  if(key==='shot'){const m=FSHOT.find(x=>x[0].test(v));if(m)return [m[1](v)]}
  let b=v.split(/[(:;—]/)[0].trim();
  if(key==='niche')return b.split(/,|\/| или /).map(x=>cap(x.trim())).filter(Boolean).slice(0,2);
  if(key==='people'){const m=v.match(/никого|группа|двое|один/);return [cap(m?m[0]:b.split(/[ ,]/)[0])]}
  return [cap(b.length>26?b.split(/[ ,]/).slice(0,3).join(' '):b)]}
const DURB=s=>s==null?'':s<=15?'до 15 с':s<=30?'15–30 с':s<=60?'30–60 с':'больше минуты';
const FGROUPS=[['format','Формат',r=>(r.analysis||{}).kind||(r.analysis||{}).format],['niche','Тематика',r=>(r.analysis||{}).niche],['hook','Заход',r=>(r.analysis||{}).hook],['shot','Как снято',r=>(r.analysis||{}).shot],['people','В кадре',r=>(r.analysis||{}).people],['lang','Язык',r=>(r.analysis||{}).lang],['dur','Длина',r=>DURB(r.dur)]];
const fvals=(g,r)=>g[0]==='dur'?(g[2](r)?[g[2](r)]:[]):shortV(g[2](r),g[0]);
const CATS=['тема','визуал','характер','тон','креатив','повтор'];
const HUNT=['','1 — всё ок, проблемы не видит','2 — есть проблема, не знает о ней','3 — знает, но не парится','4 — парится, ищет решение','5 — ищет, с кем решать','6 — готов платить'];
const fmt=n=>n==null?'—':n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' млн':n>=1e3?Math.round(n/1e3)+' тыс':String(n);
function setup(){if(document.getElementById('v-refs'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-refs';sec.hidden=true;sec.innerHTML='<div id="rfwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&(nav.querySelector('[data-v="gloss"]')||nav.querySelector('[data-v="library"]'));const b=document.createElement('button');b.type='button';b.dataset.v='refs';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg><span>Конкуренты и референсы</span>';
  after?after.insertAdjacentElement('beforebegin',b):nav&&nav.append(b);b.onclick=()=>goView('refs');if(typeof TT2!=='undefined')TT2.refs='Конкуренты и референсы';
  // библиотека референсов — в группе «Общее для всех клиентов», рядом с библиотекой мозга
  const s2=document.createElement('section');s2.className='view';s2.id='v-reflib';s2.hidden=true;s2.innerHTML='<div id="rlwrap"></div>';sec.insertAdjacentElement('afterend',s2);
  const lb=nav&&nav.querySelector('[data-v="library"]'),b2=document.createElement('button');b2.type='button';b2.dataset.v='reflib';
  b2.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/></svg><span>Библиотека референсов</span>';
  lb?lb.insertAdjacentElement('afterend',b2):nav&&nav.append(b2);b2.onclick=()=>goView('reflib');if(typeof TT2!=='undefined')TT2.reflib='Библиотека референсов';
  try{SHORT.reflib='Референсы'}catch(_){}}
function wlib(){if(!WL)WL=FB.watch('refs',l=>{LIBR=l;if(VIEW==='reflib')renderLib()},null,[['lib','==',true]])}
const findRef=id=>REFS.find(x=>x.id===id)||LIBR.find(x=>x.id===id);
function watch(){if(WCC!==CUR){if(WC)WC();WCC=CUR;WC=FB.watch('competitors',l=>{COMP=l.sort((a,b)=>((b.stats||{}).followers||0)-((a.stats||{}).followers||0));if(VIEW==='refs')render()},null,[['client','==',CUR]])}
  if(!WR)WR=FB.scoped('refs',l=>{REFS=l.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));if(VIEW==='refs')render()})}
async function job(type,extra,st){if(!isOwner()){cToast('Запускать может только Роберт');return null}const jid=type+'_'+Date.now().toString(36);
  await FB.set('jobs/'+jid,{type,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...extra});if(st)st.textContent='в очереди';
  const t=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);if(!j||!st)return;st.textContent=j.status==='done'?j.result:j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
    if(j.status==='done'||j.status==='error'){clearInterval(t);cToast(st.textContent)}},2000);return jid}

function compHTML(){const gold={};COMP.forEach(c=>((c.analysis||{}).golden||[]).forEach(g=>{gold[g]=(gold[g]||0)+1}));
  return `<div class="panel glass"><div class="ph"><h2>Конкуренты: ${esc((CL[CUR]||{}).name||'')}</h2><span class="cn">${COMP.length}</span></div>
   <p class="m">По методике: 5–10 конкурентов. Цифры — из Instagram API (только профессиональные аккаунты, личные API не отдаёт). Скорость набора = просмотры ÷ дни с публикации</p>
   <form class="addrow" id="rfcadd"><input id="rfcu" placeholder="@ник или ссылка на профиль Instagram"><button class="btn" type="submit">Разобрать</button></form><p class="m" id="rfcst"></p>
   ${COMP.length?`<div class="histt"><table><tr><th>Аккаунт</th><th>Подписчики</th><th>Медиана просмотров (20 роликов)</th><th>Публикаций в неделю</th><th>Доля Reels</th><th>Последняя</th></tr>${COMP.map(c=>{const s=c.stats||{};return `<tr class="clk" data-comp="${esc(c.id)}"><td><b>@${esc(c.username)}</b></td><td>${fmt(s.followers)}</td><td>${fmt(s.medViews20)}</td><td>${s.perWeek??'—'}</td><td>${s.reelsShare??'—'}%</td><td>${esc(s.lastPost||'')}</td></tr>`}).join('')}</table></div>`:'<p class="m">Пока никого. Начни с 3–5 аккаунтов, которых знает клиент, и 1–3 блогеров, на которых он хочет быть похож</p>'}
   ${Object.keys(gold).length?`<h3>Золотые темы ниши</h3><p class="m">Темы, которые набирают выше среднего у разных авторов. Чем больше авторов — тем надёжнее тема</p><div class="rfchips">${Object.entries(gold).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([g,n])=>`<span class="chip">${esc(g)}${n>1?` <b>×${n}</b>`:''}</span>`).join('')}</div>`:''}</div>`}
function refsHTML(){const mine=REFS.filter(r=>r.client===CUR);
  return `<div class="panel glass"><div class="ph"><h2>Референсы</h2><span class="cn">${mine.length}</span></div>
   <p class="m">Насмотренность: 20–30 роликов из разных аккаунтов, не больше 4–5 с одного. Главное — скорость набора: миллион за 3 месяца — идеально, за год — нормально</p>
   <form class="rfadd" id="rfradd"><input id="rfru" placeholder="Ссылка на ролик Instagram или файл на Google Диске"><input id="rfrn" placeholder="@ник автора (для Instagram)"><input id="rfrt" placeholder="Заметка: чем зацепил"><button class="btn" type="submit">Добавить и разобрать</button></form><p class="m" id="rfrst"></p>
   
   <div class="rflist">${mine.map(r=>{const a=r.analysis||{},s=r.stats||{};return `<button type="button" class="rfrow" data-ref="${esc(r.id)}"><span class="rfth">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}</span>
     <span><b>${esc(a.topic||r.note||r.url||'референс')}</b><small>${esc([r.username?'@'+r.username:'',s.views!=null?fmt(s.views)+' просм.':'',s.vpd?fmt(s.vpd)+' в день':'',a.hunt?'Хант '+a.hunt:'',r.error?'ошибка':!r.analysis?'разбирается…':''].filter(Boolean).join(' · '))}</small>
     <span class="rfchips">${CATS.filter(k=>(a.cats||{})[k]).slice(0,3).map(k=>`<span class="chip">${esc(k)}: ${esc(String(a.cats[k]).slice(0,40))}</span>`).join('')}</span></span></button>`}).join('')||'<p class="m">Пока пусто</p>'}</div></div>`}
function render(){const el=document.getElementById('rfwrap');if(!el)return;el.innerHTML=compHTML()+refsHTML();
  el.querySelector('#rfcadd').onsubmit=async e=>{e.preventDefault();const u=el.querySelector('#rfcu').value.trim();if(!u)return;await job('competitor',{username:u},el.querySelector('#rfcst'));el.querySelector('#rfcu').value=''};
  el.querySelector('#rfradd').onsubmit=async e=>{e.preventDefault();const url=el.querySelector('#rfru').value.trim();if(!url){cToast('Вставь ссылку');return}
    const r=await FB.add('refs',{url,username:el.querySelector('#rfrn').value.trim().replace(/^@/,''),note:el.querySelector('#rfrt').value.trim(),client:CUR,createdAt:new Date().toISOString(),by:FB.email});
    await job('reference',{ref:r.id},el.querySelector('#rfrst'));['#rfru','#rfrn','#rfrt'].forEach(x=>el.querySelector(x).value='')};
  el.querySelectorAll('[data-rt]').forEach(b=>b.onclick=()=>{TAB=b.dataset.rt;render()});
  el.querySelectorAll('[data-comp]').forEach(b=>b.onclick=()=>openComp(b.dataset.comp));
  el.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>openRef(b.dataset.ref))}

function openComp(id){const c=COMP.find(x=>x.id===id);if(!c)return;const a=c.analysis||{},s=c.stats||{},d=document.getElementById('drawer');
  const L=(t,arr)=>arr&&arr.length?`<h4>${t}</h4><ul>${arr.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill v-mid">конкурент</span><h3 id="dTitle">@${esc(c.username)}</h3><p class="m">${esc(c.name||'')}${c.website?' · '+esc(c.website):''}</p></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="sec"><p>${esc(a.summary||'')}</p><p class="m">Подписчиков ${fmt(s.followers)} · публикаций ${fmt(s.posts)} · медиана просмотров ${fmt(s.medViews20)} · в неделю ${s.perWeek??'—'} · Reels ${s.reelsShare??'—'}%${s.likesHidden?` · у ${s.likesHidden} публикаций скрыты лайки`:''}</p></div>
   <div class="sec"><h4>Топ-5 по скорости набора</h4>${(c.top||[]).map(r=>`<p class="m"><a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(r.date)}</a> · ${fmt(r.views)} просм. · ${fmt(r.vpd)} в день · ${esc((r.cap||'').slice(0,120))}</p>`).join('')}</div>
   <div class="sec">${L('Форматы',a.formats)}${a.sells?`<h4>Чем продаёт</h4><p>${esc(a.sells)}</p>`:''}${L('Сильные стороны',a.strengths)}${L('Слабые стороны',a.weaknesses)}${L('Золотые темы',a.golden)}${L('Заходы лучших роликов',a.hooks)}
    ${a.discard?`<h4>Отбраковка</h4><p>${esc(a.discard)}</p>`:''}${L('Чему учиться',a.learn)}${L('В чём превзойти',a.beat)}${L('Идеи для клиента',a.ideas)}</div>
   <div class="sec"><p class="m">Обновлено ${esc((c.at||'').slice(0,10))}</p><div class="crbtns"><button class="btn ghost" type="button" id="rfcupd">Обновить данные</button>${(a.ideas||[]).length?'<button class="btn ghost" type="button" id="rfcidea">Идеи — в сценарии</button>':''}<button class="btn ghost" type="button" id="rfcdel">Убрать</button></div><p class="m" id="rfcst2"></p></div>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;
  document.getElementById('rfcupd').onclick=()=>job('competitor',{username:c.username},document.getElementById('rfcst2'));
  const ib=document.getElementById('rfcidea');if(ib)ib.onclick=async()=>{ib.disabled=true;for(const t of a.ideas)await FB.add('scripts',{client:CUR,title:t,status:'idea',text:'Из разбора конкурента @'+c.username,source:'competitor',createdAt:new Date().toISOString()});cToast('Идеи добавлены в «Сценарии»');ib.textContent='Добавлено'};
  document.getElementById('rfcdel').onclick=async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно убрать?';return}await FB.del('competitors/'+c.id);closeCard();cToast('Убрано')}}

function openRef(id){const r=findRef(id);if(!r)return;const a=JSON.parse(JSON.stringify(r.analysis||{})),s=r.stats||{},d=document.getElementById('drawer');a.cats=a.cats||{};a.visp=a.visp||{};
  const F=(k,lab,rows)=>`<label>${lab}<textarea data-a="${k}" rows="${rows||2}">${esc(k.includes('.')?(a[k.split('.')[0]]||{})[k.split('.')[1]]||'':Array.isArray(a[k])?a[k].join('\n'):a[k]||'')}</textarea></label>`;
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill v-mid">референс</span><h3 id="dTitle">${esc(a.topic||r.note||'Референс')}</h3><p class="m"><a href="${esc(r.url)}" target="_blank" rel="noopener">Открыть ролик</a>${r.username?' · @'+esc(r.username):''}</p></div><button class="close" type="button" id="dClose">×</button></div>
   ${r.error?`<div class="sec"><p class="bad">Не разобрался: ${esc(r.error)}</p></div>`:''}${r.noVideo?`<div class="sec"><p class="m">${esc(r.noVideo)}</p></div>`:''}
   ${r.driveId||r.vfile?`<div class="sec"><h4>Видео</h4>${r.driveId?`<div id="rfvid"><button class="btn" type="button" id="rfplay">Смотреть</button> <a class="m" href="https://drive.google.com/file/d/${esc(r.driveId)}/view" target="_blank" rel="noopener">Открыть на Google Диске</a></div>`:'<p class="m">Копия видео уходит в облако — появится здесь через пару минут</p>'}<p class="m">Лёгкая копия хранится у тебя на Google Диске в папке «KU Пульт — референсы»: смотреть можно, даже если ролик удалят из Instagram</p></div>`:''}
   <div class="sec"><p class="m">${s.views!=null?`${fmt(s.views)} просмотров${s.age?` за ${s.age} дн.`:''}${s.vpd?` — ${fmt(s.vpd)} в день`:''} · лайков ${fmt(s.likes)} · комментариев ${fmt(s.com)}${s.followers?` · у автора ${fmt(s.followers)} подписчиков`:''}`:'Цифр нет: ролик не из Instagram или автор не найден'}</p></div>
   <div class="sec rfed"><p class="m">${r.lib&&!isOwner()?'Разбор из общей библиотеки. Править его может Роберт':'Поправь любую графу — правка запомнится, и следующие разборы будут её учитывать'}</p>
    ${F('topic','Тема',1)}${F('format','Формат',1)}${F('first3','Первые 3 секунды',2)}
    <div class="grid2">${['В','И','С','П'].map(k=>F('visp.'+k,{В:'Выгода',И:'Интрига',С:'Срочность',П:'Причастность'}[k],2)).join('')}</div>
    ${F('problem','Проблема зрителя',2)}<label>Ступень Ханта<select data-a="hunt">${HUNT.map((t,i)=>`<option value="${i||''}"${+a.hunt===i&&i?' selected':''}>${t||'—'}</option>`).join('')}</select></label>${F('cta','Призыв',1)}
    <div class="grid2">${CATS.map(k=>F('cats.'+k,k[0].toUpperCase()+k.slice(1)+(k==='повтор'?': можно ли один в один':''),2)).join('')}</div>
    ${F('why','Почему набрал',3)}${F('take',r.lib?'Что можно взять: тема, формат, подача, визуал — по строке':'Что взять нашему клиенту — по строке',3)}<span class="m" id="rfsv"></span></div>
   ${r.transcript?`<div class="sec"><details><summary>Расшифровка</summary><div class="captext" style="white-space:pre-wrap;max-height:40vh;overflow:auto">${esc(r.transcript)}</div></details></div>`:''}
   ${r.lib&&isOwner()?`<div class="sec"><h4>Применить к клиенту</h4><p class="m">Референс скопируется в «Конкуренты и референсы» клиента, и Claude разберёт его заново с паспортом клиента: что взять именно ему</p>
     <div class="addrow"><select id="rfto">${Object.keys(CL).sort((x,y)=>(CL[x].order||99)-(CL[y].order||99)).map(id=>`<option value="${esc(id)}"${id===CUR?' selected':''}>${esc(CL[id].name||id)}</option>`).join('')}</select><button class="btn" type="button" id="rfapply">Применить</button></div></div>`:''}
   <div class="sec"><div class="crbtns">${isOwner()?'<button class="btn ghost" type="button" id="rfre">Разобрать заново</button>':''}${!r.lib&&(a.take||[]).length?'<button class="btn ghost" type="button" id="rftake">В сценарии</button>':''}${!r.lib&&isOwner()?`<button class="btn ghost" type="button" id="rftolib"${r.libCopy?' disabled':''}>${r.libCopy?'Уже в библиотеке':'В общую библиотеку'}</button>`:''}${isOwner()?'<button class="btn ghost" type="button" id="rfdel">Удалить</button>':''}</div><p class="m" id="rfst2"></p></div>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;
  if(r.lib&&!isOwner())d.querySelectorAll('[data-a]').forEach(i=>i.disabled=true);
  // видео из облака: пропуск на чтение Диска выдаёт мост, файл маленький — грузим целиком и играем в карточке
  const pl=document.getElementById('rfplay');if(pl)pl.onclick=async()=>{pl.disabled=true;pl.textContent='Загружаю…';
    try{const t=await FB.get('secrets/drive');if(!t||!t.token||Date.parse(t.exp)<Date.now()+60000)throw new Error('мост на Маке не выдал пропуск на Диск — проверь, что Мак включён');
      const res=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(r.driveId)+'?alt=media&supportsAllDrives=true',{headers:{Authorization:'Bearer '+t.token}});if(!res.ok)throw new Error('Диск ответил '+res.status);
      const u=URL.createObjectURL(await res.blob());document.getElementById('rfvid').innerHTML=`<video src="${u}" controls playsinline autoplay style="width:100%;max-height:70vh;border-radius:14px;background:#000"></video>`}
    catch(e){pl.disabled=false;pl.textContent='Смотреть';cToast(e.message)}}; // общую библиотеку правит только Роберт
  let t=null;d.querySelectorAll('[data-a]').forEach(i=>i.oninput=i.onchange=()=>{const k=i.dataset.a,v=k==='take'?i.value.split('\n').map(x=>x.trim()).filter(Boolean):k==='hunt'?(+i.value||null):i.value;
    if(k.includes('.')){const [p,q]=k.split('.');a[p]={...(a[p]||{}),[q]:v}}else a[k]=v;
    clearTimeout(t);t=setTimeout(async()=>{const auto=r.auto||{};const get=(o,k)=>k.includes('.')?(o[k.split('.')[0]]||{})[k.split('.')[1]]:o[k];
      const was=get(auto,k),now=get(a,k),fixes=(r.fixes||[]).filter(f=>f.field!==k);if(JSON.stringify(was)!==JSON.stringify(now)&&was!=null)fixes.push({field:k,was,now,at:new Date().toISOString()});
      await FB.update('refs/'+r.id,{analysis:a,fixes,hasFixes:fixes.length>0});r.fixes=fixes;const sv=document.getElementById('rfsv');if(sv)sv.textContent='сохранено'+(fixes.length?` · правок запомнено: ${fixes.length}`:'')},700)});
  const re=document.getElementById('rfre');if(re)re.onclick=()=>job('reference',{ref:r.id},document.getElementById('rfst2'));
  // библиотека → клиент: копия у клиента и новый разбор уже с его паспортом
  const ap=document.getElementById('rfapply');if(ap)ap.onclick=async()=>{const to=document.getElementById('rfto').value;ap.disabled=true;
    const c=await FB.add('refs',{client:to,url:r.url,username:r.username||'',note:r.note||'',thumb:r.thumb||'',fromLib:r.id,createdAt:new Date().toISOString(),by:FB.email});
    await job('reference',{ref:c.id},document.getElementById('rfst2'));cToast('Скопировано клиенту «'+((CL[to]||{}).name||to)+'», Claude разбирает под него');ap.textContent='Применено'};
  // клиент → библиотека: копия без клиента и без советов под клиента
  const tl=document.getElementById('rftolib');if(tl)tl.onclick=async()=>{tl.disabled=true;const an={...a};delete an.take;
    const l=await FB.add('refs',{lib:true,url:r.url,username:r.username||'',note:r.note||'',thumb:r.thumb||'',analysis:an,auto:an,stats:r.stats||{},transcript:r.transcript||'',fromClient:r.client||'',createdAt:new Date().toISOString(),by:FB.email});
    await FB.update('refs/'+r.id,{libCopy:l.id});cToast('Референс в общей библиотеке');tl.textContent='Уже в библиотеке'};
  const tk=document.getElementById('rftake');if(tk)tk.onclick=async()=>{tk.disabled=true;for(const x of a.take)await FB.add('scripts',{client:r.client||CUR,title:x,status:'idea',text:'Из референса: '+r.url,source:'ref',createdAt:new Date().toISOString()});cToast('Добавлено в «Сценарии»');tk.textContent='Добавлено'};
  const dl=document.getElementById('rfdel');if(dl)dl.onclick=async e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно удалить?';return}await FB.del('refs/'+r.id);closeCard();cToast('Удалено')}}

// заголовок карточки: тема ролика без служебных оговорок Claude («Не определить: речи нет…») — первое предложение, коротко
function rtitle(r){const a=r.analysis||{},c=a.cats||{};let t=[a.topic,c['тема'],r.note].map(x=>String(x||'').trim()).find(x=>x&&!/^(не определ|неизвестно|нельзя|по кадрам)/i.test(x))||'';
  t=t.replace(/^[^:]{0,24}(не определ|неизвестно)[^.]*\.\s*/i,'').split(/(?<=[.!?])\s/)[0].replace(/[.]$/,'');return t||(r.analysis?'Без темы':'Ждёт разбора')}
function renderLib(){const el=document.getElementById('rlwrap');if(!el)return;const q=LQ.toLowerCase().replace(/ё/g,'е');
  const txt=r=>{const a=r.analysis||{};return [a.topic,a.format,a.first3,a.why,r.note,r.username,...Object.values(a.cats||{}),...Object.values(a.visp||{})].join(' ').toLowerCase().replace(/ё/g,'е')};
  const pass=(r,skip)=>FGROUPS.every(g=>g[0]===skip||!FIL[g[0]]||fvals(g,r).includes(FIL[g[0]]));
  let list=LIBR.filter(r=>(!q||txt(r).includes(q))&&pass(r));
  const done=LIBR.filter(r=>r.analysis).length,pend=LIBR.filter(r=>r.libPending).length;
  list=list.sort(LS==='speed'?(x,y)=>((y.stats||{}).vpd||0)-((x.stats||{}).vpd||0):(x,y)=>(y.createdAt||'').localeCompare(x.createdAt||''));
  // счётчики в фильтрах считаются с учётом остальных выбранных фильтров — видно, сколько останется после клика
  const groups=FGROUPS.map(g=>{const c={};LIBR.forEach(r=>{if((!q||txt(r).includes(q))&&pass(r,g[0]))fvals(g,r).forEach(v=>c[v]=(c[v]||0)+1)});
    const e=Object.entries(c).sort((x,y)=>(x[0]==='Другое')-(y[0]==='Другое')||y[1]-x[1]);return {g,e}}).filter(x=>x.e.length);
  const tag=(t,cls='')=>t?`<span class="rltag ${cls}">${esc(t)}</span>`:'';
  el.innerHTML=`<div class="panel glass rlpanel"><div class="ph"><h2>Библиотека референсов</h2><span class="cn">${LIBR.length}</span></div>
   <p class="m">Общая насмотренность, не привязана к клиентам. Нажми на ролик — разбор, расшифровка и кнопка «Применить к клиенту»</p>
   ${isOwner()?`<details class="rladdw"><summary class="btn ghost">+ Добавить ролик</summary><form class="rfadd" id="rladd"><input id="rlu" placeholder="Ссылка на ролик Instagram или файл на Google Диске"><input id="rln" placeholder="@ник автора"><input id="rlt" placeholder="Чем зацепил"><button class="btn" type="submit">Добавить и разобрать</button></form><p class="m" id="rlst"></p></details>`:''}
   <div class="rlstat"><span><b>${done}</b> разобрано</span>${pend?`<span><b>${pend}</b> ждут разбора</span>`:''}<span><b>${list.length}</b> показано</span></div>
   <div class="toolbar rltool"><input id="rlq" placeholder="Поиск по теме, заходу, визуалу" value="${esc(LQ)}"><div class="seg2"><button type="button" data-ls="new" class="${LS==='new'?'on':''}">Новые</button><button type="button" data-ls="speed" class="${LS==='speed'?'on':''}">Быстрее набирают</button></div></div>
   <div class="rlfil2">${groups.map(({g,e})=>{const on=FIL[g[0]],open=FOPEN===g[0];return `<div class="rlf${on?' on':''}${open?' open':''}"><button type="button" class="rlfh" data-fo="${g[0]}">${g[1]}${on?`: <b>${esc(on)}</b>`:''}<i>▾</i></button>
      ${open?`<div class="rlfm">${e.map(([v,n])=>`<button type="button" class="${on===v?'on':''}" data-fg="${g[0]}" data-fv="${esc(v)}">${esc(v)}<small>${n}</small></button>`).join('')}</div>`:''}</div>`}).join('')}
     ${Object.keys(FIL).length?'<button type="button" class="rlclr" id="rlclr">Сбросить</button>':''}</div>
   <div class="rlgrid">${list.map(r=>{const a=r.analysis||{},s=r.stats||{};const st=r.error?'ошибка разбора':!r.analysis?(r.libPending?'ждёт разбора':'разбирается'):'';
     const f=fvals(FGROUPS[0],r)[0],n=fvals(FGROUPS[1],r)[0],h=fvals(FGROUPS[2],r)[0];
     return `<button type="button" class="rlc" data-ref="${esc(r.id)}"><span class="rlth">${r.thumb?`<img src="${esc(r.thumb)}" alt="" loading="lazy">`:''}${r.dur?`<em>${Math.round(r.dur)} с</em>`:''}${s.views!=null?`<em class="v">${fmt(s.views)}</em>`:''}${st?`<em class="st">${st}</em>`:''}</span>
       <span class="rlb"><b>${esc(rtitle(r))}</b><span class="rltags">${tag(f,'f')}${tag(n)}${tag(h)}</span>${r.username?`<small>@${esc(r.username)}</small>`:''}</span></button>`}).join('')||`<p class="m">${LIBR.length?'Ничего не нашлось — сбрось фильтры':'Пока пусто. Добавь первый ролик, который зацепил'}</p>`}</div></div>`;
  const f=el.querySelector('#rladd');if(f)f.onsubmit=async e=>{e.preventDefault();const url=el.querySelector('#rlu').value.trim();if(!url){cToast('Вставь ссылку');return}
    const r=await FB.add('refs',{lib:true,url,username:el.querySelector('#rln').value.trim().replace(/^@/,''),note:el.querySelector('#rlt').value.trim(),createdAt:new Date().toISOString(),by:FB.email});
    await job('reference',{ref:r.id},el.querySelector('#rlst'));['#rlu','#rln','#rlt'].forEach(x=>el.querySelector(x).value='')};
  const qi=el.querySelector('#rlq');let qt=null;qi.oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{LQ=qi.value;const p=qi.selectionStart;renderLib();const n=document.getElementById('rlq');n.focus();n.setSelectionRange(p,p)},250)};
  el.querySelectorAll('[data-ls]').forEach(b=>b.onclick=()=>{LS=b.dataset.ls;renderLib()});
  el.querySelectorAll('[data-fo]').forEach(b=>b.onclick=()=>{FOPEN=FOPEN===b.dataset.fo?'':b.dataset.fo;renderLib()});
  el.querySelectorAll('[data-fg]').forEach(b=>b.onclick=()=>{const g=b.dataset.fg,v=b.dataset.fv;if(FIL[g]===v)delete FIL[g];else FIL[g]=v;FOPEN='';renderLib()});
  const cl=el.querySelector('#rlclr');if(cl)cl.onclick=()=>{FIL={};FOPEN='';renderLib()};
  el.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>openRef(b.dataset.ref))}
document.addEventListener('click',e=>{if(FOPEN&&!e.target.closest('.rlf')){FOPEN='';if(VIEW==='reflib')renderLib()}});

setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='refs'){watch();render()}if(v==='reflib'){wlib();renderLib()}};
const sp=window.setProject;if(sp)window.setProject=function(id){sp(id);if(VIEW==='refs'){watch();render()}};
})();
