/* KU Пульт — обложки в карточке ролика (инструкция v5).
   Варианты текста (белая часть + салатовый акцент) → «Создать обложку» → мост на Маке берёт кадр из ролика и собирает обложку
   по спецификации → превью, «Скачать», «Переделать» с пометкой (пометка уходит в «Правила обложек.md»), «Утвердить».
   Пока кнопку не нажали, новая обложка не делается */
(function(){
const ST={ready:['готова (импорт v5)','good'],review:['на проверке','wait'],approved:['утверждена','good']};
const JOBST={requested:'жду мост на Маке…',working:'собираю обложку…',error:'ошибка'};
let timer=null;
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
      ${c&&c.data?'<button class="btn ghost" type="button" id="cvre">Переделать</button>':''}</div>
     <div id="cvredo" hidden><textarea id="cvnote" rows="3" placeholder="Что поправить: кадр поживее, текст наверх, крупнее акцент, другой текст… Пометка запомнится в правилах обложек"></textarea><button class="btn" type="button" id="cvgo2">Переделать с пометкой</button></div>
    </div></div>
   <div class="cvopts"><div class="cvoh"><b>Варианты текста</b><button class="btn ghost" type="button" id="cvgen">${opts.length?'Ещё варианты':'Предложить варианты'}</button></div>
    ${opts.map((o,i)=>`<button type="button" class="cvopt${o.w===selW&&o.l===selL?' on':''}" data-o="${i}"><span><b class="cw">${esc(o.w)}</b> <b class="cl">${esc(o.l)}</b></span><small>${esc(o.why||'')}</small></button>`).join('')||`<p class="m">${r.transcript?'Claude предложит 3–5 вариантов по «Промпту заголовков»':'У ролика нет расшифровки — варианты можно написать самому ниже'}</p>`}
    <div class="cvown"><b>Свой вариант</b><label>Белая часть<input id="cvw" value="${esc(selW)}"></label><label>Салатовый акцент<input id="cvl" value="${esc(selL)}"></label></div>
    <button class="btn" type="button" id="cvgo" ${busy?'disabled':''}>${c&&c.data?'Пересобрать обложку с этим текстом':'Создать обложку'}</button>
   </div>`;
  const g=id=>document.getElementById(id);
  sec.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const o=opts[+b.dataset.o];g('cvw').value=o.w;g('cvl').value=o.l;sec.querySelectorAll('.cvopt').forEach(x=>x.classList.toggle('on',x===b))});
  const run=async(note)=>{const w=g('cvw').value.trim(),l=g('cvl').value.trim();if(!w&&!l){cToast('Напиши текст обложки');return}
    await FB.update('reels/'+key,{coverJob:{...cj,status:'requested',w,l,note:note||'',requestedAt:new Date().toISOString(),error:'',warn:[]}});
    const jid=await job('cover',key);g('cvst').textContent='жду мост на Маке…';g('cvgo').disabled=true;
    poll(key,jid,j=>{cToast(j.status==='done'?'Обложка готова':'Обложка не собралась');panel(key)})};
  g('cvgo').onclick=()=>run('');
  g('cvgen').onclick=async()=>{const jid=await job('coverOptions',key);g('cvst').textContent='жду очереди Claude…';g('cvgen').disabled=true;
    poll(key,jid,j=>{cToast(j.status==='done'?'Варианты готовы':'Варианты не получились: '+(j.error||''));panel(key)})};
  if(g('cvre'))g('cvre').onclick=()=>{g('cvredo').hidden=!g('cvredo').hidden;if(!g('cvredo').hidden)g('cvnote').focus()};
  if(g('cvgo2'))g('cvgo2').onclick=()=>{const n=g('cvnote').value.trim();if(!n){cToast('Напиши, что поправить');return}run(n)};
  if(g('cvok'))g('cvok').onclick=async()=>{await FB.update('reels/'+key,{coverStatus:'approved',coverApprovedAt:new Date().toISOString()});cToast('Обложка утверждена');panel(key)};
  if(g('cvdl')){const file=dataFile(c.data,(r.id||key)+' обложка.jpg');g('cvdl').onclick=()=>saveFile(file,c.data)}
  if(busy&&!timer)setTimeout(()=>panel(key),5000);
}
const ol=window.openLive;
if(ol)window.openLive=function(key){ol(key);panel(key)};
window.openCoverPanel=panel;
})();
