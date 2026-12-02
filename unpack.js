/* KU Пульт — модули «Распаковка» и «Биография» по клиенту (методология — раздел «Методология», пункты 2 и 3).
   Источники — записи из «Встреч» (аудио расшифровывается само) и текст, который вставляешь сюда.
   Распаковка: анкета из 4 блоков → Claude заполняет из записей с цитатами → правишь → «Собрать ядро» → «Перенести в паспорт».
   Биография: интервью «История жизни» Дэна Макадамса (главы, ключевые сцены, испытания, ценности, тема жизни) → банк историй → в «Сценарии».
   Хранится в modules/{клиент}_unpack и modules/{клиент}_bio */
(function(){
const Q=[['А. Бизнес и цели',[['business','Чем занимается, сколько лет, реальные результаты и кейсы с цифрами'],['products','Продукты и цены лесенкой: бесплатное → недорогое → основное → VIP'],['mainProduct','Какой продукт главный для контента и куда ведём зрителя'],['goals','Цели: деньги, медийность, сроки']]],
 ['Б. Клиенты',[['segments','Кто покупает: 2–4 сегмента'],['jobs','В какой ситуации человек «нанимает» продукт и какой результат хочет'],['words','Слова, вопросы и возражения клиентов — дословно'],['why','Почему выбирают его и почему не покупают']]],
 ['В. Человек как спикер',[['path','Путь коротко: как пришёл к делу'],['values','Ценности, чем гордится, что бесит'],['manner','Манера речи, о чём готов говорить часами, табу'],['stories','Личные истории, провалы, сильные эпизоды']]],
 ['Г. Ресурсы и площадки',[['links','Площадки, что уже пробовали, что сработало'],['resources','Время на съёмки, команда, бюджет'],['refs','3–5 конкурентов и 1–3 блогера-ориентира']]]];
let TAB='unpack',U=null,B=null,WU=null,WB=null,WCL=null,T=null;
function setup(){if(document.getElementById('v-unpack'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-unpack';sec.hidden=true;sec.innerHTML='<div id="upwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&nav.querySelector('[data-v="passport"]');const b=document.createElement('button');b.type='button';b.dataset.v='unpack';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span>Распаковка и биография</span>';
  after?after.insertAdjacentElement('afterend',b):nav&&nav.append(b);b.onclick=()=>goView('unpack');if(typeof TT2!=='undefined')TT2.unpack='Распаковка и биография'}
function watch(){if(WCL===CUR)return;WCL=CUR;if(WU)WU();if(WB)WB();U=null;B=null;
  WU=FB.watchDoc('modules/'+CUR+'_unpack',d=>{U=d||{client:CUR,kind:'unpack',answers:{},sources:[]};if(VIEW==='unpack'&&!busyEdit())render()});
  WB=FB.watchDoc('modules/'+CUR+'_bio',d=>{B=d||{client:CUR,kind:'bio',sources:[]};if(VIEW==='unpack'&&!busyEdit())render()})}
const busyEdit=()=>document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#upwrap')&&/TEXTAREA|INPUT/.test(document.activeElement.tagName);
async function ensure(kind){const p='modules/'+CUR+'_'+kind,cur=kind==='unpack'?U:B;if(!cur||!cur._made){try{const ex=await FB.get(p);if(!ex)await FB.set(p,{client:CUR,kind,answers:{},sources:[],createdAt:new Date().toISOString()})}catch(_){}}if(cur)cur._made=1}
async function job(type,st){if(!isOwner()){cToast('Запускать может только Роберт');return}await ensure(type.startsWith('bio')?'bio':'unpack');const jid=type+'_'+Date.now().toString(36);
  await FB.set('jobs/'+jid,{type,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});if(st)st.textContent='в очереди';
  const t=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);if(!j||!st)return;st.textContent=j.status==='done'?j.result:j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
    if(j.status==='done'||j.status==='error'){clearInterval(t);cToast(st.textContent)}},2000)}
function sourcesHTML(doc,kind){const notes=(NOTES||[]).filter(n=>n.client===CUR).sort((a,b)=>(b.date||'').localeCompare(a.date||''));const on=new Set(doc.sources||[]);
  return `<details class="upsrc"${on.size?'':' open'}><summary>Источники: ${on.size} ${on.size===1?'запись':'записей'}</summary><p class="m">Отметь встречи и записи, из которых брать. Новую аудиозапись загрузи во «Встречи и заметки» — она расшифруется сама и появится здесь</p>
   <div class="upnotes">${notes.map(n=>`<label class="upn"><input type="checkbox" data-src="${esc(n.id)}" data-kind="${kind}"${on.has(n.id)?' checked':''}> <span>${esc(n.title||'Запись')}<small>${esc([n.date,n.kind,(n.text||'').length?Math.round((n.text||'').length/1000)+' тыс. знаков':'без расшифровки'].filter(Boolean).join(' · '))}</small></span></label>`).join('')||'<p class="m">У клиента пока нет записей во «Встречах»</p>'}</div>
   <label>Или вставь текст сюда<textarea data-extra="${kind}" rows="4" placeholder="Расшифровка, заметки, текст с сайта…">${esc(doc.extra||'')}</textarea></label></details>`}
function unpackHTML(){const u=U||{answers:{}},a=u.answers||{},c=u.core;
  const filled=Q.reduce((s,[,qs])=>s+qs.filter(([k])=>a[k]&&(a[k].text||'').trim()).length,0),total=Q.reduce((s,[,qs])=>s+qs.length,0);
  return `<div class="panel glass"><div class="ph"><h2>Распаковка</h2><span class="cn">${filled} из ${total}</span></div>
   <p class="m">Анкета — бриф из «Контент-стратегии для эксперта» (клуб Велижанина) с методами Кристенсена (работа, которую нанимают), Остервальдера (ценностное предложение), Марк и Пирсон (архетипы), Калера (психотипы PCM). Подробно — «Методология» → «Распаковка»</p>
   ${sourcesHTML(u,'unpack')}
   <div class="crbtns"><button class="btn" type="button" data-job="unpackFill">Заполнить из записей</button><span class="m" data-st="unpackFill"></span></div></div>
   ${Q.map(([bt,qs])=>`<div class="panel glass"><h3>${bt}</h3>${qs.map(([k,q])=>{const x=a[k]||{};return `<label class="upq"><b>${esc(q)}</b><textarea data-ans="${k}" rows="3">${esc(x.text||'')}</textarea>${x.quote?`<small class="upquote">Цитата: «${esc(x.quote)}»</small>`:''}</label>`}).join('')}</div>`).join('')}
   <div class="panel glass"><div class="ph"><h2>Маркетинговое ядро</h2></div>
    <div class="crbtns"><button class="btn" type="button" data-job="unpackCore">Собрать ядро</button>${c?'<button class="btn ghost" type="button" data-topass>Перенести в паспорт</button>':''}<span class="m" data-st="unpackCore"></span></div>
    ${c?coreHTML(c):'<p class="m">Ядро соберётся из ответов анкеты. Чем полнее ответы — тем меньше в нём гипотез</p>'}</div>`}
function coreHTML(c){const L=a=>(a||[]).map(x=>`<li>${esc(typeof x==='string'?x:JSON.stringify(x))}</li>`).join('');
  return `<div class="upcore">
   <h4>Позиционирование</h4><p class="uppos">${esc(c.positioning||'')}</p>
   <h4>Сегменты аудитории</h4>${(c.segments||[]).map(s=>`<div class="upseg"><b>${esc(s.name||'')}</b><p><span class="m">Ситуация:</span> ${esc(s.situation||'')}<br><span class="m">Мотив:</span> ${esc(s.motive||'')}<br><span class="m">Результат:</span> ${esc(s.result||'')}${s.words?`<br><span class="m">Их слова:</span> ${esc(s.words)}`:''}${s.hunt?`<br><span class="m">Ступень Ханта:</span> ${esc(String(s.hunt))}`:''}</p></div>`).join('')}
   ${(c.value||[]).length?`<h4>Ценностное предложение</h4>${c.value.map(v=>`<p><b>${esc(v.product||'')}</b> — боли: ${esc(v.pains||'')}; что даёт: ${esc(v.gains||'')}</p>`).join('')}`:''}
   ${c.archetype?`<h4>Архетип (гипотеза)</h4><p><b>${esc(c.archetype.name||'')}</b> — ${esc(c.archetype.why||'')}</p>${(c.archetype.quotes||[]).map(q=>`<small class="upquote">«${esc(q)}»</small>`).join('')}`:''}
   ${c.pcm?`<h4>Психотип PCM (гипотеза)</h4><p><b>${esc(c.pcm.type||'')}</b> — ${esc(c.pcm.why||'')}</p>`:''}
   ${(c.ladder||[]).length?`<h4>Лестница продуктов</h4><ul>${c.ladder.map(l=>`<li>${esc(l.level||'')}: ${esc(l.product||'')}${l.price?' — '+esc(l.price):''}</li>`).join('')}</ul>`:''}
   ${(c.monetization||[]).length?`<h4>Монетизация</h4><ul>${L(c.monetization)}</ul>`:''}${(c.goals||[]).length?`<h4>Цели</h4><ul>${L(c.goals)}</ul>`:''}
   ${(c.gaps||[]).length?`<h4>Дыры: что спросить на встрече</h4><ul>${L(c.gaps)}</ul><button class="btn ghost" type="button" data-gaps>Вопросы — в повестку встречи</button>`:''}</div>`}
function bioHTML(){const b=B||{},r=b.result;
  return `<div class="panel glass"><div class="ph"><h2>Биография</h2></div>
   <p class="m">Метод — интервью «История жизни» Дэна Макадамса (Северо-Западный университет): главы жизни, ключевые сцены, испытания, ценности, тема жизни. Из этого собирается банк историй для роликов. Подробно — «Методология» → «Биография»</p>
   ${sourcesHTML(b,'bio')}
   <div class="crbtns"><button class="btn" type="button" data-job="bioBuild">Собрать биографию</button><span class="m" data-st="bioBuild"></span></div></div>
   ${r?`<div class="panel glass upcore">
     ${(r.chapters||[]).length?`<h3>Главы жизни</h3>${r.chapters.map((c,i)=>`<p><b>${i+1}. ${esc(c.title||'')}</b> — ${esc(c.summary||'')}</p>${c.quote?`<small class="upquote">«${esc(c.quote)}»</small>`:''}`).join('')}`:''}
     ${(r.scenes||[]).length?`<h3>Ключевые сцены</h3>${r.scenes.map(s=>`<p><span class="pill v-mid">${esc(s.kind||'')}</span> <b>${esc(s.title||'')}</b> — ${esc(s.story||'')}</p>${s.quote?`<small class="upquote">«${esc(s.quote)}»</small>`:''}`).join('')}`:''}
     ${(r.challenges||[]).length?`<h3>Испытания и провалы</h3><ul>${r.challenges.map(x=>`<li>${esc(typeof x==='string'?x:(x.title||'')+' — '+(x.story||''))}</li>`).join('')}</ul>`:''}
     ${(r.values||[]).length?`<h3>Ценности</h3><ul>${r.values.map(x=>`<li>${esc(typeof x==='string'?x:JSON.stringify(x))}</li>`).join('')}</ul>`:''}
     ${r.future?`<h3>Сценарий будущего</h3><p>${esc([r.future.next,r.future.dreams,r.future.project].filter(Boolean).join(' · '))}</p>`:''}
     ${r.theme?`<h3>Тема жизни</h3><p class="uppos">${esc(r.theme)}</p>`:''}
     ${(r.gaps||[]).length?`<h3>Что дорасспросить</h3><ul>${r.gaps.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</div>
    <div class="panel glass"><div class="ph"><h2>Банк историй</h2><span class="cn">${(r.stories||[]).length}</span></div>
     ${(r.stories||[]).map((s,i)=>`<div class="upstory"><label><input type="checkbox" data-story="${i}"> <b>${esc(s.title||'')}</b></label><p>${esc(s.story||'')}</p><p class="m">Конфликт: ${esc(s.conflict||'—')} · Вывод: ${esc(s.lesson||'—')}</p><p class="m">Заход: «${esc(s.hook||'')}» · ${esc([s.rubric,s.format].filter(Boolean).join(' · '))}</p>${s.quote?`<small class="upquote">«${esc(s.quote)}»</small>`:''}</div>`).join('')||'<p class="m">Историй пока нет</p>'}
     ${(r.stories||[]).length?'<div class="crbtns"><button class="btn" type="button" data-tosc>Отмеченные — в «Сценарии»</button></div>':''}</div>`:''}`}
function render(){const el=document.getElementById('upwrap');if(!el)return;if(!U||!B){el.innerHTML='<p class="m">Загружаю…</p>';return}
  el.innerHTML=`<div class="seg2 uptabs"><button type="button" data-tab="unpack" class="${TAB==='unpack'?'on':''}">Распаковка</button><button type="button" data-tab="bio" class="${TAB==='bio'?'on':''}">Биография</button></div>`+(TAB==='unpack'?unpackHTML():bioHTML());
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{TAB=b.dataset.tab;render()});
  el.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>job(b.dataset.job,el.querySelector(`[data-st="${b.dataset.job}"]`)));
  el.querySelectorAll('[data-src]').forEach(i=>i.onchange=async()=>{const k=i.dataset.kind,doc=k==='unpack'?U:B;const s=new Set(doc.sources||[]);i.checked?s.add(i.dataset.src):s.delete(i.dataset.src);doc.sources=[...s];await ensure(k);await FB.update('modules/'+CUR+'_'+k,{sources:doc.sources});cToast(i.checked?'Запись добавлена в источники':'Запись убрана из источников')});
  el.querySelectorAll('[data-extra]').forEach(t=>t.oninput=()=>{const k=t.dataset.extra;clearTimeout(T);T=setTimeout(async()=>{await ensure(k);await FB.update('modules/'+CUR+'_'+k,{extra:t.value})},800)});
  el.querySelectorAll('[data-ans]').forEach(t=>t.oninput=()=>{const k=t.dataset.ans;U.answers=U.answers||{};U.answers[k]={...(U.answers[k]||{}),text:t.value,by:'Роберт'};clearTimeout(T);T=setTimeout(async()=>{await ensure('unpack');await FB.update('modules/'+CUR+'_unpack',{['answers.'+k]:U.answers[k]})},800)});
  const tp=el.querySelector('[data-topass]');if(tp)tp.onclick=async()=>{if(!tp.dataset.sure){tp.dataset.sure=1;tp.textContent='Заменить поля паспорта? Нажми ещё раз';return}
    const c=U.core||{},upd={};if(c.positioning)upd['passport.positioning']=c.positioning;
    if((c.segments||[]).length)upd['passport.audience']=c.segments.map(s=>`${s.name}: ${s.situation} → ${s.result}`).join('\n');
    if((c.ladder||[]).length)upd['passport.products']=c.ladder.map(l=>`${l.level}: ${l.product}${l.price?' — '+l.price:''}`).join('\n');
    if((c.goals||[]).length)upd['passport.goal']=c.goals.join('\n');
    await FB.update('clients/'+CUR,upd);cToast('Паспорт обновлён: позиционирование, аудитория, продукты, цели');tp.textContent='Перенесено в паспорт'};
  const gp=el.querySelector('[data-gaps]');if(gp)gp.onclick=async()=>{gp.disabled=true;for(const q of (U.core||{}).gaps||[])await FB.add('tasks',{client:CUR,title:q,who:'Роберт',due:'',done:false,checklist:[],labels:['discuss'],discussSect:'strategy',notes:'Из распаковки',createdAt:new Date().toISOString()});cToast('Вопросы добавлены в повестку встречи');gp.textContent='Добавлено'};
  const ts=el.querySelector('[data-tosc]');if(ts)ts.onclick=async()=>{const st=(B.result||{}).stories||[];const sel=[...el.querySelectorAll('[data-story]:checked')].map(i=>st[+i.dataset.story]);if(!sel.length){cToast('Отметь истории галочкой');return}
    ts.disabled=true;for(const s of sel)await FB.add('scripts',{client:CUR,title:s.title,status:'idea',format:s.format||'',hook:s.hook||'',text:`${s.story||''}\n\nКонфликт: ${s.conflict||''}\nВывод: ${s.lesson||''}${s.quote?'\nЦитата: «'+s.quote+'»':''}`,source:'bio',createdAt:new Date().toISOString()});
    cToast(`В «Сценарии» добавлено: ${sel.length}`);ts.disabled=false}}
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='unpack'){watch();render()}};
const sp=window.setProject;if(sp)window.setProject=function(id){sp(id);if(VIEW==='unpack'){watch();render()}};
})();
