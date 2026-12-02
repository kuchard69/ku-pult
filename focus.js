/* KU Пульт — что открыто справа, то подсвечено слева.
   Открытая задача, встреча, сценарий или ролик подсвечивается в списке (и в календаре, и на «Сегодня»), список прокручивается к ней.
   Подсветка держится, даже когда список перерисовывается от свежих данных, и снимается, когда карточка закрыта.
   «Готово» в задаче больше не закрывает карточку молча: задача отмечается выполненной, карточка остаётся открытой,
   внизу появляется сообщение, куда она делась, с кнопкой «Отменить» */
(function(){
let CURSEL=null; // {sel: 'data-t', id}
const SEL={task:['data-t','data-tid'],note:['data-n','data-nid'],script:['data-s','data-sid'],reel:['data-r','data-rk']};
function rows(){if(!CURSEL)return[];const out=[];for(const a of SEL[CURSEL.kind]){document.querySelectorAll(`main [${a}]`).forEach(e=>{if(e.getAttribute(a)===CURSEL.id&&!e.closest('#drawer'))out.push(e)})}return out}
function apply(scroll){document.querySelectorAll('.cursel').forEach(e=>{if(!rows().includes(e))e.classList.remove('cursel')});
  const rs=rows();rs.forEach(e=>e.classList.add('cursel'));
  if(scroll&&rs[0]){const r=rs[0].getBoundingClientRect();if(r.top<80||r.bottom>innerHeight-20)rs[0].scrollIntoView({block:'center',behavior:'smooth'})}}
function mark(kind,id){CURSEL={kind,id};apply(true)}
function wrap(name,kind){const f=window[name];if(typeof f!=='function')return;window[name]=function(id){const r=f.apply(this,arguments);const d=document.getElementById('drawer');if(d&&!d.hidden)mark(kind,id);return r}}
wrap('openTask','task');wrap('openNote','note');wrap('openScript','script');wrap('openLive','reel');
const cc=window.closeCard;window.closeCard=function(){const r=cc.apply(this,arguments);CURSEL=null;document.querySelectorAll('.cursel').forEach(e=>e.classList.remove('cursel'));return r};
// списки перерисовываются от свежих данных — возвращаем подсветку
let t=null;new MutationObserver(()=>{if(!CURSEL)return;clearTimeout(t);t=setTimeout(()=>apply(false),60)}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});

// сообщение внизу с кнопкой действия
function actToast(text,btn,fn){document.querySelectorAll('.qtoast').forEach(x=>x.remove());const e=document.createElement('div');e.className='qtoast acttoast';
  e.innerHTML=`<span></span><button type="button"></button>`;e.firstChild.textContent=text;e.lastChild.textContent=btn;
  e.lastChild.onclick=()=>{e.remove();fn()};document.body.append(e);setTimeout(()=>e.remove(),6000)}
window.actToast=actToast;

// «Готово» в карточке задачи: отметить и показать, где задача, не закрывая карточку
const ot=window.openTask;window.openTask=function(id){const r=ot.apply(this,arguments);const b=document.getElementById('t_done');const t=(TASKS||[]).find(x=>x.id===id);
  if(b&&t){b.textContent=t.done?'Вернуть в работу':'Отметить выполненной';b.classList.toggle('ghost',!!t.done);
    b.onclick=async()=>{const was=!!t.done;b.disabled=true;b.textContent=was?'Возвращаю…':'Отмечаю…';
      try{await FB.update('tasks/'+id,{done:!was,doneAt:!was?new Date().toISOString():''});t.done=!was;
        const pill=document.querySelector('#drawer .dhead .pill');if(pill){pill.textContent=t.done?'сделано':'в работе';pill.className='pill '+(t.done?'v-good':'v-wait')}
        b.disabled=false;b.textContent=t.done?'Вернуть в работу':'Отметить выполненной';b.classList.toggle('ghost',t.done);
        actToast(t.done?'Задача выполнена — она в фильтре «Сделанные»':'Задача снова в работе','Отменить',async()=>{await FB.update('tasks/'+id,{done:was,doneAt:was?new Date().toISOString():''});t.done=was;openTask(id)})}
      catch(e){b.disabled=false;b.textContent=was?'Вернуть в работу':'Отметить выполненной';cToast('Не сохранилось: '+(e.code||'ошибка'))}}}
  return r};
})();
