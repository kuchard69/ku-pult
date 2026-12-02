/* KU Пульт — паспорт проекта и путь проекта */
(function(){
const PF=[
 ['goal','Цель проекта','Чего хотим добиться и к какому сроку'],
 ['kpi','Цифры','Какие показатели считаем успехом: охваты, подписчики, заявки, продажи'],
 ['audience','Аудитория','Кто смотрит: кто это, чего хочет, что болит, чего боится, как говорит'],
 ['positioning','Позиционирование','Кто герой, чем отличается, с чем его сравнивают, почему выбирают его'],
 ['voice','Голос и тон','Как говорим: слова, манера, обращение, чего не делаем в подаче'],
 ['products','Продукты и воронка','Что продаём и куда ведём зрителя: бот, сайт, консультация, магазин'],
 ['formats','Форматы и площадки','Вертикаль и горизонталь, Instagram и YouTube, длина, частота выхода'],
 ['taboo','Табу','Темы и слова, которые нельзя трогать'],
 ['competitors','Ориентиры и конкуренты','На кого равняемся, с кем сравнивают'],
 ['notes','Прочее','Всё важное, что не легло в разделы выше']];
const PROMPT=`Разложи материалы по паспорту проекта {CLIENT}. Бери только то, что есть в тексте, ничего не выдумывай. Чего нет — оставь пустую строку. Внутри каждого раздела пиши короткими пунктами, каждый пункт с новой строки (\\n), в виде «Коротко о чём: суть». Цепочки шагов пиши через «→». Цитаты героя и клиентов сохраняй дословно.
Ответ дай одним JSON без пояснений, строго с такими ключами:
{"goal":"","kpi":"","audience":"","positioning":"","voice":"","products":"","formats":"","taboo":"","competitors":"","notes":"","rubrics":[{"name":"","share":0,"about":""}]}
goal — цель проекта и срок; kpi — цифры успеха; audience — кто зритель, его желания, боли, страхи и слова; positioning — кто герой, чем отличается, против чего; voice — голос и тон; products — что продаём и куда ведём; formats — форматы, площадки, частота; taboo — запретные темы; competitors — ориентиры и конкуренты; notes — прочее важное; rubrics — рубрики контента, share — доля в процентах, about — о чём рубрика.

МАТЕРИАЛЫ:
`;
const PATH=[['strategy','Стратегия','passport'],['rubrics','Рубрики','passport'],['idea','Идеи','scripts'],['ready','Сценарий готов','scripts'],['shot','Снято','scripts'],['edited','Смонтировано','scripts'],['stock','Склад','queue'],['posted','Выложено','queue'],['stats','Статистика','cockpit']];
// паспорт по смысловым блокам: от «зачем» к «как»
const GROUPS=[
 {t:'Зачем',d:'Куда идём и по каким цифрам поймём, что пришли',k:['goal','kpi'],c:'#FF7A1A'},
 {t:'Для кого и кто герой',d:'Аудитория и позиционирование',k:['audience','positioning'],c:'#4C8DFF'},
 {t:'Как говорим',d:'Голос, табу, ориентиры',k:['voice','taboo','competitors'],c:'#A879FF'},
 {t:'Рубрики',d:'О чём контент и в какой пропорции',k:['rubrics'],c:'#14B8A6'},
 {t:'Что даём и где',d:'Продукты, воронка, форматы и площадки',k:['products','formats'],c:'#21A366'},
 {t:'Прочее',d:'Важное, что не легло в блоки выше',k:['notes'],c:'#8A8F98'}];
let DOCS=[],EDITING=false;
window.PASSPORT_PROMPT=PROMPT;window.passportDocs=()=>DOCS.filter(d=>d.client===CUR&&d.kind==='passport').sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
const P=()=>((CL[CUR]||{}).passport)||{};
function statsLbl(){const s=((CL[CUR]||{}).statsSync)||{};return s.at?new Date(s.at).toLocaleDateString('ru-RU',{day:'numeric',month:'short'}).replace('.',''):'нет'}
const owner=()=>isOwner();

TT2.passport='Паспорт проекта';
if(window.FB&&FB.watch)FB.scoped('docs',l=>{DOCS=l;if(VIEW==='passport'&&!EDITING)renderPassport()});

function stageCounts(){const p=P(),sc=SCRIPTS.filter(s=>s.client===CUR),has=CUR==='ko'&&typeof LIVE!=='undefined'&&LIVE;
  const filled=PF.filter(([k])=>(p[k]||'').trim()).length;
  return {strategy:filled+'/'+PF.length,rubrics:(p.rubrics||[]).length,idea:sc.filter(s=>s.status==='idea').length,ready:sc.filter(s=>s.status==='ready').length,shot:sc.filter(s=>s.status==='shot').length,edited:sc.filter(s=>s.status==='edited').length,
    stock:has?LIVE.filter(r=>r.status==='plan').length:'—',posted:(has?LIVE.filter(r=>r.status==='posted').length:0)+sc.filter(s=>s.status==='posted').length,stats:(typeof PROJ!=='undefined'&&PROJ[CUR])?statsLbl():'—'}}
function pathHTML(){const c=stageCounts();
  return `<div class="ppath glass" role="list">${PATH.map(([k,t,v],i)=>`<button type="button" class="pstep" role="listitem" data-tipk="${k}"${(v==='queue'||v==='cockpit')&&!(typeof PROJ!=='undefined'&&PROJ[CUR])?' disabled':' data-go="'+v+'"'}><span class="pn${/^0(\/|$)/.test(String(c[k]))||c[k]==='—'?' zero':''}">${esc(String(c[k]))}</span><span class="pt">${t}</span></button>${i<PATH.length-1?'<span class="parr" aria-hidden="true"></span>':''}`).join('')}</div>`}

// подсказки к шагам пути: что значит цифра, из чего она складывается, что с этим делать
const D2=s=>{if(!s)return '';const d=new Date(s);return isNaN(d)?'':d.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})};
function stepInfo(k){const p=P(),c=stageCounts(),has=CUR==='ko'&&typeof LIVE!=='undefined'&&LIVE,today=todayISO(),sc=SCRIPTS.filter(s=>s.client===CUR);
  const rs=has?LIVE.filter(x=>(x.client||'ko')===CUR):[];const r=p.rubrics||[];const f=typeof rubricFact==='function'?rubricFact():null;
  if(k==='strategy'){const empty=PF.filter(([kk])=>!(p[kk]||'').trim()).map(x=>x[1]);const withPlan=r.filter(x=>+x.share);
    let ok=0;if(f&&withPlan.length)withPlan.forEach(x=>{const pct=f.total?Math.round((f.c[x.name]||0)*100/f.total):0;if(Math.abs(pct-x.share)<5)ok++});
    return {t:'Стратегия '+c.strategy,f:'Сколько из 10 разделов паспорта заполнено: цель, цифры, аудитория, позиционирование, голос, продукты, форматы, табу, ориентиры, прочее',
      lines:[empty.length?'Пусто: '+empty.join(', '):'Все разделы заполнены',
        withPlan.length?`Соблюдение: ${ok} из ${withPlan.length} рубрик в пределах ±5% от плана`:'Соблюдение пока не посчитать: у рубрик не задан план по долям'],
      rec:empty.length?`Заполнить «${empty[0]}»${empty[1]?' и «'+empty[1]+'»':''}: без них мозг не знает, чего избегать и на кого равняться. Задать доли рубрик — тогда пульт будет считать, насколько контент идёт по стратегии`:'Задать доли рубрик и сверять факт с планом раз в неделю'}}
  if(k==='rubrics'){const top=f?Object.entries(f.c).filter(([n])=>n!=='Без рубрики').sort((a,b)=>b[1]-a[1]):[];const low=f?r.filter(x=>f.total&&(f.c[x.name]||0)*100/f.total<5).map(x=>x.name):[];
    return {t:'Рубрики: '+r.length,f:'Постоянные темы блога из паспорта. Доли посчитаны по роликам Склада без «не берём»'+(f?' ('+f.total+')':''),
      lines:[top[0]?`Больше всего: ${top[0][0]} — ${Math.round(top[0][1]*100/f.total)}%`:'',low.length?'Почти пусто (меньше 5%): '+low.join(', '):'',r.some(x=>+x.share)?'':'План по долям не задан'].filter(Boolean),
      rec:top[0]&&top[0][1]*100/f.total>30?`Перекос в «${top[0][0]}». Следующие съёмки планировать под рубрики, где меньше 5%${low.includes('Real Estate 2088')?', в первую очередь недвижимость 2088 — это одна из целей стратегии':''}`:'Держать баланс рубрик по плану'}}
  if(k==='idea'){const ideas=sc.filter(s=>s.status==='idea');return {t:'Идеи: '+ideas.length,f:'Сценарии со статусом «идея» в разделе «Сценарии»',lines:[ideas.length?'Последняя: '+(ideas.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''))[0].title||''):'Идей пока нет'],rec:ideas.length?'Выбрать идеи под ближайший съёмочный день и перевести их в «Сценарий готов»':'Собрать идеи из встреч и разборов конкурентов'}}
  if(k==='ready'||k==='shot'||k==='edited'){const nm={ready:'Сценарий готов',shot:'Снято',edited:'Смонтировано'}[k];return {t:nm+': '+c[k],f:`Сценарии со статусом «${nm.toLowerCase()}» в разделе «Сценарии»`,
    lines:['Сейчас ролики попадают в Склад напрямую с Диска монтажёра, минуя эти статусы, поэтому здесь ноль'],rec:'Когда идея уходит в съёмку — переводить её по шагам: так видно, что застряло между съёмкой и монтажом'}}
  if(k==='stock'){const plan=rs.filter(x=>x.status==='plan');const late=plan.filter(x=>x.date&&x.date<today);const next=plan.map(x=>x.date).filter(d=>d&&d>=today).sort();const last=plan.map(x=>x.date).filter(Boolean).sort().pop();
    return {t:'Склад: '+plan.length,f:'Ролики со статусом «в плане»: смонтированы и ждут выкладки',lines:[next[0]?'Ближайший: '+D2(next[0]):'',last?'Сетка расписана до '+D2(last):'',late.length?`Просрочено: ${late.length} — дата прошла, а «Выложил» не нажато`:'Просрочек нет'].filter(Boolean),
      rec:late.length?'Отметить в Складе, что вышло, или перенести даты — иначе счётчик «выложено» врёт':`Запаса хватит примерно на ${Math.round(plan.length/2.5)} дней при 2–3 роликах в день`}}
  if(k==='posted'){const post=rs.filter(x=>x.status==='posted');const ds=post.map(x=>x.postedAt).filter(Boolean).sort();const pp=(typeof PROJ!=='undefined'&&PROJ[CUR]&&PROJ[CUR].posts)||[];const pd=pp.map(x=>x.dt||x.date).filter(Boolean).sort();
    return {t:'Выложено: '+c.posted,f:'Ролики Склада, отмеченные «Выложил»'+(sc.some(s=>s.status==='posted')?', плюс сценарии со статусом «выложено»':''),
      lines:[ds.length?`Отметки с ${D2(ds[0])} по ${D2(ds[ds.length-1])}`:'Даты отметок у старых роликов не сохранились: они перенесены из реестра','Учёт Склада ведётся с роликов, сверенных с профилем с 21 апреля 2026',pd.length?`Всего в профиле по статистике: ${pp.length} публикаций с ${D2(pd[0])} по ${D2(pd[pd.length-1])}`:''].filter(Boolean),
      rec:((CL[CUR]||{}).statsSync||{}).source==='Instagram API'?'Отметка ставится сама: мост раз в час находит вышедший ролик в Instagram по подписи. Если подпись при выкладке сильно изменили — нажми «Выложил» вручную':'Нажимать «Выложил» в день публикации, Instagram этого клиента ещё не подключён'}}
  if(k==='stats'){const s=((CL[CUR]||{}).statsSync)||{};const at=(s.at||'').slice(0,10);const age=at?Math.round((Date.now()-Date.parse(at))/864e5):null;return {t:'Статистика',f:'Просмотры, охваты, сохранения и репосты по публикациям Instagram'+(s.source?' · источник: '+s.source:''),lines:[at?`Обновлена ${new Date(at).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}, в Кабине ${PROJ[CUR]?PROJ[CUR].posts.length:0} публикаций`:'Статистика ещё не забиралась'],rec:age==null?'Подключить Instagram через Мак':age>=1?'Статистика не обновлялась больше суток — проверь, включён ли Мак и мост':'Мост обновляет цифры раз в час — ничего делать не нужно'}}
  return null}
