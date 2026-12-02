/* KU Пульт — редактор обложки, как «Править» в «Фото» на iPhone (iOS 17–18).
   Отдельный экран: сверху «Отменить» и «Готово», в центре обложка 9:16, снизу вкладки «Настроить», «Фильтры», «Обрезать» и «Текст».
   «Настроить» — те же 16 настроек и колесо-линейка, что в «Фото»: Авто, Экспозиция, Блеск, Светлые участки, Тени, Контраст, Яркость,
   Точка чёрного, Насыщенность, Сочность, Теплота, Оттенок, Резкость, Чёткость, Шумоподавление, Виньетка.
   «Фильтры» — 10 фильтров «Фото» с силой. «Обрезать» — двигать и приближать пальцами, выпрямить, повернуть, отразить, сетка профиля 3:4.
   «Текст» — то, чего нет в «Фото»: текст обложки, шаблон, место, плашка, слово за спиной, ценники.
   Фон правится прямо в браузере: «Готово» сохраняет готовый фон 1080×1920 и пересобирает обложку на Маке уже с текстом.
   Правка не разрушает исходник: исходный кадр и все ползунки хранятся, обложку можно открыть и поправить снова или «Вернуть» к оригиналу.
   Исходник: кадр, из которого мост собрал обложку (cfiles/cvbase_<ролик>), свой загруженный кадр или любой кадр из ролика */
