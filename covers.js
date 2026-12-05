/* KU Пульт — обложки в карточке ролика (инструкция v5).
   Варианты текста (белая часть + салатовый акцент) → «Создать обложку» → мост на Маке берёт кадр из ролика и собирает обложку
   по спецификации → превью, «Скачать», «Переделать» с пометкой (пометка уходит в «Правила обложек.md»), «Утвердить».
   Пока кнопку не нажали, новая обложка не делается */
(function(){
const ST={ready:['готова (импорт v5)','good'],review:['на проверке','wait'],approved:['утверждена','good']};
const JOBST={requested:'жду мост на Маке…',working:'собираю обложку…',error:'ошибка'};
let timer=null;
const TPLN={classic:'Классика',side:'Колонка сбоку',dark:'Тёмный на светлом',empty:'Текст в пустом месте',behind:'Слово за спиной',tags:'Ценники',scene:'Сцена',object:'Предмет'};
// На iPhone ссылка «скачать» на картинку не сохраняет её в Фото: Safari просто мигает. Работает системное меню «Поделиться» —
// в нём есть «Сохранить изображение». Файл готовим заранее, чтобы меню открылось сразу по нажатию (Safari требует это в момент касания)
function dataFile(url,name){try{const [h,b]=url.split(',');const bin=atob(b),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return new File([u],name,{type:(h.match(/data:([^;]+)/)||[])[1]||'image/jpeg'})}catch(_){return null}}
function saveFile(file,url){
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file]}).catch(e=>{if(e&&e.name!=='AbortError')cToast('Не открылось меню сохранения')});return}
  const a=document.createElement('a');a.href=file?URL.createObjectURL(file):url;a.download=file?file.name:'обложка.jpg';document.body.append(a);a.click();a.remove()}
window.saveFile=saveFile;window.dataFile=dataFile;
async function job(type,key,extra){const jid='cv_'+Date.now().toString(36);
  await FB.set('jobs/'+jid,{type,reel:key,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...(extra||{})});return jid}
function poll(key,jid,done){clearInterval(timer);let n=0;
  timer=setInterval(async()=>{n++;if(n>150||!document.getElementById('cvpanel')){clearInterval(timer);return}
    const j=await FB.get('jobs/'+jid).catch(()=>null);const s=document.getElementById('cvst');
    if(j&&s)s.textContent=j.status==='error'?'Ошибка: '+(j.error||''):j.stage||(j.status==='queued'?'жду мост на Маке…':j.status==='done'?'готово':'');
    if(j&&(j.status==='done'||j.status==='error')){clearInterval(timer);done(j)}},2500)}