let TIP=null;
function bindTips(root){root.querySelectorAll('[data-tipk]').forEach(b=>{b.onmouseenter=b.onfocus=()=>{const i=stepInfo(b.dataset.tipk);if(!i)return;if(!TIP){TIP=document.createElement('div');TIP.className='ptip';document.body.appendChild(TIP)}
    TIP.innerHTML=`<b>${esc(i.t)}</b><p class="ptf">${esc(i.f)}</p>${i.lines.map(l=>`<p>${esc(l)}</p>`).join('')}${i.rec?`<div class="ptr"><span>Что сделать</span>${esc(i.rec)}</div>`:''}<small>Нажми, чтобы открыть раздел</small>`;
    const r=b.getBoundingClientRect();TIP.style.display='block';const w=TIP.offsetWidth;TIP.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';TIP.style.top=(r.bottom+10+scrollY)+'px'};
    b.onmouseleave=b.onblur=()=>{if(TIP)TIP.style.display='none'}})}
document.addEventListener('click',()=>{if(TIP)TIP.style.display='none'},true);
const mo=new MutationObserver(()=>document.querySelectorAll('.ppath:not([data-tb])').forEach(el=>{el.dataset.tb=1;bindTips(el)}));mo.observe(document.body,{childList:true,subtree:true});

function groupHTML(g,i){const p=P();const filled=g.k.filter(k=>k==='rubrics'?(p.rubrics||[]).length:(p[k]||'').trim()).length;
  const body=g.k[0]==='rubrics'?rubricsHTML():`<div class="pgrid">${g.k.map(k=>fieldHTML(PF.find(f=>f[0]===k))).join('')}</div>`;
  return `<section class="pgroup" style="--gc:${g.c}"><div class="pgh"><span class="pgn">${i+1}</span><div><h3>${g.t}</h3><small>${g.d}</small></div><span class="pgf ${filled===g.k.length?'ok':filled?'part':''}">${filled===g.k.length?'заполнено':filled?'заполнено '+filled+' из '+g.k.length:'пусто'}</span></div>${body}</section>`}
function fieldHTML([k,t,hint]){const v=(P()[k]||'').trim();
  return `<div class="pfield panel glass${owner()?' ed':''}" data-pf="${k}"><div class="pfh"><b>${t}</b>${owner()?'<button type="button" class="pedit" data-pe="'+k+'">Изменить</button>':''}</div>
   <div class="pfv">${v?pretty(v):`<span class="pe">${esc(hint)}</span>`}</div></div>`}
// текст раздела → пункты: «Заголовок: суть», цепочки «→» шагами, «A: …» гипотезами
function pretty(v){let items=v.includes('\n')?v.split(/\n+/):v.split(/(?<=[.!?]|[.!?][»)])\s+(?=[А-ЯЁA-Z«"0-9])/);
  items=items.map(x=>x.replace(/^\s*[-•*]\s*/,'').trim()).filter(Boolean);
  const one=x=>{if(x.includes('→')&&x.split('→').length>2){const m=x.match(/^([^:→]{2,60}):\s*(.*)$/);const head=m?m[1]:'',body=m?m[2]:x;
      return `<li class="pchain">${head?`<b>${esc(head)}</b>`:''}<span class="psteps">${body.replace(/\.$/,'').split('→').map(t=>`<i>${num(esc(t.trim()))}</i>`).join('<em>→</em>')}</span></li>`}
    const m=x.match(/^([^:]{1,48}):\s+(.+)$/);
    return m?`<li><b>${esc(m[1])}</b> ${num(esc(m[2].replace(/\.$/,'')))}</li>`:`<li>${num(esc(x.replace(/\.$/,'')))}</li>`};
  if(items.length<=1)return `<p class="plead">${num(esc(v))}</p>`;
  return `<ul class="plist">${items.map((x,i)=>one(x).replace('<li',i===0?'<li class="plead"':'<li')).join('')}</ul>`}
// числа и суммы выделяем цветом — глаз цепляется за них первым
function num(h){return h.replace(/(\$\s?\d[\d  ]*\d|\$\s?\d|\b\d{1,3}(?:[  ]\d{3})+\b|\d+(?:[.,]\d+)?\s?%|\d+(?:[.,]\d+)?\s?(?:млн|тыс)\b)/g,'<span class="pnum">$1</span>')}
function rubricFact(){const has=CUR==='ko'&&typeof LIVE!=='undefined'&&LIVE;if(!has)return null;const rs=LIVE.filter(x=>x.status!=='skip'&&(x.client||'ko')===CUR);const c={},posted={};rs.forEach(x=>{const k=x.rubric||'Без рубрики';c[k]=(c[k]||0)+1;if(x.status==='posted')posted[k]=(posted[k]||0)+1});return {c,posted,total:rs.length}}
function rubricsHTML(){const r=P().rubrics||[],sum=r.reduce((a,x)=>a+(+x.share||0),0),f=rubricFact();
  const rows=r.map((x,i)=>{const n=f?(f.c[x.name]||0):0,pct=f&&f.total?Math.round(n*100/f.total):0,plan=+x.share||0,diff=plan?pct-plan:0;
    return `<div class="prrow" data-ri="${i}"><div class="prt"><b>${esc(x.name||'Без названия')}</b>${f?`<span class="prfact"><span class="pnum">${pct}%</span> по факту${plan?` · план ${plan}%`:''}</span>`:''}</div>
     <div class="prsh">${f?`<i style="width:${Math.min(100,pct*2)}%"></i>`:''}${plan?`<em style="left:${Math.min(100,plan*2)}%"></em>`:''}</div>
     <small>${f?`роликов ${n}, выложено ${f.posted[x.name]||0}${plan&&Math.abs(diff)>=5?` · <span class="${diff>0?'pover':'punder'}">${diff>0?'перебор':'недобор'} ${Math.abs(diff)}%</span>`:''} · `:''}${esc(x.about||'')}</small></div>`}).join('');
  const none=f?(f.c['Без рубрики']||0):0;
  return `<div class="panel glass prub"><div class="ph"><div><h2>Рубрики</h2>${f?`<div class="sub">Факт посчитан по ${f.total} роликам Склада, без «не берём». Полоса — доля по факту, черта — план</div>`:''}</div>${owner()?'<button class="btn ghost" type="button" id="pr_add">Добавить рубрику</button>':''}</div>
   ${r.length?`<div class="prlist">${rows}</div>${none?`<p class="m" style="margin-top:8px">Без рубрики: ${none}</p>`:''}
   <p class="m" style="margin-top:8px">${sum===100?'План в сумме 100%':sum?'План в сумме '+sum+'% — должно быть 100%':'План по долям не задан — нажми на рубрику и укажи долю'}</p>`:'<p class="m">Рубрик пока нет. Добавь вручную или загрузи стратегию — пульт разложит сам.</p>'}</div>`}

window.renderPassport=function(){const el=document.getElementById('ppwrap');if(!el)return;const docs=DOCS.filter(d=>d.client===CUR&&d.kind==='passport').sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));const p=P();
  el.innerHTML=`${pathHTML()}
  ${owner()?`<div class="panel glass pload"><div class="ph"><div><h2>Материалы проекта</h2><div class="sub">Стратегия, презентация, бриф, распаковка, запись созвона — любой файл: PDF, Keynote, Word, аудио, фото. Мозг прочитает всё и сам разложит по разделам паспорта</div></div>
     <label class="btn" style="cursor:pointer">Загрузить файл<input id="pp_f" type="file" hidden></label></div>
     <textarea id="pp_x" rows="3" class="wide" placeholder="Или вставь текст сюда"></textarea>
     <div class="addrow"><button class="btn" type="button" id="pp_ai">Разложить по паспорту</button><span class="m" id="pp_st"></span></div>
     ${docs.length?`<div class="lbl" style="padding:0;margin:12px 0 6px">Загружено</div><div class="links">${docs.map(d=>`<span class="lnk">${esc(d.name||'текст')} · ${esc(ruDate(d.date))}<button type="button" class="ddel" data-ddel="${esc(d.id)}" aria-label="Удалить">×</button></span>`).join('')}</div>`:''}</div>`:''}
  ${GROUPS.map((g,i)=>groupHTML(g,i)).join('')}
  <p class="m" style="margin:4px 2px">${p.updatedAt?'Паспорт обновлён '+esc(ruDate(p.updatedAt.slice(0,10))):'Паспорт ещё не заполнен'}</p>`;
  const g=x=>document.getElementById(x);
  if(g('pp_f'))g('pp_f').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{cToast('Читаю файл…');const t=await readAnyFile(f);g('pp_x').value=t;g('pp_x').dataset.name=f.name;
      await FB.add('docs',{client:CUR,kind:'passport',name:f.name,text:t.slice(0,700000),date:todayISO(),createdAt:new Date().toISOString()});cToast('Файл сохранён в материалы проекта')}catch(err){cToast(err.message||'Не получилось прочитать')}e.target.value=''};
  el.querySelectorAll('[data-ddel]').forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='удалить?';return}await FB.del('docs/'+b.dataset.ddel);cToast('Удалено')});
  if(g('pr_add'))g('pr_add').onclick=()=>editRubric(-1);
  el.querySelectorAll('.prrow').forEach(x=>x.onclick=()=>openRubric(+x.dataset.ri));
  el.querySelectorAll('[data-pe]').forEach(b=>b.onclick=()=>editField(b.dataset.pe));};