(function(){
const ADJ=[['auto','Авто'],['exposure','Экспозиция'],['brilliance','Блеск'],['highlights','Светлые участки'],['shadows','Тени'],['contrast','Контраст'],['brightness','Яркость'],['black','Точка чёрного'],
  ['saturation','Насыщенность'],['vibrance','Сочность'],['warmth','Теплота'],['tint','Оттенок'],['sharpness','Резкость'],['definition','Чёткость'],['noise','Шумоподавление'],['vignette','Виньетка']];
const ICON={auto:'<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="3"/>',exposure:'<circle cx="12" cy="12" r="8"/><path d="M8 12h3M9.5 10.5v3M13 12h3"/>',
  brilliance:'<path d="M12 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',highlights:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',shadows:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>',
  contrast:'<circle cx="12" cy="12" r="8"/><path d="M12 4v16"/>',brightness:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  black:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',saturation:'<circle cx="9" cy="10" r="5"/><circle cx="15" cy="10" r="5"/><circle cx="12" cy="15" r="5"/>',
  vibrance:'<path d="M4 18h16M7 18V9M12 18V5M17 18v-6"/>',warmth:'<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',tint:'<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>',
  sharpness:'<path d="M12 3l9 16H3z"/>',definition:'<path d="M12 3l8 9-8 9-8-9z"/>',noise:'<circle cx="8" cy="8" r="1.5"/><circle cx="16" cy="8" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="8" cy="16" r="1.5"/><circle cx="16" cy="16" r="1.5"/>',
  vignette:'<rect x="3" y="5" width="18" height="14" rx="3"/><ellipse cx="12" cy="12" rx="5" ry="4"/>'};
// фильтры «Фото»: набор настроек + чёрно-белые; сила фильтра 0–100 как в iOS
const FLT=[['none','Оригинал',{}],['vivid','Яркий',{saturation:25,vibrance:20,contrast:10}],['vividWarm','Яркий тёплый',{saturation:25,vibrance:20,contrast:10,warmth:22}],['vividCool','Яркий холодный',{saturation:25,vibrance:20,contrast:10,warmth:-22}],
  ['dramatic','Драматичный',{contrast:35,saturation:-15,highlights:-20,shadows:-10,vignette:20}],['dramaticWarm','Драматичный тёплый',{contrast:35,saturation:-10,highlights:-20,shadows:-10,vignette:20,warmth:22}],['dramaticCool','Драматичный холодный',{contrast:35,saturation:-10,highlights:-20,shadows:-10,vignette:20,warmth:-22}],
  ['mono','Моно',{mono:1}],['silvertone','Серебристый',{mono:1,contrast:-10,brightness:10,warmth:-8}],['noir','Нуар',{mono:1,contrast:50,black:20}]];
const W=1080,H=1920;
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

let S=null; // состояние открытого редактора
function blank(){return {adj:{},filter:'none',fint:100,crop:{z:1,ox:0,oy:0,ang:0,rot:0,flip:false}}}

/* ---------- обработка ---------- */
function boxBlur(src,w,h,r){ // разделимое размытие по каналам RGB, r в пикселях
  if(r<1)return src.slice();const out=new Float32Array(src.length),tmp=new Float32Array(src.length);const d=2*r+1;
  for(let y=0;y<h;y++)for(let c=0;c<3;c++){let acc=0;const row=y*w;for(let x=-r;x<=r;x++)acc+=src[(row+clamp(x,0,w-1))*4+c];
    for(let x=0;x<w;x++){tmp[(row+x)*4+c]=acc/d;acc+=src[(row+clamp(x+r+1,0,w-1))*4+c]-src[(row+clamp(x-r,0,w-1))*4+c]}}
  for(let x=0;x<w;x++)for(let c=0;c<3;c++){let acc=0;for(let y=-r;y<=r;y++)acc+=tmp[(clamp(y,0,h-1)*w+x)*4+c];
    for(let y=0;y<h;y++){out[(y*w+x)*4+c]=acc/d;acc+=tmp[(clamp(y+r+1,0,h-1)*w+x)*4+c]-tmp[(clamp(y-r,0,h-1)*w+x)*4+c]}}
  return out}
function effective(st){ // итоговые настройки = ползунки + фильтр с его силой
  const f=(FLT.find(x=>x[0]===st.filter)||FLT[0])[2],k=st.fint/100,a={...st.adj};
  for(const [n,v] of Object.entries(f))if(n!=='mono')a[n]=(a[n]||0)+v*k;
  a.mono=f.mono?k:0;return a}
function process(img,w,h,st){ // img — ImageData уже обрезанного кадра
  const a=effective(st),g=n=>(a[n]||0)/100;const d=img.data,N=w*h;
  const f=new Float32Array(d.length);for(let i=0;i<d.length;i++)f[i]=d[i]/255;
  const ex=Math.pow(2,g('exposure')*1.5),br=g('brightness'),ct=g('contrast'),hi=g('highlights'),sh=g('shadows'),bl=g('black')*0.12,bri=g('brilliance');
  const sat=g('saturation'),vib=g('vibrance'),wm=g('warmth'),tn=g('tint'),mono=a.mono||0;
  const gamma=Math.pow(2,-br*0.9);
  for(let p=0;p<N;p++){const i=p*4;let r=f[i]*ex,gg=f[i+1]*ex,b=f[i+2]*ex;
    let L=0.299*r+0.587*gg+0.114*b;let L2=Math.max(0,L);
    // тон: блеск (тени вверх, светлые вниз), светлые участки, тени, яркость, точка чёрного, контраст
    L2+=bri*(0.22*(1-sstep(0,0.55,L2))*(1-L2)-0.16*sstep(0.55,1,L2)*L2);
    L2+=hi*0.28*sstep(0.45,1,L2)*(hi>0?(1-L2):L2);
    L2+=sh*0.32*(1-sstep(0,0.5,L2))*(sh>0?(1-L2):L2)*1.2;
    L2=Math.pow(clamp(L2,0,1.5),gamma);
    L2=(L2-bl)/(1-bl);
    if(ct)L2=0.5+(L2-0.5)*(1+ct*(ct>0?0.9:0.7));
    L2=clamp(L2,0,1.2);
    const k=L>1e-4?L2/L:0;r*=k;gg*=k;b*=k;if(L<=1e-4){r=gg=b=L2}
    // цвет: теплота, оттенок, насыщенность, сочность, чёрно-белый
    r+=wm*0.07;b-=wm*0.07;gg-=tn*0.06;r+=tn*0.03;b+=tn*0.03;
    const Y=0.299*r+0.587*gg+0.114*b;const mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),cs=mx>0?(mx-mn)/mx:0;
    let s=1+sat;if(vib)s*=1+vib*1.1*(1-cs);s*=(1-mono);
    r=Y+(r-Y)*s;gg=Y+(gg-Y)*s;b=Y+(b-Y)*s;
    f[i]=r;f[i+1]=gg;f[i+2]=b}
  // локальные: чёткость (крупный локальный контраст), резкость (мелкий), шумоподавление
  const def=g('definition'),shp=g('sharpness'),nr=g('noise');
  if(def){const bb=boxBlur(f,w,h,Math.max(2,Math.round(w/60)));for(let i=0;i<f.length;i+=4)for(let c=0;c<3;c++)f[i+c]+=def*0.7*(f[i+c]-bb[i+c])}
  if(shp>0||nr>0){const bb=boxBlur(f,w,h,1);for(let i=0;i<f.length;i+=4)for(let c=0;c<3;c++){if(nr>0)f[i+c]+=(bb[i+c]-f[i+c])*nr*0.7;if(shp>0)f[i+c]+=shp*1.2*(f[i+c]-bb[i+c])}}
  const vg=g('vignette');
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;let m=1;
    if(vg){const dx=(x/w-0.5)/0.62,dy=(y/h-0.5)/0.62,dd=Math.sqrt(dx*dx+dy*dy);m=1-vg*0.65*sstep(0.45,1.05,dd)}
    d[i]=clamp(f[i]*m,0,1)*255;d[i+1]=clamp(f[i+1]*m,0,1)*255;d[i+2]=clamp(f[i+2]*m,0,1)*255}
  return img}