async function panel(key){const sec=[...document.querySelectorAll('#drawer .sec')].find(s=>(s.querySelector('h4')||{}).textContent==='Обложка');if(!sec)return;
  const r=await FB.get('reels/'+key).catch(()=>null)||{};const c=await FB.get('covers/'+key).catch(()=>null);
  const cj=r.coverJob||{},opts=r.coverOptions||[],st=ST[r.coverStatus]||(c&&c.data?['есть','good']:null);
  let selW=cj.w||r.w||'',selL=cj.l||r.l||'';
  const busy=cj.status==='requested'||cj.status==='working';
  sec.id='cvpanel';
  sec.innerHTML=`<h4>Обложка</h4>
   <div class="covrow"><div class="cv2 cvbig">${c&&c.data?`<img src="${c.data}" alt="Обложка">`:'<div class="cvnone">Обложки ещё нет</div>'}</div>
    <div class="cvside">${st?`<span class="pill v-${st[1]}">${st[0]}</span>`:''}
     <p class="m">На обложке: <b class="cw">${esc(selW)}</b> <b class="cl">${esc(selL)}</b></p>
     ${(cj.warn||[]).length?`<ul class="cvwarn">${cj.warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>`:''}
     ${cj.status==='error'?`<p class="bad">Не собралась: ${esc(cj.error||'')}</p>`:''}
     <p class="m" id="cvst">${busy?JOBST[cj.status]:''}</p>
     <div class="cvbtns">${c&&c.data?'<button class="btn ghost" type="button" id="cvdl">Скачать обложку</button>':''}
      ${c&&c.data&&r.coverStatus!=='approved'?'<button class="btn" type="button" id="cvok">Утвердить</button>':''}
      ${c&&c.data?'<button class="btn ghost" type="button" id="cvre">Переделать</button>':''}${c&&c.data?'<button class="btn ghost" type="button" id="cvedit2">Править</button>':''}</div>
     <div id="cvredo" hidden><textarea id="cvnote" rows="3" placeholder="Что поправить: кадр поживее, текст наверх, крупнее акцент, другой текст… Пометка запомнится в правилах обложек"></textarea><button class="btn" type="button" id="cvgo2">Переделать с пометкой</button></div>
    </div></div>
   ${r.type!=='Основной'&&!(c&&c.data)?'<p class="m cvtrial">Это пробный ролик: Instagram показывает его тем, кто не подписан, в сетке профиля его нет — обложка не нужна. Если переведёшь в основные, сделай её здесь</p>':''}
   <div class="cvopts"><div class="cvoh"><b>Варианты текста</b><button class="btn ghost" type="button" id="cvgen">${opts.length?'Ещё варианты':'Предложить варианты'}</button></div>
    ${opts.map((o,i)=>`<button type="button" class="cvopt${o.w===selW&&o.l===selL?' on':''}" data-o="${i}"><span><b class="cw">${esc(o.w)}</b> <b class="cl">${esc(o.l)}</b></span><small>${esc(TPLN[o.tpl]||'Классика')} · ${esc(o.why||'')}</small>${o.prompt?`<small class="cvpr">Промпт генерации: ${esc(o.prompt)}</small>`:''}</button>`).join('')||`<p class="m">${r.transcript?'Claude предложит 3–5 вариантов по «Промпту заголовков»':'У ролика нет расшифровки — варианты можно написать самому ниже'}</p>`}
    <div class="cvown"><b>Свой вариант</b><label class="cvtpl">Шаблон<select id="cvtpl">${Object.entries(TPLN).map(([k,v])=>`<option value="${k}"${k===(cj.tpl||'classic')?' selected':''}>${v}${['scene','object'].includes(k)?' — нужен свой фон (ниже)':k==='empty'?' — пока как «Классика»':''}</option>`).join('')}</select></label><label>Белая часть<textarea id="cvw" rows="2">${esc(selW)}</textarea></label><label>Салатовый акцент<textarea id="cvl" rows="2">${esc(selL)}</textarea></label></div>
    <button class="btn ghost cvedbtn" type="button" id="cvedit">Редактор обложки — как в «Фото» на iPhone</button>
    <button class="btn" type="button" id="cvgo" ${busy?'disabled':''}>${c&&c.data?'Пересобрать обложку с этим текстом':'Создать обложку'}</button>
   </div>`;
  const g=id=>document.getElementById(id);
  const P={...(cj.params||{})};bindEd(sec,P,key);
  sec.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const o=opts[+b.dataset.o];g('cvw').value=o.w;g('cvl').value=o.l;if(o.tpl&&g('cvtpl'))g('cvtpl').value=o.tpl;if(o.word){P.word=o.word;const wi=sec.querySelector('[data-p="word"]');if(wi)wi.value=o.word}if(o.tags&&(o.tags.old||o.tags.new)){P.tags={...(P.tags||{}),...o.tags};['old','new'].forEach(k=>{const ti=sec.querySelector(`[data-p="tags.${k}"]`);if(ti)ti.value=P.tags[k]||''})}sec.querySelectorAll('.cvopt').forEach(x=>x.classList.toggle('on',x===b))});
  const run=async(note)=>{const w=g('cvw').value.trim(),l=g('cvl').value.trim();if(!w&&!l){cToast('Напиши текст обложки');return}
    await FB.update('reels/'+key,{coverJob:{...cj,status:'requested',w,l,tpl:(g('cvtpl')&&g('cvtpl').value)||cj.tpl||'classic',params:{...P,tpl:(g('cvtpl')&&g('cvtpl').value)||P.tpl||'classic'},note:note||'',requestedAt:new Date().toISOString(),error:'',warn:[]}});
    const jid=await job('cover',key);g('cvst').textContent='жду мост на Маке…';g('cvgo').disabled=true;
    poll(key,jid,j=>{cToast(j.status==='done'?'Обложка готова':'Обложка не собралась');panel(key)})};
  g('cvgo').onclick=()=>run('');
  const oe=()=>{if(window.openCoverEditor)window.openCoverEditor(key)};if(g('cvedit'))g('cvedit').onclick=oe;if(g('cvedit2'))g('cvedit2').onclick=oe;
  g('cvgen').onclick=async()=>{const jid=await job('coverOptions',key);g('cvst').textContent='жду очереди Claude…';g('cvgen').disabled=true;
    poll(key,jid,j=>{cToast(j.status==='done'?'Варианты готовы':'Варианты не получились: '+(j.error||''));panel(key)})};
  if(g('cvre'))g('cvre').onclick=()=>{g('cvredo').hidden=!g('cvredo').hidden;if(!g('cvredo').hidden)g('cvnote').focus()};
  if(g('cvgo2'))g('cvgo2').onclick=()=>{const n=g('cvnote').value.trim();if(!n){cToast('Напиши, что поправить');return}run(n)};
  if(g('cvok'))g('cvok').onclick=async()=>{await FB.update('reels/'+key,{coverStatus:'approved',coverApprovedAt:new Date().toISOString()});cToast('Обложка утверждена');panel(key)};
  if(g('cvdl')){const file=dataFile(c.data,(r.id||key)+' обложка.jpg');g('cvdl').onclick=()=>saveFile(file,c.data)}
  if(busy&&!timer)setTimeout(()=>panel(key),5000);
}
/* Видео в Фото с iPhone: ролик качается прямо с Google Диска (пропуск на чтение выдаёт мост, он лежит в базе и виден только Роберту),
   потом системное меню «Поделиться» → «Сохранить видео». Два нажатия: «Загрузить» и «Сохранить в Фото» —
   Safari открывает меню только в момент касания, а 80–100 МБ за одно касание не скачать */