function parseJSON(t){t=String(t||'');const a=t.indexOf('{'),b=t.lastIndexOf('}');if(a<0||b<a)return null;try{return JSON.parse(t.slice(a,b+1))}catch(_){return null}}
async function save(upd){upd['passport.updatedAt']=new Date().toISOString();await FB.update('clients/'+CUR,upd)}

function editField(k){const box=document.querySelector(`[data-pf="${k}"]`);if(!box||box.querySelector('textarea'))return;EDITING=true;const v=P()[k]||'';
  box.querySelector('.pfv').innerHTML=`<textarea class="wide" rows="${Math.min(14,Math.max(4,v.split('\n').length+1))}">${esc(v)}</textarea><p class="m pfhint">Оформление пульт делает сам: каждый пункт с новой строки, «Тема: суть» — тема станет жирной, цифры и суммы подсветятся, «шаг → шаг → шаг» станет цепочкой</p><div class="addrow"><button class="btn" type="button" data-a="s">Сохранить</button><button class="btn ghost" type="button" data-a="c">Отмена</button></div>`;
  const ta=box.querySelector('textarea');ta.focus();
  box.querySelector('[data-a="s"]').onclick=async()=>{await save({['passport.'+k]:ta.value.trim()});EDITING=false;cToast('Сохранено');renderPassport()};
  box.querySelector('[data-a="c"]').onclick=()=>{EDITING=false;renderPassport()};}