function drawCrop(ctx,src,cw,ch,c){ // кадр → холст cw×ch по обрезке c (как в «Фото»: заполнить кадр, двигать, приближать, выпрямить)
  const rot=((c.rot||0)%4+4)%4,sw=rot%2?src.height:src.width,sh=rot%2?src.width:src.height;
  const ang=(c.ang||0)*Math.PI/180,cos=Math.abs(Math.cos(ang)),sin=Math.abs(Math.sin(ang));
  const need=Math.max((cw*cos+ch*sin)/sw,(cw*sin+ch*cos)/sh); // при наклоне приближаем, чтобы не было пустых углов
  const s=need*(c.z||1),k=cw/W;
  ctx.save();ctx.fillStyle='#000';ctx.fillRect(0,0,cw,ch);ctx.translate(cw/2+(c.ox||0)*k,ch/2+(c.oy||0)*k);ctx.rotate(ang+rot*Math.PI/2);if(c.flip)ctx.scale(-1,1);
  ctx.drawImage(src,-src.width*s/2,-src.height*s/2,src.width*s,src.height*s);ctx.restore()}
function limitPan(c,src){ // не даём увести кадр так, чтобы появились пустые края
  const rot=((c.rot||0)%4+4)%4,sw=rot%2?src.height:src.width,sh=rot%2?src.width:src.height;const ang=(c.ang||0)*Math.PI/180,cos=Math.abs(Math.cos(ang)),sin=Math.abs(Math.sin(ang));
  const need=Math.max((W*cos+H*sin)/sw,(W*sin+H*cos)/sh),s=need*(c.z||1);const mx=Math.max(0,(sw*s-W)/2),my=Math.max(0,(sh*s-H)/2);
  c.ox=clamp(c.ox||0,-mx,mx);c.oy=clamp(c.oy||0,-my,my)}
function render(cv,st,orig){const w=cv.width,h=cv.height,ctx=cv.getContext('2d',{willReadFrequently:true});
  drawCrop(ctx,S.src,w,h,st.crop);if(orig)return;const im=ctx.getImageData(0,0,w,h);ctx.putImageData(process(im,w,h,st),0,0)}
function autoAdj(){ // «Авто»: экспозиция к средней яркости 0,45, растяжка по 1-му и 99-му процентилю, немного сочности — как «волшебная палочка»
  const c=document.createElement('canvas');c.width=108;c.height=192;drawCrop(c.getContext('2d'),S.src,108,192,S.st.crop);const d=c.getContext('2d').getImageData(0,0,108,192).data;
  const L=[];for(let i=0;i<d.length;i+=4)L.push((0.299*d[i]+0.587*d[i+1]+0.114*d[i+2])/255);L.sort((a,b)=>a-b);
  const p1=L[Math.floor(L.length*.01)],p99=L[Math.floor(L.length*.99)],mean=L.reduce((a,b)=>a+b,0)/L.length;
  const ex=clamp(Math.log2(0.45/Math.max(0.05,mean))/1.5*100,-60,60);
  return {exposure:Math.round(ex*0.7),black:Math.round(clamp(p1*400,0,30)),highlights:Math.round(p99>0.97?-25:0),shadows:Math.round(mean<0.35?25:8),contrast:Math.round(clamp((0.8-(p99-p1))*60,-10,25)),vibrance:15,brilliance:10}}

