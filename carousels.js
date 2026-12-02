/* KU Пульт — карусели. Один инструмент для всех клиентов, как обложки:
   айдентика клиента (шрифт, цвета, сетка, типы слайдов, правила текста) — это данные в clients/{id}.carousel,
   а рисует всё один движок прямо в браузере на холсте 1080×1350 (4:5, решение Роберта 2 декабря 2026).
   Источник правил для Кости — «Карусели — инструкция для KU Пульт.md» и carousel-template.json (папка carousel-engine).
   Карусель: carousels/{id} (тексты слайдов, подпись, дата, статус), фото слайдов — отдельно в cfiles/{id}, по одному чтению на фото.
   Экспорт: на iPhone — меню «Поделиться» → «Сохранить изображения», на Маке — файлы в «Загрузки» */
(function(){
const W=1080,H=1350;
const DEF={font:{family:'Inter',css:'https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,600;1,800&display=swap'},
  handle:'',year:String(new Date().getFullYear()),accent:'#E1FF47',bg:'#0D0D0C',
  margin:72,bottom:150,gap:28,rightLeft:420,headlineMax:936,bodyMax:720,punchMax:780,
  sizes:{cover:84,headline:76,narrow:68,final:110,kicker:24,subtitle:34,body:28,punch:30,chip:22,ctaTitle:30,ctaList:24,ctaLink:26,top:18,hint:22},
  overlay:[[0,.5],[.16,0],[.26,0],[.44,.55],[.62,.84],[1,.93]],sat:.86,con:1.05,
  nbsp:['в','во','с','со','и','а','но','к','ко','о','об','у','из','за','до','от','на','не','ни','по','что','как','да','же','или','для','без','при','под','над','это','мы','я'],
  rules:'Одна мысль на слайд. Заголовок — вывод слайда, 2–4 слова, капс, без точки, вторая строка акцентом. Метка темы 2–3 слова. Основной текст 25–45 слов. Главная мысль — в тезис. Перечисления — в таблетки. Обложка: крючок-вопрос, подзаголовок, «Листайте →». Слово «слайд» на слайдах не пишется. Фактов от себя не добавлять.'};
const TYPES={cover:'Обложка',photo_text:'Фото и текст',list_chips:'Список таблетками',offer_link:'Оффер со ссылкой',final:'Вывод'};
let LIST=[],CUR_C=null,SEL=0,PHOTOS={},WATCH=null,WCLI=null,saveT=null,fontReady=null;
const id8=()=>Math.random().toString(36).slice(2,10);
const ident=()=>{const c=(CL[CUR]&&CL[CUR].carousel)||{};return {...DEF,...c,sizes:{...DEF.sizes,...(c.sizes||{})}}};

function loadFont(I){if(fontReady)return fontReady;
  const l=document.createElement('link');l.rel='stylesheet';l.href=I.font.css;document.head.append(l);
  fontReady=Promise.all(['400 28px','600 28px','italic 800 76px'].map(f=>document.fonts.load(f+' '+I.font.family))).catch(()=>{});return fontReady}

/* ---------- раскладка текста ---------- */
function glue(text,I){const ws=String(text||'').split(/\s+/).filter(Boolean),out=[];
  for(let i=0;i<ws.length;i++){let w=ws[i];while(i<ws.length-1&&I.nbsp.includes(w.toLowerCase().replace(/[«(]/g,''))){w+=' '+ws[++i]}
    if(ws[i+1]==='—'||ws[i+1]==='–'){w+=' '+ws[++i]}out.push(w)}return out}
function wrap(ctx,text,max,I){const words=glue(text,I),lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width<=max||!cur)cur=t;else{lines.push(cur);cur=w}}if(cur)lines.push(cur);return lines}
const F=(I,w,sz,it)=>`${it?'italic ':''}${w} ${sz}px ${I.font.family}, 'Helvetica Neue', Arial, sans-serif`;
function headSize(ctx,lines,base,max,I){ctx.font=F(I,800,100,true);const wmax=Math.max(1,...lines.map(l=>ctx.measureText(String(l).toUpperCase()).width));return Math.min(base,Math.floor(max*100/wmax))}
// один кегль заголовков на всех контентных слайдах (правило инструкции) — общий минимум по карусели
function sharedHead(ctx,c,I){let s=I.sizes.headline;for(const sl of c.slides||[]){if(sl.type==='cover'||sl.type==='final')continue;
  const right=sl.layout==='right';s=Math.min(s,headSize(ctx,sl.headline||[],right?I.sizes.narrow:I.sizes.headline,right?W-I.rightLeft-I.margin:I.headlineMax,I))}return s}

/* ---------- рисование слайда ---------- */
const imgCache={};
function photoImg(fid){if(!fid||!PHOTOS[fid])return null;if(imgCache[fid])return imgCache[fid];const im=new Image();im.src=PHOTOS[fid];imgCache[fid]=im;im.onload=()=>redraw();return im}
function grade(ctx,I){try{const d=ctx.getImageData(0,0,W,H),p=d.data,s=I.sat,c=I.con;
  for(let i=0;i<p.length;i+=4){const l=.299*p[i]+.587*p[i+1]+.114*p[i+2];for(let k=0;k<3;k++){let v=l+(p[i+k]-l)*s;v=(v-128)*c+128;p[i+k]=v<0?0:v>255?255:v}}ctx.putImageData(d,0,0)}catch(_){}}
function draw(cv,c,i){const I=ident(),sl=c.slides[i]||{},ctx=cv.getContext('2d');cv.width=W;cv.height=H;
  ctx.fillStyle=I.bg;ctx.fillRect(0,0,W,H);
  const im=photoImg(sl.photo);
  if(im&&im.complete&&im.naturalWidth){const z=Math.max(1,sl.zoom||1),sc=Math.max(W/im.naturalWidth,H/im.naturalHeight)*z,dw=im.naturalWidth*sc,dh=im.naturalHeight*sc;
    const fx=sl.fx??.5,fy=sl.dy??.35;ctx.drawImage(im,(W-dw)*fx,(H-dh)*fy,dw,dh);grade(ctx,I)}
  // затемнение: снизу под текстом; для колонки справа — ещё и справа
  const ov=sl.ov??1,g=ctx.createLinearGradient(0,0,0,H);I.overlay.forEach(([p,a])=>g.addColorStop(p,`rgba(0,0,0,${a*ov})`));ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(sl.layout==='right'){const g2=ctx.createLinearGradient(0,0,W,0);[[0,0],[.3,0],[.6,.55*ov],[1,.7*ov]].forEach(([p,a])=>g2.addColorStop(p,`rgba(0,0,0,${a})`));ctx.fillStyle=g2;ctx.fillRect(0,0,W,H)}
  ctx.textBaseline='alphabetic';
  // верхняя строка: ник и год
  ctx.font=F(I,400,I.sizes.top);ctx.fillStyle='rgba(255,255,255,0.9)';ctx.textAlign='left';ctx.fillText(I.handle||'',I.margin,56+I.sizes.top);ctx.textAlign='right';ctx.fillText(I.year||'',W-I.margin,56+I.sizes.top);ctx.textAlign='left';
  // блок контента: собираем элементы сверху вниз, потом ставим низом на bottom
  const right=sl.layout==='right',x0=right?I.rightLeft:I.margin,colW=W-x0-I.margin;
  const hs=sl.type==='cover'?headSize(ctx,sl.headline||[],I.sizes.cover,I.headlineMax,I):sl.type==='final'?headSize(ctx,sl.headline||[],I.sizes.final,I.headlineMax,I):sharedHead(ctx,c,I);
  const items=[];const add=(h,fn)=>items.push({h,fn});
  const kicker=()=>{if(!sl.kicker)return;add(26,y=>{ctx.fillStyle=I.accent;ctx.fillRect(x0,y,4,26);ctx.font=F(I,600,I.sizes.kicker);ctx.fillStyle='#fff';ctx.fillText(sl.kicker,x0+18,y+21)})};
  const headline=()=>{const L=(sl.headline||[]).filter(Boolean);if(!L.length)return;const lh=hs*.98,acc=sl.type==='cover'?L.length-1:Math.min(1,L.length-1);
    add(lh*L.length,y=>{ctx.font=F(I,800,hs,true);L.forEach((t,k)=>{ctx.fillStyle=k===acc&&L.length>1?I.accent:'#fff';ctx.fillText(String(t).toUpperCase(),x0,y+hs*.84+k*lh)})})};
  const para=(text,size,weight,lhk,color,max,xoff)=>{ctx.font=F(I,weight,size);const ls=wrap(ctx,text,max,I),lh=size*lhk;add(lh*ls.length,y=>{ctx.font=F(I,weight,size);ctx.fillStyle=color;ls.forEach((t,k)=>ctx.fillText(t,x0+(xoff||0),y+size*.92+k*lh))})};
  const subtitle=()=>{if(sl.subtitle)para(sl.subtitle,I.sizes.subtitle,400,1.25,'#fff',Math.min(I.headlineMax,colW))};
  const body=()=>{(sl.body||[]).filter(Boolean).forEach((p,k)=>{para(p,I.sizes.body,400,1.32,'rgba(255,255,255,0.92)',Math.min(I.bodyMax,colW));if(k<sl.body.length-1)items[items.length-1].h+=14-I.gap})};
  const punch=()=>{if(!sl.punch)return;ctx.font=F(I,600,I.sizes.punch);const ls=wrap(ctx,sl.punch,Math.min(I.punchMax,colW)-24,I),lh=I.sizes.punch*1.28;
    add(lh*ls.length,y=>{ctx.fillStyle=I.accent;ctx.fillRect(x0,y,4,lh*ls.length);ctx.font=F(I,600,I.sizes.punch);ctx.fillStyle='#fff';ls.forEach((t,k)=>ctx.fillText(t,x0+24,y+I.sizes.punch*.92+k*lh))})};
  const chips=()=>{const cs=(sl.chips||[]).filter(Boolean);if(!cs.length)return;ctx.font=F(I,600,I.sizes.chip);const rows=[[]];let x=0;const ch=I.sizes.chip+20;
    cs.forEach(t=>{const w=ctx.measureText(t).width+36;if(x+w>colW&&rows[rows.length-1].length){rows.push([]);x=0}rows[rows.length-1].push([t,w,x]);x+=w+10});
    add(rows.length*ch+(rows.length-1)*10,y=>{ctx.font=F(I,600,I.sizes.chip);rows.forEach((r,ri)=>r.forEach(([t,w,xx])=>{const yy=y+ri*(ch+10);rr(ctx,x0+xx,yy,w,ch,ch/2);ctx.fillStyle='rgba(0,0,0,0.25)';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='rgba(255,255,255,0.55)';ctx.stroke();ctx.fillStyle='#fff';ctx.fillText(t,x0+xx+18,yy+ch/2+I.sizes.chip*.35)}))})};
  const cta=()=>{const c2=sl.cta||{};if(!c2.title&&!c2.link)return;const pw=Math.min(I.headlineMax,colW),inner=pw-56;
    ctx.font=F(I,600,I.sizes.ctaTitle);const t=wrap(ctx,c2.title||'',inner,I);ctx.font=F(I,400,I.sizes.ctaList);const l=wrap(ctx,c2.list||'',inner,I);
    const h=26*2+t.length*I.sizes.ctaTitle*1.22+(l.length?14+l.length*I.sizes.ctaList*1.35:0)+(c2.link?14+I.sizes.ctaLink*1.2:0);
    add(h,y=>{rr(ctx,x0,y,pw,h,22);ctx.fillStyle='rgba(10,10,10,0.62)';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle=I.accent;ctx.stroke();let yy=y+26;
      ctx.font=F(I,600,I.sizes.ctaTitle);ctx.fillStyle='#fff';t.forEach(s=>{ctx.fillText(s,x0+28,yy+I.sizes.ctaTitle*.92);yy+=I.sizes.ctaTitle*1.22});
      if(l.length){yy+=14;ctx.font=F(I,400,I.sizes.ctaList);ctx.fillStyle='rgba(255,255,255,0.88)';l.forEach(s=>{ctx.fillText(s,x0+28,yy+I.sizes.ctaList*.92);yy+=I.sizes.ctaList*1.35})}
      if(c2.link){yy+=14;ctx.font=F(I,800,I.sizes.ctaLink,true);ctx.fillStyle=I.accent;ctx.fillText(c2.link,x0+28,yy+I.sizes.ctaLink*.92)}})};
  const order={cover:[kicker,headline,subtitle],photo_text:[kicker,headline,body,punch],list_chips:[kicker,headline,chips,body,punch],offer_link:[kicker,headline,body,cta],final:[kicker,body,punch,headline]}[sl.type||'photo_text']||[kicker,headline,body,punch];
  order.forEach(f=>f());
  const total=items.reduce((s,it)=>s+it.h,0)+I.gap*Math.max(0,items.length-1);let y=H-I.bottom-total;
  items.forEach(it=>{it.fn(y);y+=it.h+I.gap});
  // точки: столько, сколько слайдов, активная — текущая
  const n=c.slides.length,dw=22,gp=6,tw=n*dw+(n-1)*gp;let dx=(W-tw)/2;for(let k=0;k<n;k++){rr(ctx,dx,H-66-9,dw,9,5);ctx.fillStyle=k===i?I.accent:'rgba(235,235,235,0.75)';ctx.fill();dx+=dw+gp}
  if(sl.type==='cover'){ctx.font=F(I,600,I.sizes.hint);ctx.fillStyle='#fff';ctx.textAlign='right';ctx.fillText('Листайте →',W-I.margin,H-56);ctx.textAlign='left'}
  return {topY:H-I.bottom-total,hs}}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}

