/* KU Пульт — YouTube клиента: ролики и Shorts с закрытой статистикой (YouTube Data API + YouTube Analytics API).
   Подключение — кнопкой: вход в Google владельцем канала, ключ хранит мост на Маке (в базе только сводка ytstats).
   Кривая удержания — по кнопке в карточке ролика: какая доля зрителей смотрит на каждой точке ролика (audienceWatchRatio) */
(function(){
const CLIENT_ID='466483824376-3kbtnjj677gbgaqrfeveqguo6uq1dtc0.apps.googleusercontent.com';
const SCOPES='https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly';
let ST=[],W=null,WCLI=null,TAB='long',SORT='date';
const fmt=n=>n==null?'—':n>=1e6?(n/1e6).toFixed(1).replace('.0','')+' млн':n>=1e4?Math.round(n/1e3)+' тыс':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+' тыс':String(n);
const mmss=s=>s==null?'—':Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?a[Math.floor(a.length/2)]:null};
function setup(){if(document.getElementById('v-youtube'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-youtube';sec.hidden=true;sec.innerHTML='<div id="ytwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),b=document.createElement('button');b.type='button';b.dataset.v='youtube';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="4"/><path d="M10.5 9.5l4 2.5-4 2.5z"/></svg><span>YouTube</span>';
  const after=nav&&(nav.querySelector('[data-v="cockpit"]')||nav.querySelector('[data-v="queue"]'));after?after.insertAdjacentElement('afterend',b):nav&&nav.append(b);b.onclick=()=>goView('youtube');
  if(typeof TT2!=='undefined')TT2.youtube='YouTube';try{SHORT.youtube='YouTube'}catch(_){}}
function watch(){if(WCLI===CUR&&W)return;if(W)W();WCLI=CUR;ST=[];W=FB.watch('ytstats',l=>{ST=l;if(VIEW==='youtube')render()},null,[['client','==',CUR]])}
function connect(){location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:CLIENT_ID,redirect_uri:'https://pult.ku-team.com/ytauth.html',response_type:'code',scope:SCOPES,access_type:'offline',prompt:'consent',include_granted_scopes:'true',state:CUR})}
async function job(type,extra){const jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);await FB.set('jobs/'+jid,{type,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...extra});return jid}
function waitJob(jid,cb){const un=FB.watchDoc('jobs/'+jid,j=>{if(!j)return;cb(j);if(j.status==='done'||j.status==='error')un&&un()})}

