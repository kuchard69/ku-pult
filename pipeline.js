/* KU Пульт — конвейер роликов: папка монтажёра на Диске → проверка → оформление → контент-план */
(function(){
let PIPE=[];
TT2.pipe='Конвейер роликов';
const STAGES=[['found','Найден'],['download','Скачан'],['check','Не повтор'],['transcribe','Расшифрован'],['subs','Субтитры проверены'],['design','Оформлен'],['plan','В плане'],['done','Готов']];
const KO_FOLDER='https://drive.google.com/drive/folders/1U-ENGxwE_adJUgwC3nKNFoWCusJdzejn';
const SA='firebase-adminsdk-fbsvc@ku-pult.iam.gserviceaccount.com';
FB.scoped('pipe',l=>{PIPE=l;if(VIEW==='pipe')renderPipe()});
let INV={};if(isOwner())FB.watch('pipe_index',l=>{INV={};l.forEach(x=>INV[x._doc||x.id]=x);if(VIEW==='pipe')renderPipe()});
else (FB.allowed||[]).forEach(id=>FB.watchDoc('pipe_index/'+id,d=>{if(d)INV[id]=d;else delete INV[id];if(VIEW==='pipe')renderPipe()}));
const longD=d=>new Date(d+'T12:00').toLocaleDateString('ru-RU',{day:'numeric',month:'long'});const short=n=>String(n||'').replace(/\.(mp4|mov|m4v)$/i,'');
const ago=s=>s?new Date(s).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';

window.renderPipe=function(){const el=document.getElementById('pipewrap');if(!el)return;
  const c=(typeof CL!=='undefined'&&CL[CUR])||{};const cfg=c.pipe||{},st=c.pipeState||{};
  const mine=PIPE.filter(p=>p.client===CUR).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  const work=mine.filter(p=>!['done','dup','error','skip'].includes(p.stage)),done=mine.filter(p=>p.stage==='done'),bad=mine.filter(p=>['dup','error'].includes(p.stage)),skipped=mine.filter(p=>p.stage==='skip');
  const reels=(typeof LIVE!=='undefined'&&LIVE)?LIVE.filter(r=>(r.client||'ko')===CUR):[];
  const act=work.find(p=>p.stage!=='found');const today=new Date().toISOString().slice(0,10);
  const plan=reels.filter(r=>r.status==='plan'),posted=reels.filter(r=>r.status==='posted'),toApprove=reels.filter(r=>r.auto&&!r.approved&&r.status==='plan');const nextD=plan.map(r=>r.date).filter(d=>d&&d>=today).sort()[0],late=plan.filter(r=>r.date&&r.date<today).length;
  el.innerHTML=`
  <div class="panel glass"><div class="ph"><div><h2>Конвейер роликов</h2><div class="sub">Монтажёр кладёт готовые ролики в папку на Google Диске. Мозг на Маке сам их находит, проверяет на повтор, расшифровывает, читает субтитры на ошибки, пишет название, обложку и подпись по промптам и ставит в сетку выкладки. На каждый ролик — задача «Утвердить» с обложкой</div></div></div>
   <div class="pipecfg">
    <label>Папка монтажёра на Google Диске<input id="pp_folder" value="${esc(cfg.folder||(CUR==='ko'?KO_FOLDER:''))}" placeholder="Ссылка на папку с готовыми роликами"></label>
    <label>или папка на Маке (Google Drive для компьютера)<input id="pp_local" value="${esc(cfg.local||'')}" placeholder="/Users/…/Google Drive/Мой диск/…/готовые"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
     <button class="btn" type="button" id="pp_save">${cfg.on?'Сохранить':'Включить конвейер'}</button>
     ${cfg.on?'<button class="btn ghost" type="button" id="pp_scan">Проверить папку сейчас</button><button class="btn ghost" type="button" id="pp_off">Выключить</button>':''}
    </div>
    <p class="m" style="margin-top:8px">${cfg.on?`Включён. Папка проверяется только по кнопке — нажми, когда монтажёр скажет, что залил. Последняя проверка: ${esc(ago(st.scannedAt)||'ещё не было')}${st.found!=null?` · видео в папке: ${st.found}`:''}${st.new?` · новых: ${st.new}`:''}`:'Выключен'}</p>
    ${st.driveError?`<div class="pipewarn"><b>Диск пока не пускает мозг.</b> Нужно два шага: 1) в Google Cloud проекта ku-pult включить Google Drive API; 2) открыть доступ к папке «готовые» (только просмотр) для адреса <code>${SA}</code>. Пока это не сделано, можно указать папку на Маке</div>`:''}
   </div></div>

  <div class="kpis">
   <div class="kpi glass"><div class="k">В очереди конвейера</div><div class="v">${work.length}</div><div class="s">${act?'сейчас: '+esc(short(act.name))+' — '+esc(act.stageText||''):work.length?'ждут, когда мост освободится':'очередь пуста'}</div></div>
   <div class="kpi glass clk" data-go="tasks"><div class="k">Ждут утверждения</div><div class="v">${toApprove.length}</div><div class="s">из ${plan.length} в плане · утверди в карточке ролика или закрой задачу «Утвердить Б-…»</div></div>
   <div class="kpi glass clk" data-go="queue"><div class="k">В плане</div><div class="v">${plan.length}</div><div class="s">${nextD?'ближайший '+esc(longD(nextD)):'—'}${late?` · <span class="pbad">просрочено ${late}</span>`:''}</div></div>
   <div class="kpi glass clk" data-go="queue"><div class="k">Выложено</div><div class="v">${posted.length}</div><div class="s">отмечается само по Instagram или кнопкой «Выложил»</div></div>
  </div>
  ${bad.length?`<div class="panel glass"><h3>Нужен твой взгляд</h3>${bad.map(row).join('')}</div>`:''}
  ${invHTML(reels,mine,cfg)}
  <div class="panel glass"><h3>Как контролируется выкладка</h3><ol class="m pipehow">
   <li>Ролик прошёл конвейер — он в Складе со статусом «в плане», датой и временем, и в задачах «Утвердить Б-xxx» с мини-обложкой</li>
   <li>Утверждаешь в задаче или правишь обложку и подпись в карточке ролика</li>
   <li>После публикации жмёшь в карточке «Выложил» — ролик уходит в «Выложено», дата фиксируется, повторно его не предложит</li>
   <li>Просроченные (дата прошла, а «Выложил» не нажато) подсвечиваются красным в Складе и на Обзоре</li>
   <li>Когда подключим Instagram через Мак, отметка «выложен» будет ставиться сама по факту публикации</li></ol></div>`;
  const save=async upd=>{await FB.update('clients/'+(c._doc||CUR),{pipe:{...cfg,...upd}});cToast('Сохранено')};
  el.querySelector('#pp_save').onclick=()=>save({folder:el.querySelector('#pp_folder').value.trim(),local:el.querySelector('#pp_local').value.trim(),on:true});
  const sc=el.querySelector('#pp_scan');if(sc){sc.insertAdjacentHTML('afterend','<span class="m scst" id="pp_scanst"></span>');sc.onclick=async()=>{const jid='scan_'+Date.now();sc.disabled=true;sc.textContent='Проверяю…';
    await FB.set('jobs/'+jid,{type:'scan',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});if(typeof online==='function'&&!online())cToast('Мак не в сети — проверка начнётся, когда он включится');
    const tick=setInterval(()=>{const j=(window.__JOBS||[]).find(x=>x.id===jid);const st=document.getElementById('pp_scanst');if(!j)return;
      if(st)st.textContent=j.status==='done'?(j.result||'Готово'):j.status==='error'?('Ошибка: '+(j.error||'')):(j.stage||'в очереди');
      if(j.status==='done'||j.status==='error'){clearInterval(tick);cToast(j.status==='done'?j.result:'Проверка не удалась');const b=document.getElementById('pp_scan');if(b){b.disabled=false;b.textContent='Проверить папку сейчас'}}},1500)}}
  const off=el.querySelector('#pp_off');if(off)off.onclick=()=>save({on:false});
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goView(b.dataset.go));
  el.querySelectorAll('[data-preel]').forEach(b=>b.onclick=e=>{if(e.target.closest('a'))return;if(typeof openLive==='function')openLive(b.dataset.preel)});
  el.querySelectorAll('[data-of]').forEach(b=>b.onclick=()=>{OF=b.dataset.of;renderPipe()});
  el.querySelectorAll('details[data-fold]').forEach(d=>d.ontoggle=()=>{d.open?OPEN.add(d.dataset.fold):OPEN.delete(d.dataset.fold)});
  el.querySelectorAll('[data-ftog]').forEach(b=>b.onclick=async e=>{e.preventDefault();const n=b.dataset.ftog,exs=new Set(cfg.exclude||[]);exs.has(n)?exs.delete(n):exs.add(n);await save({exclude:[...exs]})});
  el.querySelectorAll('[data-pretry]').forEach(b=>b.onclick=async e=>{e.stopPropagation();await FB.update('pipe/'+b.dataset.pretry,{stage:'found',stageText:'в очереди заново'});cToast('Поставил в очередь')});
};
// материал по папкам съёмочных дней: каждое видео с обложкой, ориентацией и статусом
let OF='all';const OPEN=new Set();
function invHTML(reels,mine,cfg){const inv=INV[CUR];if(!inv||!inv.folders)return `<div class="panel glass"><h3>Материал по съёмочным дням</h3><p class="m">Опись появится после первой проверки папки монтажёра</p></div>`;
  const byId={};reels.forEach(r=>{const m=String(r.drive||'').match(/\/d\/([\w-]{10,})/);if(m)byId[m[1]]=r});
  const pById={};mine.forEach(p=>pById[p.fid]=p);const ex=new Set(cfg.exclude||[]);
  const ori=x=>x.w&&x.h?(x.w>x.h?'h':'v'):'v';
  const stOf=x=>{const r=byId[x.id];if(r)return r.status==='posted'?['posted','выложен'+(r.postedDate&&/\d/.test(r.postedDate)?' '+r.postedDate:'')]:r.status==='plan'?(r.date&&r.date<new Date().toISOString().slice(0,10)?['bad','просрочен: план был '+longD(r.date)]:['plan','в плане · '+(r.date?longD(r.date)+(r.time?' '+r.time:''):'без даты')+(r.movedFrom?' · перенесён с '+longD(r.movedFrom.slice(0,10)):'')]):['skip','не берём'];
    const p=pById[x.id];if(!p)return ['none','не разобран'];if(p.stage==='found')return ['queue','в очереди конвейера'];if(p.stage==='skip')return ['skip',p.stageText||'пропущен'];if(p.stage==='dup')return ['bad',p.stageText];if(p.stage==='error')return ['bad','ошибка, нажми «Обработать заново»'];if(p.stage==='done')return ['plan','готов'];return ['work',p.stageText||'обрабатывается']};
  let tv=0,tin=0;const all=inv.folders.map(f=>({...f,files:f.files.filter(x=>OF==='all'||ori(x)===OF)})).filter(f=>f.files.length);
  const rows=all.map(f=>{const c={posted:0,plan:0,skip:0,none:0,queue:0,work:0,bad:0};let v=0,h=0;f.files.forEach(x=>{c[stOf(x)[0]]++;ori(x)==='h'?h++:v++});
    const real=f.files.filter(x=>!(pById[x.id]&&pById[x.id].stage==='skip')).length,inS=f.files.filter(x=>byId[x.id]).length;tv+=real;tin+=inS;const cov=real?Math.round(inS*100/real):100;
    const off=ex.has(f.name);
    return `<details class="invrow" data-fold="${esc(f.name)}" ${OPEN.has(f.name)?'open':''}><summary><div class="invh"><b>${esc(f.name)}</b><span class="invpct"><span class="pnum ${cov===100?'ok':cov>=50?'':'bad'}">${cov}%</span><em>в Складе</em></span></div>
     <div class="invbar">${[['posted',c.posted],['plan',c.plan],['work',c.work+c.queue],['skip',c.skip],['none',c.none+c.bad]].map(([k,n])=>n?`<i class="${k}" style="flex:${n}"></i>`:'').join('')}</div>
     <small>${f.files.length} видео${h?` (вертикальных ${v}, горизонтальных ${h})`:''} · в Складе ${inS}: выложено ${c.posted}, в плане ${c.plan}, не берём ${c.skip}${c.queue+c.work?` · в конвейере ${c.queue+c.work}`:''}${c.none?` · <span class="pbad">не разобрано ${c.none}</span>`:''}${off?' · <span class="pbad">папка выключена из конвейера</span>':''}</small></summary>
     <div class="invfiles">${f.files.map(x=>{const r=byId[x.id],p=pById[x.id],[k,t]=stOf(x),th=(r&&r.thumb)||(p&&p.thumb)||'';
       return `<div class="invf${r?' clk':''}" ${r?`data-preel="${esc(r.key)}"`:''}>${th?`<img src="${esc(th)}" alt="" class="${ori(x)}">`:`<span class="invph ${ori(x)}"></span>`}
        <div class="invft"><b>${r?esc(r.id+' · '+(r.name||String(r.about||'').slice(0,60))):esc(short(x.name))}</b><span class="ist ${k}">${esc(t)}</span><small>${ori(x)==='h'?'горизонтальное':'вертикальное'}${x.dur?' · '+x.dur+' с':''} · <a href="https://drive.google.com/file/d/${esc(x.id)}/view" target="_blank" rel="noopener">открыть на Диске</a></small></div></div>`}).join('')}</div>
     ${isOwner()?`<button class="btn ghost invtog" type="button" data-ftog="${esc(f.name)}">${off?'Включить папку в конвейер':'Не брать эту папку в конвейер'}</button>`:''}</details>`}).join('');
  const cov=tv?Math.round(tin*100/tv):0,noDrive=reels.filter(r=>!/\/d\//.test(r.drive||'')).length;
  return `<div class="panel glass"><div class="ph"><div><h3>Материал по съёмочным дням</h3><div class="sub">Каждая папка монтажёра на Диске со всеми видео и их статусом. Опись от ${esc(ago(inv.at))}. Нажми на папку, чтобы раскрыть</div></div><span class="pnum invtot">${cov}%</span></div>
   <p class="rformula">Процент у папки — какая доля её видео уже заведена в Склад: у ролика есть номер Б-xxx, статус и дата. Это не про монтаж: в папке монтажёра лежит уже смонтированное. Всего оцифровано ${cov}% = ${tin} видео, которые есть в Складе ÷ ${tv} видео в папках × 100. Пропущенные конвейером (исходники, горизонтальные) не считаются${noDrive?`. Ещё ${noDrive} роликов Склада без ссылки на Диск — их нет в описи`:''}</p>
   <div class="rtabs">${[['all','Все'],['v','Вертикальные'],['h','Горизонтальные']].map(([k,t])=>`<button type="button" data-of="${k}" class="${OF===k?'on':''}">${t}</button>`).join('')}</div>
   <div class="invleg"><span><i class="posted"></i>выложено</span><span><i class="plan"></i>в плане</span><span><i class="work"></i>в конвейере</span><span><i class="skip"></i>не берём или пропущено</span><span><i class="none"></i>не разобрано</span></div>
   <div class="invlist">${rows||'<p class="m">В этой выборке пусто</p>'}</div></div>`}
function row(p){const i=STAGES.findIndex(s=>s[0]===p.stage),r=p.reel&&typeof LIVE!=='undefined'&&LIVE?LIVE.find(x=>x.key===p.reel):null,issues=(p.subs&&p.subs.issues)||[];
  return `<div class="piperow${r?' clk':''}" ${r?`data-preel="${esc(r.key)}"`:''}>
   ${r&&r.thumb?`<img src="${esc(r.thumb)}" alt="">`:'<span class="pipeph"></span>'}
   <div class="pipebody"><b>${r?esc(r.id+' · '+(r.name||'')):esc(p.name)}</b><small>${esc(p.folder||'')}${p.dur?' · '+p.dur+' с':''}</small>
    <div class="pipesteps">${STAGES.map((s,k)=>`<i class="${p.stage==='done'||k<i?'ok':k===i?'now':''}" title="${s[1]}"></i>`).join('')}</div>
    <span class="${p.stage==='error'||p.stage==='dup'?'pipebad':'m'}">${esc(p.stageText||'')}</span>
    ${issues.length?`<div class="pipeissues">${issues.slice(0,6).map(x=>`<div>${esc(String(x.sec??''))} с · «${esc(x.onScreen||'')}» → «${esc(x.should||'')}» <span class="m">${esc(x.why||'')}</span></div>`).join('')}</div>`:''}
   </div>
   ${p.stage==='error'||p.stage==='dup'||p.stage==='skip'?`<button class="btn ghost" type="button" data-pretry="${esc(p._doc||p.id)}">Обработать заново</button>`:''}
  </div>`}

// карточка ролика: посмотреть видео прямо в пульте (плеер Google Диска, без скачивания)
const ol=window.openLive;if(ol)window.openLive=function(key){ol(key);const r=(LIVE||[]).find(x=>x.key===key),d=document.getElementById('drawer');if(!r||!d)return;
  if(isOwner()){const hh=d.querySelector('.dhead');if(hh&&!d.querySelector('#lv_edit'))hh.insertAdjacentHTML('afterend','<div class="sec"><button class="btn ghost" type="button" id="lv_edit">Изменить ролик</button></div>');const eb=d.querySelector('#lv_edit');if(eb)eb.onclick=()=>editReel(key)}const m=String(r.drive||'').match(/\/d\/([\w-]{10,})/);if(!m)return;
  const h=d.querySelector('.dhead');if(!h)return;
  if(r.stats){const t=r.stats,f=n=>n==null?'—':Number(n).toLocaleString('ru-RU');const er=t.reach?((t.sv||0)+(t.sh||0))*1000/t.reach:0;
    h.insertAdjacentHTML('afterend',`<div class="sec"><h4>Статистика Instagram</h4><div class="lvst">${[['Просмотры',t.views],['Охват',t.reach],['Лайки',t.likes],['Комментарии',t.com],['Репосты',t.sh],['Сохранения',t.sv],['Подписки',t.fol],['Ср. просмотр, с',t.avg]].map(([k,v])=>`<div><b>${f(v)}</b><small>${k}</small></div>`).join('')}</div>
     <p class="m" style="margin-top:6px">Вышел ${esc(r.postedAt?new Date(r.postedAt).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'}):r.postedDate||'')}${r.postCount>1?' · выходил '+r.postCount+' раза, показан лучший выход':''} · сохранения и репосты на 1000 охвата: ${er.toFixed(1)} · данные Meta Business Suite от ${esc(r.statsAt?new Date(r.statsAt).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'')}</p></div>`)}
  h.insertAdjacentHTML('afterend',`<div class="sec"><h4>Видео</h4><div class="lvplay" id="lv_play"><button class="btn ghost" type="button">Смотреть видео</button><small>Откроется плеер Google Диска. Видно тем, у кого есть доступ к папке монтажёра</small></div>${r.movedFrom?`<p class="m" style="margin-top:8px;color:var(--bad)">Перенесён с ${esc(r.movedFrom)}: дата прошла, «Выложил» не нажато. Перед выкладкой проверь профиль</p>`:''}</div>`);
  d.querySelector('#lv_play button').onclick=()=>{d.querySelector('#lv_play').innerHTML=`<iframe src="https://drive.google.com/file/d/${m[1]}/preview" allow="autoplay" allowfullscreen></iframe>`}};
// правка ролика: всё, что видно в карточке, можно поменять
function editReel(key){const r=(LIVE||[]).find(x=>x.key===key);if(!r)return;const d=document.getElementById('drawer');const rub=((CL[CUR]||{}).passport||{}).rubrics||[];
  const fl=[...new Set(LIVE.map(x=>x.format).filter(Boolean))];
  d.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${esc(r.id)} — правка</h3></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="ctl"><label>Название<input id="e_n" value="${esc(r.name||'')}"></label>
    <div class="grid2" style="gap:10px"><label>Статус<select id="e_s">${[['plan','в плане'],['posted','выложен'],['skip','не берём']].map(([k,t])=>`<option value="${k}" ${r.status===k?'selected':''}>${t}</option>`).join('')}</select></label>
     <label>Тип<select id="e_t">${['Основной','Пробный'].map(x=>`<option ${r.type===x?'selected':''}>${x}</option>`).join('')}</select></label></div>
    <div class="grid2" style="gap:10px"><label>Дата выкладки<input id="e_d" type="date" value="${esc(r.date||'')}"></label><label>Время (Дубай)<input id="e_tm" type="time" value="${esc(r.time||'')}"></label></div>
    <label>Выйти не позже (необязательно)<input id="e_dl" type="date" value="${esc(r.deadline||'')}"><small class="m">Если у ролика есть крайний срок — например, к событию или по договорённости. Просроченный ролик со сроком встаёт в ближайший слот, остальные сдвигаются. Без срока ролик ставится туда, где не нарушает правило «через 5»</small></label>
    <div class="grid2" style="gap:10px"><label>Рубрика<select id="e_r"><option value="">Без рубрики</option>${rub.map(x=>`<option ${r.rubric===x.name?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>
     <label>Формат<input id="e_f" list="e_fl" value="${esc(r.format||'')}"><datalist id="e_fl">${fl.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label></div>
    <label>Текст на обложке<textarea id="e_l" rows="2">${esc([r.w,r.l].filter(Boolean).join(' '))}</textarea></label>
    <label>Подпись<textarea id="e_c" rows="6">${esc(r.cap||'')}</textarea></label>
    <label>О чём ролик<textarea id="e_core" rows="3">${esc(r.core||r.about||'')}</textarea></label>
    <label>Пометки<textarea id="e_note" rows="2">${esc(r.note||'')}</textarea></label>
    <div style="display:flex;gap:8px"><button class="btn" type="button" id="e_save">Сохранить</button><button class="btn ghost" type="button" id="e_back">Отмена</button></div></div>`;
  d.hidden=false;const g=x=>document.getElementById(x);g('dClose').onclick=closeCard;g('e_back').onclick=()=>openLive(key);
  g('e_save').onclick=async()=>{const st=g('e_s').value;const upd={name:g('e_n').value.trim(),status:st,type:g('e_t').value,date:g('e_d').value,time:g('e_tm').value,rubric:g('e_r').value,format:g('e_f').value.trim(),w:'',l:g('e_l').value.trim(),cap:g('e_c').value,core:g('e_core').value.trim(),note:g('e_note').value.trim(),deadline:g('e_dl').value};
    if(st==='posted'&&r.status!=='posted')upd.postedAt=new Date().toISOString();if(upd.date!==r.date)upd.movedFrom='';
    await FB.update('reels/'+key,upd);cToast('Ролик сохранён');setTimeout(()=>openLive(key),300)}}

// плашка с датой статистики сверху страницы
function statsPill(){const c=(typeof CL!=='undefined'&&CL[CUR])||{},s=c.statsSync;const el=document.querySelector('main>.top .pill');if(el&&s)el.textContent='Склад и очередь — живые · статистика Instagram на '+new Date(s.at).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}
const rc=window.renderCRM;window.renderCRM=function(){rc();statsPill();if(VIEW==='pipe')renderPipe()};
if(VIEW==='pipe')renderPipe();
})();