function editRubric(i){const r=(P().rubrics||[]).slice(),x=i>=0?r[i]:{name:'',share:0,about:''};const d=document.getElementById('drawer');
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${i>=0?'Рубрика':'Новая рубрика'}</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="r_n" value="${esc(x.name||'')}"></label><label>Доля в контенте, %<input id="r_s" type="number" min="0" max="100" value="${+x.share||0}"></label><label>О чём рубрика<textarea id="r_a" rows="5">${esc(x.about||'')}</textarea></label>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="r_save">Сохранить</button>${i>=0?'<button class="btn ghost" type="button" id="r_del">Удалить</button>':''}</div></div>`;
  d.hidden=false;const g=y=>document.getElementById(y);g('dClose').onclick=closeCard;
  g('r_save').onclick=async()=>{const n={name:g('r_n').value.trim()||'Без названия',share:Math.max(0,Math.min(100,+g('r_s').value||0)),about:g('r_a').value.trim()};if(i>=0)r[i]=n;else r.push(n);await save({'passport.rubrics':r});closeCard();cToast('Сохранено')};
  if(g('r_del'))g('r_del').onclick=async()=>{if(g('r_del').dataset.sure){r.splice(i,1);await save({'passport.rubrics':r});closeCard()}else{g('r_del').dataset.sure=1;g('r_del').textContent='Точно удалить?'}};}

// карточка рубрики: доля с формулой, план, критерии, все ролики рубрики с фильтром
let RF='all';
function openRubric(i,keepFilter){const r=P().rubrics||[],x=r[i];if(!x)return;if(!keepFilter)RF='all';const f=rubricFact();const d=document.getElementById('drawer');
  const all=(typeof LIVE!=='undefined'&&LIVE?LIVE:[]).filter(v=>(v.client||'ko')===CUR&&v.rubric===x.name).sort((a,b)=>(b.num||0)-(a.num||0));
  const cnt={all:all.length,posted:all.filter(v=>v.status==='posted').length,plan:all.filter(v=>v.status==='plan').length,skip:all.filter(v=>v.status==='skip').length};
  const n=cnt.posted+cnt.plan,pct=f&&f.total?Math.round(n*100/f.total):0,plan=+x.share||0;
  const list=RF==='all'?all:all.filter(v=>v.status===RF);
  const st=v=>v.status==='posted'?'<span class="rst ok">выложен</span>':v.status==='plan'?`<span class="rst plan">в плане${v.date?' · '+esc(ruDate(v.date)):''}</span>`:'<span class="rst skip">не берём</span>';
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><span class="pill">Рубрика</span><h3 id="dTitle">${esc(x.name)}</h3><div class="sub">${esc(x.about||'')}</div></div><button class="close" type="button" id="dClose" aria-label="Закрыть">×</button></div>
   <div class="sec"><h4>Доля в контенте</h4>
    <div class="rkpi"><div><span class="pnum">${pct}%</span><small>по факту</small></div><div><span class="pnum ${plan?'':'muted'}">${plan?plan+'%':'—'}</span><small>план</small></div>${plan?`<div><span class="pnum ${Math.abs(pct-plan)>=5?(pct>plan?'bad':'mid'):''}">${pct-plan>0?'+':''}${pct-plan}%</span><small>разница</small></div>`:''}</div>
    <p class="rformula">Как считается факт: ${n} ${n===1?'ролик':'роликов'} этой рубрики (выложенные ${cnt.posted} + в плане ${cnt.plan}) ÷ ${f?f.total:0} роликов Склада без «не берём» × 100 = ${pct}%</p>
    ${owner()?`<div class="rplan"><label>План, % от всего контента<input id="rb_s" type="number" min="0" max="100" value="${plan}"></label><button class="btn ghost" type="button" id="rb_ss">Сохранить план</button></div><p class="m">Ноль значит, что план ещё не задан: в стратегии доли не указаны. Сумма планов всех рубрик должна быть 100%</p>`:''}</div>
   <div class="sec"><h4>Что входит в рубрику</h4>${owner()?`<textarea id="rb_in" rows="3" class="wide" placeholder="Например: личный опыт Кости в бизнесе, ошибки, сделки, переговоры">${esc(x.include||'')}</textarea>`:`<p>${esc(x.include||'—')}</p>`}
    <h4 style="margin-top:12px">Что не входит</h4>${owner()?`<textarea id="rb_ex" rows="2" class="wide" placeholder="Например: машины и одежда по уровню дохода — это «Образ жизни в ОАЭ»">${esc(x.exclude||'')}</textarea><button class="btn ghost" type="button" id="rb_cs" style="margin-top:8px">Сохранить критерии</button>`:`<p>${esc(x.exclude||'—')}</p>`}
    <p class="m" style="margin-top:6px">По этим критериям мозг раскладывает новые ролики: читает расшифровку и ядро ролика и выбирает рубрику, к которой ролик подходит по смыслу</p></div>
   <div class="sec"><h4>Ролики рубрики</h4>
    <div class="rtabs">${[['all','Все'],['posted','Выложены'],['plan','В плане'],['skip','Не берём']].map(([k,t])=>`<button type="button" data-rf="${k}" class="${RF===k?'on':''}">${t} <b>${cnt[k]}</b></button>`).join('')}</div>
    <div class="rlist">${list.map(v=>`<button type="button" class="rrow" data-rk="${esc(v.key)}">${v.thumb?`<img src="${esc(v.thumb)}" alt="">`:'<span class="rph"></span>'}<span class="rtx"><b>${esc(v.id)} · ${esc(v.name||String(v.about||v.core||'').slice(0,70))}</b>${st(v)}${v.stats&&v.stats.views!=null?`<small class="rviews">${Number(v.stats.views).toLocaleString('ru-RU')} просмотров · охват ${Number(v.stats.reach||0).toLocaleString('ru-RU')}</small>`:''}</span></button>`).join('')||'<p class="m">Здесь пока пусто</p>'}</div>
    ${(()=>{const w=all.filter(v=>v.stats&&v.stats.views!=null);return w.length?`<p class="rformula" style="margin-top:8px">По ${w.length} роликам рубрики со статистикой: в среднем ${Math.round(w.reduce((a,v)=>a+v.stats.views,0)/w.length).toLocaleString('ru-RU')} просмотров = сумма просмотров ÷ ${w.length}. Статистика Meta Business Suite за 1 сентября — 29 ноября</p>`:'<p class="m" style="margin-top:8px">У роликов этой рубрики пока нет статистики: она есть с 1 сентября для роликов, связанных с публикациями</p>'})()}</div>
   ${owner()?`<div class="sec"><button class="btn ghost" type="button" id="rb_ed">Переименовать или удалить рубрику</button></div>`:''}`;
  d.hidden=false;const g=y=>document.getElementById(y);g('dClose').onclick=closeCard;
  d.querySelectorAll('[data-rf]').forEach(b=>b.onclick=()=>{RF=b.dataset.rf;openRubric(i,true)});
  d.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>{if(typeof openLive==='function')openLive(b.dataset.rk)});
  if(g('rb_ss'))g('rb_ss').onclick=async()=>{const rr=r.slice();rr[i]={...x,share:Math.max(0,Math.min(100,+g('rb_s').value||0))};await save({'passport.rubrics':rr});cToast('План сохранён');setTimeout(()=>openRubric(i,true),300)};
  if(g('rb_cs'))g('rb_cs').onclick=async()=>{const rr=r.slice();rr[i]={...x,include:g('rb_in').value.trim(),exclude:g('rb_ex').value.trim()};await save({'passport.rubrics':rr});cToast('Критерии сохранены')};
  if(g('rb_ed'))g('rb_ed').onclick=()=>editRubric(i)}

