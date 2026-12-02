/* KU Пульт — мозг: мгновенные задачи для Claude через мост на Маке */
(function(){
let JOBS=[],BST=null;const waiters={},applying=new Set();
const online=()=>!!(BST&&BST.online&&BST.at&&Date.now()-Date.parse(BST.at)<11*60000);
const OUT=`

В самом конце добавь блок для пульта строго в таком виде, без оформления:
ДЛЯ ПУЛЬТА
ВЫВОДЫ:
- главный вывод
ЗАДАЧИ:
- Имя: что сделать (Имя из списка людей или «не назначен»)
ИДЕИ ДЛЯ КОНТЕНТА:
- тема ролика или формат
ВОПРОСЫ НА СЛЕДУЮЩУЮ ВСТРЕЧУ:
- вопрос

ТРАНСКРИБАЦИЯ:`;
const NOTE_PROMPTS={
 work:n=>`Проект: ${clientName()}. Тип записи: ${n.kind||''}. Название: ${n.title||''}. Дата: ${ruDate(n.date)||''}. Люди в команде: ${PEOPLE.join(', ')}.
Обработай транскрибацию по моему фильтру обработки транскрибаций: прочитай /Users/roberthannanov/Documents/КЛОД/05_КЛИЕНТЫ_И_ПЕРЕГОВОРЫ/01_Фильтр_транскрибаций.md и сделай полный отчёт строго по нему, с учётом паспорта проекта.`+OUT,
 brief:n=>`Проект: ${clientName()}. Тип записи: ${n.kind||''}. Название: ${n.title||''}. Дата: ${ruDate(n.date)||''}. Люди в команде: ${PEOPLE.join(', ')}.
Это брифинг или презентация КП. Разбери по моему 11-слойному фильтру брифингов: прочитай /Users/roberthannanov/Documents/КЛОД/05_КЛИЕНТЫ_И_ПЕРЕГОВОРЫ/02_Фильтр_брифингов_11_слоёв.md и сделай разбор строго по нему. Задачи и решения оформи по фильтру транскрибаций (01_Фильтр_транскрибаций.md). Фильтры не смешивай.`+OUT};

window.brainOnline=online;
window.askBrain=async function(job,onDone){if(!isOwner()){cToast('Мозг запускает только владелец пульта');return null}
  const id='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  await FB.set('jobs/'+id,{...job,client:job.client||CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
  if(onDone)waiters[id]=onDone;if(!online())cToast('Мак не в сети — задача выполнится, когда он включится');return id};

FB.scoped('jobs',l=>{JOBS=l;window.__JOBS=l;for(const j of l){if(j.status==='done'&&!j.applied&&(j.type==='note'||j.type==='audio')&&j.note&&isOwner()&&!applying.has(j.id)){applying.add(j.id);delete waiters[j.id];FB.claim('jobs/'+j.id,'applied').then(ok=>{if(ok)applyNote(j.note,j.result||'')}).catch(()=>{});continue}const w=waiters[j.id];if(w&&(j.status==='done'||j.status==='error')){delete waiters[j.id];
    if(j.status==='done')w(j.result||'',j);else cToast('Claude: '+(j.error||'ошибка'))}}
  document.querySelectorAll('[data-job]').forEach(el=>{const j=JOBS.find(x=>x.id===el.dataset.job);if(j)el.innerHTML=jobLine(j)});
  if(VIEW==='settings')renderBrainPanel()},['createdAt',3*864e5]);
FB.watch('bridge',l=>{BST=l.find(x=>x.id==='status')||null;document.querySelectorAll('.bst').forEach(e=>e.outerHTML=statusPill());if(VIEW==='settings')renderBrainPanel()});
setInterval(()=>document.querySelectorAll('.bst').forEach(e=>e.outerHTML=statusPill()),30000);
function statusPill(){return online()?`<span class="bst pill v-none" style="color:var(--good)">Мак в сети${BST.busy?' · Claude думает':''}</span>`:`<span class="bst pill v-bad">Мак не в сети</span>`}
function jobLine(j){const st={queued:'в очереди',running:'Claude думает'+(j.stage?' · '+j.stage:''),done:'готово',error:'ошибка: '+(j.error||'')}[j.status]||j.status;
  return `<span class="m">${esc(st)}</span>`}

// применить разбор встречи: выводы, задачи, идеи
async function applyNote(id,txt){const r=parseAnswer(txt);
  const sum=r.report?r.report:[r.sum.length?'Выводы:\n'+r.sum.map(x=>'- '+x).join('\n'):'',r.q.length?'Вопросы на следующую встречу:\n'+r.q.map(x=>'- '+x).join('\n'):''].filter(Boolean).join('\n\n');
  const n=NOTES.find(x=>x.id===id)||{};
  await FB.update('notes/'+id,{summary:sum||txt,report:txt});
  r.tasks=freshTasks(r.tasks,id);r.ideas=freshIdeas(r.ideas,id);
  for(const t of r.tasks)await FB.add('tasks',{client:n.client||CUR,title:t.title,who:t.who,due:t.due||'',done:false,checklist:[],source:id,createdAt:new Date().toISOString()});
  for(const s of r.ideas)await FB.add('scripts',{client:n.client||CUR,title:s,status:'idea',text:'',source:id,createdAt:new Date().toISOString()});
  cToast(`Claude разобрал встречу. Новых задач ${r.tasks.length} — они в «Задачах», идей ${r.ideas.length} — в «Сценариях»`);
  const d=document.getElementById('drawer');if(!d.hidden&&d.dataset.note===id)openNote(id)}

// карточка встречи: кнопка «Разобрать через Claude»
const on0=window.openNote;window.openNote=function(id){on0(id);const d=document.getElementById('drawer');d.dataset.note=id;const cp=document.getElementById('n_cp');if(!cp||!isOwner())return;
  const last=JOBS.filter(j=>j.src==='notes/'+id||j.note===id).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''))[0];
  cp.parentElement.insertAdjacentHTML('beforebegin',`<div class="brainbox"><div class="addrow"><select id="n_flt"><option value="work">Фильтр транскрибаций</option><option value="brief">Фильтр брифингов 11 слоёв</option></select><button class="btn" type="button" id="n_ai">Разобрать через Claude</button>${statusPill()}</div>${last?`<div data-job="${last.id}">${jobLine(last)}</div>`:''}</div>`);
  document.getElementById('n_ai').onclick=async()=>{const n=NOTES.find(x=>x.id===id);if(!n||!(n.text||'').trim()){cToast('В заметке нет текста');return}
    const flt=document.getElementById('n_flt').value;const jid=await askBrain({type:'note',filter:flt,src:'notes/'+id,note:id,prompt:NOTE_PROMPTS[flt](n)});
    if(jid){const b=d.querySelector('.brainbox');b.querySelector('[data-job]')?.remove();b.insertAdjacentHTML('beforeend',`<div data-job="${jid}"><span class="m">в очереди</span></div>`);cToast('Отправил Claude')}}};