/* ---------- проверка по чек-листу инструкции ---------- */
function qa(c){const I=ident(),cv=document.createElement('canvas'),ctx=cv.getContext('2d'),out=[];cv.width=W;cv.height=H;
  const shared=sharedHead(ctx,c,I);
  c.slides.forEach((sl,i)=>{const n=i+1,right=sl.layout==='right',max=right?W-I.rightLeft-I.margin:I.headlineMax;
    const hs=sl.type==='cover'?headSize(ctx,sl.headline||[],I.sizes.cover,I.headlineMax,I):sl.type==='final'?headSize(ctx,sl.headline||[],I.sizes.final,I.headlineMax,I):shared;
    ctx.font=F(I,800,hs,true);(sl.headline||[]).forEach(l=>{if(ctx.measureText(String(l).toUpperCase()).width>max+1)out.push(`${n}: строка заголовка «${l}» шире поля`)});
    (sl.headline||[]).forEach(l=>{const w=String(l).trim().split(/\s+/);if(w.length===1&&w[0].length<=2)out.push(`${n}: в заголовке строка из одного короткого слова «${l}»`);if(I.nbsp.includes((w[w.length-1]||'').toLowerCase()))out.push(`${n}: строка заголовка заканчивается предлогом «${l}»`);if(/^[—–-]/.test(String(l).trim()))out.push(`${n}: строка заголовка начинается с тире`)});
    if(hs<56&&sl.type!=='final')out.push(`${n}: заголовок получился мелким (${hs} px) — сократи самую длинную строку`);
    const words=(sl.body||[]).join(' ').split(/\s+/).filter(Boolean).length;if(sl.type!=='cover'&&words>45)out.push(`${n}: основной текст ${words} слов — больше 45`);
    if(/слайд/i.test([sl.kicker,...(sl.headline||[]),sl.subtitle,...(sl.body||[]),sl.punch].join(' ')))out.push(`${n}: на слайде написано слово «слайд»`);
    if(/на нашем сайте/i.test(JSON.stringify(sl)))out.push(`${n}: «на нашем сайте» — у Кости пишем «на моем сайте»`);
    if(!sl.photo)out.push(`${n}: нет фото`);
    const r=draw(cv,c,i);if(r.topY<120)out.push(`${n}: текста слишком много — блок упирается в верх слайда`)});
  if(c.slides.length&&c.slides[0].type!=='cover')out.push('первый слайд не обложка');
  const ph=c.slides.map(s=>s.photo).filter(Boolean);if(new Set(ph).size<ph.length)out.push('одно и то же фото на нескольких слайдах');
  return out}