/* ---------- экран ---------- */
async function job(type,key,extra){const jid='cv_'+Date.now().toString(36);await FB.set('jobs/'+jid,{type,reel:key,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString(),...(extra||{})});return jid}
function waitJob(jid,stage){return new Promise(res=>{let n=0;const t=setInterval(async()=>{n++;const j=await FB.get('jobs/'+jid).catch(()=>null);if(j&&stage)stage(j.stage||(j.status==='queued'?'жду мост на Маке…':''));
  if((j&&(j.status==='done'||j.status==='error'))||n>120){clearInterval(t);res(j||{status:'error',error:'мост не ответил'})}},2500)})}
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('картинка не открылась'));im.src=src});

async function open(key){
  const r=await FB.get('reels/'+key).catch(()=>null)||{};const cj=r.coverJob||{};const P={...(cj.params||{})};
  S={key,r,cj,P,st:P.edit?JSON.parse(JSON.stringify({...blank(),...P.edit,crop:{...blank().crop,...(P.edit.crop||{})}})):blank(),tab:'adjust',sel:'exposure',srcId:null,src:null,w:cj.w||r.w||'',l:cj.l||r.l||''};
  let el=document.getElementById('cved2');if(!el){el=document.createElement('div');el.id='cved2';document.body.append(el)}
  el.hidden=false;document.documentElement.classList.add('cved2-on');
  el.innerHTML=`<div class="ce-top"><button type="button" class="ce-txt" id="ceCancel">Отменить</button><span class="ce-title">ОБЛОЖКА</span><button type="button" class="ce-done" id="ceDone">Готово</button></div>
   <div class="ce-stage" id="ceStage"><div class="ce-cvwrap"><canvas id="ceCv" width="540" height="960"></canvas><canvas id="ceOv" width="540" height="960"></canvas></div><div class="ce-msg" id="ceMsg">Загружаю кадр…</div></div>
   <div class="ce-tools" id="ceTools"></div>
   <div class="ce-tabs">${[['adjust','Настроить'],['filters','Фильтры'],['crop','Обрезать'],['text','Текст']].map(([k,t])=>`<button type="button" data-tab="${k}" class="${S.tab===k?'on':''}">${t}</button>`).join('')}</div>`;
  el.querySelector('#ceCancel').onclick=close;
  el.querySelector('#ceDone').onclick=done;
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;el.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x===b));tools();overlay()});
  bindStage();tools();
  // исходник: прошлый исходник правки → свой кадр → кадр, из которого мост собрал обложку → выбор кадра из ролика
  const cand=[P.edit&&P.edit.src,P.photo&&!P.edit?P.photo:null,'cvbase_'+key].filter(Boolean);
  for(const id of cand){try{const f=await FB.get('cfiles/'+id);if(f&&f.data){await setSrc(id,f.data);return}}catch(_){}}
  msg('Исходного кадра этой обложки ещё нет. Выбери кадр из ролика или загрузи своё фото — во вкладке «Обрезать»');S.tab='crop';el.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('on',x.dataset.tab==='crop'));tools()}
function msg(t){const m=document.getElementById('ceMsg');if(m){m.textContent=t||'';m.hidden=!t}}
async function setSrc(id,data){S.src=await loadImg(data);S.srcId=id;msg('');draw()}
function close(){const el=document.getElementById('cved2');if(el){el.hidden=true;el.innerHTML=''}document.documentElement.classList.remove('cved2-on');S=null}

let raf=0,orig=false;
function draw(){if(!S||!S.src)return;cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const cv=document.getElementById('ceCv');if(!cv)return;render(cv,S.st,orig);overlay()})}
function overlay(){const ov=document.getElementById('ceOv');if(!ov||!S)return;const c=ov.getContext('2d'),w=ov.width,h=ov.height;c.clearRect(0,0,w,h);
  if(S.tab==='crop'){c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=1;for(let i=1;i<3;i++){c.beginPath();c.moveTo(w*i/3,0);c.lineTo(w*i/3,h);c.stroke();c.beginPath();c.moveTo(0,h*i/3);c.lineTo(w,h*i/3);c.stroke()}
    // сетка профиля Instagram показывает обложку 3:4 по центру — то, что вне рамки, в профиле обрежется
    const gh=w*4/3,gy=(h-gh)/2;c.fillStyle='rgba(0,0,0,.35)';c.fillRect(0,0,w,gy);c.fillRect(0,gy+gh,w,h-gy-gh);c.strokeStyle='#FFD60A';c.lineWidth=2;c.strokeRect(1,gy,w-2,gh);
    c.fillStyle='#FFD60A';c.font='600 13px -apple-system,system-ui,sans-serif';c.fillText('в сетке профиля 3:4',8,gy+18)}
  if(S.tab==='text'){ // примерное место текста; точный шрифт и раскладка — в итоговой обложке с Мака
    const place=S.P.place||'bottom',al=S.P.align||'center';const k=w/W;const lines=[S.w,S.l].filter(Boolean);if(!lines.length)return;
    c.textAlign=al==='left'?'left':al==='right'?'right':'center';const x=al==='left'?120*k:al==='right'?w-120*k:w/2;let y=place==='top'?330*k:1500*k;
    c.font=`900 ${Math.round(78*k)}px -apple-system,system-ui,sans-serif`;
    if((S.P.plate||'auto')!=='off'){c.fillStyle='rgba(0,0,0,.28)';c.fillRect(0,y-90*k,w,(lines.length*96+60)*k)}
    lines.forEach((t,i)=>{c.fillStyle=i===0?'#fff':'#E1FF47';c.fillText(String(t).toUpperCase().slice(0,40),x,y+i*96*k)});
    c.font='600 12px -apple-system,system-ui,sans-serif';c.fillStyle='rgba(255,255,255,.8)';c.textAlign='left';c.fillText('текст — примерно, точный шрифт будет в обложке',8,h-10)}}

