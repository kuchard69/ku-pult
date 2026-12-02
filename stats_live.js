/* KU Пульт — Кабина на живых данных: публикации и статистика из Instagram API (коллекция posts, её пополняет мост)
   дописываются к таблице Кости. Плашка в шапке честно говорит, до какой даты данные и не отстаём ли от плана */
(function(){
let POSTS=[];
const code=u=>((u||'').match(/\/(?:reel|p)\/([^/?#]+)/)||[])[1]||'';
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
const today=()=>new Date().toISOString().slice(0,10);
const ru=d=>d?new Date(d+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'';

function merge(){if(typeof KO==='undefined'||!KO.pubs)return;
  const reels=(typeof LIVE_ALL!=='undefined'&&LIVE_ALL)||[];const byId={};reels.forEach(r=>{if(r.id)byId[r.id]=r});
  const idx={};KO.pubs.forEach((r,i)=>{if(r[1])idx[r[1]]=i});let added=0;
  POSTS.filter(p=>p.client==='ko'&&(p.type==='REELS'||!p.type)&&p.date>='2026-02-01').forEach(p=>{const c=code(p.permalink);if(!c)return;const r=byId[p.rid]||{};
    const row=[p.date+' '+(p.time||'00:00'),c,(p.cap||'').split('\n')[0].slice(0,140),r.type||'Основной',r.rubric||'',r.format||'',+(r.dur||0)||null,
      p.views??null,p.reach??null,p.likes??null,p.com??null,p.sh??null,p.sv??null,p.fol??null,p.avg??null,'','',p.rid||''];
    if(c in idx){const old=KO.pubs[idx[c]];[7,8,9,10,11,12,14].forEach(k=>{if(row[k]!=null)old[k]=row[k]});if(!old[17]&&row[17])old[17]=row[17]}
    else{KO.pubs.push(row);idx[c]=KO.pubs.length-1;added++}
    window.__thumbs=window.__thumbs||{};if(p.thumb)window.__thumbs[c]=p.thumb});
  KO.pubs.sort((a,b)=>a[0].localeCompare(b[0]));
  PROJ.ko=buildKO();PROJ.ko.posts.forEach((p,i)=>{p.i=i;if(!p.img&&window.__thumbs[p.code])p.img=window.__thumbs[p.code]});
  // тихо перерисовываем таблицу: без закрытия открытой карточки и без сброса выбранной линзы и сортировки
  if(CUR==='ko'){P=PROJ.ko;try{renderLenses();renderRows();renderFormats()}catch(e){console.warn('кабина',e)}
    const d=document.getElementById('drawer'),t=d&&!d.hidden&&d.querySelector('#dTitle');if(t){const sel=document.querySelector('.lrow.sel');if(!sel){const same=[...document.querySelectorAll('#rows .lrow')].find(r=>r.querySelector('b')?.textContent===t.textContent);if(same)same.classList.add('sel')}}}
  pill()}

// плашка в шапке: до какой даты данные, когда обновлялись, нет ли провала в выкладке
function pill(){const el=document.querySelector('main>.top .pill');if(!el)return;
  const P0=PROJ[CUR];if(!P0){el.hidden=true;return}el.hidden=false;
  const last=P0.posts.map(p=>p.date.slice(0,10)).sort().pop()||'';const s=((CL[CUR]||{}).statsSync)||{};const at=(s.at||'').slice(0,10);
  const plan=((typeof LIVE!=='undefined'&&LIVE)||[]).filter(r=>r.status==='plan'&&r.date&&r.date<today()).length;
  const gap=last?days(last,today()):null,stale=at?days(at,today()):null;const warn=[];
  if(gap!=null&&gap>=4)warn.push(`новых роликов нет ${gap} дн.`);
  if(plan)warn.push(`в плане просрочено ${plan}`);
  if(stale==null)warn.push('статистика ещё ни разу не забиралась');else if(stale>=1)warn.push(`статистика не обновлялась ${stale} дн. — проверь мост`);
  el.textContent=`Последний ролик в Кабине: ${ru(last)} · статистика Instagram: ${at?ru(at):'нет'}${warn.length?' · '+warn.join(' · '):''}`;
  el.className='pill '+(warn.length?'v-bad':'v-good');
  el.title=`Кабина считает ${P0.posts.length} публикаций${s.source?', источник: '+s.source:''}. Плашка красная, если: ролика не было 4+ дня, в плане есть просроченные, или мост не забирал статистику больше суток`}
window.statsPillLive=pill;

// кнопка «Проверить Instagram сейчас» рядом с плашкой: мост забирает свежие публикации за минуту, не дожидаясь часа
function igBtn(){const el=document.querySelector('main>.top .pill');if(!el)return;let b=document.getElementById('igNow');
  const has=!!PROJ[CUR]&&((CL[CUR]||{}).statsSync||{}).source==='Instagram API';
  if(!has){if(b)b.remove();return}
  if(!b){b=document.createElement('button');b.id='igNow';b.type='button';b.className='btn ghost igbtn';b.textContent='Проверить Instagram сейчас';el.insertAdjacentElement('afterend',b);
    b.onclick=async()=>{if(!isOwner()){cToast('Запускать может только Роберт');return}b.disabled=true;b.textContent='Проверяю…';
      await FB.set('jobs/ig_'+Date.now(),{type:'igsync',quick:true,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
      cToast('Мост забирает свежие публикации — обычно до минуты, если Мак включён');setTimeout(()=>{b.disabled=false;b.textContent='Проверить Instagram сейчас'},60000)}}}
const rc2=window.renderCRM;window.renderCRM=function(){rc2();igBtn()};igBtn();

// карточка ролика в Кабине: разбор Claude, расшифровка, готовая подпись, ссылка на Instagram, рабочая кнопка «Создать задачу»
const oc0=window.openCard;window.openCard=function(p,row){oc0(p,row);const d=document.getElementById('drawer');if(!d||!p)return;
  const post=POSTS.find(x=>code(x.permalink)===p.code)||null;const a=post&&post.analysis;
  const box=document.createElement('div');box.className='sec';
  if(a){box.innerHTML=`<h4>Разбор Claude</h4><div class="anl">
     <p><b>${esc(a.topic||'')}</b> · <span class="pill ${a.verdict==='зашёл'?'v-good':a.verdict==='не зашёл'?'v-bad':'v-mid'}">${esc(a.verdict||'')}</span></p>
     <p>${esc(a.core||'')}</p><p><b>Почему так:</b> ${esc(a.why||'')}</p><p><b>Аудитория:</b> ${esc(a.audience||'')} <span class="m">(комментариев: ${a.comments??'—'})</span></p>
     <p><b>Что сделать:</b> ${esc(a.next||'')}</p>
     <div class="capbox"><small>Подпись по правилам</small><div class="captext" style="white-space:pre-wrap">${esc(a.cap||'')}</div><button class="btn ghost" type="button" data-copy>Скопировать подпись</button></div>
     ${a.cover?`<p class="m">Текст обложки: ${esc(a.cover.replace('|',' / '))}</p>`:''}</div>
     ${post.transcript?`<details><summary>Расшифровка ролика</summary><div class="captext" style="white-space:pre-wrap;max-height:40vh;overflow:auto">${esc(post.transcript)}</div></details>`:''}`;
    box.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(a.cap||'');cToast('Подпись скопирована')}catch(_){cToast('Не скопировалось')}}}
  else{const h=(Date.now()-p.dt)/36e5;
    box.innerHTML=`<h4>Разбор Claude</h4><p class="m">${post&&post.analysisError?'Разбор не получился: '+esc(post.analysisError):!post?'Этот ролик из старой таблицы, разбор делается только для роликов, которые пришли через Instagram API.':h<48?'Разбор появится через 48 часов после выхода, когда цифры станут показательными.':'Ролик в очереди на разбор: мост на Маке расшифрует видео, прочитает комментарии и предложит подпись. Обычно в течение часа, если Мак включён.'}</p>`}
  if(post&&post.permalink)box.insertAdjacentHTML('beforeend',`<p style="margin-top:8px"><a href="${esc(post.permalink)}" target="_blank" rel="noopener">Открыть в Instagram</a></p>`);
  const head=d.querySelector('.sec');if(head)head.insertAdjacentElement('afterend',box);else d.append(box);
  const tb=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Создать задачу');
  if(tb)tb.onclick=async()=>{const t=d.querySelector('.rec2 b')?.textContent||'Разобрать ролик';
    await FB.add('tasks',{client:CUR,title:`${t}: ${(p.cap||'ролик').slice(0,60)} (${p.date.slice(0,10)})`,who:'Роберт',due:'',done:false,checklist:[],labels:[],notes:(post&&post.permalink?post.permalink+'\n\n':'')+(d.querySelector('.rec2')?.innerText||''),createdAt:new Date().toISOString()});cToast('Задача создана — она в «Задачах»')};
  const rb=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Перезалить пробным');
  if(rb)rb.onclick=async()=>{await FB.add('tasks',{client:CUR,title:`Перезалить пробным: ${(p.cap||'ролик').slice(0,60)} (${p.date.slice(0,10)})`,who:'Роберт',due:'',done:false,checklist:[],labels:['idea'],notes:post&&post.permalink||'',createdAt:new Date().toISOString()});cToast('Задача «перезалить пробным» создана')}};

// мост пишет публикации пачками — склеиваем частые обновления в одно
let mt=null,seen1=false;FB.watch("posts",l=>{POSTS=l;clearTimeout(mt);mt=setTimeout(merge,seen1?1500:0);seen1=true});
const rc=window.renderCRM;window.renderCRM=function(){rc();pill()};
setInterval(pill,60000);
})();
