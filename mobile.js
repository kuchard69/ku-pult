/* KU Пульт — отклик на касания на iPhone.
   Safari на iPhone не показывает нажатое состояние кнопок, пока на странице нет обработчика касаний, — добавляем его.
   Любая кнопка на мгновение «проседает» в момент касания, чтобы было видно, что нажатие дошло */
(function(){
document.addEventListener('touchstart',()=>{},{passive:true});
document.addEventListener('pointerdown',e=>{const b=e.target.closest('button,.btn,[role=button],a');if(!b)return;b.classList.add('tap');
  const off=()=>{setTimeout(()=>b.classList.remove('tap'),120);document.removeEventListener('pointerup',off);document.removeEventListener('pointercancel',off)};
  document.addEventListener('pointerup',off);document.addEventListener('pointercancel',off)},{passive:true});
})();