/* жесты на кадре: в «Обрезать» — двигать одним пальцем, приближать двумя (или колесом мыши); на остальных — нажать и держать, чтобы увидеть оригинал */
function bindStage(){const st=document.getElementById('ceStage');const pts=new Map();let base=null;
  const rect=()=>document.getElementById('ceCv').getBoundingClientRect();
  st.onpointerdown=e=>{st.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(S.tab!=='crop'){orig=true;draw();return}base={c:{...S.st.crop},pts:new Map(pts)}};
  st.onpointermove=e=>{if(!pts.has(e.pointerId)||S.tab!=='crop'||!base)return;pts.set(e.pointerId,{x:e.clientX,y:e.clientY});const k=W/rect().width;
    const a=[...pts.values()],b=[...base.pts.values()];
    if(a.length===1&&b.length>=1){S.st.crop.ox=base.c.ox+(a[0].x-b[0].x)*k;S.st.crop.oy=base.c.oy+(a[0].y-b[0].y)*k}
    else if(a.length>=2&&b.length>=2){const d1=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),d0=Math.hypot(b[0].x-b[1].x,b[0].y-b[1].y);S.st.crop.z=clamp(base.c.z*d1/Math.max(1,d0),1,5);
      S.st.crop.ox=base.c.ox+((a[0].x+a[1].x)-(b[0].x+b[1].x))/2*k;S.st.crop.oy=base.c.oy+((a[0].y+a[1].y)-(b[0].y+b[1].y))/2*k}
    limitPan(S.st.crop,S.src);draw()};
  const up=e=>{pts.delete(e.pointerId);if(orig){orig=false;draw()}base=pts.size?{c:{...S.st.crop},pts:new Map(pts)}:null};
  st.onpointerup=up;st.onpointercancel=up;
  st.onwheel=e=>{if(S.tab!=='crop'||!S.src)return;e.preventDefault();S.st.crop.z=clamp((S.st.crop.z||1)*Math.exp(-e.deltaY*0.002),1,5);limitPan(S.st.crop,S.src);draw()}}

/* колесо-линейка, как в «Фото»: тянешь вбок — значение меняется, в центре жёлтая метка */
function ruler(host,val,min,max,onch){host.innerHTML=`<div class="ce-ruler"><div class="ce-rtrack"></div><div class="ce-rmark"></div></div>`;
  const tr=host.querySelector('.ce-rtrack'),span=max-min,PX=3.2;let v=val;
  const paint=()=>{let ticks='';for(let t=min;t<=max;t+=5){ticks+=`<i style="left:${(t-min)*PX}px" class="${t%25===0?'b':''}${t===0?' z':''}"></i>`}tr.innerHTML=ticks;tr.style.transform=`translateX(${-(v-min)*PX}px)`};paint();
  let sx=null,sv=0;const r=host.querySelector('.ce-ruler');
  r.onpointerdown=e=>{r.setPointerCapture(e.pointerId);sx=e.clientX;sv=v};
  r.onpointermove=e=>{if(sx==null)return;const nv=Math.round(clamp(sv-(e.clientX-sx)/PX,min,max));if(nv!==v){v=nv;if(navigator.vibrate&&v%25===0)navigator.vibrate(5);tr.style.transform=`translateX(${-(v-min)*PX}px)`;onch(v)}};
  r.onpointerup=r.onpointercancel=()=>{sx=null};
  r.onwheel=e=>{e.preventDefault();v=Math.round(clamp(v+(e.deltaX||e.deltaY)/8,min,max));tr.style.transform=`translateX(${-(v-min)*PX}px)`;onch(v)}}

