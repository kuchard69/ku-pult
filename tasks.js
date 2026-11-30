/* KU Пульт — задачи как карточки Trello: связь с роликом, обложка, метки, ссылки и фото */
(function(){
const LABELS=[['urgent','Срочно','var(--bad)'],['important','Важно','var(--mid)'],['wait','Ждёт ответа','var(--accent)'],['idea','Идея','var(--good)']];
const reels=()=>(typeof LIVE!=='undefined'&&LIVE)?LIVE:[];
const norm=s=>String(s||'').replace(/[BbВв]/g,'Б').replace(/\s/g,'');
function findReel(t){if(t.reel){const r=reels().find(x=>x.key===t.reel);if(r)return r}
  const m=String(t.title||'').match(/[БбBb]\s*-?\s*(\d{3})/);if(!m)return null;const code='Б-'+m[1];return reels().find(r=>norm(r.id)===code)||null}
function cover(t){const img=(t.attachments||[]).find(a=>a.type==='image');if(img)return img.data;const r=findReel(t);return r&&r.thumb||''}
function reelName(r){const n=r.name||r.about||r.id||'';return n.length>48?n.slice(0,46).replace(/\s+\S*$/,'')+'…':n}
function reelState(r){return r.status==='posted'?'выложен':r.status==='skip'?'не берём':r.date?(r.date<new Date().toISOString().slice(0,10)?'просрочен ':'в плане ')+ruDate(r.date):'в плане'}

// строка задачи: мини-обложка, название ролика, метки
const tr0=window.taskRow;window.taskRow=function(t){let h=tr0(t);const c=cover(t),r=findReel(t),labs=(t.labels||[]).map(k=>LABELS.find(l=>l[0]===k)).filter(Boolean);
  const extra=(r?`<span class="treel">${String(t.title||'').includes(r.id)?'':esc(r.id)+' · '}${esc(reelName(r))}<em> · ${esc(reelState(r))}</em></span>`:'')+(labs.length?`<span class="tlabs">${labs.map(l=>`<i style="background:${l[2]}">${esc(l[1])}</i>`).join('')}</span>`:'')+((t.attachments||[]).length?`<span class="treel">вложений ${(t.attachments||[]).length}</span>`:'');
  if(extra)h=h.replace('</small></span>','</small>'+extra+'</span>');
  if(c)h=h.replace(/<\/span><\/div>\s*$/,`</span><img class="tcov" src="${esc(c)}" alt=""></div>`).replace('class="trow','class="trow hascov');return h};

// карточка задачи
const ot0=window.openTask;window.openTask=function(id){ot0(id);const t=TASKS.find(x=>x.id===id);const d=document.getElementById('drawer');if(!t||!d)return;
  const r=findReel(t),c=cover(t),att=t.attachments||[],labs=t.labels||[];
  const head=d.querySelector('.dhead');
  if(c)head.insertAdjacentHTML('afterend',`<div class="tcard-cover"><img src="${esc(c)}" alt=""></div>`);
  const box=document.createElement('div');box.className='sec';box.innerHTML=`
   <h4>Метки</h4><div class="tlabpick">${LABELS.map(l=>`<button type="button" data-lab="${l[0]}" class="${labs.includes(l[0])?'on':''}" style="--lc:${l[2]}">${esc(l[1])}</button>`).join('')}</div>
   <h4 style="margin-top:14px">Ролик</h4>
   ${r?`<div class="treelcard" data-openreel="${esc(r.key)}">${r.thumb?`<img src="${esc(r.thumb)}" alt="">`:''}<div><b>${esc(r.id)} · ${esc(reelName(r))}</b><small>${esc([r.type,r.date?ruDate(r.date)+' '+(r.time||''):'',r.status==='posted'?'выложен':r.status==='plan'?'в плане':'не берём'].filter(Boolean).join(' · '))}</small>${r.drive?`<a href="${esc(r.drive)}" target="_blank" rel="noopener">Открыть видео на Диске</a>`:''}</div></div>`:'<p class="m">Ролик не привязан</p>'}
   ${reels().length?`<label style="margin-top:8px">Привязать ролик<select id="t_reel"><option value="">—</option>${reels().filter(x=>x.status!=='skip').map(x=>`<option value="${esc(x.key)}" ${r&&r.key===x.key?'selected':''}>${esc(x.id)} · ${esc(reelName(x)).slice(0,60)}</option>`).join('')}</select></label>`:''}
   <h4 style="margin-top:14px">Вложения</h4>
   <div class="tatt">${att.map((a,i)=>a.type==='image'?`<div class="tatt-i"><img src="${esc(a.data)}" alt=""><button type="button" data-adel="${i}" aria-label="Удалить">×</button></div>`:`<div class="tatt-l"><a href="${esc(a.url)}" target="_blank" rel="noopener">${esc(a.name||a.url)}</a><button type="button" data-adel="${i}" aria-label="Удалить">×</button></div>`).join('')||'<p class="m">Пока ничего</p>'}</div>
   <form class="addrow" id="t_link"><input id="t_lurl" placeholder="Ссылка: Диск, Trello, пост, документ"><button class="btn ghost" type="submit">Добавить ссылку</button></form>
   <label class="btn ghost" style="cursor:pointer;align-self:flex-start;margin-top:6px">Добавить фото или обложку<input id="t_img" type="file" accept="image/*" hidden></label>`;
  const cl=d.querySelector('#t_cl');(cl?cl.closest('.sec'):d.querySelector('.ctl')).insertAdjacentElement('beforebegin',box);
  const save=async upd=>{await FB.update('tasks/'+id,upd)};
  box.querySelectorAll('[data-lab]').forEach(b=>b.onclick=async()=>{const k=b.dataset.lab,s=new Set(t.labels||[]);s.has(k)?s.delete(k):s.add(k);await save({labels:[...s]});openTask(id)});
  const sel=box.querySelector('#t_reel');if(sel)sel.onchange=async()=>{await save({reel:sel.value});openTask(id)};
  const ro=box.querySelector('[data-openreel]');if(ro&&typeof openLive==='function')ro.onclick=e=>{if(e.target.closest('a'))return;openLive(ro.dataset.openreel)};
  box.querySelector('#t_link').onsubmit=async e=>{e.preventDefault();const u=box.querySelector('#t_lurl').value.trim();if(!/^https?:\/\//.test(u)){cToast('Нужна ссылка, начинается с https://');return}
    let name=u;try{const h=new URL(u).hostname.replace('www.','');name={'drive.google.com':'Google Диск','docs.google.com':'Google документ','trello.com':'Trello','instagram.com':'Instagram','youtube.com':'YouTube','youtu.be':'YouTube'}[h]||h}catch(_){}
    await save({attachments:[...att,{type:'link',url:u,name}]});openTask(id)};
  box.querySelector('#t_img').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(att.filter(a=>a.type==='image').length>=4){cToast('Не больше 4 фото на задачу');return}
    const data=await shrink(f,1280,0.8);if(data.length>650000){cToast('Фото слишком большое');return}await save({attachments:[...att,{type:'image',data,name:f.name}]});openTask(id)};
  box.querySelectorAll('[data-adel]').forEach(b=>b.onclick=async()=>{const a=att.slice();a.splice(+b.dataset.adel,1);await save({attachments:a});openTask(id)})};

function shrink(f,max,q){return new Promise((res,rej)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',q))};img.onerror=()=>rej(new Error('Не получилось открыть фото'));img.src=URL.createObjectURL(f)})}
if(VIEW==='tasks'||VIEW==='overview')renderCRM();
})();
