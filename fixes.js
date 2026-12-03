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
   <div class="crbtns"><button class="btn" type="button" data-copy="${esc(r.key)}">Скопировать для монтажёра</button><button class="btn ghost" type="button" data-close="${esc(r.key)}">Правки не нужны</button></div>
   <div class="addrow fxnew"><input data-link="${esc(r.key)}" placeholder="Ссылка на исправленную версию на Google Диске"><button class="btn" type="button" data-check="${esc(r.key)}">Проверить</button></div>`}
   ${f.error?`<p class="bad">Проверка не получилась: ${esc(f.error)}</p>`:''}</div>`}

function render(){const el=document.getElementById('fxwrap');if(!el)return;const list=todo(),all=mine().filter(r=>r.status!=='posted');
  const unchecked=all.filter(r=>!(r.fix&&r.fix.mktChecked)&&r.transcript),done=mine().filter(r=>r.fix&&r.fix.status==='done'&&(r.fix.history||[]).length).slice(-5);
  el.innerHTML=`<div class="panel glass"><div class="ph"><h2>Правки монтажёру</h2><span class="cn">${list.length}</span></div>
    <p class="m">Субтитры мост проверяет у каждого нового ролика: читает кадры и сверяет с речью. Советы продюсера — только если что-то критично усилит ролик, чаще их нет. Правку, которая не нужна, убирай крестиком</p>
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
  const fa=el.querySelector('#fxall');if(fa)fa.onclick=async()=>{fa.disabled=true;const st=el.querySelector('#fxallst');for(const r of unchecked)await job('fixReview',r.key);st.textContent=`Отправил ${unchecked.length} в очередь Claude — разборы появятся по мере готовности`}}

// в карточке ролика: имя файла монтажёра и правки
const ol=window.openLive;if(ol)window.openLive=function(key){ol(key);const r=((typeof LIVE_ALL!=='undefined'&&LIVE_ALL)||[]).find(x=>x.key===key);const d=document.getElementById('drawer');if(!r||!d)return;
  const head=d.querySelector('.dhead');if(!head||d.querySelector('#fxinfo'))return;const its=items(r),st=status(r);
  const ok=window.reelReady?reelReady(r):!!r.approved;
  head.insertAdjacentHTML('afterend',`<div class="sec" id="fxinfo"><div class="fxapp"><span class="pill ${r.hold?'v-mid':ok?'v-good':'v-bad'}">${r.hold?'ждёт согласования':ok?'готов к выкладке':'не утверждён'}</span>
    ${r.status==='plan'?`<button class="btn ${ok?'ghost':''}" type="button" id="fxok">${r.approved?'Снять утверждение':'Утвердить ролик'}</button>`:''}
    <label class="fxhold"><input type="checkbox" id="fxhold"${r.hold?' checked':''}> Коллаборация — ждём согласования партнёра</label></div>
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