function ring(v){const p=Math.abs(v)/100;return `conic-gradient(${v>=0?'#FFD60A':'#8E8E93'} ${p*360}deg, transparent 0)`}
function tools(){const el=document.getElementById('ceTools');if(!el||!S)return;const st=S.st;
  if(S.tab==='adjust'){const cur=S.sel,val=cur==='auto'?(st.adj.auto?100:0):(st.adj[cur]||0);
    el.innerHTML=`<div class="ce-name">${esc((ADJ.find(a=>a[0]===cur)||[])[1]||'')}<b>${cur==='auto'?(st.adj.auto?'вкл':'выкл'):val}</b></div>
     <div class="ce-icons">${ADJ.map(([k,t])=>{const v=k==='auto'?(st.adj.auto?100:0):(st.adj[k]||0);return `<button type="button" class="ce-ic${k===cur?' on':''}" data-adj="${k}" title="${t}" aria-label="${t}"><span class="ce-ring" style="background:${ring(v)}"></span><svg viewBox="0 0 24 24">${ICON[k]}</svg>${v&&k!=='auto'?`<em>${v>0?'+':''}${v}</em>`:''}</button>`}).join('')}</div>
     <div id="ceRul"></div><p class="ce-hint">Двойное нажатие на кружок — сбросить. Нажми и держи кадр — увидишь оригинал</p>`;
    el.querySelectorAll('[data-adj]').forEach(b=>{b.onclick=()=>{const k=b.dataset.adj;if(k==='auto'){if(S.sel==='auto'){toggleAuto()}S.sel='auto';tools();return}S.sel=k;tools();
        const s=el.querySelector('.ce-ic.on');if(s)s.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})};
      b.ondblclick=()=>{const k=b.dataset.adj;if(k==='auto'){st.adj.auto=0}else delete st.adj[k];tools();draw()}});
    if(cur==='auto'){el.querySelector('#ceRul').innerHTML=`<button type="button" class="ce-pill${st.adj.auto?' on':''}" id="ceAuto">${st.adj.auto?'Авто включено — нажми, чтобы выключить':'Включить авто'}</button>`;el.querySelector('#ceAuto').onclick=toggleAuto}
    else ruler(el.querySelector('#ceRul'),val,-100,100,v=>{if(v)st.adj[cur]=v;else delete st.adj[cur];const n=el.querySelector('.ce-name b');if(n)n.textContent=v;
      const ic=el.querySelector(`[data-adj="${cur}"]`);if(ic){ic.querySelector('.ce-ring').style.background=ring(v);let em=ic.querySelector('em');if(v){if(!em){em=document.createElement('em');ic.append(em)}em.textContent=(v>0?'+':'')+v}else if(em)em.remove()}draw()});
    return}
  if(S.tab==='filters'){el.innerHTML=`<div class="ce-name">${esc((FLT.find(f=>f[0]===st.filter)||FLT[0])[1])}${st.filter!=='none'?`<b>${st.fint}</b>`:''}</div>
     <div class="ce-filters">${FLT.map(([k,t])=>`<button type="button" class="ce-flt${k===st.filter?' on':''}" data-flt="${k}"><canvas width="72" height="128"></canvas><small>${t}</small></button>`).join('')}</div>
     ${st.filter!=='none'?'<div id="ceRul"></div>':''}`;
    // миниатюры фильтров на этом же кадре
    if(S.src)el.querySelectorAll('[data-flt]').forEach(b=>{const cv=b.querySelector('canvas');render(cv,{...st,adj:{},filter:b.dataset.flt,fint:100})});
    el.querySelectorAll('[data-flt]').forEach(b=>b.onclick=()=>{st.filter=b.dataset.flt;if(st.fint<1)st.fint=100;tools();draw()});
    if(st.filter!=='none')ruler(el.querySelector('#ceRul'),st.fint,0,100,v=>{st.fint=v;const n=el.querySelector('.ce-name b');if(n)n.textContent=v;draw()});
    return}
  if(S.tab==='crop'){const c=st.crop;
    el.innerHTML=`<div class="ce-name">Выпрямить<b>${Math.round(c.ang||0)}°</b></div><div id="ceRul"></div>
     <div class="ce-row"><button type="button" class="ce-pill" id="ceRot">Повернуть</button><button type="button" class="ce-pill" id="ceFlip">Отразить</button><button type="button" class="ce-pill" id="ceRst">Сбросить обрезку</button></div>
     <div class="ce-row"><button type="button" class="ce-pill" id="ceFr">Кадр из ролика</button><label class="ce-pill">Своё фото<input type="file" accept="image/*" id="ceUp" hidden></label>${S.P.edit?'<button type="button" class="ce-pill" id="ceOrig">Вернуть к оригиналу</button>':''}</div>
     <div id="ceFrames"></div><p class="ce-hint">Двигай кадр пальцем, приближай двумя. Жёлтая рамка — что останется в сетке профиля</p>`;
    ruler(el.querySelector('#ceRul'),Math.round(c.ang||0),-45,45,v=>{c.ang=v;limitPan(c,S.src||{width:W,height:H});el.querySelector('.ce-name b').textContent=v+'°';draw()});
    el.querySelector('#ceRot').onclick=()=>{c.rot=((c.rot||0)+3)%4;if(S.src)limitPan(c,S.src);draw()};
    el.querySelector('#ceFlip').onclick=()=>{c.flip=!c.flip;draw()};
    el.querySelector('#ceRst').onclick=()=>{st.crop=blank().crop;tools();draw()};
    el.querySelector('#ceFr').onclick=frames;
    el.querySelector('#ceUp').onchange=upload;
    const og=el.querySelector('#ceOrig');if(og)og.onclick=()=>{S.st=blank();tools();draw();cToast('Все правки сброшены — «Готово» сохранит оригинал')};
    return}
  if(S.tab==='text'){const p=S.P,tags=p.tags||{};const TPLN={classic:'Классика',side:'Колонка сбоку',dark:'Тёмный на светлом',empty:'Текст в пустом месте',behind:'Слово за спиной',tags:'Ценники',scene:'Сцена',object:'Предмет'};
    const sel=(k,opts,d)=>`<select data-tp="${k}">${opts.map(([a,b])=>`<option value="${a}"${String(p[k]??d)===String(a)?' selected':''}>${b}</option>`).join('')}</select>`;
    el.innerHTML=`<div class="ce-form">
      <label>Белая часть<input data-tt="w" value="${esc(S.w)}"></label><label>Салатовый акцент<input data-tt="l" value="${esc(S.l)}"></label>
      <label>Шаблон${sel('tpl',Object.entries(TPLN),S.cj.tpl||'classic')}</label>
      <label>Где текст${sel('place',[['bottom','внизу'],['top','вверху']],'bottom')}</label><label>Выравнивание${sel('align',[['center','по центру'],['left','слева'],['right','справа']],'center')}</label>
      <label>Плашка под текстом${sel('plate',[['auto','сама решает'],['on','всегда'],['off','никогда']],'auto')}</label><label>Цвет текста${sel('dark',[['','сам решает'],['false','белый'],['true','тёмный']],'')}</label>
      <label>Слово за спиной<input data-tp="word" value="${esc(p.word||'')}" placeholder="для шаблона «Слово за спиной»"></label>
      <label>Старая цена<input data-tg="old" value="${esc(tags.old||'')}" placeholder="для «Ценников»"></label><label>Новая цена<input data-tg="new" value="${esc(tags.new||'')}"></label></div>`;
    el.querySelectorAll('[data-tt]').forEach(i=>i.oninput=()=>{S[i.dataset.tt]=i.value;overlay()});
    el.querySelectorAll('[data-tp]').forEach(i=>i.oninput=i.onchange=()=>{const k=i.dataset.tp;let v=i.value;if(k==='dark')v=v===''?null:v==='true';if(v===null||v==='')delete p[k];else p[k]=v;overlay()});
    el.querySelectorAll('[data-tg]').forEach(i=>i.oninput=()=>{p.tags={...(p.tags||{}),[i.dataset.tg]:i.value}})}}
