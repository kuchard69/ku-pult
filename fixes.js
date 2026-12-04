/* KU Пульт — «Правки монтажёру»: ролики, которые надо поправить до выкладки.
   Два вида правок: ошибки в субтитрах (мост читает каждый кадр и сверяет с речью) и сдержанные советы продюсера —
   только то, что критично усилит ролик (заход, лишний кусок, призыв), по методологии пульта и «Промпту заголовков».
   У каждой правки секунда, что сейчас и что сделать — монтажёр правит без вопросов. «Скопировать для монтажёра» собирает всё
   одним сообщением: номер и название ролика, имя файла монтажёра, папка и ссылка на Диск.
   Монтажёр прислал новую версию → вставляешь ссылку → мост скачивает, заново читает субтитры, сверяет каждую правку.
   Всё исправлено — ролик уходит из списка, в Складе ссылка и имя файла меняются на новую версию */
(function(){
const fmtSec=s=>{s=Math.max(0,Math.round(+s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function items(r){if(r.fix&&Array.isArray(r.fix.items))return r.fix.items.filter(x=>!x.skip);
  return ((r.subs||{}).issues||[]).map((x,i)=>({id:'s'+i,kind:'subs',sec:x.sec,was:x.onScreen||'',should:x.should||'',why:x.why||''}))}
function status(r){if(r.fix&&r.fix.status)return r.fix.status==='open'&&!items(r).length?'none':r.fix.status;return items(r).length?'open':'none'}
const mine=()=>((typeof LIVE!=='undefined'&&LIVE)||[]).filter(r=>(r.client||'ko')===CUR&&r.status!=='skip');
const todo=()=>mine().filter(r=>r.status!=='posted'&&['open','checking'].includes(status(r))).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
window.fixCount=()=>todo().length;

function setup(){if(document.getElementById('v-fixes'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-fixes';sec.hidden=true;sec.innerHTML='<div id="fxwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&nav.querySelector('[data-v="pipe"]');const b=document.createElement('button');b.type='button';b.dataset.v='fixes';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/></svg><span>Правки монтажёру</span>';
  after?after.insertAdjacentElement('afterend',b):nav&&nav.append(b);b.onclick=()=>goView('fixes');
  if(typeof TT2!=='undefined')TT2.fixes='Правки монтажёру';try{NAMES.fixes='Правки монтажёру';SHORT.fixes='Правки';I.fixes='<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z"/>'}catch(_){}}

function editorText(r){const its=items(r);
  return [`${r.id||''} · ${r.name||r.about||''}`,r.srcName?`Файл: ${r.srcName}`:'',r.shoot?`Папка: ${r.shoot}`:'',r.drive?`Ссылка: ${r.drive}`:'','',
    'Правки:',...its.map((x,i)=>`${i+1}) ${fmtSec(x.sec)} — ${x.kind==='subs'?'субтитры: ':''}сейчас «${x.was}» → надо «${x.should}»${x.why?` (${x.why})`:''}${x.comment?` — осталось: ${x.comment}`:''}`),
    '','Пришли новую версию ссылкой на Диск'].filter((l,i,a)=>l!==''||a[i-1]!=='').join('\n')}

async function job(type,key,extra){const jid='fx_'+Date.now().toString(36);await FB.set('jobs/'+jid,{type,reel:key,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...(extra||{})});return jid}

function card(r){const its=items(r),st=status(r),f=r.fix||{};const subs=its.filter(x=>x.kind==='subs'),mkt=its.filter(x=>x.kind!=='subs');
  const row=x=>`<div class="fxit"><span class="fxt">${fmtSec(x.sec)}</span><div><p>сейчас «${esc(x.was)}» → <b>надо «${esc(x.should)}»</b></p>${x.why?`<small>${esc(x.why)}</small>`:''}${x.comment?`<small class="bad">осталось: ${esc(x.comment)}</small>`:''}${x.new?'<small class="bad">новая ошибка в исправленной версии</small>':''}</div>
    <button type="button" class="fxskip" data-skip="${esc(r.key)}|${esc(x.id)}" title="Эта правка не нужна">×</button></div>`;
  return `<div class="panel glass fxcard" id="fx-${esc(r.key)}"><div class="fxh">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}<div>
     <b>${esc(r.id||'')} · ${esc(r.name||r.about||'')}</b>
     <small>Файл монтажёра: <b>${esc(r.srcName||'—')}</b>${r.shoot?` · папка ${esc(r.shoot)}`:''}</small>
     <small>${r.date?'в плане на '+esc(r.date)+' '+esc(r.time||''):''}${f.round>1?` · круг правок ${f.round}`:''}${r.drive?` · <a href="${esc(r.drive)}" target="_blank" rel="noopener">открыть на Диске</a>`:''}</small></div></div>
   ${subs.length?`<h4>Субтитры <span class="cn">${subs.length}</span></h4>${subs.map(row).join('')}`:''}
   ${mkt.length?`<h4>Можно усилить <span class="cn">${mkt.length}</span></h4>${mkt.map(row).join('')}`:''}
   ${st==='checking'?`<p class="m">Проверяю новую версию: ${esc(f.stage||'в очереди')}</p>`:`
   <div class="crbtns"><button class="btn" type="button" data-copy="${esc(r.key)}">Скопировать для монтажёра</button><button class="btn ghost" type="button" data-doc="${esc(r.key)}">Скачать</button><button class="btn ghost" type="button" data-close="${esc(r.key)}">Правки не нужны</button></div>
   <div class="addrow fxnew"><input data-link="${esc(r.key)}" placeholder="Новая ссылка — если монтажёр залил отдельным файлом"><button class="btn" type="button" data-check="${esc(r.key)}">Проверить</button></div>`}
   ${f.error?`<p class="bad">Проверка не получилась: ${esc(f.error)}</p>`:''}</div>`}

function render(){const el=document.getElementById('fxwrap');if(!el)return;const list=todo(),all=mine().filter(r=>r.status!=='posted');
  const unchecked=all.filter(r=>!(r.fix&&r.fix.mktChecked)&&r.transcript),done=mine().filter(r=>r.fix&&r.fix.status==='done'&&(r.fix.history||[]).length).slice(-5);
  el.innerHTML=`<div class="panel glass"><div class="ph"><h2>Правки монтажёру</h2><span class="cn">${list.length}</span></div>
    <p class="m">Исправление монтажёр загружает новой версией того же файла на Диске (правый клик → «Управление версиями» → «Загрузить новую версию») — ссылка та же, мост сам заметит и перепроверит в течение часа. Если залил отдельным файлом — вставь ссылку у ролика. Субтитры мост проверяет у каждого нового ролика: читает кадры и сверяет с речью. Советы продюсера — только если что-то критично усилит ролик, чаще их нет. Правку, которая не нужна, убирай крестиком</p>
    ${list.length?`<div class="crbtns"><button class="btn" type="button" id="fxdoc">Скачать правки для монтажёра (${list.length})</button><span class="m">PDF или Word: кадр, время, что сейчас и как надо</span></div>`:''}
    ${unchecked.length&&isOwner()?`<div class="crbtns"><button class="btn ghost" type="button" id="fxall">Посмотреть как продюсер ролики без проверки (${unchecked.length})</button><span class="m" id="fxallst"></span></div>`:''}</div>
   ${list.map(card).join('')||'<div class="panel glass"><p class="m">Сейчас править нечего</p></div>'}
   ${done.length?`<div class="panel glass"><h3>Недавно исправлены</h3>${done.map(r=>`<p class="m">${esc(r.id)} · ${esc(r.name||'')} — ${esc(((r.fix.history||[]).slice(-1)[0]||{}).at?.slice(0,10)||'')}</p>`).join('')}</div>`:''}`;
  el.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{const r=mine().find(x=>x.key===b.dataset.copy);const t=editorText(r);
    try{await navigator.clipboard.writeText(t);cToast('Скопировано — вставь монтажёру')}catch(_){if(navigator.share)navigator.share({text:t}).catch(()=>{});else cToast('Не скопировалось')}});
  el.querySelectorAll('[data-check]').forEach(b=>b.onclick=async()=>{const k=b.dataset.check,i=el.querySelector(`[data-link="${CSS.escape(k)}"]`),link=(i.value||'').trim();
    if(!/drive\.google\.com|docs\.google\.com/.test(link)){cToast('Нужна ссылка на файл на Google Диске');return}b.disabled=true;
    await FB.update('reels/'+k,{'fix.status':'checking','fix.stage':'жду мост на Маке','fix.error':''});await job('fixRecheck',k,{link});cToast('Мост проверит новую версию')});
  el.querySelectorAll('[data-close]').forEach(b=>b.onclick=async()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно не нужны?';return}
    await FB.update('reels/'+b.dataset.close,{'fix.status':'done','fix.closedBy':FB.email,'fix.closedAt':new Date().toISOString(),'fix.items':items(mine().find(x=>x.key===b.dataset.close)),'fix.round':1});cToast('Убрано из правок')});
  el.querySelectorAll('[data-skip]').forEach(b=>b.onclick=async()=>{const [k,id]=b.dataset.skip.split('|');const r=mine().find(x=>x.key===k);if(!r)return;
    const its=(r.fix&&r.fix.items?r.fix.items:items(r)).map(x=>x.id===id?{...x,skip:true}:x);const left=its.filter(x=>!x.skip).length;
    await FB.update('reels/'+k,{fix:{...(r.fix||{round:1}),items:its,status:left?(r.fix&&r.fix.status==='checking'?'checking':'open'):'done',at:new Date().toISOString()}});cToast(left?'Правка убрана':'Правок не осталось')});
  const fd=el.querySelector('#fxdoc');if(fd)fd.onclick=()=>exportDoc(list);
  el.querySelectorAll('[data-doc]').forEach(b=>b.onclick=()=>exportDoc(mine().filter(x=>x.key===b.dataset.doc)));
  const fa=el.querySelector('#fxall');if(fa)fa.onclick=async()=>{fa.disabled=true;const st=el.querySelector('#fxallst');for(const r of unchecked)await job('fixReview',r.key);st.textContent=`Отправил ${unchecked.length} в очередь Claude — разборы появятся по мере готовности`}}

/* Документ правок для монтажёра: по каждому ролику — название, файл, папка, ссылка; по каждой правке — кадр, время, что сейчас, как надо.
   Открывается отдельной страницей: «Сохранить PDF» (через печать, на iPhone — «Поделиться → Печать → PDF») или «Скачать Word».
   Кадры берёт мост на Маке из видео (по кадру на каждую правку); если их ещё нет — просит мост и делает документ без кадров */
async function exportDoc(rs){const w=window.open('','_blank');if(!w){cToast('Браузер не дал открыть окно — разреши всплывающие окна для пульта');return}
  w.document.write('<p style="font:16px -apple-system,sans-serif;padding:24px">Собираю документ…</p>');
  const frames={},missing=[];
  for(const r of rs){try{const f=await FB.get('cfiles/fxfr_'+r.key);if(f&&f.frames&&Object.keys(f.frames).length)frames[r.key]=f.frames;else missing.push(r)}catch(_){missing.push(r)}}
  for(const r of missing)await job('fixFrames',r.key);
  const cl=(CL[CUR]||{}).name||'',dt=new Date().toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'});
  const block=r=>{const its=items(r),fr=frames[r.key]||{};return `<section><h2>${esc(r.id||'')} · ${esc(r.name||r.about||'')}</h2>
    <p class="meta">Файл: <b>${esc(r.srcName||'—')}</b>${r.shoot?` · папка «${esc(r.shoot)}»`:''}${r.drive?`<br>Ссылка: <a href="${esc(r.drive)}">${esc(r.drive)}</a>`:''}</p>
    <table><thead><tr><th>№</th><th>Кадр</th><th>Время</th><th>Сейчас</th><th>Как надо</th></tr></thead><tbody>
    ${its.map((x,i)=>`<tr><td>${i+1}</td><td class="fr">${fr[x.id]?`<img src="${fr[x.id]}">`:'—'}</td><td class="t">${fmtSec(x.sec)}</td><td>${x.kind==='subs'?'<span class="k">субтитры</span> ':'<span class="k m">монтаж</span> '}«${esc(x.was)}»</td><td><b>${esc(x.should)}</b>${x.why?`<br><small>${esc(x.why)}</small>`:''}${x.comment?`<br><small class="bad">осталось с прошлого раза: ${esc(x.comment)}</small>`:''}</td></tr>`).join('')}
    </tbody></table></section>`};
  const html=`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Правки монтажёру · ${esc(cl)} · ${esc(dt)}</title>
   <style>body{font:14px/1.45 -apple-system,"Segoe UI",Arial,sans-serif;color:#111;max-width:900px;margin:0 auto;padding:24px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 6px;page-break-after:avoid}
   .meta{color:#444;margin:0 0 8px;word-break:break-all}table{width:100%;border-collapse:collapse;page-break-inside:auto}tr{page-break-inside:avoid}th,td{border:1px solid #ccc;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f2f2f2}
   .fr img{width:110px;border-radius:4px;display:block}.t{font-family:Menlo,monospace;white-space:nowrap}.k{font-size:11px;background:#eee;border-radius:4px;padding:1px 5px}.k.m{background:#fde7c8}small{color:#555}.bad{color:#b3261e}
   .how{background:#f6f6f6;border-radius:8px;padding:12px 14px;margin:14px 0}.bar{position:sticky;top:0;background:#fff;padding:8px 0;display:flex;gap:8px}.bar button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #bbb;background:#fff;cursor:pointer}
   @media print{.bar{display:none}body{padding:0}}</style></head><body>
   <div class="bar"><button onclick="window.print()">Сохранить PDF</button><button id="word">Скачать Word</button></div>
   <h1>Правки монтажёру</h1><p class="meta">${esc(cl)} · ${esc(dt)} · роликов: ${rs.length}, правок: ${rs.reduce((a,r)=>a+items(r).length,0)}</p>
   <div class="how"><b>Как сдать исправление.</b> Не заливай новый файл рядом. Открой тот же файл на Google Диске → правый клик → «Управление версиями» (или «Информация → Версии») → «Загрузить новую версию». Ссылка не меняется, старая версия сохраняется в истории файла, пульт сам заметит обновление и перепроверит ролик.</div>
   ${rs.map(block).join('')}${missing.length?`<p class="meta">Кадров пока нет у ${missing.length} роликов — мост на Маке их готовит, скачай документ ещё раз через несколько минут.</p>`:''}
   <script>document.getElementById('word').onclick=function(){var h='<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"></head><body>'+document.body.innerHTML.replace(/<div class="bar">[\s\S]*?<\/div>/,'')+'</body></html>';var b=new Blob(['\ufeff'+h],{type:'application/msword'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=document.title+'.doc';document.body.appendChild(a);a.click()}<\/script></body></html>`;
  w.document.open();w.document.write(html);w.document.close()}

// в карточке ролика: имя файла монтажёра и правки
const ol=window.openLive;if(ol)window.openLive=function(key){ol(key);const r=((typeof LIVE_ALL!=='undefined'&&LIVE_ALL)||[]).find(x=>x.key===key);const d=document.getElementById('drawer');if(!r||!d)return;
  const head=d.querySelector('.dhead');if(!head||d.querySelector('#fxinfo'))return;const its=items(r),st=status(r);
  const ok=window.reelReady?reelReady(r):!!r.approved;
  // «Утвердить» — только для роликов от монтажёра: ты посмотрел ролик, обложку и подпись, и его можно выкладывать.
  // Старые ролики из таблицы уже согласованы — для них кнопки нет
  head.insertAdjacentHTML('afterend',`<div class="sec" id="fxinfo">${r.status==='plan'?`<div class="fxapp"><span class="pill ${r.hold?'v-mid':ok?'v-good':'v-bad'}">${r.hold?'отложен':ok?'можно выкладывать':'не утверждён'}</span>
    ${r.auto?`<button class="btn ${ok?'ghost':''}" type="button" id="fxok">${r.approved?'Снять утверждение':'Утвердить: можно выкладывать'}</button>`:''}</div>
    ${r.auto&&!r.approved?'<p class="m">Посмотри ролик, обложку и подпись. Пока не утвердишь, ролик помечен «не утверждён». План на сегодня и завтра сетка не трогает — ролик остаётся на своём месте</p>':''}
    <label class="fxhold"><input type="checkbox" id="fxhold"${r.hold?' checked':''}> Отложить: ждём чьего-то согласования — не ставить ближе чем через 3 дня</label>`:''}
    <p class="m">Файл монтажёра: <b>${esc(r.srcName||'—')}</b>${r.shoot?` · папка ${esc(r.shoot)}`:''}</p>
    ${['open','checking'].includes(st)?`<p class="m"><span class="pill v-bad">правки: ${its.length}</span> <a href="#" id="fxgo">открыть в «Правках монтажёру»</a></p>`:''}</div>`);
  const ob=d.querySelector('#fxok');if(ob)ob.onclick=async()=>{const v=!r.approved;await FB.update('reels/'+key,{approved:v,approvedAt:v?new Date().toISOString():'',approvedBy:v?FB.email:'',needApproval:false});
    if(v)for(const t of (TASKS||[]).filter(t=>t.reel===key&&!t.done&&/^Утвердить/.test(t.title||'')))await FB.update('tasks/'+t.id,{done:true,doneAt:new Date().toISOString()});
    r.approved=v;cToast(v?'Ролик утверждён — сетка может ставить его на ближайшие дни':'Утверждение снято');closeCard();openLive(key)};
  const hb=d.querySelector('#fxhold');if(hb)hb.onchange=async()=>{await FB.update('reels/'+key,{hold:hb.checked});r.hold=hb.checked;cToast(hb.checked?'Отмечено: ждём согласования — раньше чем через 3 дня не встанет':'Пометка снята')};
  const g=d.querySelector('#fxgo');if(g)g.onclick=e=>{e.preventDefault();closeCard();goView('fixes');setTimeout(()=>{const c=document.getElementById('fx-'+key);if(c)c.scrollIntoView({behavior:'smooth',block:'start'})},200)}};

// закрытая задача «Утвердить Б-…» утверждает и сам ролик — где бы её ни закрыли (задачи, «Сегодня», карточка)
const up0=FB.update;FB.update=async function(p,d){const res=await up0.call(FB,p,d);
  try{if(/^tasks\//.test(p)&&d&&d.done===true){const t=(TASKS||[]).find(x=>x.id===p.slice(6));if(t&&t.reel&&/^Утвердить/.test(t.title||''))await up0.call(FB,'reels/'+t.reel,{approved:true,approvedAt:new Date().toISOString(),approvedBy:FB.email,needApproval:false})}}catch(_){}
  return res};
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='fixes')render()};
// перерисовка при обновлении Склада и счётчик в меню
let last='';setInterval(()=>{const n=todo().length,b=document.querySelector('#nav [data-v="fixes"]');if(b){let i=b.querySelector('.nbd');if(n){if(!i){i=document.createElement('span');i.className='nbd bad';b.append(i)}i.textContent=n}else if(i)i.remove()}
  const sig=JSON.stringify(todo().map(r=>[r.key,r.fix&&r.fix.status,r.fix&&r.fix.stage,items(r).length]));if(sig!==last){last=sig;if(typeof VIEW!=='undefined'&&VIEW==='fixes'&&!document.activeElement?.matches('#fxwrap input'))render()}},2000);
})();
