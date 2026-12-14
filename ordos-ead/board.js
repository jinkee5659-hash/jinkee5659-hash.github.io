// 在页面上按原稿坐标独立排印各标志，不拉伸、不重绘字标。
;(()=>{
 const heads=[[79,48,1705,592,10.46],[2469,110,2060,468,11.55],[4950,137,1875,363,11.48]]
 const rows=[
 [[124,136,1015,207,12],[1295,119,1380,199,14.5],[2889,159,963,161,12.4],[4109,146,703,175,10.5],[5151,71,1005,281,11.4],[6487,107,599,203,9.15],[7463,20,1861,296,16.9]],
 [[75,231,633,197,8.7],[1244,215,567,215,8.1],[2240,116,1121,373,11.3],[3941,32,611,583,5.1],[5088,171,883,336,9.5],[6524,120,484,466,4.95],[7551,58,362,569,3.12],[8424,201,979,275,11.9]],
 [[63,29,452,464,4.68],[1110,140,886,217,11.25],[2394,153,1076,226,13],[3937,181,784,229,10.3],[5228,110,1218,305,13],[6939,129,760,294,8.34],[8068,123,922,310,10.7],[9679,27,517,485,5.12]]
 ]
 function draw(img,[x,y,w,h,u],isTop){
  const el=document.createElement('canvas')
  el.width=w;el.height=h;el.style.width=u+'em'
  const g=el.getContext('2d',{willReadFrequently:true})
  g.drawImage(img,x,y,w,h,0,0,w,h)
  // 按主视觉的两档绿底做页面遮罩，保留品牌色与白色反白字。
  const frame=g.getImageData(0,0,w,h),a=frame.data
  for(let i=0;i<a.length;i+=4){
   const r=a[i],v=a[i+1],b=a[i+2],d=v-r
   let mask=Math.min((v-162)/27,(76-b)/34,(d-3)/17,(100-d)/19)
   if(isTop&&x>4900&&r<119)mask=Math.min(mask,(r-91)/28)
   if(mask>=1){a[i+3]=0;continue}
   if(mask>0)a[i+3]=255*(1-mask)
   let strength=isTop?.89:.94
   if(isTop&&x>4900)strength=.82
   a[i]=r*strength;a[i+1]=v*strength;a[i+2]=b*strength
   if(b>204&&r>205&&v>205){a[i]=r;a[i+1]=v;a[i+2]=b}
  }
  g.putImageData(frame,0,0)
  // 预先用高质量采样缩小，避免十多倍缩放时细字断笔。
  const item=document.createElement('span'),display=document.createElement('canvas')
  const target=Math.min(w,Math.round(u*Math.max(32,Math.min(64,innerWidth*devicePixelRatio*.017))))
  display.width=target;display.height=Math.round(h*target/w);display.style.width=u+'em'
  const ctx=display.getContext('2d')
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(el,0,0,display.width,display.height)
  el.width=el.height=1
  item.append(display)
  return item
 }
 const bar=document.querySelector('.logobar'),head=bar.querySelector('img')
 function ready(img){
  if(img.complete&&img.naturalWidth)return Promise.resolve()
  return new Promise((res,rej)=>{img.addEventListener('load',res,{once:true});img.addEventListener('error',rej,{once:true})})
 }
 ready(head).then(()=>{
  const parts=heads.map(box=>draw(head,box,true))
  bar.setAttribute('aria-label',head.alt);bar.setAttribute('role','img')
  bar.replaceChildren(...parts);bar.classList.add('ready')
 }).catch(()=>{})
 const a=document.querySelector('.logos')
 if(!a)return
 const imgs=Array.from(a.querySelectorAll('img'))
 Promise.all(imgs.map(ready)).then(()=>{
  const nodes=rows.flatMap((row,index)=>row.map(box=>draw(imgs[index],box,false)))
  const copy=document.createElement('div');copy.className='logos';copy.setAttribute('aria-hidden','true')
  for(const node of nodes){
   const dest=node.cloneNode(true)
   dest.firstChild.getContext('2d').drawImage(node.firstChild,0,0)
   copy.append(dest)
  }
  a.setAttribute('role','img');a.setAttribute('aria-label','活动主视觉中的 23 家生态合作伙伴')
  a.replaceChildren(...nodes);a.after(copy);a.parentElement.classList.add('ready')
 }).catch(()=>{a.parentElement.classList.add('fallback')})
})()
;
const $=s=>document.querySelector(s),pad=n=>String(n).padStart(3,'0')
let prev=null,tipTimer,standby
function show(n){
 $('#count').textContent=pad(n)
 $('#count').classList.toggle('long',n>=1000)
 $('.track div').style.width=Math.min(100,n/1.5)+'%'
 $('#progress').textContent=n===0?'等待第一位选手':n>=150?'目标达成，签到继续':'还差 '+(150-n)+' 颗点亮全城'
 if(prev!==null&&n>prev){
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
     $('#count').animate([{transform:'scale(1)'},{transform:'scale(1.08)',color:'#fb691b',offset:.29},{transform:'scale(1)'}],{duration:690,easing:'ease-out'})
     $('#welcome').animate([{opacity:0,translate:'0 -1.5em'},{opacity:1,translate:'0 .12em',offset:.72},{opacity:1,translate:'0 0'}],{duration:520,easing:'ease-out'})
   }
   $('#welcome').textContent=n-prev===1?'第 '+pad(n)+' 颗火种已点亮！':'150 颗火种，点亮全城！'
   clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('#welcome').textContent='',4200)
   if(prev<150&&n>=150)celebration=setTimeout(()=>$('#final').hidden=false,2400)
 }
 window.cityUpdate?.(n,prev);prev=n
}
$('#final').onanimationend=()=>$('#final').hidden=true
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.addEventListener('fullscreenchange',()=>{
 const label=document.fullscreenElement?'退出全屏':'全屏'
 $('#expand').title=label;$('#expand').setAttribute('aria-label',label)
})
function clock(){$('time').textContent=new Date().toLocaleTimeString('zh-CN',{hour12:false,timeZone:'Asia/Shanghai'})}
const total=150,initial=36
const button=$('#one'),all=$('#all')
let celebration=0,auto=0
function update(n){
 show(n)
 const done=n>=total
 button.disabled=done
 $('#one span').textContent=done?'已点亮全城':'点亮一颗'
 $('#all span').textContent=done?'重新演示':'点亮全城'
 if(done)$('#progress').textContent='全城已点亮'
}
button.onclick=()=>{clearTimeout(auto);if(prev<total)update(prev+1)}
all.onclick=()=>{
 clearTimeout(auto)
 if(prev===total){
  clearTimeout(celebration);clearTimeout(tipTimer);$('#final').hidden=true;$('#welcome').textContent=''
  prev=null;update(initial);return
 }
 update(total)
}
$('#mode').textContent='互动演示'
if(!document.fullscreenEnabled)$('#expand').disabled=true
clock();setInterval(clock,1000)
update(initial)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)auto=setTimeout(()=>update(initial+1),2700)
document.querySelector('#world').addEventListener('webglcontextrestored',()=>location.reload())