function toggleAuto(){const st=S.st;if(st.adj.auto){for(const k of Object.keys(st.adj._autoKeys||{}))delete st.adj[k];st.adj={...st.adj};delete st.adj._autoKeys;st.adj.auto=0}
  else{const a=autoAdj();st.adj={...st.adj,...a,auto:100,_autoKeys:a}}tools();draw()}

async function frames(){const box=document.getElementById('ceFrames');if(!box||!S)return;const key=S.key;
  let f=await FB.get('cfiles/cvfr_'+key).catch(()=>null);
  if(!f||!(f.frames||[]).length){box.innerHTML='<p class="ce-hint" id="ceFrSt">Беру кадры из ролика на Маке…</p>';const jid=await job('coverFrames',key);
    const j=await waitJob(jid,t=>{const s=document.getElementById('ceFrSt');if(s)s.textContent=t||'Беру кадры из ролика на Маке…'});
    if(j.status!=='done'){box.innerHTML=`<p class="ce-hint">Кадры не получились: ${esc(j.error||'')}</p>`;return}f=await FB.get('cfiles/cvfr_'+key).catch(()=>null)}
  if(!S||S.key!==key)return;
  box.innerHTML=`<div class="ce-strip">${(f.frames||[]).map((x,i)=>`<button type="button" data-fr="${i}"><img src="${x.data}" alt=""><small>${x.t} с</small></button>`).join('')}</div>`;
  box.querySelectorAll('[data-fr]').forEach(b=>b.onclick=async()=>{const fr=f.frames[+b.dataset.fr];box.querySelectorAll('[data-fr]').forEach(x=>x.classList.toggle('on',x===b));
    await setSrc(null,fr.data);msg('Беру этот кадр в полном размере…'); // пока ждём — показываем миниатюру
    const jid=await job('coverBase',key,{t:fr.t});const j=await waitJob(jid);if(!S||S.key!==key)return;
    if(j.status==='done'){const c=await FB.get('cfiles/cvbase_'+key).catch(()=>null);if(c&&c.data){await setSrc('cvbase_'+key,c.data);cToast('Кадр '+fr.t+' с')}}else{msg('');cToast('Полный кадр не получился: '+(j.error||''))}})}