function render(){const el=document.getElementById('ytwrap');if(!el||VIEW!=='youtube')return;
  const chs=((CL[CUR]||{}).youtube||{}).channels||[];
  if(!ST.length){el.innerHTML=`<div class="panel glass ytempty"><h2>YouTube</h2><p class="m">${chs.length?'Канал подключён, мост забирает ролики и статистику — через минуту-две они появятся здесь. Мак должен быть включён':'Подключи YouTube-канал: войди в Google тем аккаунтом, на котором канал, и разреши доступ на чтение. Мост будет раз в час забирать ролики, просмотры, досмотр и подписки с каждого ролика'}</p>
    ${isOwner()?`<button class="btn" type="button" id="ytcon">${chs.length?'Подключить ещё канал':'Подключить YouTube'}</button>`:''}<p class="m" id="ytst"></p></div>`;bind(el);return}
  el.innerHTML=ST.map(s=>{const all=s.rows||[],rows=all.filter(r=>r.privacy!=='private'&&(TAB==='short'?r.short:!r.short));
    const recent=rows.filter(r=>(Date.now()-Date.parse(r.date))/864e5<=90),mv=med(rows.map(r=>r.views)),mp=med(rows.map(r=>r.avgPct));
    const sorted=[...rows].sort(SORT==='views'?(a,b)=>b.views-a.views:SORT==='pct'?(a,b)=>(b.avgPct||0)-(a.avgPct||0):SORT==='subs'?(a,b)=>(b.subs||0)-(a.subs||0):(a,b)=>b.date.localeCompare(a.date));
    const nS=all.filter(r=>r.short).length,nL=all.length-nS;
    return `<div class="panel glass"><div class="ph"><h2>${esc(s.title)}</h2><span class="cn">${fmt(s.subs)} подписчиков</span></div>
     <p class="m">Обновлено ${new Date(s.at).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})} · всего ${fmt(s.views)} просмотров · ${s.n} роликов</p>
     <div class="ytkpis"><div><b>${fmt(mv)}</b><span>норма просмотров</span><small>медиана просмотров ${TAB==='short'?'Shorts':'роликов'}</small></div>
       <div><b>${mp!=null?mp+'%':'—'}</b><span>средний досмотр</span><small>медиана «среднего процента просмотра» по роликам</small></div>
       <div><b>${recent.length}</b><span>за 90 дней</span><small>выпущено ${TAB==='short'?'Shorts':'роликов'}</small></div>
       <div><b>${fmt(rows.reduce((t,r)=>t+(r.subs||0),0))}</b><span>подписок с роликов</span><small>сумма «подписались после просмотра»</small></div></div>
     <div class="toolbar ytbar"><div class="seg2"><button type="button" data-ytt="long" class="${TAB==='long'?'on':''}">Ролики ${nL}</button><button type="button" data-ytt="short" class="${TAB==='short'?'on':''}">Shorts ${nS}</button></div>
       <div class="seg2">${[['date','Новые'],['views','Просмотры'],['pct','Досмотр'],['subs','Подписки']].map(([k,t])=>`<button type="button" data-yts="${k}" class="${SORT===k?'on':''}">${t}</button>`).join('')}</div>
       ${isOwner()?'<button class="btn ghost" type="button" data-ytsync>Обновить сейчас</button>':''}</div>
     <div class="ytgrid${TAB==='short'?' sh':''}">${sorted.map(r=>{const x=mv?r.views/mv:null;return `<button type="button" class="ytc" data-ytv="${esc(r.id)}" data-ytch="${esc(s.channel)}"><span class="ytth"><img src="${esc(r.thumb)}" alt="" loading="lazy"><em>${mmss(r.dur)}</em>${x!=null?`<em class="x ${x>=1.5?'good':x<0.5?'bad':''}">×${x.toFixed(1)}</em>`:''}</span>
        <span class="ytb"><b>${esc(r.title)}</b><small>${new Date(r.date).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'2-digit'})} · ${fmt(r.views)} просм.${r.avgPct!=null?` · досмотр ${r.avgPct}%`:''}${r.subs?` · +${r.subs} подп.`:''}</small></span></button>`}).join('')||'<p class="m">Пусто</p>'}</div>
     <p class="mutednote">×1,5 и выше — ролик зашёл (правило пульта: «зашёл» при 1,5× нормы канала). Норма — медиана просмотров по этому разделу</p></div>`}).join('')+(isOwner()?'<p style="margin-top:12px"><button class="btn ghost" type="button" id="ytcon">Подключить ещё канал</button></p>':'');
  bind(el)}
function bind(el){const c=el.querySelector('#ytcon');if(c)c.onclick=connect;
  el.querySelectorAll('[data-ytt]').forEach(b=>b.onclick=()=>{TAB=b.dataset.ytt;render()});
  el.querySelectorAll('[data-yts]').forEach(b=>b.onclick=()=>{SORT=b.dataset.yts;render()});
  el.querySelectorAll('[data-ytsync]').forEach(b=>b.onclick=async()=>{b.disabled=true;b.textContent='Обновляю…';const jid=await job('ytSync');waitJob(jid,j=>{if(j.status==='done'){b.textContent='Обновлено'}else if(j.status==='error'){b.textContent='Ошибка';cToast(j.error)}})});
  el.querySelectorAll('[data-ytv]').forEach(b=>b.onclick=()=>openVideo(b.dataset.ytch,b.dataset.ytv))}