// встречи: аудиофайл → расшифровка на Маке → разбор
const AUD=/^(mp3|m4a|wav|aac|ogg|opus|flac|mp4|mov|webm|mkv|amr|3gp)$/;
const rn0=window.renderNotes;window.renderNotes=function(){rn0();const inp=document.getElementById('nt_f');if(!inp)return;const prev=inp.onchange;
  inp.onchange=async e=>{const f=e.target.files[0];if(!f)return;const ext=(f.name.split('.').pop()||'').toLowerCase();
    if(!(f.type.startsWith('audio/')||f.type.startsWith('video/')||AUD.test(ext)))return prev(e);
    if(!isOwner()){cToast('Расшифровку запускает владелец пульта');return}
    if(f.size>150*1024*1024){cToast('Файл больше 150 МБ — сожми или разрежь запись');return}
    const g=x=>document.getElementById(x);const title=g('nt_t').value.trim()||f.name.replace(/\.[^.]+$/,'');
    const nref=await FB.add('notes',{client:CUR,kind:g('nt_k').value,date:g('nt_d').value,title,text:'',summary:'',audio:f.name,createdAt:new Date().toISOString()});
    const nid=nref.id,jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});
    const C=700000,n=Math.ceil(b64.length/C);
    for(let i=0;i<n;i++){await FB.set('audio/'+jid+'_'+i,{job:jid,i,n,s:b64.slice(i*C,(i+1)*C)});cToast('Загружаю запись '+Math.round((i+1)/n*100)+'%')}
    const note={kind:g('nt_k').value,title,date:g('nt_d').value};const flt=/бриф|кп/i.test(note.kind+' '+title)?'brief':'work';
    await FB.set('jobs/'+jid,{type:'audio',client:CUR,note:nid,ext,filter:flt,prompt:NOTE_PROMPTS[flt](note),by:FB.email,status:'queued',createdAt:new Date().toISOString()});
    cToast(online()?'Запись у Claude: расшифровка и разбор':'Мак не в сети — разберу, когда включится');e.target.value=''}};