async function upload(e){const file=e.target.files[0];if(!file||!S)return;msg('Загружаю фото…');
  try{const im=await loadImg(URL.createObjectURL(file));const k=Math.min(1,2200/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    let q=.9,u=c.toDataURL('image/jpeg',q);while(u.length>950000&&q>.5){q-=.06;u=c.toDataURL('image/jpeg',q)}
    const fid='cvsrc_'+Date.now().toString(36);await FB.set('cfiles/'+fid,{client:CUR,data:u,at:new Date().toISOString(),kind:'cover-src',reel:S.key});S.st.crop=blank().crop;await setSrc(fid,u);tools()}
  catch(err){msg('');cToast('Не загрузилось: '+(err.message||err))}}

async function done(){if(!S)return;if(!S.src){cToast('Сначала выбери кадр');return}const btn=document.getElementById('ceDone');btn.disabled=true;btn.textContent='Сохраняю…';
  try{const key=S.key;let srcId=S.srcId;
    if(!srcId){cToast('Дождись полного кадра');btn.disabled=false;btn.textContent='Готово';return}
    // готовый фон 1080×1920 с правками → в базу, мост соберёт на нём обложку с текстом
    const cv=document.createElement('canvas');cv.width=W;cv.height=H;render(cv,S.st,false);
    let q=.9,u=cv.toDataURL('image/jpeg',q);while(u.length>950000&&q>.5){q-=.05;u=cv.toDataURL('image/jpeg',q)}
    const out='cvedit_'+key;await FB.set('cfiles/'+out,{client:CUR,data:u,at:new Date().toISOString(),kind:'cover-edit',reel:key});
    const st=JSON.parse(JSON.stringify(S.st));delete st.adj._autoKeys;
    const params={...S.P,photo:out,zoom:1,dx:0,dy:0,flip:false,noGrade:true,edit:{...st,src:srcId}};delete params.t;
    const tpl=params.tpl||S.cj.tpl||'classic';params.tpl=tpl;
    await FB.update('reels/'+key,{coverJob:{...S.cj,status:'requested',w:S.w.trim(),l:S.l.trim(),tpl,params,note:'',requestedAt:new Date().toISOString(),error:'',warn:[]}});
    await job('cover',key);close();cToast('Собираю обложку с твоими правками');if(window.openCoverPanel)setTimeout(()=>window.openCoverPanel(key),400)}
  catch(e){btn.disabled=false;btn.textContent='Готово';cToast('Не сохранилось: '+(e.code||e.message||'ошибка'))}}

window.openCoverEditor=open;
window.__coverEditTest={process,effective,drawCrop,limitPan,autoAdj:()=>autoAdj()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S)close()});
})();