function videoBox(key){const sec=[...document.querySelectorAll('#drawer .sec')].find(s=>(s.querySelector('h4')||{}).textContent==='Где видео');if(!sec)return;
  const r=(window.LIVE_ALL||[]).find(x=>x.key===key)||{};const m=/\/d\/([\w-]{10,})/.exec(r.drive||'');
  const box=document.createElement('div');box.className='vidbox';
  if(!m){box.innerHTML='<p class="m">Ссылки на Google Диск у ролика нет — скачать на телефон нечего</p>';sec.append(box);return}
  box.innerHTML='<button class="btn" type="button" id="vdgo">Загрузить видео на телефон</button><p class="m" id="vdst"></p>';sec.prepend(box);sec.prepend(sec.querySelector('h4'));
  let file=null;const b=box.querySelector('#vdgo'),st=box.querySelector('#vdst');
  b.onclick=async()=>{
    if(file){if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file]}).catch(e=>{if(e&&e.name!=='AbortError')st.textContent='Меню не открылось: '+e.message})}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove()}return}
    b.disabled=true;st.textContent='Подключаюсь к Диску…';
    try{const t=await FB.get('secrets/drive');if(!t||!t.token||Date.parse(t.exp)<Date.now()+60000)throw new Error('мост на Маке не выдал пропуск на Диск — проверь, что Мак включён');
      const H={Authorization:'Bearer '+t.token},base='https://www.googleapis.com/drive/v3/files/'+m[1];
      const meta=await (await fetch(base+'?fields=name,size,videoMediaMetadata&supportsAllDrives=true',{headers:H})).json();
      if(meta.error)throw new Error(meta.error.code===404?'у моста нет доступа к этому файлу на Диске':meta.error.message);
      const vm=meta.videoMediaMetadata||{},total=+meta.size||0;
      const res=await fetch(base+'?alt=media&supportsAllDrives=true',{headers:H});if(!res.ok)throw new Error('Диск ответил '+res.status);
      const rd=res.body.getReader(),parts=[];let got=0;
      for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;st.textContent=`Загружаю ${Math.round(got/1048576)} из ${Math.round(total/1048576)} МБ`}
      file=new File(parts,(r.id||'ролик')+'.mp4',{type:'video/mp4'});
      const okSize=vm.width===1080&&vm.height===1920;
      st.textContent=(okSize?'Загружено, 1080×1920. ':vm.width?`Внимание: ролик ${vm.width}×${vm.height}, а для Instagram нужен 1080×1920. `:'')+'Нажми ещё раз и выбери «Сохранить видео»';
      b.textContent='Сохранить в Фото';b.disabled=false;b.classList.add('ready')}
    catch(e){st.textContent='Не загрузилось: '+e.message;b.disabled=false}}}
