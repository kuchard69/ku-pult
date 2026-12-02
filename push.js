/* KU Пульт — уведомления.
   На iPhone работают, только когда пульт добавлен на экран «Домой» (Safari → Поделиться → На экран «Домой»), с iOS 16.4 — так пишет команда Safari (WebKit).
   Кнопка «Включить уведомления» спрашивает разрешение и сохраняет адрес этого устройства в базе (push/…).
   Дальше мост на Маке сам шлёт: за 15 минут до выкладки ролика и утреннюю сводку дня в 10:00 */
(function(){
const VAPID='BIj9CQ3lvt5bHd0M2UyClum2ySy5f5hIPfSQTVXzuVu2l0uyjRAjpJZk55SecIpyV3HQHjOrvlZvr5XZ8_bY2S4';
const ok=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
let REG=null,SUBOK=false;
const b64=s=>{const p='='.repeat((4-s.length%4)%4),r=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function hash(s){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(h)].slice(0,12).map(x=>x.toString(16).padStart(2,'0')).join('')}
async function init(){if(!ok())return;try{REG=await navigator.serviceWorker.register('sw.js');const s=await REG.pushManager.getSubscription();SUBOK=!!s&&Notification.permission==='granted';if(s&&SUBOK)save(s)}catch(e){console.warn('уведомления',e)}paint()}
async function save(s){const j=s.toJSON();const id='d_'+await hash(j.endpoint);
  await FB.set('push/'+id,{sub:j,email:FB.email||'',device:ios?'iPhone/iPad':(navigator.platform||'компьютер'),ua:navigator.userAgent.slice(0,200),at:new Date().toISOString()})}
async function enable(btn){
  if(!ok()){cToast(ios&&!standalone()?'Открой пульт с иконки на экране «Домой», не из Safari — там уведомления работают':'Этот браузер не умеет уведомления');return}
  if(ios&&!standalone()){cToast('Открой пульт с иконки на экране «Домой» — в Safari уведомления не работают');return}
  if(btn){btn.disabled=true;btn.textContent='Спрашиваю разрешение…'}
  try{const perm=await Notification.requestPermission();
    if(perm!=='granted'){cToast('Уведомления запрещены. Включить: Настройки iPhone → Уведомления → KU Пульт');return}
    REG=REG||await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
    const s=(await REG.pushManager.getSubscription())||await REG.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(VAPID)});
    await save(s);SUBOK=true;cToast('Уведомления включены. Сейчас придёт проверочное');
    await FB.set('jobs/push_'+Date.now().toString(36),{type:'pushTest',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()})}
  catch(e){cToast('Не получилось включить: '+(e.message||e))}
  finally{paint()}}
function html(){if(SUBOK)return `<div class="pushbox on"><span>Уведомления включены на этом устройстве: за 15 минут до выкладки и сводка дня в 10:00</span><button class="btn ghost" type="button" data-ptest>Проверить</button></div>`;
  return `<div class="pushbox"><span>${ios&&!standalone()?'Уведомления работают, когда пульт открыт с иконки на экране «Домой»':'Получать уведомление за 15 минут до выкладки и сводку дня в 10:00'}</span><button class="btn" type="button" data-pon>Включить уведомления</button></div>`}
function paint(){document.querySelectorAll('[data-pushslot]').forEach(el=>{el.innerHTML=html();
  const on=el.querySelector('[data-pon]');if(on)on.onclick=()=>enable(on);
  const t=el.querySelector('[data-ptest]');if(t)t.onclick=async()=>{t.disabled=true;await FB.set('jobs/push_'+Date.now().toString(36),{type:'pushTest',client:CUR,by:FB.email,status:'queued',createdAt:new Date().toISOString()});cToast('Отправил проверочное — придёт через несколько секунд, если Мак включён');setTimeout(()=>t.disabled=false,5000)}})}
// место под кнопку — вверху экрана «Сегодня» и в настройках
function slot(){const td=document.getElementById('tdwrap');if(td&&!td.querySelector('[data-pushslot]'))td.insertAdjacentHTML('afterbegin','<div data-pushslot></div>');
  const st=document.getElementById('stwrap');if(st&&!st.querySelector('[data-pushslot]'))st.insertAdjacentHTML('afterbegin','<div class="panel glass" data-pushslot></div>');paint()}
const gv=window.goView;window.goView=function(v){gv(v);if(v==='today'||v==='settings')setTimeout(slot,50)};
window.enablePush=enable;window.__pushPaint=paint;
init();setTimeout(slot,500);
})();