/* ---------- данные ---------- */
function watch(){if(WCLI===CUR&&WATCH)return;if(WATCH)WATCH();WCLI=CUR;WATCH=FB.watch('carousels',l=>{LIST=l.sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));if(VIEW==='carousels'){if(CUR_C){const f=LIST.find(x=>x.id===CUR_C.id);if(f&&!document.activeElement.closest('#crform'))CUR_C=f}render()}},null,[['client','==',CUR]])}
async function loadPhotos(c){for(const s of c.slides||[]){if(s.photo&&!PHOTOS[s.photo]){try{const f=await FB.get('cfiles/'+s.photo);if(f&&f.data)PHOTOS[s.photo]=f.data}catch(_){}}}}
function save(){clearTimeout(saveT);const st=document.getElementById('crst');if(st)st.textContent='сохраняю…';
  saveT=setTimeout(async()=>{try{await FB.update('carousels/'+CUR_C.id,{title:CUR_C.title||'',caption:CUR_C.caption||'',date:CUR_C.date||'',status:CUR_C.status||'draft',slides:CUR_C.slides,updatedAt:new Date().toISOString()});const s=document.getElementById('crst');if(s)s.textContent='сохранено'}catch(e){const s=document.getElementById('crst');if(s)s.textContent='не сохранилось: '+(e.code||'ошибка')}},700)}