function openVideo(ch,id){const s=ST.find(x=>x.channel===ch);const r=s&&(s.rows||[]).find(x=>x.id===id);if(!r)return;const d=document.getElementById('drawer');
  const rows=(s.rows||[]).filter(x=>x.short===r.short),mv=med(rows.map(x=>x.views)),mp=med(rows.map(x=>x.avgPct));
  const line=(k,lab,v,n,f)=>`<div class="ytm"><span>${lab}</span><b>${f(v)}</b>${n!=null&&v!=null?`<small>норма ${f(n)} · ${v>=n?'выше':'ниже'}</small>`:''}</div>`;
  d.innerHTML=`<div class="dhead"><div class="cv" style="aspect-ratio:16/9;width:160px"><img src="${esc(r.thumb)}" alt=""></div><div style="min-width:0"><span class="pill v-mid">${r.short?'Shorts':'ролик'}</span><h3 id="dTitle">${esc(r.title)}</h3><p class="m">${new Date(r.date).toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'})} · ${mmss(r.dur)} · <a href="https://youtu.be/${esc(r.id)}" target="_blank" rel="noopener">Открыть на YouTube</a></p></div><button class="close" type="button" id="dClose">×</button></div>
   <div class="sec"><h4>Цифры против нормы канала</h4>${line('v','Просмотры',r.views,mv,fmt)}${line('p','Средний досмотр',r.avgPct,mp,v=>v==null?'—':v+'%')}
     <div class="ytm"><span>Средняя длительность просмотра</span><b>${mmss(r.avgDur)}</b></div><div class="ytm"><span>Время просмотра</span><b>${r.min!=null?fmt(r.min)+' мин':'—'}</b></div>
     <div class="ytm"><span>Подписались после ролика</span><b>${r.subs??'—'}</b></div><div class="ytm"><span>Лайки · комментарии · репосты</span><b>${fmt(r.likes)} · ${fmt(r.com)} · ${r.sh??'—'}</b></div></div>
   <div class="sec"><h4>Кривая удержания</h4><p class="m">Какая доля зрителей ещё смотрит в каждый момент ролика. Провал — место, где люди уходят: туда смотреть при разборе</p><div id="ytret"><button class="btn ghost" type="button" id="ytretb">Показать кривую</button></div></div>`;
  d.hidden=false;d.querySelector('#dClose').onclick=closeCard;
  const box=d.querySelector('#ytret');let un=FB.watchDoc('ytret/'+id,x=>{if(x&&x.pts&&x.pts.length)box.innerHTML=curve(x.pts,r.dur)});
  d.querySelector('#ytretb').onclick=async e=>{e.target.disabled=true;e.target.textContent='Мост забирает кривую…';await job('ytRetention',{channel:ch,video:id})}}
function curve(pts,dur){const W=480,H=160,P=24;const mx=Math.max(1,...pts.map(p=>p[1]));
  const xy=pts.map(p=>[P+p[0]*(W-2*P),H-P-(p[1]/mx)*(H-2*P)]);const path='M'+xy.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L');
  const t=f=>dur?mmss(Math.round(f*dur)):Math.round(f*100)+'%';
  return `<svg class="ytcurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="Кривая удержания"><line x1="${P}" y1="${H-P}" x2="${W-P}" y2="${H-P}"/><path d="${path}"/>${[0,.25,.5,.75,1].map(f=>`<text x="${P+f*(W-2*P)}" y="${H-6}" text-anchor="middle">${t(f)}</text>`).join('')}<text x="${P}" y="14">${Math.round(mx*100)}% зрителей</text></svg>`}

setup();
// возвращение после входа в Google: код ждёт в памяти вкладки → задача мосту
(async()=>{let c=null,s=null;try{c=sessionStorage.getItem('ytcode');s=sessionStorage.getItem('ytstate');sessionStorage.removeItem('ytcode')}catch(_){}
  if(!c)return;const jid='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  await FB.set('jobs/'+jid,{type:'ytAuth',code:c,client:s||CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});cToast('Подключаю YouTube — мост забирает ролики');
  waitJob(jid,j=>{if(j.status==='done')cToast(j.result||'YouTube подключён');else if(j.status==='error')cToast('YouTube: '+(j.error||'ошибка'))})})();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='youtube'){watch();render()}};
const sp=window.setProject;if(sp)window.setProject=function(id){sp(id);if(VIEW==='youtube'){watch();render()}};
if(VIEW==='youtube'){watch();render()}
})();
