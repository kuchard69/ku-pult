/* KU Пульт — библиотека: чем руководствуется мозг */
(function(){
let LIB=[];
TT2.library='Библиотека мозга';
const FOLD={'01_ОБЩИЕ_ПРАВИЛА':'Общие правила и голос','02_YOUTUBE':'YouTube','04_Продюсирование_канала_под_ключ':'YouTube: продюсирование под ключ','03_REELS':'Reels','04_СТРАТЕГИЯ_И_ПРОДАЖИ':'Стратегия и продажи','05_КЛИЕНТЫ_И_ПЕРЕГОВОРЫ':'Клиенты, встречи, переговоры','06_ДИЗАЙН_И_МОНТАЖ':'Дизайн и монтаж','07_СИСТЕМА':'Система контент-продюсирования','КЛОД':'Оглавление','4_Инструкции и промпты':'Правила по Косте'};
const ORDER=['07_СИСТЕМА','КЛОД','01_ОБЩИЕ_ПРАВИЛА','05_КЛИЕНТЫ_И_ПЕРЕГОВОРЫ','04_СТРАТЕГИЯ_И_ПРОДАЖИ','03_REELS','02_YOUTUBE','04_Продюсирование_канала_под_ключ','06_ДИЗАЙН_И_МОНТАЖ','4_Инструкции и промпты'];
const cleanName=n=>n.replace(/^\d+\s*/,'').replace(/\((скилл|клиент)\)/,'· $1').trim();
function blurb(t){const lines=String(t||'').split('\n').map(s=>s.trim()).filter(Boolean);
  for(const l of lines){if(/^(#|>|\||---|```|\*\*Обновлено|Обновлено)/.test(l))continue;const s=l.replace(/[*_`]/g,'');if(s.length>40)return s.length>220?s.slice(0,217)+'…':s}return ''}
function sources(t){const m=String(t||'').match(/[«"]([^»"]{3,60})[»"]/g)||[];const books=[...new Set(m.map(x=>x.slice(1,-1)).filter(x=>/[A-Za-zА-Яа-я]/.test(x)&&x.length<60))];return books.slice(0,4)}
// библиотека мозга — 40 больших документов (до 700 КБ текста каждый): читаем только когда её открыли, а не при каждом входе в пульт
let LW=null;function lwatch(){if(!LW)LW=FB.watch('library',l=>{LIB=l;if(VIEW==='library')renderLibrary()})}
const gvl=window.goView;window.goView=function(v){if(v==='library')lwatch();gvl(v)};

window.renderLibrary=function(){const el=document.getElementById('libwrap');if(!el)return;
  if(!LIB.length){el.innerHTML='<div class="panel glass"><p class="m">Библиотека появится, когда на Маке запустится мост: он сам выгрузит сюда все правила из папки КЛОД и правила по Косте и будет обновлять их каждые 5 минут.</p></div>';return}
  const groups={};LIB.forEach(d=>{(groups[d.folder]=groups[d.folder]||[]).push(d)});
  const keys=Object.keys(groups).sort((a,b)=>{const ia=ORDER.indexOf(a),ib=ORDER.indexOf(b);return (ia<0?99:ia)-(ib<0?99:ib)});
  const upd=LIB.map(d=>d.syncedAt||'').sort().pop();
  el.innerHTML=`<div class="panel glass"><div class="ph"><div><h2>Чем руководствуется мозг</h2><div class="sub">${LIB.length} файлов правил, промптов и фильтров. Источник — папка КЛОД на Маке и правила по Косте. Правишь файл там — через 5 минут мозг работает по-новому</div></div><span class="m">${upd?'обновлено '+esc(new Date(upd).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})):''}</span></div></div>
  ${keys.map(k=>`<div class="libgrp"><div class="lbl" style="padding:0 2px">${esc(FOLD[k]||k)}</div><div class="libgrid">${groups[k].sort((a,b)=>a.path.localeCompare(b.path)).map(d=>{
    return `<button type="button" class="libcard glass" data-lib="${esc(d.id)}"><b>${esc(cleanName(d.name))}</b><small>${esc(blurb(d.text))}</small></button>`}).join('')}</div></div>`).join('')}`;
  el.querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>openLib(b.dataset.lib))};

function md(t){const lines=esc(t).split('\n');let out='',inList=false,inTable=false;
  const inline=s=>s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
  for(let l of lines){
    if(/^\|/.test(l)){if(/^\|[\s:-]+\|/.test(l.replace(/[^|:\s-]/g,'x'))&&/^[\|\s:-]+$/.test(l))continue;if(!inTable){out+='<table class="libtbl">';inTable=true}out+='<tr>'+l.split('|').slice(1,-1).map(c=>'<td>'+inline(c.trim())+'</td>').join('')+'</tr>';continue}
    if(inTable){out+='</table>';inTable=false}
    const h=l.match(/^(#{1,4})\s+(.*)/);if(h){if(inList){out+='</ul>';inList=false}out+=`<h${Math.min(4,h[1].length+1)}>${inline(h[2])}</h${Math.min(4,h[1].length+1)}>`;continue}
    const li=l.match(/^\s*([-*]|\d+[.)])\s+(.*)/);if(li){if(!inList){out+='<ul>';inList=true}out+='<li>'+inline(li[2])+'</li>';continue}
    if(inList&&l.trim()===''){out+='</ul>';inList=false}
    if(l.trim()==='---'){out+='<hr>';continue}
    if(l.trim())out+='<p>'+inline(l)+'</p>'}
  if(inList)out+='</ul>';if(inTable)out+='</table>';return out}
function openLib(id){const d=LIB.find(x=>x.id===id);if(!d)return;const dr=document.getElementById('drawer');
  dr.innerHTML=`<div class="dhead" style="grid-template-columns:minmax(0,1fr) auto"><div><h3 id="dTitle">${esc(cleanName(d.name))}</h3><div class="sub">${esc(d.path)}</div></div><button class="close" type="button" id="dClose">×</button></div><div class="libdoc">${md(d.text||'')}</div>`;
  dr.hidden=false;document.getElementById('dClose').onclick=closeCard}

const rc=window.renderCRM;window.renderCRM=function(){rc();if(VIEW==='library')renderLibrary()};
if(VIEW==='library'){lwatch();renderLibrary()}
})();
