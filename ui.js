/* KU Пульт — оболочка: иконки разделов, клиенты списком как в Telegram, нижняя панель на телефоне */
(function(){
const I={method:'<path d="M5 4h10l4 4v12H5z"/><path d="M8 11h8M8 15h8M8 7h4"/>',unpack:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',refs:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',reflib:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/>',carousels:'<rect x="7" y="4" width="10" height="16" rx="2"/><path d="M4 7v10M20 7v10"/>',today:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',reports:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
 overview:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/>',
 tasks:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
 notes:'<path d="M5 5h14v10H9l-4 4z"/><path d="M9 9h6M9 12h4"/>',
 scripts:'<rect x="4" y="6" width="16" height="13" rx="2"/><path d="m4 10 16 0M8 6l2 4M13 6l2 4"/>',
 cockpit:'<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
 formats:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 queue:'<path d="M12 4v11"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M5 15v4h14v-4"/>',
 gloss:'<path d="M5 5.5A1.5 1.5 0 0 1 6.5 4H19v15H6.5A1.5 1.5 0 0 0 5 20.5z"/><path d="M5 20.5V5.5"/>',
 settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
 passport:'<path d="M7 3.5h8l3.5 3.5v13.5H7z"/><path d="M15 3.5V7h3.5"/><path d="M10 11.5h5M10 15h5"/>',
 library:'<path d="M4 19V5M9 19V5"/><path d="m13.5 5.5 4-1 3 14-4 1z"/>',pipe:'<path d="M3 7h11l3 3v7H3z"/><path d="M17 12h4M19 10l2 2-2 2"/><circle cx="7" cy="19" r="1.5"/><circle cx="14" cy="19" r="1.5"/>',
 calendar:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
 more:'<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>'
};
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+(I[k]||'')+'</svg>';
const NAMES={today:'Сегодня',reports:'Отчёты',carousels:'Карусели',refs:'Конкуренты и референсы',reflib:'Библиотека референсов',method:'Методология',unpack:'Распаковка и биография',calendar:'Календарь',search:'Поиск по пульту',overview:'Обзор',passport:'Паспорт проекта',library:'Библиотека мозга',tasks:'Задачи',notes:'Встречи и заметки',scripts:'Сценарии',cockpit:'Статистика',formats:'Форматы',queue:'Склад и выкладка',pipe:'Конвейер роликов',gloss:'Словарь',settings:'Настройки'};
const SHORT={today:'Сегодня',overview:'Обзор',tasks:'Задачи',notes:'Заметки',scripts:'Сценарии',queue:'Выкладка',more:'Ещё'};
const hasStats=()=>typeof PROJ!=='undefined'&&!!PROJ[CUR];

// иконки в боковом меню
document.querySelectorAll('#nav [data-v]').forEach(b=>{b.innerHTML=svg(b.dataset.v)+'<span>'+esc(NAMES[b.dataset.v]||b.textContent)+'</span>'});

// клиенты — как чаты: аватар, имя, ближайшая задача, счётчик
const avHTML=c=>c.avatar?`<img src="${esc(c.avatar)}" alt="">`:esc(c.initials||(c.name||'').slice(0,2));window.avHTML=avHTML;
function nextTask(id){const t=TASKS.filter(x=>x.client===id&&!x.done).sort((a,b)=>(a.due||'9')<(b.due||'9')?-1:1)[0];return t?t.title:''}
function clientRows(){const ids=Object.keys(CL).sort((a,b)=>(CL[a].order||99)-(CL[b].order||99));
  return ids.map(id=>{const c=CL[id],open=TASKS.filter(t=>t.client===id&&!t.done).length,sub=(id===CUR&&nextTask(id))||c.handle||''; /* задачи видны только у открытого клиента, у остальных — ник */
    return `<button class="proj${id===CUR?' on':''}" type="button" data-p="${esc(id)}"><span class="av">${avHTML(c)}</span><span class="pn"><b>${esc(c.name)}</b><small>${esc(sub)}</small></span>${open?`<span class="bd">${open}</span>`:''}</button>`}).join('')}
window.renderSidebar=function(){const el=document.querySelector('.projects');
  el.innerHTML=clientRows()+(isOwner()?'<button class="proj" type="button" id="addClient"><span class="av">+</span><span class="pn"><b>Новый клиент</b></span></button>':'');
  const a=document.getElementById('addClient');if(a)a.onclick=()=>editClient(null);syncUI()};
// список клиентов сворачивается, выбранный клиент виден всегда
(function(){const side=document.querySelector('.side'),lbl=side&&side.querySelector('.projects')?.previousElementSibling;if(!lbl)return;
  let col=false;try{col=localStorage.getItem('kp-clc')==='1'}catch(_){}side.classList.toggle('clc',col);
  lbl.classList.add('lbltog');lbl.innerHTML='Клиенты<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';lbl.setAttribute('role','button');lbl.tabIndex=0;
  lbl.onclick=()=>{col=!side.classList.contains('clc');side.classList.toggle('clc',col);try{localStorage.setItem('kp-clc',col?'1':'0')}catch(_){}}})();

// телефон: верхняя строка, нижняя панель, шторка
const main=document.querySelector('main');
main.insertAdjacentHTML('afterbegin','<header class="mtop"><button class="mcl" type="button" id="mcl"><span class="av" id="mav"></span><span class="mn"><b id="mname"></b><small id="msub">Сменить клиента</small></span><svg class="chev" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></svg></button></header>');
document.body.insertAdjacentHTML('beforeend','<nav class="tabbar" id="tabbar"></nav><div class="shade" id="shade"></div><div class="sheet" id="sheet" role="dialog" aria-modal="true"></div>');
const sheet=document.getElementById('sheet'),shade=document.getElementById('shade');
function openSheet(html){sheet.innerHTML='<div class="grab"></div>'+html;sheet.classList.add('on');shade.classList.add('on')}
function closeSheet(){sheet.classList.remove('on');shade.classList.remove('on')}
shade.onclick=closeSheet;
document.getElementById('mcl').onclick=()=>openSheet('<h3>Клиенты</h3>'+clientRows()+(isOwner()?'<button class="sv" type="button" data-new="1">'+svg('more')+'Новый клиент</button>':''));
function tabs(){return [document.getElementById('v-today')?'today':'overview','tasks','notes',hasStats()?'queue':'scripts','more']}
function renderTabs(){document.getElementById('tabbar').innerHTML=tabs().map(v=>`<button type="button" data-tv="${v}" class="${v===VIEW||(v==='more'&&!tabs().includes(VIEW))?'on':''}">${svg(v)}<span>${SHORT[v]}</span></button>`).join('')}
document.getElementById('tabbar').onclick=e=>{const b=e.target.closest('[data-tv]');if(!b)return;const v=b.dataset.tv;
  if(v==='more'){openSheet('<h3>Поиск</h3><button class="sv" type="button" data-sv="search">'+svg('search')+'Поиск по пульту</button>'+navSheet());return}
  goView(v);scrollTo(0,0)};

/* мобильное меню «Ещё» собирается из бокового меню компьютерной версии — те же разделы, группы, иконки и подписи */
function navSheet(){const nav=document.getElementById('nav');if(!nav)return '';let h='';
  nav.querySelectorAll(':scope > .navgrp, :scope > [data-v]').forEach(el=>{
    if(el.classList.contains('navgrp')){if(!el.classList.contains('sep')&&el.textContent.trim())h+=`<h3>${esc(el.textContent.trim())}</h3>`;else h+='<hr class="shr">';return}
    if(el.hidden||getComputedStyle(el).display==='none')return;const v=el.dataset.v;
    const ic=el.querySelector('svg')?el.querySelector('svg').outerHTML:svg(v);const lab=(el.querySelector('span:not(.nbd)')||el).textContent.trim()||NAMES[v]||v;
    const bd=el.querySelector('.nbd');h+=`<button class="sv${v===VIEW?' on':''}" type="button" data-sv="${esc(v)}">${ic}<span class="svl">${esc(lab)}</span>${bd?`<span class="nbd${bd.classList.contains('bad')?' bad':''}">${esc(bd.textContent)}</span>`:''}</button>`});
  return h}
/* закрытие шторки: тап по затемнению, Esc, свайп вниз */
shade.onclick=closeSheet;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on'))closeSheet()});
(function(){let y0=null,dy=0;
  sheet.addEventListener('touchstart',e=>{if(sheet.scrollTop>0&&!e.target.closest('.grab'))return;y0=e.touches[0].clientY;dy=0;sheet.style.transition='none'},{passive:true});
  sheet.addEventListener('touchmove',e=>{if(y0==null)return;dy=e.touches[0].clientY-y0;if(dy>0){sheet.style.transform=`translateY(${dy}px)`;if(e.cancelable)e.preventDefault()}else if(sheet.scrollTop>0){y0=null}},{passive:false});
  sheet.addEventListener('touchend',()=>{if(y0==null)return;sheet.style.transition='';sheet.style.transform='';if(dy>90)closeSheet();y0=null;dy=0})})();
sheet.onclick=e=>{const p=e.target.closest('[data-p]'),s=e.target.closest('[data-sv]'),n=e.target.closest('[data-new]');
  if(p){setProject(p.dataset.p);closeSheet();scrollTo(0,0)}else if(s){closeSheet();if(s.dataset.sv==='search'){window.openSearch&&openSearch();return}goView(s.dataset.sv);scrollTo(0,0)}else if(n){closeSheet();editClient(null)}};
function syncUI(){const c=CL[CUR]||{};document.getElementById('mav').innerHTML=avHTML(c);
  document.getElementById('mname').textContent=c.name||'';renderTabs()}
window.syncUI=syncUI;
const g0=window.goView;window.goView=function(v){g0(v);syncUI()};
const s0=window.setProject;window.setProject=function(id){s0(id);syncUI()};

// тема: тёмная или светлая, запоминается на устройстве
const SUN='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',MOON='<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>';
function setTheme(t){document.documentElement.dataset.theme=t;try{localStorage.setItem('kp-theme',t)}catch(_){}
  document.querySelectorAll('.thm button').forEach(b=>b.classList.toggle('on',b.dataset.th===t));
  ['thb','thfix'].forEach(i=>{const tb=document.getElementById(i);if(tb)tb.innerHTML=t==='dark'?SUN:MOON});
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#0C0C0E':'#F4F4F5'}
document.body.insertAdjacentHTML('beforeend','<button class="thfix" id="thfix" type="button" aria-label="Сменить тему"></button>');
document.getElementById('thfix').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
document.getElementById('mcl').insertAdjacentHTML('afterend','<button class="thb" id="thb" type="button" aria-label="Сменить тему"></button>');
document.getElementById('thb').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
setTheme(document.documentElement.dataset.theme||'dark');
renderSidebar();
const ec0=window.editClient;window.editClient=function(id){ec0(id);if(!id)return;const ctl=document.querySelector('#drawer .ctl');if(!ctl)return;const c=CL[id]||{};
  ctl.insertAdjacentHTML('afterbegin',`<div class="avedit"><span class="av big">${avHTML(c)}</span><div><label class="btn ghost">Загрузить фото<input id="c_av" type="file" accept="image/*" hidden></label>${c.avatar?'<button class="btn ghost" type="button" id="c_avdel">Убрать</button>':''}<small>Квадратное фото, лицо по центру</small></div></div>`);
  document.getElementById('c_av').onchange=async e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.src=URL.createObjectURL(f);await img.decode();
    const k=Math.max(img.width,img.height)?160/Math.min(img.width,img.height):1,cv=document.createElement('canvas');cv.width=cv.height=160;const x=cv.getContext('2d');const w=img.width*k,h=img.height*k;x.drawImage(img,(160-w)/2,(160-h)/2,w,h);
    await FB.update('clients/'+(c._doc||id),{avatar:cv.toDataURL('image/jpeg',.85)});cToast('Фото сохранено');editClient(id)};
  const del=document.getElementById('c_avdel');if(del)del.onclick=async()=>{await FB.update('clients/'+(c._doc||id),{avatar:''});editClient(id)}};
})();