// мини-редактор обложки: кадр, фон, место текста, плашка, слово за спиной, ценники. Правки уходят мосту, он пересобирает обложку
function edHTML(p,r){const v=(k,d)=>p[k]??d,t=p.tags||{};const dur=+(r.dur||30)||30;
  const rng=(k,lab,min,max,step,d)=>`<label>${lab} <output>${v(k,d)}</output><input type="range" data-p="${k}" min="${min}" max="${max}" step="${step}" value="${v(k,d)}"></label>`;
  const sel=(k,lab,opts,d)=>`<label>${lab}<select data-p="${k}">${opts.map(([a,b])=>`<option value="${a}"${String(v(k,d))===String(a)?' selected':''}>${b}</option>`).join('')}</select></label>`;
  return `<details class="cved"${Object.keys(p).length>2?' open':''}><summary>Редактор обложки</summary>
   <div class="cvedg">
    <div class="cvedb"><b>Фон</b><div class="cvph">${p.photo?'<span class="m">своё фото загружено</span> <button class="btn ghost" type="button" data-nophoto>Вернуть кадр из ролика</button>':'<label class="btn ghost">Своё фото фоном<input type="file" accept="image/*" data-bgphoto hidden></label>'}</div>
     ${p.photo?'':rng('t','Секунда кадра из ролика',0,Math.round(dur),0.5,'авто')}
     ${rng('zoom','Приближение',1,1.7,0.01,1)}${rng('dx','Сдвиг по горизонтали',-300,300,5,0)}${rng('dy','Сдвиг по вертикали',-400,400,5,0)}
     <label class="cvchk"><input type="checkbox" data-p="flip"${p.flip?' checked':''}> Отразить</label></div>
    <div class="cvedb"><b>Текст</b>${sel('place','Где текст',[['bottom','внизу'],['top','вверху']],'bottom')}${sel('align','Выравнивание',[['center','по центру'],['left','слева'],['right','справа']],'center')}
     ${sel('plate','Плашка тени под текстом',[['auto','сама решает'],['on','всегда'],['off','никогда']],'auto')}${sel('dark','Цвет текста',[['','сам решает'],['false','белый'],['true','тёмный (ровный светлый фон)']],'')}</div>
    <div class="cvedb"><b>Слово за спиной</b><p class="m">Для шаблона «Слово за спиной». Костя вырезается из того же кадра и встаёт поверх слова</p>
     <label>Слово<input data-p="word" value="${esc(p.word||'')}" placeholder="TOM FORD"></label>${rng('wordY','Высота слова',360,900,10,420)}
     ${sel('wordColor','Цвет слова',[['','сталь (сам по фону)'],['steel-dark','тёмная сталь'],['steel-light','светлая сталь'],['lime','салатовый'],['sand','песочный'],['white','белый'],['black','чёрный']],'')}</div>
    <div class="cvedb"><b>Ценники</b><p class="m">Для шаблона «Ценники»: старая цена зачёркнута, новая — салатовая</p>
     <label>Старая цена<input data-p="tags.old" value="${esc(t.old||'')}" placeholder="$2000"></label><label>Новая цена<input data-p="tags.new" value="${esc(t.new||'')}" placeholder="$5000"></label>
     ${rng('tags.ox','Старая: слева',40,700,10,t.ox??120)}${rng('tags.oy','Старая: сверху',300,1300,10,t.oy??700)}${rng('tags.nx','Новая: слева',40,700,10,t.nx??420)}${rng('tags.ny','Новая: сверху',300,1400,10,t.ny??890)}</div>
   </div></details>`}
function bindEd(sec,P,key){
  sec.querySelectorAll('[data-p]').forEach(i=>{const k=i.dataset.p;i.oninput=i.onchange=()=>{let val=i.type==='checkbox'?i.checked:i.value;
    if(i.type==='range'){val=+val;const o=i.parentElement.querySelector('output');if(o)o.textContent=val}
    if(k==='dark')val=val===''?null:val==='true';
    if(k.startsWith('tags.')){P.tags={...(P.tags||{})};P.tags[k.slice(5)]=val}else if(val===null||val==='')delete P[k];else P[k]=val}});
  const bp=sec.querySelector('[data-bgphoto]');if(bp)bp.onchange=async()=>{const f=bp.files[0];if(!f)return;cToast('Загружаю фото…');
    try{const data=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,2200/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);let q=.88,u=c.toDataURL('image/jpeg',q);while(u.length>950000&&q>.5){q-=.06;u=c.toDataURL('image/jpeg',q)}res(u)};im.onerror=rej;im.src=URL.createObjectURL(f)});
      const fid='cv_'+Date.now().toString(36);await FB.set('cfiles/'+fid,{client:CUR,data,at:new Date().toISOString(),kind:'cover-bg',reel:key});P.photo=fid;
      bp.closest('.cvph').innerHTML='<span class="m">своё фото загружено — нажми «Пересобрать»</span>';cToast('Фото загружено')}catch(e){cToast('Не загрузилось: '+(e.message||e))}};
  const np=sec.querySelector('[data-nophoto]');if(np)np.onclick=()=>{delete P.photo;np.closest('.cvph').innerHTML='<span class="m">будет кадр из ролика — нажми «Пересобрать»</span>'}}
const ol=window.openLive;
if(ol)window.openLive=function(key){ol(key);panel(key);videoBox(key)};
window.openCoverPanel=panel;
})();