function shrink(file){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);let q=.86,u=c.toDataURL('image/jpeg',q);while(u.length>900000&&q>.5){q-=.08;u=c.toDataURL('image/jpeg',q)}res(u)};im.onerror=rej;im.src=URL.createObjectURL(file)})}

/* ---------- экран ---------- */
function setup(){if(document.getElementById('v-carousels'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-carousels';sec.hidden=true;sec.innerHTML='<div id="crwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&nav.querySelector('[data-v="formats"]');const b=document.createElement('button');b.type='button';b.dataset.v='carousels';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="4" width="10" height="16" rx="2"/><path d="M4 7v10M20 7v10"/></svg><span>Карусели</span>';
  after?after.insertAdjacentElement('afterend',b):nav&&nav.append(b);b.onclick=()=>goView('carousels');if(typeof TT2!=='undefined')TT2.carousels='Карусели'}
let PREV=null;function redraw(){if(!CUR_C||VIEW!=='carousels')return;const m=document.getElementById('crmain');if(m)draw(m,CUR_C,SEL);document.querySelectorAll('#crstrip canvas').forEach((cv,i)=>{draw(cv,CUR_C,i)})}
function listHTML(){const ST={draft:'черновик',ready:'готова',posted:'выложена'};
  return `<div class="panel glass"><div class="ph"><h2>Карусели</h2><span class="cn">${LIST.length}</span></div>
   <p class="m">Формат 4:5, 1080×1350. Стиль берётся из айдентики клиента. Вставь текст — Claude разложит его по слайдам по правилам, дальше правишь тексты и фото сам</p>
   <form id="crnew" class="addrow"><input id="crnt" placeholder="Название карусели, например «Недвижимость Дубая осенью»"><button class="btn" type="submit">Создать</button></form>
   <div class="crlist">${LIST.map(c=>`<button type="button" class="crrow" data-cid="${esc(c.id)}"><b>${esc(c.title||'Без названия')}</b><small>${esc(ST[c.status]||'черновик')} · слайдов ${(c.slides||[]).length}${c.date?' · выход '+esc(c.date):''}</small></button>`).join('')||'<p class="m">Пока нет ни одной</p>'}</div></div>`}
function slideForm(sl){const I=ident(),t=sl.type||'photo_text',v=x=>esc(x||'');
  return `<div id="crform" class="crform">
   <div class="grid2"><label>Тип слайда<select data-f="type">${Object.entries(TYPES).map(([k,n])=>`<option value="${k}"${k===t?' selected':''}>${n}</option>`).join('')}</select></label>
    <label>Текст<select data-f="layout"><option value="bottom"${sl.layout!=='right'?' selected':''}>внизу</option><option value="right"${sl.layout==='right'?' selected':''}>колонкой справа (лицо слева)</option></select></label></div>
   <label>Метка темы (2–3 слова)<input data-f="kicker" value="${v(sl.kicker)}"></label>
   <label>Заголовок — каждая строка с новой строки (${t==='cover'?'акцентом последняя':'акцентом вторая'})<textarea data-f="headline" rows="3">${v((sl.headline||[]).join('\n'))}</textarea></label>
   ${t==='cover'?`<label>Подзаголовок<input data-f="subtitle" value="${v(sl.subtitle)}"></label>`:''}
   ${t!=='cover'?`<label>Основной текст (абзацы через пустую строку, 25–45 слов)<textarea data-f="body" rows="5">${v((sl.body||[]).join('\n\n'))}</textarea></label>`:''}
   ${['photo_text','list_chips','final'].includes(t)?`<label>Главная мысль (тезис с полосой)<textarea data-f="punch" rows="2">${v(sl.punch)}</textarea></label>`:''}
   ${t==='list_chips'?`<label>Таблетки — по одной в строке<textarea data-f="chips" rows="3">${v((sl.chips||[]).join('\n'))}</textarea></label>`:''}
   ${t==='offer_link'?`<label>Карточка: заголовок<input data-f="cta.title" value="${v((sl.cta||{}).title)}"></label><label>Карточка: что внутри (через ·)<input data-f="cta.list" value="${v((sl.cta||{}).list)}"></label><label>Карточка: ссылка<input data-f="cta.link" value="${v((sl.cta||{}).link)}"></label>`:''}
   <div class="crph"><label class="btn ghost">${sl.photo?'Заменить фото':'Добавить фото'}<input type="file" accept="image/*" data-photo hidden></label>${sl.photo?'<button class="btn ghost" type="button" data-nophoto>Убрать фото</button>':''}</div>
   ${sl.photo?`<label>Кадр по вертикали<input type="range" min="0" max="1" step="0.01" data-f="dy" value="${sl.dy??.35}"></label><label>Кадр по горизонтали<input type="range" min="0" max="1" step="0.01" data-f="fx" value="${sl.fx??.5}"></label><label>Приближение<input type="range" min="1" max="1.8" step="0.01" data-f="zoom" value="${sl.zoom||1}"></label>`:''}
   <label>Затемнение под текстом<input type="range" min="0.5" max="1" step="0.01" data-f="ov" value="${sl.ov??1}"></label>
   <div class="crbtns"><button class="btn ghost" type="button" data-mv="-1">Выше</button><button class="btn ghost" type="button" data-mv="1">Ниже</button><button class="btn ghost" type="button" data-dup>Копия слайда</button><button class="btn ghost" type="button" data-del>Удалить слайд</button></div></div>`}
function editorHTML(){const c=CUR_C,ST=[['draft','черновик'],['ready','готова'],['posted','выложена']];
  return `<div class="panel glass crtop"><button class="btn ghost" type="button" data-back>← Все карусели</button>
    <input class="crtitle" data-c="title" value="${esc(c.title||'')}" placeholder="Название"><span class="m" id="crst"></span>
    <div class="crmeta"><label>Выход<input type="date" data-c="date" value="${esc(c.date||'')}"></label><label>Статус<select data-c="status">${ST.map(([k,n])=>`<option value="${k}"${(c.status||'draft')===k?' selected':''}>${n}</option>`).join('')}</select></label></div></div>
   <div class="crgrid">
    <div class="panel glass crleft"><div id="crstrip" class="crstrip">${c.slides.map((s,i)=>`<button type="button" class="crthumb${i===SEL?' on':''}" data-si="${i}"><canvas></canvas><small>${i+1}. ${esc(TYPES[s.type]||'')}</small></button>`).join('')}</div>
     <button class="btn ghost" type="button" data-add>+ Слайд</button></div>
    <div class="crcenter"><canvas id="crmain"></canvas><div class="crbtns"><button class="btn" type="button" data-export>Скачать все слайды</button><button class="btn ghost" type="button" data-export1>Только этот</button></div><ul class="crqa" id="crqa"></ul></div>
    <div class="panel glass crright">${c.slides[SEL]?slideForm(c.slides[SEL]):'<p class="m">Добавь первый слайд или собери из текста</p>'}</div></div>
   <div class="panel glass"><h3>Собрать из текста</h3><p class="m">Вставь текст поста или идею по слайдам. Claude разложит по типам слайдов и правилам айдентики клиента, голос и факты сохранит. Фото останутся твоими</p>
    <textarea id="crsrc" rows="6" placeholder="Текст…">${esc(c.src||'')}</textarea><div class="crbtns"><button class="btn" type="button" data-draft>Разложить по слайдам</button><span class="m" id="crdst"></span></div></div>
   <div class="panel glass"><h3>Подпись к посту</h3><textarea data-c="caption" rows="5" placeholder="Подпись — не раскрывает главное, вопрос в конце">${esc(c.caption||'')}</textarea><div class="crbtns"><button class="btn ghost" type="button" data-copycap>Скопировать подпись</button></div></div>`}
function render(){const el=document.getElementById('crwrap');if(!el)return;
  if(!CUR_C){el.innerHTML=listHTML();bindList(el);return}
  el.innerHTML=editorHTML();bindEditor(el);loadFont(ident()).then(()=>{redraw();showQA()})}
function showQA(){const q=document.getElementById('crqa');if(!q||!CUR_C)return;const r=qa(CUR_C);q.innerHTML=r.length?r.map(x=>`<li>${esc(x)}</li>`).join(''):'<li class="ok">Проверка по чек-листу пройдена</li>'}
function bindList(el){const f=el.querySelector('#crnew');if(f)f.onsubmit=async e=>{e.preventDefault();const t=el.querySelector('#crnt').value.trim()||'Новая карусель';
    const r=await FB.add('carousels',{client:CUR,title:t,status:'draft',slides:[{type:'cover',headline:['','',''],kicker:'',subtitle:''}],caption:'',createdAt:new Date().toISOString()});
    cToast('Карусель создана');CUR_C={id:r.id,client:CUR,title:t,status:'draft',slides:[{type:'cover',headline:[],kicker:'',subtitle:''}]};SEL=0;render()};
  el.querySelectorAll('[data-cid]').forEach(b=>b.onclick=async()=>{CUR_C=LIST.find(x=>x.id===b.dataset.cid);SEL=0;if(!CUR_C)return;CUR_C.slides=CUR_C.slides||[];b.textContent='Открываю…';await loadPhotos(CUR_C);render()})}
function bindEditor(el){const c=CUR_C;
  el.querySelector('[data-back]').onclick=()=>{CUR_C=null;render()};
  el.querySelectorAll('[data-c]').forEach(i=>i.oninput=i.onchange=()=>{c[i.dataset.c]=i.value;save()});
  el.querySelectorAll('[data-si]').forEach(b=>b.onclick=()=>{SEL=+b.dataset.si;render()});
  el.querySelector('[data-add]').onclick=()=>{c.slides.splice(SEL+1,0,{type:'photo_text',headline:[],body:[]});SEL++;save();render()};
  const form=el.querySelector('#crform');
  if(form){const sl=c.slides[SEL];
    form.querySelectorAll('[data-f]').forEach(i=>{const k=i.dataset.f;i.oninput=i.onchange=()=>{let v=i.value;
      if(k==='headline'||k==='chips')v=v.split('\n').map(s=>s.trim()).filter((s,ix,a)=>s||ix<a.length-1);
      if(k==='body')v=v.split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean);
      if(['dy','fx','zoom','ov'].includes(k))v=+v;
      if(k.startsWith('cta.')){sl.cta=sl.cta||{};sl.cta[k.slice(4)]=v}else sl[k]=v;
      save();if(k==='type'||k==='layout'){render()}else{redraw();clearTimeout(window.__crq);window.__crq=setTimeout(showQA,400)}}});
    const ph=form.querySelector('[data-photo]');if(ph)ph.onchange=async()=>{const f=ph.files[0];if(!f)return;cToast('Загружаю фото…');
      try{const data=await shrink(f);const fid='cf_'+id8()+Date.now().toString(36);await FB.set('cfiles/'+fid,{client:CUR,data,at:new Date().toISOString()});PHOTOS[fid]=data;sl.photo=fid;save();render();cToast('Фото добавлено')}catch(e){cToast('Фото не загрузилось: '+(e.message||e))}};
    const np=form.querySelector('[data-nophoto]');if(np)np.onclick=()=>{delete sl.photo;save();render()};
    form.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>{const j=SEL+(+b.dataset.mv);if(j<0||j>=c.slides.length)return;[c.slides[SEL],c.slides[j]]=[c.slides[j],c.slides[SEL]];SEL=j;save();render()});
    form.querySelector('[data-dup]').onclick=()=>{c.slides.splice(SEL+1,0,JSON.parse(JSON.stringify(sl)));SEL++;save();render()};
    form.querySelector('[data-del]').onclick=e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Точно удалить?';return}c.slides.splice(SEL,1);SEL=Math.max(0,SEL-1);save();render()}}
  el.querySelector('[data-export]').onclick=()=>exportSlides(c.slides.map((_,i)=>i));
  el.querySelector('[data-export1]').onclick=()=>exportSlides([SEL]);
  el.querySelector('[data-copycap]').onclick=async()=>{try{await navigator.clipboard.writeText(c.caption||'');cToast('Подпись скопирована')}catch(_){cToast('Не скопировалось')}};
  el.querySelector('[data-draft]').onclick=async e=>{const b=e.target,src=el.querySelector('#crsrc').value.trim();if(src.length<40){cToast('Вставь текст подлиннее');return}if(!isOwner()){cToast('Запускать может только Роберт');return}
    b.disabled=true;c.src=src;await FB.update('carousels/'+c.id,{src});const jid='car_'+Date.now().toString(36);
    await FB.set('jobs/'+jid,{type:'carouselDraft',carousel:c.id,client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});const st=el.querySelector('#crdst');st.textContent='в очереди';
    const t=setInterval(async()=>{const j=await FB.get('jobs/'+jid).catch(()=>null);if(!j)return;st.textContent=j.status==='done'?'Готово':j.status==='error'?'Ошибка: '+(j.error||''):(j.stage||'в очереди');
      if(j.status==='done'||j.status==='error'){clearInterval(t);b.disabled=false;if(j.status==='done'){const fresh=await FB.get('carousels/'+c.id);if(fresh){CUR_C={...fresh,id:c.id};SEL=0;await loadPhotos(CUR_C);render()}cToast('Слайды разложены — проверь тексты и добавь фото')}}},3000)}}
async function exportSlides(idx){await loadFont(ident());const files=[];for(const i of idx){const cv=document.createElement('canvas');draw(cv,CUR_C,i);
    const blob=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92));files.push(new File([blob],`${(CUR_C.title||'карусель').slice(0,40)} ${String(i+1).padStart(2,'0')}.jpg`,{type:'image/jpeg'}))}
  if(navigator.canShare&&navigator.canShare({files})){try{await navigator.share({files});return}catch(e){if(e.name==='AbortError')return;
      // Safari открывает меню только в момент касания: если подготовка заняла время — второе нажатие
      if(e.name==='NotAllowedError'){const b=document.querySelector('[data-export]');if(b){b.textContent='Сохранить в Фото';b.onclick=async()=>{try{await navigator.share({files})}catch(_){}b.textContent='Скачать все слайды';b.onclick=()=>exportSlides(CUR_C.slides.map((_,i)=>i))}}cToast('Слайды готовы — нажми «Сохранить в Фото»');return}}}
  for(const f of files){const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();await new Promise(r=>setTimeout(r,300))}
  cToast(files.length>1?`Скачано слайдов: ${files.length}`:'Слайд скачан')}

setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='carousels'){watch();render()}};
window.carouselDraw=draw;window.carouselQA=qa;
})();
