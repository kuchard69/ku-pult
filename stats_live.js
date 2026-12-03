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
  PROJ.ko=buildKO();PROJ.ko.posts.forEach((p,i)=>{p.i=i;const th=window.__thumbs||{};if(!p.img&&th[p.code])p.img=th[p.code]});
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


// после выкладки: снимки статистики по часам, скриншот из приложения Instagram, одно решение по ролику
const HN={views:'просмотры',reach:'охват',likes:'лайки',sh:'пересылки',sv:'сохранения'};
const DEC=[['keep','Оставить','ролик сделал своё, вывод уйдёт в месячный отчёт'],['main','Перевести в основные','пробный зашёл: задача на обложку и перевыкладку'],['reedit','Перемонтировать','задача монтажёру: начало, длина, субтитры'],['trial','Выложить пробным ещё раз','с другой обложкой и подписью'],['stop','Больше не выкладывать','ролик и похожие идеи с пометкой, чтобы не повторять']];
function afterHTML(post){const h=post.hist||{},ks=['1','3','6','24','48'].filter(k=>h[k]);const ap=post.appStats;const dc=post.decision;
  return `<div class="aftr">
   <h4>Первые часы после выхода</h4>${ks.length?`<div class="histt"><table><tr><th></th>${ks.map(k=>`<th>${k} ч</th>`).join('')}</tr>${Object.keys(HN).map(m=>`<tr><td>${HN[m]}</td>${ks.map(k=>`<td>${h[k][m]??'—'}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p class="m">Снимки через 1, 3, 6, 24 и 48 часов начали записываться 2 декабря: у роликов до этой даты их нет</p>'}
   <h4>Статистика из приложения Instagram</h4>
   ${ap?`<div class="anl"><p>${['retention','skip','follows','profile','avgWatch'].filter(k=>ap[k]!=null).map(k=>`<span class="pill v-mid">${({retention:'досмотрели до конца',skip:'пролистнули в начале',follows:'подписки',profile:'переходы в профиль',avgWatch:'среднее время'})[k]}: ${esc(String(ap[k]))}</span>`).join(' ')}</p>${ap.note?`<p>${esc(ap.note)}</p>`:''}</div>`:'<p class="m">Удержание, пролистывания в первые секунды, подписки с ролика видно только в приложении. Сделай скриншот статистики ролика в Instagram и добавь сюда — Claude прочитает цифры и допишет разбор</p>'}
   <label class="btn ghost shotbtn">Добавить скриншот статистики<input type="file" accept="image/*" data-shot hidden></label><span class="m" data-shotst></span>
   <h4>Решение по ролику</h4>${dc?`<p><span class="pill v-good">${esc((DEC.find(x=>x[0]===dc.kind)||[])[1]||dc.kind)}</span> <span class="m">${esc((dc.at||'').slice(0,10))}</span> <button class="btn ghost" type="button" data-undec>Изменить</button></p>`:`<div class="decs">${DEC.map(([k,t,w])=>`<button class="btn ghost" type="button" data-dec="${k}" title="${esc(w)}">${t}</button>`).join('')}</div>`}
  </div>`}
function shrink(file){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,1600/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.82))};img.onerror=rej;img.src=URL.createObjectURL(file)})}
function bindAfter(box,post,p){const pid=post.id||post._doc;
  const inp=box.querySelector('[data-shot]'),st=box.querySelector('[data-shotst]');
  if(inp)inp.onchange=async()=>{const f=inp.files[0];if(!f)return;st.textContent='Загружаю скриншот…';
    try{const data=await shrink(f);if(data.length>950000)throw new Error('картинка слишком большая');const jid='shot_'+Date.now().toString(36);
      await FB.set('jobs/'+jid,{type:'statsShot',post:pid,client:CUR,image:data,by:FB.email,status:'queued',createdAt:new Date().toISOString()});
      st.textContent='Claude читает цифры…';const t=setInterval(async()=>{const j=await FB.get('jobs/'+jid).catch(()=>null);if(!j)return;if(j.stage)st.textContent=j.stage;
        if(j.status==='done'||j.status==='error'){clearInterval(t);st.textContent=j.status==='done'?'Готово: цифры добавлены в разбор':'Не получилось: '+(j.error||'');cToast(st.textContent)}},2500)}
    catch(e){st.textContent='Не загрузилось: '+e.message}};
  box.querySelectorAll('[data-dec]').forEach(b=>b.onclick=async()=>{const k=b.dataset.dec,name=(DEC.find(x=>x[0]===k)||[])[1];b.textContent='Сохраняю…';
    const title=(post.analysis&&post.analysis.topic)||(p.cap||'ролик').slice(0,60),link=post.permalink||'';
    try{await FB.update('posts/'+pid,{decision:{kind:k,at:new Date().toISOString(),by:FB.email}});
      const T=(t,who,labels)=>FB.add('tasks',{client:CUR,title:t,who,due:'',done:false,checklist:[],labels:labels||[],notes:link+(post.analysis?'\n\nРазбор: '+(post.analysis.why||'')+'\nЧто сделать: '+(post.analysis.next||''):''),createdAt:new Date().toISOString()});
      if(k==='main')await T('Перевести в основные: '+title+' — сделать обложку и выложить в профиль','Роберт',['important']);
      if(k==='reedit')await T('Перемонтировать: '+title+' — '+((post.analysis&&post.analysis.next)||'начало, длина, субтитры'),'Монтажёр');
      if(k==='trial')await T('Выложить пробным ещё раз: '+title+' — новая обложка и подпись','Роберт');
      if(k==='stop'&&post.rid){const r=(window.LIVE_ALL||[]).find(x=>x.id===post.rid);if(r)await FB.update('reels/'+r.key,{noRepeat:true,noRepeatWhy:'решение после разбора: больше не выкладывать'})}
      cToast('Решение: '+name+(k==='keep'||k==='stop'?'':' — задача создана'));b.closest('.decs').outerHTML=`<p><span class="pill v-good">${esc(name)}</span></p>`}
    catch(e){b.textContent=name;cToast('Не сохранилось: '+(e.code||e.message))}});
  const ud=box.querySelector('[data-undec]');if(ud)ud.onclick=async()=>{await FB.update('posts/'+pid,{decision:null});cToast('Решение снято — выбери заново');post.decision=null;box.querySelector('.aftr').outerHTML=afterHTML(post);bindAfter(box,post,p)}}

// карточка ролика в Кабине: разбор Claude, расшифровка, готовая подпись, ссылка на Instagram, рабочая кнопка «Создать задачу»
const oc0=window.openCard;window.openCard=async function(p,row){oc0(p,row);const d=document.getElementById('drawer');if(!d||!p)return;const tok=window.__ocTok=(window.__ocTok||0)+1;
  const sum=POSTS.find(x=>code(x.permalink)===p.code)||null;
  // полные данные ролика (разбор, расшифровка, снимки по часам, скриншот) — одним чтением, только когда открыли карточку
  let post=null;if(sum){try{const full=await FB.get('posts/'+sum.id);post=full?{...full,id:sum.id,_doc:sum.id}:sum}catch(_){post=sum}}
  if(tok!==window.__ocTok||d.hidden||d.querySelector('[data-anl]'))return;
  const a=post&&post.analysis;
  const box=document.createElement('div');box.className='sec';box.dataset.anl='1';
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
  if(post)box.insertAdjacentHTML('beforeend',afterHTML(post));
  const head=d.querySelector('.sec');if(head)head.insertAdjacentElement('afterend',box);else d.append(box);
  if(post)bindAfter(box,post,p);
  const tb=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Создать задачу');
  if(tb)tb.onclick=async()=>{const t=d.querySelector('.rec2 b')?.textContent||'Разобрать ролик';
    await FB.add('tasks',{client:CUR,title:`${t}: ${(p.cap||'ролик').slice(0,60)} (${p.date.slice(0,10)})`,who:'Роберт',due:'',done:false,checklist:[],labels:[],notes:(post&&post.permalink?post.permalink+'\n\n':'')+(d.querySelector('.rec2')?.innerText||''),createdAt:new Date().toISOString()});cToast('Задача создана — она в «Задачах»')};
  const rb=[...d.querySelectorAll('button')].find(b=>b.textContent.trim()==='Перезалить пробным');
  if(rb)rb.onclick=async()=>{await FB.add('tasks',{client:CUR,title:`Перезалить пробным: ${(p.cap||'ролик').slice(0,60)} (${p.date.slice(0,10)})`,who:'Роберт',due:'',done:false,checklist:[],labels:['idea'],notes:post&&post.permalink||'',createdAt:new Date().toISOString()});cToast('Задача «перезалить пробным» создана')}};

// мост пишет публикации пачками — склеиваем частые обновления в одно
// вся статистика публикаций — одним документом pstats/ko (мост собирает сводку), а не сотнями документов posts
let mt=null,seen1=false;if(FB.can('ko'))FB.watchDoc('pstats/ko',d=>{POSTS=((d&&d.rows)||[]).map(r=>({...r,client:'ko',_doc:r.id}));clearTimeout(mt);mt=setTimeout(merge,seen1?1500:0);seen1=true});
// блог Роберта (@ku_chard): публикации из Instagram Login (мост пишет pstats/ku) дописываются к старой выгрузке RAW
let POSTS_KU=[],mtk=null;
function mergeKU(){if(typeof RAW==='undefined'||!RAW)return;const idx={};RAW.forEach((r,i)=>{if(r[1])idx[r[1]]=i});
  window.__thumbs=window.__thumbs||{};
  POSTS_KU.filter(p=>p.type==='REELS'||!p.type).forEach(p=>{const c=code(p.permalink);if(!c)return;
    const row=[p.date+' '+(p.time||'00:00'),c,(p.cap||'').split('\n')[0].slice(0,140),p.views??null,p.reach??null,p.likes??null,p.com??null,p.sh??null,p.sv??null,p.avg??null,null,null,''];
    if(c in idx){const old=RAW[idx[c]];[3,4,5,6,7,8,9].forEach(k=>{if(row[k]!=null)old[k]=row[k]})}else{RAW.push(row);idx[c]=RAW.length-1}
    if(p.thumb)window.__thumbs[c]=p.thumb});
  RAW.sort((a,b)=>a[0].localeCompare(b[0]));
  if(typeof BLOG==='undefined'||!BLOG)window.BLOG={img:'',tr:''};
  PROJ.ku=buildKU();PROJ.ku.posts=PROJ.ku.posts.filter(p=>!p.demo);PROJ.ku.src='Данные: Instagram API (вход через Instagram, без Facebook), мост обновляет раз в час. Подписки с ролика Instagram не отдаёт.';
  PROJ.ku.posts.forEach((p,i)=>{p.i=i;const th=window.__thumbs;if(!p.img&&th[p.code])p.img=th[p.code]});
  if(CUR==='ku'){P=PROJ.ku;try{renderLenses();renderRows();renderFormats()}catch(e){console.warn('кабина ku',e)}}
  pill()}
if(FB.can('ku'))FB.watchDoc('pstats/ku',d=>{POSTS_KU=(d&&d.rows)||[];clearTimeout(mtk);mtk=setTimeout(mergeKU,800)});
const rc=window.renderCRM;window.renderCRM=function(){rc();pill()};
setInterval(pill,60000);
})();