// паспорт: «Разложить через Claude»
window.passportAI=async function(){const st=document.getElementById('pp_st');const ta=document.getElementById('pp_x');const t=ta?ta.value.trim():'';
  if(t&&!ta.dataset.name){await FB.add('docs',{client:CUR,kind:'passport',name:'текст от '+ruDate(todayISO()),text:t.slice(0,700000),date:todayISO(),createdAt:new Date().toISOString()});ta.value=''}
  const seen=new Set(),parts=[];passportDocs().slice().reverse().forEach(d=>{const k=(d.name||'')+'|'+(d.text||'').length;if(seen.has(k)||!(d.text||'').trim())return;seen.add(k);parts.push('=== '+(d.name||'текст')+' ===\n'+d.text)});
  if(!parts.length){cToast('Сначала загрузи файл или вставь текст');return}
  const input=parts.join('\n\n').slice(0,600000);
  const prompt='Прочитай мои правила контент-стратегии (/Users/roberthannanov/Documents/КЛОД/04_СТРАТЕГИЯ_И_ПРОДАЖИ/01_Контент-стратегия_для_эксперта.md) и по ним разложи материалы. Если материалов несколько, сведи их вместе, более новые важнее.\n'+PASSPORT_PROMPT.replace('{CLIENT}',clientName());
  if(st)st.textContent='Мозг читает материалы и раскладывает…';
  const jid=await askBrain({type:'passport',input,prompt},txt=>{const r=parsePassportJSON(txt);if(st)st.textContent='';if(r)passportPreview(r);else cToast('Мозг ответил не в том виде — нажми ещё раз')});
  if(!jid&&st)st.textContent=''};
const rp0=window.renderPassport;window.renderPassport=function(){rp0();const b=document.getElementById('pp_ai');if(!b||!isOwner())return;
  b.insertAdjacentHTML('afterend',statusPill());b.onclick=()=>passportAI()};

// настройки: мозг и память
let MEM=null;
window.renderBrainPanel=function(){const el=document.getElementById('brainpanel');if(!el)return;if(el.contains(document.activeElement))return;
  const last=JOBS.filter(j=>!j.client||j.client===CUR).slice().sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||'')).slice(0,6);
  el.innerHTML=`<div class="ph"><h2>Мозг</h2>${statusPill()}</div>
   <p class="m">Задачи из пульта сразу уходят Claude на твоём Маке. Он работает по библиотеке КЛОД (правила, фильтры, промпты) и паспорту клиента. Здесь — то, что мозг должен помнить сверх библиотеки.</p>
   ${isOwner()?`<label class="lbl" style="padding:0;margin:10px 0 4px;display:block">Память мозга</label>
   <textarea id="br_mem" rows="10" class="wide" placeholder="Например: у Кости главное — клуб коллекционеров; в подписях для Champ Camp обращаемся на «вы»">${esc(MEM===null?'':MEM)}</textarea>
   <button class="btn" type="button" id="br_save">Сохранить память</button>`:''}
   ${last.length?`<div class="lbl" style="padding:0;margin:14px 0 6px">Последние задачи</div>${last.map(j=>`<div class="nrow"><b>${esc({note:'Разбор встречи',audio:'Расшифровка и разбор',passport:'Паспорт'}[j.type]||j.type)} · ${esc((CL[j.client]||{}).name||'')}</b><small>${esc(j.createdAt?new Date(j.createdAt).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'')} · ${jobLine(j).replace(/<[^>]+>/g,'')}</small></div>`).join('')}`:''}`;
  const s=document.getElementById('br_save');if(s)s.onclick=async()=>{MEM=document.getElementById('br_mem').value;await FB.set('config/brain',{text:MEM,updatedAt:new Date().toISOString()});cToast('Память сохранена')}};
const rs0=window.renderSettings;window.renderSettings=function(){rs0();const el=document.getElementById('stwrap');if(!el)return;
  el.insertAdjacentHTML('afterbegin','<div class="panel glass" id="brainpanel" style="margin-bottom:20px"></div>');
  if(MEM===null&&isOwner())FB.get('config/brain').then(d=>{MEM=(d&&d.text)||'';renderBrainPanel()}).catch(()=>{MEM='';renderBrainPanel()});renderBrainPanel()};
if(VIEW==='settings')renderSettings();
})();

/* универсальная загрузка материалов: любой формат → текст.
   Простые форматы читает сам пульт; аудио, видео, сканы, картинки, презентации-картинки, .doc/.key/.xls — мозг на Маке */