// в карточке ролика можно сменить рубрику
const ol=window.openLive;if(ol)window.openLive=function(key){ol(key);const v=(LIVE||[]).find(x=>x.key===key),d=document.getElementById('drawer'),r=P().rubrics||[];if(!v||!d||!r.length||!owner())return;
  const h=d.querySelector('.dhead');if(!h)return;h.insertAdjacentHTML('afterend',`<div class="sec"><h4>Рубрика</h4><select id="lv_rub" class="wide"><option value="">Без рубрики</option>${r.map(x=>`<option ${v.rubric===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>`);
  document.getElementById('lv_rub').onchange=async e=>{await FB.update('reels/'+key,{rubric:e.target.value});cToast('Рубрика сохранена')}};

window.passportPreview=r=>preview(r);window.parsePassportJSON=t=>parseJSON(t);
function preview(r){const p=P(),d=document.getElementById('drawer');
  const rows=PF.filter(([k])=>(r[k]||'').trim()).map(([k,t])=>{const cur=(p[k]||'').trim();return `<label class="pvrow"><input type="checkbox" data-k="${k}" ${cur?'':'checked'}><div><b>${t}</b>${cur?'<small>Сейчас заполнено — отметь, чтобы заменить</small>':''}<div class="pvnew">${esc(r[k])}</div></div></label>`}).join('');
  const rub=Array.isArray(r.rubrics)?r.rubrics.filter(x=>x&&x.name):[];
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">Что нашёл в материалах</h3><div class="sub">Отметь, что взять в паспорт</div></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl">${rows||'<p class="m">Текстовых разделов не нашлось</p>'}
   ${rub.length?`<label class="pvrow"><input type="checkbox" data-k="rubrics" ${(p.rubrics||[]).length?'':'checked'}><div><b>Рубрики</b>${(p.rubrics||[]).length?'<small>Рубрики уже есть — отметь, чтобы заменить</small>':''}<div class="pvnew">${rub.map(x=>esc(x.name)+(x.share?' — '+(+x.share)+'%':'')).join('<br>')}</div></div></label>`:''}
   <button class="btn" type="button" id="pv_ok">Применить</button></div>`;
  d.hidden=false;document.getElementById('dClose').onclick=closeCard;
  document.getElementById('pv_ok').onclick=async()=>{const upd={};d.querySelectorAll('input[data-k]:checked').forEach(c=>{const k=c.dataset.k;upd['passport.'+k]=k==='rubrics'?rub.map(x=>({name:String(x.name),share:+x.share||0,about:String(x.about||'')})):String(r[k]).trim()});
    if(!Object.keys(upd).length){cToast('Ничего не отмечено');return}await save(upd);closeCard();cToast('Паспорт обновлён')};}

// связь: сценарий знает свою рубрику
const os=window.openScript;window.openScript=function(id){os(id);const s=SCRIPTS.find(x=>x.id===id),r=P().rubrics||[];const f=document.getElementById('s_f');if(!s||!f)return;
  f.closest('label').insertAdjacentHTML('beforebegin',`<label>Рубрика<select id="s_rub"><option value="">Без рубрики</option>${r.map(x=>`<option ${s.rubric===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}${s.rubric&&!r.some(x=>x.name===s.rubric)?`<option selected>${esc(s.rubric)}</option>`:''}</select></label>`);
  document.getElementById('s_rub').onchange=async e=>{await FB.update('scripts/'+id,{rubric:e.target.value});cToast('Рубрика сохранена')}};
const sc0=window.scriptCard;window.scriptCard=function(s){const h=sc0(s);return s.rubric?h.replace('</small>',' · '+esc(s.rubric)+'</small>'):h};

// обзор: короткий паспорт сверху
const ro=window.renderOverview;window.renderOverview=function(){ro();const el=document.getElementById('ovwrap');if(!el)return;const p=P(),r=p.rubrics||[];
  const first=k=>{const v=(p[k]||'').trim();if(!v)return '';const it=v.includes('\n')?v.split(/\n+/):v.split(/(?<=[.!?])\s+/);return it[0].replace(/^[-•*]\s*/,'').replace(/\.$/,'')};
  const rows=GROUPS.filter(g=>g.k[0]!=='rubrics'&&g.t!=='Прочее').map((g,i)=>{const lines=g.k.map(k=>[PF.find(f=>f[0]===k)[1],first(k)]).filter(x=>x[1]);
    return `<div class="porow" style="--gc:${g.c}"><span class="pgn">${GROUPS.indexOf(g)+1}</span><div><b>${g.t}</b>${lines.length?lines.map(([t,v])=>`<p><span>${esc(t)}</span>${esc(v)}</p>`).join(''):'<p class="m">не заполнено</p>'}</div></div>`}).join('');
  el.querySelector('.kpis').insertAdjacentHTML('afterend',`${pathHTML()}<div class="panel glass povw clk" data-go="passport"><div class="ph"><h2>Паспорт проекта</h2><span class="btn ghost">Открыть</span></div>
   ${p.goal||p.positioning?`<div class="porows">${rows}</div>`:'<p class="m">Паспорт пустой. Загрузи стратегию или распаковку — пульт разложит по разделам</p>'}
   ${r.length?`<div class="porub" style="--gc:#14B8A6"><b>Рубрики</b><div class="links">${r.map(x=>`<span class="lnk">${esc(x.name)}${x.share?' · '+(+x.share)+'%':''}</span>`).join('')}</div></div>`:''}</div>`)};

const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='passport'&&!EDITING)renderPassport()};
if(VIEW==='passport')renderPassport();
window.openRubric=openRubric;
})();
