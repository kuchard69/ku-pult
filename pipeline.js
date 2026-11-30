/* KU Пульт — конвейер роликов: папка монтажёра на Диске → проверка → оформление → контент-план */
(function(){
let PIPE=[];
TT2.pipe='Конвейер роликов';
const STAGES=[['found','Найден'],['download','Скачан'],['check','Не повтор'],['transcribe','Расшифрован'],['subs','Субтитры проверены'],['design','Оформлен'],['plan','В плане'],['done','Готов']];
const KO_FOLDER='https://drive.google.com/drive/folders/1U-ENGxwE_adJUgwC3nKNFoWCusJdzejn';
const SA='firebase-adminsdk-fbsvc@ku-pult.iam.gserviceaccount.com';
FB.watch('pipe',l=>{PIPE=l;if(VIEW==='pipe')renderPipe()});
const ago=s=>s?new Date(s).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';

window.renderPipe=function(){const el=document.getElementById('pipewrap');if(!el)return;
  const c=(typeof CL!=='undefined'&&CL[CUR])||{};const cfg=c.pipe||{},st=c.pipeState||{};
  const mine=PIPE.filter(p=>p.client===CUR).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
  const work=mine.filter(p=>!['done','dup','error','skip'].includes(p.stage)),done=mine.filter(p=>p.stage==='done'),bad=mine.filter(p=>['dup','error'].includes(p.stage)),skipped=mine.filter(p=>p.stage==='skip');
  const reels=(typeof LIVE!=='undefined'&&LIVE)?LIVE.filter(r=>(r.client||'ko')===CUR):[];
  const plan=reels.filter(r=>r.status==='plan'),posted=reels.filter(r=>r.status==='posted'),toApprove=reels.filter(r=>r.auto&&!r.approved&&r.status==='plan');
  el.innerHTML=`
  <div class="panel glass"><div class="ph"><div><h2>Конвейер роликов</h2><div class="sub">Монтажёр кладёт готовые ролики в папку на Google Диске. Мозг на Маке сам их находит, проверяет на повтор, расшифровывает, читает субтитры на ошибки, пишет название, обложку и подпись по промптам и ставит в сетку выкладки. На каждый ролик — задача «Утвердить» с обложкой</div></div></div>
   <div class="pipecfg">
    <label>Папка монтажёра на Google Диске<input id="pp_folder" value="${esc(cfg.folder||(CUR==='ko'?KO_FOLDER:''))}" placeholder="Ссылка на папку с готовыми роликами"></label>
    <label>или папка на Маке (Google Drive для компьютера)<input id="pp_local" value="${esc(cfg.local||'')}" placeholder="/Users/…/Google Drive/Мой диск/…/готовые"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:6px">
     <button class="btn" type="button" id="pp_save">${cfg.on?'Сохранить':'Включить конвейер'}</button>
     ${cfg.on?'<button class="btn ghost" type="button" id="pp_scan">Проверить папку сейчас</button><button class="btn ghost" type="button" id="pp_off">Выключить</button>':''}
    </div>
    <p class="m" style="margin-top:8px">${cfg.on?`Включён. Последняя проверка: ${esc(ago(st.scannedAt)||'ещё не было')}${st.found!=null?` · видео в папке: ${st.found}`:''}${st.new?` · новых: ${st.new}`:''}`:'Выключен'}</p>
    ${st.driveError?`<div class="pipewarn"><b>Диск пока не пускает мозг.</b> Нужно два шага: 1) в Google Cloud проекта ku-pult включить Google Drive API; 2) открыть доступ к папке «готовые» (только просмотр) для адреса <code>${SA}</code>. Пока это не сделано, можно указать папку на Маке</div>`:''}
   </div></div>

  <div class="kpis">
   <div class="kpi glass"><div class="k">В работе у конвейера</div><div class="v">${work.length}</div><div class="s">${work[0]?esc(work[0].stageText||''):'очередь пуста'}</div></div>
   <div class="kpi glass clk" data-go="tasks"><div class="k">Ждут утверждения</div><div class="v">${toApprove.length}</div><div class="s">задачи «Утвердить»</div></div>
   <div class="kpi glass clk" data-go="queue"><div class="k">В плане</div><div class="v">${plan.length}</div><div class="s">ближайший ${esc(plan.map(r=>r.date).sort()[0]?ruDate(plan.map(r=>r.date).sort()[0]):'—')}</div></div>
   <div class="kpi glass clk" data-go="queue"><div class="k">Выложено</div><div class="v">${posted.length}</div><div class="s">отмечается в Складе кнопкой «Выложил»</div></div>
  </div>

  ${work.length?`<div class="panel glass"><h3>Сейчас обрабатывается</h3>${work.map(row).join('')}</div>`:''}
  ${bad.length?`<div class="panel glass"><h3>Нужен твой взгляд</h3>${bad.map(row).join('')}</div>`:''}
  ${skipped.length?`<div class="panel glass"><h3>Пропущено</h3>${skipped.map(row).join('')}</div>`:''}
  <div class="panel glass"><h3>Готово</h3>${done.map(row).join('')||'<p class="m">Пока ничего. Как только монтажёр положит новый ролик в папку, он появится здесь</p>'}</div>
  <div class="panel glass"><h3>Как контролируется выкладка</h3><ol class="m pipehow">
   <li>Ролик прошёл конвейер — он в Складе со статусом «в плане», датой и временем, и в задачах «Утвердить Б-xxx» с мини-обложкой</li>
   <li>Утверждаешь в задаче или правишь обложку и подпись в карточке ролика</li>
   <li>После публикации жмёшь в карточке «Выложил» — ролик уходит в «Выложено», дата фиксируется, повторно его не предложит</li>
   <li>Просроченные (дата прошла, а «Выложил» не нажато) подсвечиваются красным в Складе и на Обзоре</li>
   <li>Когда подключим Instagram через Мак, отметка «выложен» будет ставиться сама по факту публикации</li></ol></div>`;
  const save=async upd=>{await FB.update('clients/'+(c._doc||CUR),{pipe:{...cfg,...upd}});cToast('Сохранено')};
  el.querySelector('#pp_save').onclick=()=>save({folder:el.querySelector('#pp_folder').value.trim(),local:el.querySelector('#pp_local').value.trim(),on:true});
  const sc=el.querySelector('#pp_scan');if(sc)sc.onclick=async()=>{await FB.set('jobs/scan_'+Date.now(),{type:'scan',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});cToast('Мозг проверяет папку')};
  const off=el.querySelector('#pp_off');if(off)off.onclick=()=>save({on:false});
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>goView(b.dataset.go));
  el.querySelectorAll('[data-preel]').forEach(b=>b.onclick=()=>{if(typeof openLive==='function'){goView('queue');openLive(b.dataset.preel)}});
  el.querySelectorAll('[data-pretry]').forEach(b=>b.onclick=async e=>{e.stopPropagation();await FB.update('pipe/'+b.dataset.pretry,{stage:'found',stageText:'в очереди заново'});cToast('Поставил в очередь')});
};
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

const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='pipe')renderPipe()};
if(VIEW==='pipe')renderPipe();
})();