(function(){
const CH=700000;
async function sendFile(f,type,extra){const jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),ext=(f.name.split('.').pop()||'bin').toLowerCase();
  const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});const n=Math.ceil(b64.length/CH);
  for(let i=0;i<n;i++){await FB.set('audio/'+jid+'_'+i,{job:jid,i,n,s:b64.slice(i*CH,(i+1)*CH)});cToast('Загружаю файл '+Math.round((i+1)/n*100)+'%')}
  await FB.set('jobs/'+jid,{type,client:CUR,ext,name:f.name,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...(extra||{})});return jid}
function waitJob(jid){return new Promise((res,rej)=>{const t=setInterval(async()=>{const j=await FB.get('jobs/'+jid).catch(()=>null);if(!j)return;
  if(j.status==='done'){clearInterval(t);res(j.result||'')}else if(j.status==='error'){clearInterval(t);rej(new Error(j.error||'ошибка'))}},3000)})}
window.readMaterial=async function(f){
  try{const t=await readAnyFile(f);if(t&&t.trim())return t}catch(e){if(!e.fallback)throw e}
  if(!isOwner())throw new Error('Этот формат читает мозг — его запускает владелец пульта');
  if(!brainOnline())throw new Error('Этот формат читает мозг, а Мак сейчас не в сети. Включи Мак и загрузи ещё раз');
  const ext=(f.name.split('.').pop()||'').toLowerCase(),audio=f.type.startsWith('audio/')||f.type.startsWith('video/')||/^(mp3|m4a|wav|aac|ogg|opus|flac|mp4|mov|webm|mkv|amr|3gp)$/.test(ext);
  if(f.size>150*1024*1024)throw new Error('Файл больше 150 МБ');
  const jid=audio?await sendFile(f,'audio'):await sendFile(f,'extract',{prompt:'Прочитай приложенный файл целиком и выпиши всё его содержание текстом: заголовки, все слова со слайдов и картинок, таблицы, подписи. Ничего не сокращай и не пересказывай, не добавляй своих выводов. Если это презентация — по слайдам, с номерами.'});
  cToast(audio?'Мак расшифровывает запись…':'Мозг читает файл…');return await waitJob(jid)};
// паспорт
const rp1=window.renderPassport;window.renderPassport=function(){rp1();const inp=document.getElementById('pp_f');if(!inp)return;inp.accept='*/*';
  inp.onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';try{cToast('Читаю файл…');const t=await readMaterial(f);const ta=document.getElementById('pp_x');if(ta){ta.value=t;ta.dataset.name=f.name}
    await FB.add('docs',{client:CUR,kind:'passport',name:f.name,text:t.slice(0,700000),date:todayISO(),createdAt:new Date().toISOString()});if(ta){ta.value='';delete ta.dataset.name}cToast('Файл прочитан — раскладываю по паспорту');setTimeout(passportAI,1500)}catch(err){cToast(err.message||'Не получилось прочитать')}}};
// встречи: не-аудио файлы тоже через readMaterial
const rn1=window.renderNotes;window.renderNotes=function(){rn1();const inp=document.getElementById('nt_f');if(!inp)return;inp.accept='*/*';const prev=inp.onchange;
  inp.onchange=async e=>{const f=e.target.files[0];if(!f)return;const ext=(f.name.split('.').pop()||'').toLowerCase();
    if(f.type.startsWith('audio/')||f.type.startsWith('video/')||/^(mp3|m4a|wav|aac|ogg|opus|flac|mp4|mov|webm|mkv|amr|3gp)$/.test(ext))return prev(e);
    try{cToast('Читаю файл…');const t=await readMaterial(f);document.getElementById('nt_x').value=t;const ti=document.getElementById('nt_t');if(ti&&!ti.value)ti.value=f.name.replace(/\.[^.]+$/,'');cToast('Готово — проверь текст и нажми «Сохранить»')}catch(err){cToast(err.message||'Не получилось прочитать')}e.target.value=''}};
// сценарий: загрузить текст сценария из файла
const os1=window.openScript;window.openScript=function(id){os1(id);const x=document.getElementById('s_x');if(!x)return;
  x.closest('label').insertAdjacentHTML('afterend','<label class="btn ghost" style="cursor:pointer;align-self:flex-start">Загрузить сценарий из файла<input id="s_file" type="file" hidden></label>');
  document.getElementById('s_file').onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value='';try{cToast('Читаю файл…');const t=await readMaterial(f);x.value=(x.value?x.value+'\n\n':'')+t;cToast('Текст добавлен — нажми «Сохранить»')}catch(err){cToast(err.message||'Не получилось прочитать')}}};
if(VIEW==='passport')renderPassport();if(VIEW==='notes')renderNotes();
})();
