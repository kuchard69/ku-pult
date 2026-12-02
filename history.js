/* KU Пульт — история действий с отменой, как «История версий» в Google Документах.
   Каждое изменение из пульта пишется в коллекцию history: кто, когда, что, как было и как стало.
   Частые правки одного документа (автосохранение при наборе) склеиваются в одну запись за 2 минуты.
   «Отменить» возвращает документ к состоянию «как было». Мост пишет сюда свои переносы и отметки «выложен» */
(function(){
const LBL={tasks:'Задача',scripts:'Сценарий',notes:'Встреча',reels:'Ролик',clients:'Клиент',formats:'Формат',docs:'Материал паспорта',config:'Настройки',jobs:null,history:null,pipe:null,pipe_index:null,bridge:null,posts:null,audio:null,blobs:null,covers:null};
const strip=o=>{if(!o)return o;const r={...o};delete r.id;delete r._doc;delete r.key;return r};
function cached(path){const [c,id]=path.split('/');const f=(arr)=>arr&&arr.find(x=>(x._doc||x.id||x.key)===id);
  if(c==='tasks')return f(typeof TASKS!=='undefined'?TASKS:null);if(c==='scripts')return f(typeof SCRIPTS!=='undefined'?SCRIPTS:null);
  if(c==='notes')return f(typeof NOTES!=='undefined'?NOTES:null);if(c==='reels')return f(typeof LIVE_ALL!=='undefined'?LIVE_ALL:null);
  if(c==='clients')return typeof CL!=='undefined'?CL[id]:null;return null}
function title(path,doc){const d=doc||cached(path)||{};return d.title||d.name||(d.id&&d.id!==path.split('/')[1]?d.id+' '+(d.name||''):'')||path.split('/')[1]}
const recent={};
const o={update:FB.update,set:FB.set,del:FB.del,add:FB.add};
async function log(op,path,before,patch){const c=path.split('/')[0];if(!LBL[c])return;
  const now=Date.now(),hid=(path.replace(/\//g,'_')+'_'+Math.floor(now/120000)).slice(0,140);
  const first=!recent[hid];recent[hid]=1;
  const what=op==='del'?'удалено':op==='add'?'создано':patch&&Object.keys(patch).length?Object.keys(patch).filter(k=>!/At$|^ord$/.test(k)).slice(0,6).join(', ')||'порядок':'изменено';
  const rec={at:new Date().toISOString(),by:FB.email||'',op,path,kind:LBL[c],client:(before||patch||{}).client||(typeof CUR!=='undefined'?CUR:''),title:String(title(path,before||patch)).slice(0,140),what,after:JSON.stringify(strip(patch)||{}).slice(0,60000)};
  if(!first&&rec.title===path.split('/')[1])delete rec.title;
  try{if(first){rec.before=before?JSON.stringify(strip(before)).slice(0,200000):'';await o.set('history/'+hid,rec)}else{delete rec.op;await o.update('history/'+hid,rec)}}catch(e){console.warn('история',e)}}
FB.update=async(p,d)=>{const b=cached(p);const r=await o.update(p,d);log('update',p,b,d);return r};
FB.set=async(p,d)=>{const b=cached(p);const r=await o.set(p,d);log(b?'set':'add',p,b,d);return r};
FB.del=async p=>{const b=cached(p);const r=await o.del(p);log('del',p,b,null);return r};
FB.add=async(c,d)=>{const r=await o.add(c,d);if(r&&r.id)log('add',c+'/'+r.id,null,d);return r};

// отмена: вернуть «как было»
async function undo(h){const before=h.before?JSON.parse(h.before):null;
  // удалённое — восстанавливаем целиком; изменённое — возвращаем прежние значения полей поверх (поля, которых не трогали, остаются)
  if(h.op==='add')await o.del(h.path);else if(before&&h.op==='del')await o.set(h.path,before);else if(before)await o.update(h.path,before);else{cToast('Для этой записи нет состояния «как было» — отменить нельзя');return}
  await o.update('history/'+h.id,{undone:new Date().toISOString(),undoneBy:FB.email||''});cToast('Отменено: '+h.title)}

// раздел «История действий» в настройках
let H=[],HF='client';
// историю читаем только когда открыты настройки и только за 7 дней: каждая запись — чтение из дневного лимита базы
let HW=false;function hwatch(){if(HW)return;HW=true;FB.watch('history',l=>{H=l.sort((a,b)=>(b.at||'').localeCompare(a.at||''));if(VIEW==='settings')panel()},['at',7*864e5])}
const ago=s=>{const m=Math.round((Date.now()-Date.parse(s))/60000);return m<1?'только что':m<60?m+' мин назад':m<1440?Math.round(m/60)+' ч назад':new Date(s).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
function panel(){hwatch();const wrap=document.getElementById('stwrap');if(!wrap)return;let p=document.getElementById('histpanel');
  if(!p){p=document.createElement('div');p.className='panel glass';p.id='histpanel';wrap.prepend(p)}
  const list=H.filter(h=>HF==='all'||h.client===CUR).slice(0,150);
  p.innerHTML=`<div class="ph"><h2>История действий</h2><span class="cn">${list.length}</span></div>
   <p class="m">Все изменения за 7 дней: из пульта и от моста на Маке. «Отменить» возвращает документ таким, каким он был до изменения. Правки одного документа в течение 2 минут склеены в одну запись</p>
   <div class="seg2" style="margin:10px 0"><button type="button" data-hf="client" class="${HF==='client'?'on':''}">Этот клиент</button><button type="button" data-hf="all" class="${HF==='all'?'on':''}">Все клиенты</button></div>
   <div class="hlist">${list.map(h=>`<div class="hrow${h.undone?' undone':''}"><div><b>${esc(h.kind||'')} · ${esc(h.title||'')}</b><small>${esc(h.op==='del'?'удалено':h.op==='add'?'создано':'изменено: '+(h.what||''))} · ${esc(ago(h.at))} · ${esc((h.by||'').split('@')[0]||'мост')}${h.undone?' · отменено':''}</small></div>
     ${h.undone?'':`<button class="btn ghost" type="button" data-hu="${esc(h.id)}">Отменить</button>`}</div>`).join('')||'<p class="m">Пока пусто</p>'}</div>`;
  p.querySelectorAll('[data-hf]').forEach(b=>b.onclick=()=>{HF=b.dataset.hf;panel()});
  p.querySelectorAll('[data-hu]').forEach(b=>b.onclick=async()=>{const h=H.find(x=>x.id===b.dataset.hu);if(!h)return;
    if(b.dataset.sure){b.disabled=true;await undo(h)}else{b.dataset.sure=1;b.textContent='Точно отменить?'}})}
const rs=window.renderSettings;if(rs)window.renderSettings=function(){rs();panel()};
const gv=window.goView;window.goView=function(v){gv(v);if(v==='settings')panel()};
})();
