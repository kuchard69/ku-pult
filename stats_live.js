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
      p.views??null,p.reach??null,p.likes??null,p.com??null,p.sh??null,p.sv??null,p.fol??null,p.avg??null,'',r.transcript||'',p.rid||''];
    if(c in idx){const old=KO.pubs[idx[c]];[7,8,9,10,11,12,14].forEach(k=>{if(row[k]!=null)old[k]=row[k]});if(!old[17]&&row[17])old[17]=row[17]}
    else{KO.pubs.push(row);idx[c]=KO.pubs.length-1;added++}
    window.__thumbs=window.__thumbs||{};if(p.thumb)window.__thumbs[c]=p.thumb});
  KO.pubs.sort((a,b)=>a[0].localeCompare(b[0]));
  PROJ.ko=buildKO();PROJ.ko.posts.forEach(p=>{if(!p.img&&window.__thumbs[p.code])p.img=window.__thumbs[p.code]});
  if(CUR==='ko'&&typeof setProjectStats==='function'){const keepV=VIEW;setProjectStats('ko');if(keepV!==VIEW&&typeof goView==='function')goView(keepV)}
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

FB.watch('posts',l=>{POSTS=l;merge()});
const rc=window.renderCRM;window.renderCRM=function(){rc();pill()};
setInterval(pill,60000);
})();
