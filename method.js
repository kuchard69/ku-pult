/* KU Пульт — раздел «Методология»: общая для всех клиентов система работы продюсера (путь клиента, распаковка, биография,
   конкуренты, стратегия, путь ролика, обложки, карусели, отчёты, порядок внедрения). Хранится в method/{id}.
   Роберт читает и правит прямо здесь: «Изменить» → текст в разметке (заголовки #, списки -, таблицы |), сохраняется сам.
   Правки Роберта отмечаются, и мозг пульта берёт методологию отсюда как правила */
(function(){
let M=[],W=null,OPEN=null,EDIT=null,T=null;
function setup(){if(document.getElementById('v-method'))return;
  const sec=document.createElement('section');sec.className='view';sec.id='v-method';sec.hidden=true;sec.innerHTML='<div id="mtwrap"></div>';
  const vs=document.querySelectorAll('.view');vs[vs.length-1].insertAdjacentElement('afterend',sec);
  const nav=document.getElementById('nav'),after=nav&&(nav.querySelector('[data-v="reflib"]')||nav.querySelector('[data-v="library"]'));const b=document.createElement('button');b.type='button';b.dataset.v='method';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h10l4 4v12H5z"/><path d="M8 11h8M8 15h8M8 7h4"/></svg><span>Методология</span>';
  after?after.insertAdjacentElement('afterend',b):nav&&nav.append(b);b.onclick=()=>goView('method');if(typeof TT2!=='undefined')TT2.method='Методология'}
function render(){const el=document.getElementById('mtwrap');if(!el)return;const md=window.mdHTML||(s=>'<pre>'+esc(s)+'</pre>');
  el.innerHTML=`<div class="panel glass"><div class="ph"><h2>Методология</h2><span class="cn">${M.length}</span></div>
   <p class="m">Общая система работы для всех клиентов. Читай и правь прямо здесь: «Изменить» открывает текст, сохраняется само. Разделы, которые ты правил, отмечены</p>
   <div class="mttoc">${M.map((s,i)=>`<button type="button" class="chip${OPEN===s.id?' on':''}" data-go="${esc(s.id)}">${i+1}. ${esc(s.title)}</button>`).join('')}</div></div>
   ${M.map((s,i)=>`<div class="panel glass mtsec" id="mt-${esc(s.id)}"><div class="ph"><h2>${i+1}. ${esc(s.title)}</h2>${s.editedBy?'<span class="pill v-good">правил Роберт</span>':'<span class="pill v-mid">черновик Claude</span>'}</div>
     ${EDIT===s.id?`<textarea class="mted" data-ed="${esc(s.id)}" rows="24">${esc(s.md||'')}</textarea><div class="crbtns"><button class="btn" type="button" data-done="${esc(s.id)}">Готово</button><span class="m" id="mtst-${esc(s.id)}">сохраняется само</span></div>`
       :`<div class="mdview">${md(s.md||'')}</div><div class="crbtns">${isOwner()?`<button class="btn ghost" type="button" data-edit="${esc(s.id)}">Изменить</button>`:''}<span class="m">${esc(s.editedAt?'изменено '+s.editedAt.slice(0,10):'')}</span></div>`}</div>`).join('')||'<p class="m">Загружаю…</p>'}`;
  el.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{OPEN=b.dataset.go;const t=document.getElementById('mt-'+OPEN);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})});
  el.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{EDIT=b.dataset.edit;render();const t=el.querySelector('[data-ed]');if(t)t.focus()});
  el.querySelectorAll('[data-done]').forEach(b=>b.onclick=()=>{EDIT=null;render()});
  el.querySelectorAll('[data-ed]').forEach(t=>t.oninput=()=>{const id=t.dataset.ed,s=M.find(x=>x.id===id);if(s)s.md=t.value;const st=document.getElementById('mtst-'+id);if(st)st.textContent='сохраняю…';
    clearTimeout(T);T=setTimeout(async()=>{try{await FB.update('method/'+id,{md:t.value,editedBy:FB.email,editedAt:new Date().toISOString()});if(st)st.textContent='сохранено'}catch(e){if(st)st.textContent='не сохранилось: '+(e.code||'ошибка')}},800)})}
setup();
const gv=window.goView;window.goView=function(v){gv(v);if(v==='method'){if(!W)W=FB.watch('method',l=>{M=l.sort((a,b)=>(a.order??99)-(b.order??99));if(VIEW==='method'&&!EDIT)render()});render()}};
})();