/* чтение файлов для «Встреч и заметок»: текст, субтитры, PDF, Word; аудио и видео — после подключения мозга */
(function(){
const load=src=>new Promise((res,rej)=>{if(document.querySelector(`script[src="${src}"]`))return res();const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=()=>rej(new Error('Не загрузился модуль чтения файла'));document.head.append(s)});
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',MAMMOTH='https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',JSZIPU='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const subs=t=>t.replace(/^WEBVTT.*$/m,'').replace(/^\d+\s*$/gm,'').replace(/^[\d:.,]+\s*-->\s*[\d:.,]+.*$/gm,'').replace(/<[^>]+>/g,'').replace(/\n{2,}/g,'\n').trim();
window.readAnyFile=async function(f){const n=(f.name||'').toLowerCase(),ext=n.split('.').pop(),type=f.type||'';
  const fb=m=>{const e=new Error(m);e.fallback=true;return e};
  if(type.startsWith('audio/')||type.startsWith('video/')||/^(mp3|m4a|wav|aac|ogg|opus|flac|mp4|mov|webm|mkv|amr|3gp)$/.test(ext)){const e=fb('Аудио и видео расшифровывает мозг');e.audio=true;throw e}
  if(f.size>60*1024*1024)throw new Error('Файл больше 60 МБ');
  if(ext==='pdf'){await load(PDFJS);pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW;const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;let out=[];
    for(let i=1;i<=pdf.numPages;i++){const c=await (await pdf.getPage(i)).getTextContent();let line='',lastY=null,rows=[];for(const it of c.items){const y=it.transform[5];if(lastY!==null&&Math.abs(y-lastY)>2){rows.push(line);line=''}line+=it.str;lastY=y}rows.push(line);out.push(rows.join('\n'))}
    const t=out.join('\n\n').trim();if(t.replace(/\s/g,'').length<40*Math.max(1,pdf.numPages/4))throw fb('В PDF почти нет текста — похоже, это картинки или скан');return t}
  if(ext==='docx'){await load(MAMMOTH);const r=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});return r.value.trim()}
  if(ext==='pptx'){await load(JSZIPU);const z=await JSZip.loadAsync(await f.arrayBuffer());const names=Object.keys(z.files).filter(k=>/^ppt\/slides\/slide\d+\.xml$/.test(k)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]);
    const out=[];for(const k of names){const x=await z.files[k].async('string');const paras=x.split('</a:p>').map(p=>(p.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(m=>m.slice(5,-6)).join('')).filter(Boolean);out.push('Слайд '+k.match(/\d+/)[0]+'\n'+paras.join('\n'))}
    const t=out.join('\n\n').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').trim();if(t.replace(/\s|Слайд \d+/g,'').length<40)throw fb('В презентации почти нет текста');return t}
  if(/^(png|jpe?g|webp|heic|gif|doc|key|pages|xls|xlsx|numbers|ppt|odt|odp|rtfd)$/.test(ext)||type.startsWith('image/'))throw fb('Этот формат читает мозг');
  let t=await f.text();
  if(ext==='srt'||ext==='vtt')return subs(t);
  if(ext==='rtf')return t.replace(/\\par[d]?/g,'\n').replace(/\{\\\*[^}]*\}|\\[a-z]+-?\d* ?|[{}]/g,'').trim();
  if(ext==='html'||ext==='htm'){const d=new DOMParser().parseFromString(t,'text/html');return (d.body&&d.body.innerText||d.body.textContent||'').trim()}
  return t.trim()};
})();

// пульт сам подхватывает новую версию: при возвращении на вкладку и раз в 10 минут сверяет номер версии с сайтом
(function(){const cur=([...document.scripts].map(s=>s.src).find(s=>/app\.js\?v=/.test(s))||'').match(/v=(\d+)/);if(!cur)return;
  let busy=false;async function check(){if(busy)return;busy=true;try{const h=await (await fetch('/?check='+Date.now(),{cache:'no-store'})).text();const m=h.match(/app\.js\?v=(\d+)/);
    if(m&&m[1]!==cur[1]){const d=document.getElementById('drawer');// новая версия: не перезагружаем, пока открыта карточка или идёт ввод — дождёмся, когда закроешь
      const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||document.activeElement?.isContentEditable;if((d&&!d.hidden)||typing||document.querySelector('.pal:not([hidden])')){busy=false;return}location.reload()}}catch(_){}busy=false}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});setInterval(check,600000)})();
