/* KU Пульт — форматы: свои карточки форматов (из стратегии или родились на съёмке), разбор мозгом,
   внутри формата раскрывающиеся списки: вышедшие ролики, ролики в Складе, сценарии и идеи */
(function(){
let FMT=[];
const ORIG={strategy:['из стратегии','good'],shoot:['родился на съёмке','wait'],other:['вне стратегии','none']};
const MK=[['why','Зачем этот формат','Какую задачу проекта решает, почему именно сейчас'],['result','К чему приведёт','Что изменится через 1–3 месяца: охваты, подписчики, заявки, узнаваемость'],['viewer','Кто будет смотреть','Какая часть аудитории из паспорта и почему ей это интересно'],['payer','Кто будет платить','Кто из зрителей станет покупателем и за что'],['money','Как монетизируется','Какие продукты продаёт, куда ведёт призыв, сколько может принести'],['strategy','Как помогает стратегии','Какие цели, рубрики и воронки паспорта закрывает']];
const SST={idea:'Идея',ready:'Готов к съёмке',shot:'Снят',edited:'Смонтирован',posted:'Выложен'};
FB.scoped('formats',l=>{FMT=l;if(VIEW==='formats')renderFormats();const d=document.getElementById('drawer');if(d&&!d.hidden&&d.dataset.fmt&&!(document.activeElement&&d.contains(document.activeElement)&&document.activeElement.matches('[contenteditable],textarea,input')))openFmtCard(d.dataset.fmt,true)});
const mine=()=>FMT.filter(f=>f.client===CUR);
const byName=n=>mine().find(f=>(f.name||'').toLowerCase()===String(n||'').toLowerCase());
const scriptsOf=n=>SCRIPTS.filter(s=>s.client===CUR&&s.format&&s.format.toLowerCase().includes(String(n).toLowerCase().replace(/[«»"]/g,'').slice(0,24)));
const reelsOf=n=>(typeof LIVE!=='undefined'&&LIVE?LIVE:[]).filter(r=>(r.client||'ko')===CUR&&r.format&&r.format.toLowerCase()===String(n).toLowerCase());

// страница форматов: панель «добавить», свои форматы сверху, у карточек из статистики — пометка источника
const rf0=window.renderFormats;window.renderFormats=function(){rf0();const el=document.getElementById('fmts');if(!el)return;
  el.querySelectorAll('[data-f]').forEach(c=>{const f=byName(c.dataset.f),o=ORIG[f?f.origin:'other'];const h=c.querySelector('.fh');if(h&&!h.querySelector('.forig'))h.insertAdjacentHTML('afterend',`<span class="forig ${o[1]}">${o[0]}</span>`)});
  const known=new Set([...el.querySelectorAll('[data-f]')].map(c=>c.dataset.f.toLowerCase()));
  const own=mine().filter(f=>!known.has((f.name||'').toLowerCase()));
  el.insertAdjacentHTML('afterbegin',`<div class="fnote glass fadd"><div><h3>Форматы проекта</h3><p class="m">Формат — это повторяемая конструкция ролика или выпуска: как он устроен, а не о чём он. Форматы берутся из стратегии; те, что родились на съёмке, помечаются отдельно. Цифры у карточек — из статистики Instagram</p></div>${isOwner()?'<button class="btn" type="button" id="fmt_add">Добавить формат</button>':''}</div>
   ${own.map(f=>{const o=ORIG[f.origin]||ORIG.other,sc=scriptsOf(f.name);return `<div class="fcard glass clk" role="button" tabindex="0" data-own="${esc(f._doc||f.id)}"><div class="fh"><b>${esc(f.name)}</b><span class="pill f-new">новый</span></div><span class="forig ${o[1]}">${o[0]}</span>
     <p class="m">${esc((f.ai&&f.ai.summary)||f.description||'').slice(0,220)}</p><div class="fsc"><span>Сценариев и идей<b>${sc.length}</b></span><span>Площадка<b>${esc(f.platform||'—')}</b></span></div><span class="more">Открыть формат →</span></div>`}).join('')}`);
  const b=document.getElementById('fmt_add');if(b)b.onclick=()=>editFmt(null);
  el.querySelectorAll('[data-own]').forEach(c=>c.onclick=()=>openFmtCard(c.dataset.own))};

// форма добавления и правки
function editFmt(id){const f=id?mine().find(x=>(x._doc||x.id)===id):{};const d=document.getElementById('drawer');const r=((CL[CUR]||{}).passport||{}).rubrics||[];
  d.dataset.fmt='';d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${id?'Формат':'Новый формат'}</h3><div class="sub">Вставь описание как есть — мозг разложит его по стратегии и задаст вопросы, чего не хватает</div></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="f_n" value="${esc(f.name||'')}" placeholder="Например: Шоу «Строим бизнес Кости»"></label>
    <div class="grid2" style="gap:10px"><label>Откуда формат<select id="f_o">${Object.entries(ORIG).map(([k,[t]])=>`<option value="${k}" ${f.origin===k?'selected':''}>${t}</option>`).join('')}</select></label>
     <label>Площадка<select id="f_p">${['Reels','YouTube','Reels и YouTube','Stories','Telegram'].map(x=>`<option ${f.platform===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
    <label>Рубрика<select id="f_r"><option value="">Несколько рубрик</option>${r.map(x=>`<option ${f.rubric===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Описание: идея, как устроен выпуск, цель, что продаём<textarea id="f_d" rows="14" class="wide" placeholder="Вставь текст концепции">${esc(f.description||'')}</textarea></label>
    <div class="fmk"><h4>Маркетинг формата</h4><p class="m">Заполни, что знаешь. Пустые поля мозг предложит сам по описанию и паспорту, ты поправишь</p>${MK.map(([k,t,h])=>`<label>${t}<textarea id="f_mk_${k}" rows="2" class="wide" placeholder="${esc(h)}">${esc((f.mk||{})[k]||'')}</textarea></label>`).join('')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="f_save">${isOwner()?'Сохранить и разобрать мозгом':'Сохранить'}</button>${id?'<button class="btn ghost" type="button" id="f_del">Удалить</button>':''}</div></div>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  g('f_save').onclick=async()=>{const data={client:CUR,name:g('f_n').value.trim()||'Без названия',origin:g('f_o').value,platform:g('f_p').value,rubric:g('f_r').value,description:g('f_d').value.trim(),mk:Object.fromEntries(MK.map(([k])=>[k,g('f_mk_'+k).value.trim()])),updatedAt:new Date().toISOString()};
    let fid=id;if(id)await FB.update('formats/'+id,data);else{const ref=await FB.add('formats',{...data,createdAt:new Date().toISOString()});fid=ref.id}
    cToast('Формат сохранён');if(isOwner()&&data.description)analyze(fid);openFmtCard(fid)};
  if(g('f_del'))g('f_del').onclick=async()=>{if(g('f_del').dataset.sure){await FB.del('formats/'+id);closeCard()}else{g('f_del').dataset.sure=1;g('f_del').textContent='Точно удалить?'}}}

// разбор мозгом: структура, цель, выпуски, вопросы; ответы на вопросы — повторный разбор
async function analyze(fid,answers){const f=mine().find(x=>(x._doc||x.id)===fid);if(!f)return;
  const prompt=`Разбери новый формат контента для клиента по его паспорту и стратегии. Опирайся только на описание и паспорт, ничего не выдумывай: чего нет — неси в вопросы.
Название: ${f.name}
Площадка: ${f.platform||''}
Описание:
${f.description||''}
${answers?'\nОтветы на прошлые вопросы:\n'+answers:''}
Маркетинг, который заполнил Роберт:\n${MK.map(([k,t])=>t+': '+((f.mk||{})[k]||'не заполнено')).join('\n')}
Ответ дай одним JSON без пояснений: {"summary":"суть формата в 2 фразах","structure":["шаг выпуска 1","шаг 2"],"goal":"какую задачу стратегии решает и что продаёт","audience":"для кого из аудитории паспорта","rubrics":["рубрики паспорта, которые закрывает"],"episodes":[{"title":"рабочее название выпуска","about":"о чём"}],"risks":["что может пойти не так"],"mk":{"why":"","result":"","viewer":"","payer":"","money":"","strategy":""},"questions":["чего не хватает для полного описания — конкретные вопросы Роберту"]}
В mk заполни только те поля, которые Роберт оставил пустыми, коротко и по фактам из описания и паспорта; заполненные им поля не переписывай, верни их как есть`;
  await FB.update('formats/'+fid,{aiStatus:'думает'});
  let jid=null;jid=await askBrain({type:'format',prompt,input:''},async txt=>{if(jid&&FB.claim&&!(await FB.claim('jobs/'+jid,'applied')))return;const m=String(txt).match(/\{[\s\S]*\}/);let j=null;try{j=JSON.parse(m[0])}catch(_){}
    const mk={...(f.mk||{})};const draft=[];if(j&&j.mk)MK.forEach(([k])=>{if(!(mk[k]||'').trim()&&(j.mk[k]||'').trim()){mk[k]=j.mk[k].trim();draft.push(k)}});
    await FB.update('formats/'+fid,j?{ai:j,mk,mkDraft:draft,aiStatus:'готово',aiAt:new Date().toISOString()}:{aiStatus:'мозг ответил не в том виде, нажми «Разобрать ещё раз»'});cToast('Мозг разобрал формат «'+f.name+'»')});
  if(jid)cToast('Мозг разбирает формат — пара минут')}

// карточка своего формата
function openFmtCard(fid,keep){const f=mine().find(x=>(x._doc||x.id)===fid);if(!f)return;const d=document.getElementById('drawer');const a=f.ai||{};const o=ORIG[f.origin]||ORIG.other;
  const sc=scriptsOf(f.name),rl=reelsOf(f.name);
  const rubs=((CL[CUR]||{}).passport||{}).rubrics||[];const ed=isOwner();
  const sec=(key,title,html,editVal,rows)=>`<div class="sec fsec" data-key="${key}"><div class="fsech"><h4>${title}</h4>${ed?`<button type="button" class="pedit" data-edit="${key}">Изменить</button>`:''}</div><div class="fsv">${html||'<p class="m">Пусто — нажми «Изменить»</p>'}</div><textarea class="wide fse" rows="${rows||4}" hidden>${esc(editVal||'')}</textarea><div class="fsea" hidden><button class="btn" type="button" data-save="${key}">Сохранить</button><button class="btn ghost" type="button" data-cancel="${key}">Отмена</button></div></div>`;
  d.dataset.fmt=fid;d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle" class="${ed?'fedit':''}" data-edit-title="1"${ed?' contenteditable="plaintext-only" spellcheck="false" title="Нажми и пиши — сохранится само"':''}>${esc(f.name)}</h3>
     <div class="fchips">${ed?`<select class="fchip" data-set="origin">${Object.entries(ORIG).map(([k,[t]])=>`<option value="${k}" ${f.origin===k?'selected':''}>${t}</option>`).join('')}</select>
      <select class="fchip" data-set="platform">${['Reels','YouTube','Reels и YouTube','Stories','Telegram'].map(x=>`<option ${f.platform===x?'selected':''}>${x}</option>`).join('')}</select>
      <select class="fchip" data-set="rubric"><option value="">Несколько рубрик</option>${rubs.map(x=>`<option ${f.rubric===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}</select>`:`<span class="forig ${o[1]}">${o[0]}</span>`}</div></div><button class="close" type="button" id="dClose">×</button></div>
   ${f.aiStatus&&f.aiStatus!=='готово'?`<p class="rformula">Мозг: ${esc(f.aiStatus)}</p>`:''}
   ${sec('summary','Суть',a.summary?`<p class="plead">${esc(a.summary)}</p>`:'',a.summary,3)}
   ${sec('structure','Как устроен выпуск — каждый шаг с новой строки',(a.structure||[]).length?`<ol class="fsteps">${a.structure.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'',(a.structure||[]).join('\n'),8)}
   <div class="sec fmkv"><div class="fsech"><h4>Маркетинг формата</h4>${ed?'<button type="button" class="pedit" id="f_mked">Изменить</button>':''}</div>${MK.map(([k,t])=>{const v=(f.mk||{})[k];return `<div class="fmkr"><small>${t}${(f.mkDraft||[]).includes(k)?' <em>предложил мозг — проверь</em>':''}</small><p>${v?esc(v):'<span class="m">не заполнено</span>'}</p></div>`}).join('')}</div>
   ${sec('rubrics','Рубрики паспорта, которые закрывает — по одной в строке',(a.rubrics||[]).length?`<div class="sctags">${a.rubrics.map(x=>`<span class="sctag rub">${esc(x)}</span>`).join('')}</div>`:'',(a.rubrics||[]).join('\n'),4)}
   ${sec('goal','Задача формата',a.goal?`<p>${esc(a.goal)}</p>`:'',a.goal,3)}
   ${sec('audience','Для кого',a.audience?`<p>${esc(a.audience)}</p>`:'',a.audience,3)}
   ${(a.questions||[]).length?`<div class="sec fq"><h4>Вопросы мозга — ответь, и он доработает описание</h4>${a.questions.map((q,i)=>`<label>${esc(q)}<textarea rows="2" data-q="${i}" class="wide"></textarea></label>`).join('')}<button class="btn" type="button" id="f_ans">Ответить и доработать</button></div>`:''}
   <details class="fdet" open><summary>Сценарии и идеи формата <b>${sc.length}</b></summary>${sc.length?Object.keys(SST).map(k=>{const l=sc.filter(s=>(s.status||'idea')===k);return l.length?`<div class="fgrp"><small>${SST[k]}</small>${l.map(s=>`<button type="button" class="rrow" data-sid="${esc(s.id)}"><span class="rtx"><b>${esc(s.title)}</b><span class="rst plan">${SST[s.status||'idea']}</span></span></button>`).join('')}</div>`:''}).join(''):'<p class="m">Пока нет. Добавь выпуски из разбора мозга или новый сценарий</p>'}
     ${(a.episodes||[]).length&&isOwner()?`<button class="btn ghost" type="button" id="f_eps" style="margin-top:8px">Добавить ${a.episodes.length} выпусков из разбора в «Сценарии» как идеи</button>`:''}</details>
   <details class="fdet"><summary>Ролики формата в Складе <b>${rl.length}</b></summary>${rl.map(r=>`<button type="button" class="rrow" data-rk="${esc(r.key)}">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:'<span class="rph"></span>'}<span class="rtx"><b>${esc(r.id)} · ${esc(r.name||'')}</b><span class="rst ${r.status==='posted'?'ok':'plan'}">${r.status==='posted'?'выложен':'в плане'}</span></span></button>`).join('')||'<p class="m">Пока нет</p>'}</details>
   <details class="fdet"><summary>Исходное описание</summary><p style="white-space:pre-wrap">${esc(f.description||'')}</p></details>
   ${isOwner()?`<div class="sec" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" type="button" id="f_ed">Изменить</button><button class="btn ghost" type="button" id="f_re">Разобрать ещё раз</button></div>`:''}`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  d.querySelectorAll('[data-sid]').forEach(b=>b.onclick=()=>openScript(b.dataset.sid));d.querySelectorAll('[data-rk]').forEach(b=>b.onclick=()=>openLive(b.dataset.rk));
  d.querySelectorAll('[data-set]').forEach(sel=>sel.onchange=async()=>{await FB.update('formats/'+fid,{[sel.dataset.set]:sel.value});cToast('Сохранено')});
  const tt=d.querySelector('[data-edit-title]');if(tt&&ed){// название правится прямо в заголовке: Enter или клик мимо — сохранить, Esc — вернуть как было
    tt.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();tt.blur()}else if(e.key==='Escape'){tt.textContent=f.name;tt.blur()}};
    tt.onblur=async()=>{const n=tt.textContent.replace(/\s+/g,' ').trim();if(!n){tt.textContent=f.name;return}if(n!==f.name){f.name=n;await FB.update('formats/'+fid,{name:n});cToast('Сохранено')}}}
  d.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{const s=b.closest('.fsec');s.querySelector('.fsv').hidden=true;s.querySelector('.fse').hidden=false;s.querySelector('.fsea').hidden=false;s.querySelector('.fse').focus()});
  d.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>openFmtCard(fid));
  d.querySelectorAll('[data-save]').forEach(b=>b.onclick=async()=>{const k=b.dataset.save,v=b.closest('.fsec').querySelector('.fse').value;const ai={...(f.ai||{})};ai[k]=(k==='structure'||k==='rubrics')?v.split(/\n+/).map(x=>x.replace(/^\s*[-•\d.)]+\s*/,'').trim()).filter(Boolean):v.trim();await FB.update('formats/'+fid,{ai});cToast('Сохранено')});
  if(g('f_mked'))g('f_mked').onclick=()=>editFmt(fid);
  if(g('f_ed'))g('f_ed').onclick=()=>editFmt(fid);if(g('f_re'))g('f_re').onclick=()=>analyze(fid);
  if(g('f_ans'))g('f_ans').onclick=()=>{const ans=[...d.querySelectorAll('[data-q]')].map(t=>t.value.trim()?`${a.questions[+t.dataset.q]} — ${t.value.trim()}`:'').filter(Boolean).join('\n');if(!ans){cToast('Ответь хотя бы на один вопрос');return}
    FB.update('formats/'+fid,{answers:((f.answers||'')+'\n'+ans).trim()});analyze(fid,((f.answers||'')+'\n'+ans).trim())};
  if(g('f_eps'))g('f_eps').onclick=async()=>{for(const e of a.episodes)await FB.add('scripts',{client:CUR,title:e.title,text:e.about||'',format:f.name,rubric:f.rubric||'',status:'idea',source:'format:'+fid,sourceTitle:'Разбор формата «'+f.name+'»',createdAt:new Date().toISOString()});cToast('Выпуски добавлены в «Сценарии»');openFmtCard(fid)}}

// карточка формата из статистики: сценарии и идеи, описание, если есть
const of0=window.openFormat;window.openFormat=function(name){of0(name);const d=document.getElementById('drawer');if(!d)return;d.dataset.fmt='';const sc=scriptsOf(name),f=byName(name);
  const hh=d.querySelector('.dhead');if(hh)hh.insertAdjacentHTML('afterend',`<p class="rformula">Плашка статуса ставится сама по правилам: меньше 5 роликов — «В тесте»; зашли 40% роликов и больше и ни одна оценка не ниже ×0,7 — «Масштабировать»; все оценки ниже ×0,9 — «Закрыть»; остальное — «Доработать». Оценки — медианы роликов формата к норме блога, «зашёл» — ролик выше нормы в 1,5 раза. Влиять на плашку можно, только выпуская ролики в формате или переразмечая формат у роликов${isOwner()?' — описание и пометку формата меняй кнопкой ниже':''}</p>`);
  d.insertAdjacentHTML('beforeend',`<details class="fdet" open><summary>Сценарии и идеи формата <b>${sc.length}</b></summary>${sc.map(s=>`<button type="button" class="rrow" data-sid="${esc(s.id)}"><span class="rtx"><b>${esc(s.title)}</b><span class="rst plan">${SST[s.status||'idea']}</span></span></button>`).join('')||'<p class="m">Пока нет сценариев с этим форматом</p>'}</details>
   ${isOwner()?`<div class="sec"><button class="btn ghost" type="button" id="f_desc">${f?'Открыть описание формата':'Добавить описание и пометку «из стратегии»'}</button></div>`:''}`);
  d.querySelectorAll('[data-sid]').forEach(b=>b.onclick=()=>openScript(b.dataset.sid));
  const b=document.getElementById('f_desc');if(b)b.onclick=async()=>{if(f)return openFmtCard(f._doc||f.id);const ref=await FB.add('formats',{client:CUR,name,origin:'other',platform:'Reels',description:'',createdAt:new Date().toISOString()});editFmt(ref.id)}};

// сценарии: кнопки «Добавить идею» и «Добавить готовый сценарий» с нормальной формой
const rs0=window.renderScripts;window.renderScripts=function(){rs0();const p=document.querySelector('#scwrap .panel');if(!p||p.querySelector('.scbtns')||!isOwner())return;
  p.insertAdjacentHTML('afterbegin','<div class="scbtns"><button class="btn" type="button" data-newsc="idea">Добавить идею</button><button class="btn ghost" type="button" data-newsc="ready">Добавить готовый сценарий</button></div>');
  p.querySelectorAll('[data-newsc]').forEach(b=>b.onclick=()=>newScript(b.dataset.newsc))};
function newScript(st){const d=document.getElementById('drawer');const r=((CL[CUR]||{}).passport||{}).rubrics||[];const fl=[...new Set([...mine().map(f=>f.name),...SCRIPTS.filter(s=>s.client===CUR&&s.format).map(s=>s.format)])];
  d.dataset.fmt='';d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${st==='ready'?'Готовый сценарий':'Новая идея'}</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="n_t" placeholder="${st==='ready'?'Как назовём ролик или выпуск':'Коротко, о чём идея'}"></label>
    <div class="grid2" style="gap:10px"><label>Формат<input id="n_f" list="n_fl" placeholder="Выбери или впиши"><datalist id="n_fl">${fl.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>
     <label>Рубрика<select id="n_r"><option value="">Без рубрики</option>${r.map(x=>`<option>${esc(x.name)}</option>`).join('')}</select></label></div>
    ${st==='ready'?'<label>Хук / вопрос в кадре<input id="n_h"></label>':''}
    <label>${st==='ready'?'Текст сценария':'Подробности, если есть'}<textarea id="n_x" rows="${st==='ready'?14:6}" class="wide"></textarea></label>
    <label>Откуда идея<input id="n_s" placeholder="Например: придумали с Антоном 1 декабря"></label>
    <button class="btn" type="button" id="n_save">Добавить в «${st==='ready'?'Готов к съёмке':'Идеи'}»</button></div>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;
  g('n_save').onclick=async()=>{const t=g('n_t').value.trim();if(!t){cToast('Нужно название');return}
    await FB.add('scripts',{client:CUR,title:t,format:g('n_f').value.trim(),rubric:g('n_r').value,hook:g('n_h')?g('n_h').value.trim():'',text:g('n_x').value,status:st,source:'manual',sourceTitle:g('n_s').value.trim()||'Добавлено вручную',createdAt:new Date().toISOString()});closeCard();cToast('Добавлено')}}

const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='formats')renderFormats()};
if(VIEW==='formats')renderFormats();if(VIEW==='scripts')renderScripts();
window.openFmtCard=openFmtCard;
})();
