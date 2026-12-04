/* KU Пульт — сценарии как доска Trello: перетаскивание между статусами, рубрика и формат на карточке,
   источник идеи, связь с роликом из Склада, сценарий YouTube из распаковки или встречи */
(function(){
const ST=[['idea','Идея'],['ready','Готов к съёмке'],['shot','Снят'],['edited','Смонтирован'],['posted','Выложен']];
const YT_RULES='/Users/roberthannanov/Documents/КЛОД/02_YOUTUBE/01_Сценарий_и_SEO_ролика.md, /Users/roberthannanov/Documents/КЛОД/02_YOUTUBE/02_ВИСП_переупаковка_темы.md';
const reelOf=s=>s.reel&&typeof LIVE!=='undefined'&&LIVE?LIVE.find(r=>r.key===s.reel):null;
const shortSrc=s=>s.sourceTitle?(s.sourceNote?'из встречи':s.sourceLink?'из документа':'источник указан'):s.source?'источник указан':'';

// карточка на доске
window.scriptCard=function(s){const r=reelOf(s);
  return `<div class="nrow sccard" data-s="${esc(s.id)}" draggable="true">${r&&r.thumb?`<img class="sccov" src="${esc(r.thumb)}" alt="">`:''}
   <b>${esc(s.title||'Без названия')}</b>
   <div class="sctags">${s.rubric?`<span class="sctag rub">${esc(s.rubric)}</span>`:'<span class="sctag none">без рубрики</span>'}${s.format?`<span class="sctag">${esc(s.format)}</span>`:''}</div>
   ${r?`<small class="screel">${esc(r.id)} · ${r.status==='posted'?'выложен':'в Складе'}</small>`:''}${shortSrc(s)?`<small class="scsrc">${esc(shortSrc(s))}</small>`:''}</div>`};

// перетаскивание между колонками — как в Trello: карточка поднимается и слегка наклоняется, на месте вставки — мягкое место-заглушка,
// остальные карточки плавно расступаются (SortableJS, та же библиотека, что в «Задачах»)
function loadSortable(){return window.Sortable?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js';sc.onload=ok;sc.onerror=no;document.head.append(sc)})}
async function bindDrag(){const wrap=document.querySelector('#scwrap .sck');if(!wrap)return;try{await loadSortable()}catch(_){return}
  [...wrap.querySelectorAll('.col')].forEach((c,i)=>{c.dataset.st=ST[i][0];if(c._s)return;
    c._s=Sortable.create(c,{group:'scripts',draggable:'.sccard',animation:220,easing:'cubic-bezier(.2,.8,.2,1)',forceFallback:true,fallbackOnBody:true,fallbackTolerance:4,touchStartThreshold:4,delay:150,delayOnTouchOnly:true,
      ghostClass:'scghost',chosenClass:'scchosen',dragClass:'scdragging',fallbackClass:'scdragging',
      onEnd:async e=>{const to=e.to.dataset.st,id=e.item.dataset.s;const s=SCRIPTS.find(x=>x.id===id);if(!s||e.from===e.to||s.status===to)return;
        await FB.update('scripts/'+id,{status:to,movedAt:new Date().toISOString()});cToast('«'+(s.title||'').slice(0,40)+'» → '+ST.find(x=>x[0]===to)[1])}})})}
const rs0=window.renderScripts;window.renderScripts=function(){rs0();bindDrag();
  const p=document.querySelector('#scwrap .panel');if(p&&!p.querySelector('.schint'))p.insertAdjacentHTML('beforeend','<p class="m schint">Карточки можно перетаскивать между колонками. Когда монтажёр сдаёт ролик по сценарию, конвейер сам переносит карточку в «Смонтирован» и привязывает ролик</p>')};

// открытая карточка: источник внизу, ролик, скачать
const os0=window.openScript;window.openScript=function(id){os0(id);const s=SCRIPTS.find(x=>x.id===id),d=document.getElementById('drawer');if(!s||!d)return;const r=reelOf(s);
  const ctl=d.querySelector('.ctl');if(!ctl)return;
  if(r)ctl.insertAdjacentHTML('afterbegin',`<div class="treelcard" data-openreel="${esc(r.key)}">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}<div><b>${esc(r.id)} · ${esc(r.name||'')}</b><small>${r.status==='posted'?'выложен':r.date?'в плане на '+esc(ruDate(r.date)):'в Складе'}</small></div></div>`);
  const ro=ctl.querySelector('[data-openreel]');if(ro)ro.onclick=()=>openLive(ro.dataset.openreel);
  const btns=[...ctl.querySelectorAll('button')].find(b=>b.id==='s_save');if(btns)btns.insertAdjacentHTML('afterend','<button class="btn ghost" type="button" id="s_dl">Скачать .md</button>');
  document.getElementById('s_dl').onclick=()=>{const t=`# ${s.title||''}\n\n${s.rubric?'Рубрика: '+s.rubric+'\n':''}${s.format?'Формат: '+s.format+'\n':''}${s.hook?'\nХук: '+s.hook+'\n':''}\n${s.text||''}\n\n---\nИсточник: ${s.sourceTitle||s.source||'—'}\n`;
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/markdown'}));a.download=(s.title||'сценарий').replace(/[\\/:*?"<>|]/g,'').slice(0,80)+'.md';a.click()};
  ctl.insertAdjacentHTML('beforeend',`<p class="scfoot">Источник: ${s.sourceTitle?(s.sourceNote?`<a href="#" data-srcnote="${esc(s.sourceNote)}">${esc(s.sourceTitle)}</a>`:s.sourceLink?`<a href="${esc(s.sourceLink)}" target="_blank" rel="noopener">${esc(s.sourceTitle)}</a>`:esc(s.sourceTitle)):esc(s.source||'добавлен вручную')}${s.createdAt?' · создан '+esc(ruDate(s.createdAt.slice(0,10))):''}</p>`);
  const sn=ctl.querySelector('[data-srcnote]');if(sn)sn.onclick=e=>{e.preventDefault();goView('notes');openNote(sn.dataset.srcnote)}};

// сценарий YouTube из встречи или распаковки
const on0=window.openNote;window.openNote=function(id){on0(id);const n=NOTES.find(x=>x.id===id),d=document.getElementById('drawer');if(!n||!d||!isOwner()||!(n.text||'').trim())return;
  const box=document.createElement('div');box.className='sec';box.innerHTML=`<h4>Сделать из записи</h4><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" id="n_yt">Сценарий YouTube</button></div><p class="m" style="margin-top:6px">Мозг возьмёт тему из записи, проведёт её через правила сценария и ВИСП из библиотеки (название, хук, структура, текст) и положит готовый сценарий в «Готов к съёмке» со ссылкой на эту запись</p>`;
  const head=d.querySelector('.dhead');if(head)head.insertAdjacentElement('afterend',box);else d.prepend(box);
  document.getElementById('n_yt').onclick=async()=>{const prompt=`Прочитай мои правила YouTube: ${YT_RULES}. По ним сделай из записи ниже полный сценарий YouTube-выпуска для клиента: тема и угол по ВИСП, 3 варианта названия и лучший, хук первых 30 секунд, структура по блокам с таймингом, полный текст или подробные тезисы ведущего и вопросы герою, что показать в кадре, описание и теги. Опирайся только на то, что есть в записи и в паспорте клиента, ничего не выдумывай.
Ответ дай одним JSON: {"title":"лучшее название","hook":"хук первых секунд","rubric":"рубрика из паспорта","text":"весь сценарий в markdown"}
ЗАПИСЬ:`;
    let jid=null;jid=await askBrain({type:'ytscript',src:'notes/'+id,prompt},async txt=>{if(jid&&FB.claim&&!(await FB.claim('jobs/'+jid,'applied')))return;const m=String(txt).match(/\{[\s\S]*\}/);let j=null;try{j=JSON.parse(m[0])}catch(_){}
      const nt=`${n.kind||'Запись'} «${n.title||''}» от ${n.date||''}`;
      await FB.add('scripts',{client:n.client||CUR,title:j?j.title:'Сценарий YouTube из записи',hook:j?j.hook:'',rubric:j?j.rubric:'',text:j?j.text:String(txt),format:'YouTube выпуск',status:'ready',source:id,sourceTitle:nt,sourceNote:id,createdAt:new Date().toISOString()});
      cToast('Сценарий YouTube готов — он в «Сценариях», колонка «Готов к съёмке»')});
    if(jid)cToast('Мозг пишет сценарий YouTube — займёт несколько минут')}};

if(VIEW==='scripts')renderScripts();
})();

/* Проверка текста от лица клиента — правила Роберта из работы с Костей и Юрой (документы «ChatGPT → Claude · Клиенты: …»):
   «не улучшай — ограняй», пять проверок текста, запрет копирайтерских клише, ничего нового за спикера. Итог хранится в сценарии: voiceCheck */
(function(){const VOICEP=`Проверь сценарий от лица клиента по правилам Роберта. Паспорт клиента выше — там голос, тон и табу.
Правила:
1. Не улучшай спикера — ограняй. Его формулировки, ритм, бытовая подача и характерные ошибки речи остаются.
2. Ничего нового за спикера: ни фактов, ни эмоций, ни выводов, ни причинно-следственных связок, которых он не говорил. Если такое есть — отметь.
3. Запрещены копирайтерские клише, риторические тройки («Без криков. Без паники. Без…»), слоганы, бизнес-афоризмы, мотивационный тон, инфобизнес-хуки («3 секрета…»), обещания результата.
4. Пять проверок: сочетаемость слов; смысл не повторяется дважды (удали слово — смысл не изменился, значит лишнее); понятно, к чему относится каждое слово; одно предложение — одно логическое дыхание; читается вслух так, как написано.
5. Табу и запрещённые слова из паспорта клиента.
Ответь по-русски, без эмодзи, коротко:
ИТОГ: звучит как спикер / есть проблемы (одна фраза).
ПРОБЛЕМЫ: список «цитата из текста → что не так → как исправить его же словами». Не больше 10 пунктов, самые важные первыми.
Если проблем нет — так и напиши. Сценарий не переписывай целиком.
СЦЕНАРИЙ:`;
const os1=window.openScript;window.openScript=function(id){os1(id);const s=SCRIPTS.find(x=>x.id===id),d=document.getElementById('drawer');if(!s||!d||!isOwner()||!(s.text||'').trim())return;
  const box=document.createElement('div');box.className='sec';
  const show=()=>`<h4>Звучит ли как спикер</h4><p class="m">Claude проверит текст по правилам Роберта: ничего не придумано за спикера, нет клише и риторических троек, пять проверок текста, табу из паспорта</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button class="btn ghost" type="button" id="s_voice">${s.voiceCheck?'Проверить ещё раз':'Проверить текст'}</button><span class="m" id="s_vst"></span></div>${s.voiceCheck?`<div class="captext" style="margin-top:10px;white-space:pre-wrap">${esc(s.voiceCheck.text||'')}</div><p class="m">Проверено ${esc((s.voiceCheck.at||'').slice(0,10))}</p>`:''}`;
  const draw=()=>{box.innerHTML=show();box.querySelector('#s_voice').onclick=run};d.append(box);
  const run=async()=>{const st=box.querySelector('#s_vst');st.textContent='Claude читает…';
    const jid=await askBrain({type:'voicecheck',client:s.client||CUR,input:s.text,prompt:VOICEP},async txt=>{const vc={text:String(txt).trim().slice(0,6000),at:new Date().toISOString()};s.voiceCheck=vc;try{await FB.update('scripts/'+s.id,{voiceCheck:vc})}catch(_){}draw();cToast('Проверка текста готова')});
    if(!jid)st.textContent=''};draw()};})();
