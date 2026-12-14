(()=>{
const $=s=>document.querySelector(s),T=THREE,stage=$('#stage'),sky=$('#sky'),ctx=sky.getContext('2d'),world=$('#world')
let seed=3211,R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pi=Math.PI,tau=2*pi

let renderer
try{renderer=new T.WebGLRenderer({canvas:world,alpha:true,antialias:true})}catch{}
const scene=new T.Scene(),cam=new T.OrthographicCamera(-54,54,40,-40,.1,420)
const V=(...a)=>new T.Vector3(...a)
const geo={},groups=new Map(),dummy=new T.Object3D()
const live=new T.Scene(),motions=[],reduced=matchMedia('(prefers-reduced-motion: reduce)')
let batch=groups
function build(target,parts,shadows=false){
 for(const g of parts.values()){
  const mesh=new T.InstancedMesh(g.geo,g.lit?new T.MeshBasicMaterial():new T.MeshStandardMaterial({roughness:.72}),g.parts.length)
  g.parts.forEach(([mat,col],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,col)})
  mesh.receiveShadow=mesh.castShadow=shadows&&!g.lit
  target.add(mesh)
 }
}
function moving(make,tick){
 const parent=batch,object=new T.Group()
 batch=new Map();make();build(object,batch);batch=parent;live.add(object)
 if(tick)motions.push(t=>tick(object,t))
 return object
}
function add(g,color,x,y,z,a,b,c,ry=0,rz=0,rx=0,lit=false){
 const key=g+lit
 if(!batch.has(key))batch.set(key,{geo:geo[g],lit,parts:[]})
 dummy.position.set(x,y,z);dummy.scale.set(a,b,c);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
 batch.get(key).parts.push([dummy.matrix.clone(),new T.Color(color)])
}
geo.cube=new T.BoxGeometry();geo.rock=new T.DodecahedronGeometry(1,0);geo.ball=new T.SphereGeometry(1,24,14)
geo.cone=new T.ConeGeometry(1,1,7);geo.disk=new T.CylinderGeometry(1,1,1,80);geo.post=new T.CylinderGeometry(1,1,1,12)
function box(x,y,z,a,b,c,col,l=false,ry=0){add('cube',col,x,y,z,a,b,c,ry,0,0,l)}
function cyl(x,y,z,r,h,col,l=false){add('post',col,x,y,z,r,h,r,0,0,0,l)}
function path(points,color,r=.06,glow=true,loop=false){
 const m=glow?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color})
 const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),Math.max(30,points.length*2),r,6,loop),m);scene.add(tube);return tube
}
function ring(x,y,z,a,b,col,r=.05){path(Array.from({length:80},(_,i)=>V(x+a*Math.cos(i*tau/80),y,z+b*Math.sin(i*tau/80))),col,r,true,true)}
// 日光、软投影与地面接触阴影。静态阴影可在转动相机时复用。
const pick=a=>a[Math.floor(R()*a.length)],mix=(a,b,u)=>a+(b-a)*u,clamp=t=>Math.max(0,Math.min(1,t))
const gold=0xffb218,ice=0x8aefff,milk=0xfff4cf,navy=0x23447c,ivory=0xfff6e3
const sun=new T.DirectionalLight(0xfff2db,2.25)
const ambient=new T.HemisphereLight(0xfffeff,0xb3caff,1.67)
sun.position.set(-51,76,32);scene.add(sun,ambient)
const rim=new T.DirectionalLight(0xbfeaff,.81);rim.position.set(12,33,-45);scene.add(rim)
live.add(sun.clone(),ambient.clone(),rim.clone())
if(renderer){
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 sun.castShadow=true
 let n=Math.min(innerWidth<840?1536:3072,renderer.capabilities.maxTextureSize)
 sun.shadow.mapSize.set(n,n);sun.shadow.normalBias=.042;sun.shadow.bias=-.00018
 Object.assign(sun.shadow.camera,{left:-47,right:47,top:46,bottom:-46,near:32,far:158})
 sun.shadow.camera.updateProjectionMatrix()
}
geo.pebble=new T.IcosahedronGeometry(1,1)
geo.pine=new T.ConeGeometry(1,1,9)
geo.round=new T.CylinderGeometry(1,1,1,36)
geo.pole=new T.CylinderGeometry(.52,1,1,12)
const points=(fn,n=84)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const disk=(x,y,z,a,h,b,col)=>add('round',col,x,y,z,a,h,b)
const peb=(x,y,z,r,c,sy=1)=>add('pebble',c,x,y,z,r,r*sy,r,R()*pi)
const rail=(a,b,width,col)=>{
 const d=b.clone().sub(a),m=a.clone().lerp(b,.5),angle=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize()),'YXZ')
 add('cube',col,m.x,m.y,m.z,width,d.length,width,angle.y,angle.z,angle.x)
}
const inside=(x,z,k=1)=>(x/44.8)**2+(z/39)**2<k
const river=x=>11+3.65*Math.sin(x*.119+.4)
const bank=x=>Math.min(3.15,(x+42.5)*.78,(43.4-x)*.74)
const bridges=[-24,0,24]
const reserved=[]
function lot(x,z,w,d){reserved.push([x,z,w/2,d/2])}
function occupied(x,z,r){return reserved.some(([a,b,w,d])=>Math.abs(x-a)<w+r&&Math.abs(z-b)<d+r)}
const odd=v=>Math.abs(v-8*Math.round(v/8))
const waterDist=(x,z)=>Math.abs(z-river(x))-bank(x)
const district=(x,z)=>Math.hypot(x,z*1.2)<10.6||Math.hypot(x+1,(z-28)*1.23)<7.7||x>14&&x<33&&z>12&&z<27
const grounding=[]
function shade(x,z,w,d,y=.022){grounding.push([x,z,w,d,y])}
function contact(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,1,48,48,48)
 g.addColorStop(0,'#123b67a9');g.addColorStop(.54,'#183c6d5f');g.addColorStop(1,'#19326c00')
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 const m=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}),grounding.length)
 grounding.forEach(([x,z,w,d,y],i)=>{dummy.position.set(x,y,z);dummy.scale.set(w,d,1);dummy.rotation.set(-pi/2,0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)})
 scene.add(m)
}
for(let x=-44;x<=44;x+=2)for(let z=-38;z<=38;z+=2){
 if(!inside(x,z))continue
 const tile=(y,h,c)=>box(x,y,z,2,h,2,c)
 tile(-.47,.94,pick([0xa2dc66,0xa4de69,0xacdf69,0xabe371,0xa1dd71]))
 tile(-1.52,1.16,pick([0x56bc6e,0x51c267,0x38b98a]))
 tile(-2.87,1.54,pick([0xffcc7c,0xffc367,0xffde88]))
 let h=!inside(x,z,.82)?1+R()*2.3:3.1
 tile(-3.64-h/2,h,pick([0x419ef8,0x548af4,0x2672e7,0x36b9f7]))
}
// 道路和街区共用同一网格。拱桥两端连接进城车道。
function car(x,y,z,along,kind=false){
 const color=pick([0xff4253,0xffce12,0x1985e8,0xfff9ee,0xfff9ee,0xff8844])
 const length=kind?2.06:1.05,width=kind?.61:.5
 function part(dx,dy,dz,w,h,d,col){box(x+(along?dz:dx),y+dy,z+(along?dx:dz),along?d:w,h,along?w:d,col)}
 part(0,.185,0,length,.235,width,color)
 part(-.04,kind?.433:.345,0,length*(kind?.93:.62),kind?.32:.17,width*.91,0x2c5175)
 part(-.04,kind?.62:.45,0,length*(kind?.97:.49),.06,width*.9,kind?ivory:color)
 for(let sign of [-1,1]){
  for(let a of [-1,1])part(sign*length*.32,.115,a*width*.46,.184,.2,.092,0x29365b)
  part(length*.5,.217,sign*.17,.03,.09,.125,0xffffd3)
  if(kind)part(sign*.4,.43,0,.055,.33,width*.95,ivory)
 }
}
function lamp(x,z,y=0){
 cyl(x,y+.7,z,.042,1.4,navy);cyl(x,y+.16,z,.085,.32,0x416c92)
 cyl(x,y+1.43,z,.116,.24,0xfff8cf,true);cyl(x,y+1.58,z,.16,.065,navy)
}
function person(x,z,y=.06){
 const top=pick([0xff5373,0xffb512,0xfffdec,0x116be2,0x27c5c2])
 for(let i of [-1,1])box(x+i*.049,y+.106,z+i*.025,.063,.213,.077,navy)
 cyl(x,y+.318,z,.1,.236,top);peb(x,y+.515,z,.106,0xffc199);cyl(x,y+.578,z,.11,.09,0x54384b)
}
function bench(x,z,y){
 for(let d of [-1,1])box(x+d*.48,y+.15,z,.085,.3,.35,navy)
 for(let i=0;i<3;i++)box(x,y+.33,z-.14+i*.14,1.4,.065,.12,0xbc6133)
 box(x,y+.53,z-.175,1.4,.25,.08,0xec8745)
}
const asphalt=0x617e9e
for(let dir=0;dir<2;dir++)for(let i=-5;i<=5;i++)for(let j=-43;j<=43;j++){
 const x=dir?i*8:j,z=dir?j:i*8
 if(!inside(x,z,.925)||waterDist(x,z)<1.16||z<-24||Math.hypot(x,z*1.25)<9.9||Math.hypot(x+1,(z-28)*1.28)<7.45||x>14&&z>12&&z<27&&!(dir&&x===24))continue
 const road=(a,b,y,w,d,h,c)=>box(x+(dir?b:a),y,z+(dir?a:b),dir?d:w,h,dir?w:d,c)
 const cross=odd(j)
 road(0,0,.052+dir*.004,1.012,1.9,.092,asphalt)
 if(cross<1.1)continue
 for(let s of [-1,1]){
  road(0,s*1.028,.096,1.01,.26,.132,0xe9dfcc)
  road(0,s*.775,.107,1.004,.043,.01,0xf3f5f7)
 }
 if(cross===2&&i%2===0){
  for(let s=-3;s<=3;s++)road(0,s*.208,.116,.52,.105,.011,0xfff8e6)
 }else{
  road(0,0,.118,.5,.045,.02,0xffdf69)
  if(R()<.118&&cross>=3&&waterDist(x,z)>2.6&&!district(x,z))car(x+(dir?.41:0),.12,z+(dir?0:.41),dir,R()<.12)
 }
 if(cross===3&&R()<.15&&!district(x,z))lamp(x+(dir?1.04:0),z+(dir?0:1.04),.16)
}
function tower(x,z,h,w,d){
 const wall=pick([0xfff6ec,0xffe4bc,0xfff5e1,0xf8fafc,0xffd6ce,0xb4e6ff,0xfff4e8])
 const roof=pick([0x176bdc,0x24b5fc,0xff6c51,0xff6298,0xffb21f,0xff864d,0x2088ec])
 const glass=pick([0x117ac3,0x2655a8,0x238cd3,0x378dd9])
 const floors=Math.max(2,Math.round(h/1.04)),tall=floors>=6,type=Math.floor(R()*3)
 const top=floors*1.04+.28
 lot(x,z,w+.35,d+.38);shade(x,z,w*1.07,d*1.03,.173)
 box(x,.228,z,w+.22,.22,d+.22,0xd8dbea)
 box(x,top/2+.15,z,w,top-.3,d,tall&&type===0?glass:wall)
 for(let i=0;i<floors;i++){
  const y=.82+i*1.04
  if(tall){
   const blue=new T.Color(glass).lerp(new T.Color(0x9fe7ff),.45*i/floors)
   box(x,y,z,w+.04,type===0?.94:.72,d+.035,blue)
   box(x,y+.34,z+d*.51,w,.062,.05,0xa4e7ff)
   if(type===1||i%3===2)box(x,y+.475,z,w+.155,.105,d+.145,ivory)
  }else{
   for(let side of [-1,1])for(let m of [-1,1]){
    let wx=x+w*m*.215,wz=z+d*side*.51
    box(wx,y,wz,w*.285,.6,.071,glass);box(wx,y+.2,wz+side*.045,w*.25,.07,.034,0x98ddff)
    box(x+w*side*.51,y,z+d*m*.217,.054,.59,d*.262,glass)
   }
   if(type===0&&i>0){box(x,y-.29,z+d*.56,w*.91,.11,.37,ivory);box(x,y-.115,z+d*.635,w*.86,.21,.06,0x75cafa)}
  }
 }
 if(tall){
  for(let s of [-1,1])for(let j=-2;j<=2;j++){
   let thick=Math.abs(j)===2?.13:.046
   box(x+j*w*.24,(top+.3)/2,z+s*(d/2+.044),thick,top-.15,.095,type===1?0x4394c0:ivory)
   box(x+s*(w/2+.039),(top+.3)/2,z+j*d*.24,.085,top-.15,thick,type===0?0x96d4ee:ivory)
  }
 }
 if(!tall&&type===2){
  for(let a of [-1,1])add('cube',roof,x+a*w*.27,top+.325,z,w*.65,.16,d+.3,0,-a*.54)
  box(x,top+.21,z,w*.46,.39,d-.04,wall);box(x,top+.62,z,.15,.136,d+.32,roof);box(x+.47,top+.58,z-.61,.32,.86,.37,ivory)
 }else{
  box(x,top+.04,z,w+.19,.22,d+.18,roof)
  box(x,top+.18,z,w*.88,.13,d*.87,0xe1ebf4)
  box(x-w*.15,top+.39,z-d*.12,w*.43,.4,d*.49,tall?0x74bddf:ivory)
  for(let i of [-1,1])cyl(x+w*.26,top+.38,z+i*.28,.185,.32,0x90a8c2)
  if(tall&&type!==2){cyl(x-.35,top+1.09,z-.31,.042,1.5,0x2e6187);cyl(x-.35,top+1.86,z-.31,.081,.14,0xff4955)}
 }
 box(x,.68,z+d*.52,.51,.83,.092,0x204674)
 box(x,1.07,z+d*.556,w*.78,.115,.37,roof)
}
for(let i=-5;i<5;i++)for(let j=-3;j<4;j++){
 let x=i*8+4,z=j*8+4
 if(!inside(x,z,.83)||Math.abs(z-river(x))<7.55||x*x+z*z<100||x<-17&&z<0||x>15&&z>10||z>23&&Math.abs(x)<10)continue
 box(x,.073,z,5.85,.14,5.86,0xdce2df)
 for(let a of [-1,1])for(let b of [-1,1]){
  let l=x+a*1.48,k=z+b*1.48
  let h=(.34+R()*.66)*(3.45+13*Math.exp(-((x-5)**2+(z+14)**2)/206)+5*Math.exp(-((x+28)**2+(z-1)**2)/120))
  if(R()<.89&&waterDist(l,k)>2.5)tower(l,k,h+(h>9?3.12:0),2.06+R()*.37,2.04+R()*.42)
 }
}
// 平滑水岸，随深度和距离变色
function surface(rows,cols,fn,material={}){
 const v=[],color=[],idx=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  let [p,c]=fn(i/cols,j/rows)
  v.push(...p.toArray());color.push(...new T.Color(c).toArray())
  const k=j*(cols+1)+i
  if(i&&j)idx.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);g.computeVertexNormals()
 const obj=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,...material}))
 obj.receiveShadow=true;scene.add(obj);return obj
}
surface(12,222,(u,v)=>{
 let x=-42+u*85,z=river(x)+(2*v-1)*bank(x)
 return [V(x,.115+.017*Math.sin(x*4+v*6),z),new T.Color(0x109bec).lerp(new T.Color(0x66f9e8),Math.abs(v*2-1)**2*.88+R()*.1)]
},{roughness:.27,metalness:.08})
for(let i=0;i<325;i++){
 let x=R()*82-41
 box(x,.15,river(x)+(R()-.5)*1.78*bank(x),.16+R()*.78,.012,.02+R()*.037,pick([0xb7faff,0x68daf5,0x97f6ff]),true,-.08)
}
for(let s of [-1,1]){
 const edge=(x,y,offset)=>V(x,y,river(x)+s*(bank(x)+offset))
 surface(1,170,(u,v)=>[edge(84.6*u-41.8,.205,.04+v*.94),0xf5dcb9])
 for(let [off,y,r,c] of [[.04,.14,.144,0xfff0d3],[1,.2,.07,0xdf9769],[.13,.566,.034,0xf8fafb]]){
  path(points(t=>edge(84.6*t-41.8,y,off),170),c,r,false)
 }
 for(let x=-41;x<43;x+=.87){
  if(bridges.some(a=>Math.abs(a-x)<2))continue
  let p=edge(x,.37,.13)
  cyl(x,.38,p.z,.035,.4,0x5c87a1)
  if(R()<.13)lamp(x,edge(x,0,.86).z,.22)
  if(R()<.19)person(x,edge(x,0,.5).z,.23)
 }
}
for(const x of bridges){
 let z=river(x),a=Math.max(4.85,bank(x)+1.72)
 box(x,.53,z,3.14,.43,a*2,0xdde4e9);box(x,.758,z,2.33,.03,a*2,x===0?0xdca777:asphalt)
 if(x===0){
  for(let i=-22;i<=22;i++)box(x,.778,z+i*.214,2.34,.016,.027,0xb77445)
  for(let i=0;i<10;i++)person(-.85+(i%4)*.45,z-4.4+((i*23)%10)*.9,.81)
 }else for(let i=-4;i<=4;i++)box(x,.78,z+i,.06,.025,.55,0xfff3ba)
 for(let s of [-1,1]){
  const h=x===0?4.1:2.95
  box(x+s*1.378,.81,z,.4,.16,a*2,ivory)
  for(let dz of [-1,1])box(x+s*1.09,.24,z+dz*2.45,.49,.6,.77,0x969da6)
  for(let i=0;i<2;i++)path(points(t=>V(x+s*(1.4+.33*Math.sin(pi*t)),.91+h*Math.sin(pi*t)+.1*i,z-a+2*a*t),32),i?0xff737c:0xe92e58,i?.137:.173,false)
  for(let i=0;i<=22;i++){
   const t=i/22,r=Math.sin(pi*t),u=z-a+2*a*t
   cyl(x+s*1.495,1.07,u,.028,.4,0x35527b)
   if(i%2===1)rail(V(x+s*1.4,.89,u),V(x+s*(1.4+r*.33),.91+h*r,u),.062,ivory)
  }
  box(x+s*1.495,1.28,z,.072,.072,2*a,0xfffcf2)
  
  add('cube',x===0?0xebbd87:asphalt,x,.406,z+s*(a+1.03),2.4,.15,2.2,0,0,s*.294)
  for(let q of [-1,1])add('cube',ivory,x+q*1.29,.48,z+s*(a+1.03),.26,.23,2.25,0,0,s*.294)
  if(x)car(x+s*.53,.78,z+s*(1+R()),true,x===-24&&s===1);else{R();R()}
 }
}
// 游船在桥间沿弯曲河道往返，方向取自轨迹切线。尾浪随船速变化。
function boat(center,range,phase,hue){
 const boat=moving(()=>{
  add('ball',0xfff6e7,0,.32,0,1.29,.4,.52)
  box(0,.66,0,1.49,.48,.87,0xfffefd)
  box(0,.81,0,1.57,.3,.91,0x2163a0)
  box(0,1.05,0,1.74,.145,.98,hue)
  for(let dx of [-.47,0,.47])box(dx,.81,0,.056,.34,.94,ivory)
 },(obj,t)=>{
  const a=phase+t*(1.42/range),x=center+range*Math.sin(a),v=Math.cos(a)
  const dz=.43435*Math.cos(x*.119+.4)*range*v-1.32*Math.sin(a)
  obj.position.set(x,.042*Math.sin(3*t+phase),river(x)+1.32*v)
  obj.rotation.set(.035*Math.sin(t*2+phase),-Math.atan2(dz,range*v),.031*Math.sin(2.8*t),'YXZ')
  wake.scale.x=.56+.54*Math.abs(v)+.05*Math.sin(9*t)
 })
 const wake=moving(()=>{for(let s of [-1,1])rail(V(-.72,.17,.36*s),V(-2.43,.17,.92*s),.09,0xffffff)})
 boat.add(wake)
}
boat(-12,8.1,.1,0xff5e3d);boat(12,8.2,2.45,0xffbb14);boat(32.5,5.52,3.32,0xff5956)
// 中央展馆。不同高度截面沿两个轴偏移，形成不对称的铜色外壳。
function museum(u,v,delta=0){
 let a=u*tau, r=Math.sqrt(Math.max(0,1-(1.66*v-.66)**2))
 let x=Math.cos(a)*(7.87*r+delta)*(1+.091*Math.sin(a*2+.2)+v*.14)
 let z=Math.sin(a)*(5.29*r+delta)*(1+.103*Math.cos(a*3)+.07*Math.sin(2*a))
 return V(x-.86+v*2.96,1.74+v*7.18+.13*x*(.15+v)+.21*z*v,z-.63+v*.44+.115*x)
}
for(let i=0;i<4;i++){
 add('disk',i===3?0xffe8b8:0xfff8e7,0,.23+i*.21,0,10-i*.43,.235,8-i*.32)
 ring(0,.345+i*.21,0,10-i*.43,8-i*.32,0xd4ab7d,.034)
}
disk(-.42,1.62,-.48,6.28,1.4,4.62,0x264866)
for(let i=0;i<66;i++){
 let a=tau*i/66
 cyl(-.42+6.28*Math.cos(a),1.66,-.48+4.62*Math.sin(a),.054,1.42,0xe1ba85)
}
surface(85,140,(u,v)=>{
 let a=u*tau,band=Math.floor(v*85),seam=band%3===0
 const c=new T.Color(seam?0xcc6523:0xffae43)
 c.multiplyScalar(.82+.17*Math.sin(3*a-2*v)+.13*Math.cos(10*a+v)+.1*v)
 return [museum(u,v,seam?-.055:0),c]
},{metalness:.26,roughness:.38}).castShadow=true
for(let j=1;j<29;j++)path(points(u=>museum(u,j/29,.036),92),0xffcd64,.036,false)
for(let j=0;j<32;j++){
 const u=j/32
 path(points(v=>museum(u,.06+.89*v,.002),22),0xbd702d,.014,false)
}
disk(2.08,8.904,-.24,1.38,.142,.9,0x4e8192)
ring(2.08,8.99,-.24,1.32,.89,0xffda81,.074)
box(-1,1.914,4.26,4.2,1.83,1.33,0x164666)
for(let i=-4;i<=4;i++)box(i*.48-1,1.87,4.96,.064,1.79,.09,0xf0bc74)
box(-1,2.82,4.79,5.24,.16,1.66,0xffd897)
for(let i=0;i<7;i++)box(-1,1-.115*i,6.65+i*.28,5.12+.17*i,.16,.324,0xfff7dd)
for(let s of [-1,1]){
 for(let j=0;j<4;j++){
  let x=s*(5.68+.88*j),z=5.12-.56*j
  cyl(x,1.97,z,.039,2.94,ivory);box(x+.325,3.03,z,.65,.77,.065,[0xfe4675,0x15ade8,0xffba06,0xf95a36][j])
 }
}
for(let i=0;i<15;i++)person(-3.25+R()*4.64,5.12+R()*1.46,1.02)
for(let a of [-1,1])for(let i=0;i<7;i++){
 let t=.1+i*.164,x=a*8.36*Math.cos(t),z=6.75*Math.sin(t)
 peb(x,1.11,z,.41,0x34aa63,.79)
 if(i%2)peb(x,1.42,z,.25,0xff759f,.78)
}
// 城市公园与音乐喷泉
disk(-1,.149,28,7.9,.27,5.98,0xe3d3be)
disk(-1,.32,28,6.69,.24,4.79,0xfff8eb)
disk(-1,.466,28,6.12,.13,4.29,0x20c2ef)
for(let i=0;i<3;i++)ring(-1,.545,28,6.24-i*1.74,4.44-1.19*i,i?0x9ef5ff:ivory,i?.043:.102)
// 喷泉以水面为基准伸缩，水滴沿抛物线落回池中。
function jet(curve,radius,phase,center){
 const jet=path(points(curve,18),center?0xf2ffff:0xc7fcff,radius,true)
 live.add(jet)
 const drop=new T.Mesh(geo.pebble,dropMaterial)
 live.add(drop);drop.scale.setScalar(center?.142:.105)
 motions.push(t=>{
  const k=center?1+.27*Math.sin(t*1.85)+.16*Math.sin(t*3.7):1+.35*Math.cos(phase*3-t*2.45)
  jet.scale.y=k;jet.position.y=.55*(1-k)
  const p=curve((t*(center?.68:1.03)+phase)%1)
  drop.position.set(p.x,.55+(p.y-.55)*k,p.z)
 })
}
const dropMaterial=new T.MeshBasicMaterial({color:0xffffff})
for(let i=0;i<20;i++){
 let a=tau*i/20,h=1.5+Math.sin(i*2.2)*.51
 jet(t=>V(-1+(5-2.7*t)*Math.cos(a),.55+h*4*t*(1-t),28+(3.42-1.86*t)*Math.sin(a)),.054,a,false)
 peb(-1+2.32*Math.cos(a),.56,28+1.59*Math.sin(a),.19,0xf0ffff,.66)
}
for(let i=0;i<9;i++){
 const a=i*tau/9
 jet(t=>V(-1+t*t*1.58*Math.cos(a),.56+3.45*4*t*(1-t),28+t*t*1.25*Math.sin(a)),.081,a,true)
}
for(let i=0;i<21;i++){
 let a=tau*i/21
 person(-1+7.1*Math.cos(a),28+5.22*Math.sin(a),.31)
}
for(let x of [-5.5,-1,3.5])bench(x,33.6,.16)
function tree(x,z,h,style=0,y=0){
 const green=pick([0x17b578,0x1cb575,0x249b72,0x7dcc3d,0x2eb364,0x46bc4e])
 shade(x,z,h*.44,h*.42,y+.031)
 cyl(x,y+h*.27,z,h*.048,h*.54,0x895034)
 if(style===1){
  for(let k=0;k<3;k++)add('pine',[0x0f9376,0x20ac7b,0x58c858][k],x,y+h*(.454+.195*k),z,h*(.299-.055*k),h*.52,h*(.299-.055*k))
 }else{
  const c=style===2?0xff91bc:green
  peb(x,y+h*.7,z,h*.278,c,1.14)
  for(let i=0;i<4;i++){
   let a=tau*i/4+R()*.54
   peb(x+h*.176*Math.cos(a),y+h*(.58+R()*.18),z+h*.176*Math.sin(a),h*.171,style===2?pick([0xffafc7,0xffd3d9,0xff77a5]):c,1.18)
  }
 }
}
const hill=(x,z)=>{
 let rad=Math.hypot(x/44,z/38),m=clamp((-z-18+Math.max(0,-x-13)*.46)/5)
 return .09+m*clamp((rad-.64)*6.6)*clamp((1-rad)*8.3)*(3.6+1.23*Math.cos(x*.23+z*.31)+1.47*Math.sin(x*.49-z*.23)+.55*Math.sin(x*.83+z*.59))
}
surface(30,148,(u,v)=>{
 let theta=pi*(.985+u*1.015),r=.62+.38*v,x=Math.cos(theta)*r*44,z=Math.sin(theta)*r*38
 const y=hill(x,z),col=new T.Color(0x29c980).lerp(new T.Color(0xa9e477),clamp(y/7))
 col.multiplyScalar(.92+R()*.13)
 return [V(x,y-.102,z),col]
},{flatShading:true}).castShadow=true
for(let i=0;i<370;i++){
 const x=R()*86-43,z=-R()*35
 let y=hill(x,z)
 if(y<.5||!inside(x,z,.94))continue
 tree(x,z,1.05+R()*2.43,1,y-.36)
}
function mill(x,z,h){
 add('pole',ivory,x,h/2,z,.265,h,.265);cyl(x,.65,z,.5,1.3,0x6297be)
 box(x,h,z-.22,.8,.65,1.28,ivory)
 add('ball',0xd2eeff,x,h,z+.5,.39,.39,.43)
 moving(()=>{
  for(let a of [.43,2.524,4.619])add('cone',0xffffff,-1.88*Math.sin(a),1.88*Math.cos(a),0,.35,3.99,.135,0,a,-.05)
 },(rotor,t)=>{
  rotor.position.set(x,h,z+.53);rotor.rotation.z=x*.18-(.66+h*.033)*t+.12*Math.sin(t*.95)
 })
}
mill(-20,-20,10.2);mill(-13,-27,11.35);mill(-30,-12,8.72)
function yurt(x,z,r){
 let h=r*.835
 disk(x,.18,z,r*1.19,.34,r*1.19,0xc7966a)
 disk(x,h/2+.3,z,r,h,r,0xfff2d4)
 add('ball',0xfff7e0,x,h+.31,z,r*1.077,r*.59,r*1.077)
 for(let i of [.1,.81,.94])disk(x,.35+h*i,z,r*1.026,r*.055,r*1.026,0x1867c8)
 for(let i=0;i<16;i++){
  let a=i*tau/16
  path(points(t=>V(x+r*1.083*Math.cos(a)*Math.cos(t),h+.31+r*.6*Math.sin(t),z+r*1.083*Math.sin(a)*Math.cos(t)),10),0xb78462,.031,false)
  add('cube',0xe85438,x+1.016*r*Math.sin(a),h*1.005,z+1.016*r*Math.cos(a),r*.084,r*.084,.066,a,pi/4)
 }
 disk(x,h+.31+r*.584,z,r*.242,.21,r*.242,0xd5572c)
 disk(x,h+.31+r*.625,z,r*.188,.194,r*.188,0xffc701)
 box(x,.32+.38*h,z+r,r*.55,.76*h,.21,0xdd4423)
 box(x,.32+.355*h,z+r+.12,r*.433,.69*h,.08,0xffb933)
 for(let i of [-1,1])box(x+r*i*.1,.32+h*.355,z+r+.17,r*.159,.6*h,.067,0xb24122)
 for(let i=0;i<2;i++)box(x,.26-.1*i,z+r+.38+i*.29,r*.77,.145,.4,0xd5ae77)
}
yurt(19.32,19.19,2.78);yurt(29.9,16.18,2.33);yurt(16.7,23.64,1.54);yurt(27.47,21.92,1.65)
for(let j=0;j<4;j++){
 let x=14.2+j*3.64,z=26.62-j*.21
 if(j===3)continue
 box(x,.33,z,3.64,.14,.1,0xb57539);box(x,.62,z,3.64,.135,.1,0xe8ae67)
 for(let i=0;i<5;i++)box(x-1.82+i*.91,.415,z,.12,.84,.125,0xf2d6a3)
}
for(let i=0;i<7;i++)person(18.3+R()*3.75,23.2+2.3*R())
for(let i=0;i<485;i++){
 let x=R()*86-43,z=R()*74-37
 if(!inside(x,z,.956)||district(x,z)||waterDist(x,z)<1.42||odd(x)<1.21||odd(z)<1.21||occupied(x,z,.61)||hill(x,z)>.24)continue
 const h=1.38+R()*2.11
 const style=pick([0,0,0,1,2])
 if(Math.abs(x+20)<3.6&&Math.abs(z+4)<3.6||Math.abs(x+12)<3.6&&Math.abs(z+4)<3.6||bridges.some(v=>Math.abs(x-v)<2.19&&Math.abs(z-river(v))<7.2))continue
 tree(x,z,h,style);lot(x,z,.82,.82)
}
for(let i=0;i<225;i++){
 let x=R()*86-43,z=R()*74-37
 if(!inside(x,z,.95)||waterDist(x,z)<1.3||odd(x)<1.23||odd(z)<1.23||occupied(x,z,.19)||district(x,z)||hill(x,z)>.25)continue
 for(let j=0;j<4;j++)peb(x+R()*.49,.185,z+R()*.3,.124+R()*.117,pick([0xff508c,0x7ab431,0xffc82a,0x34b362]),1.1)
}
// 西岸社区活动区。球场、花园小径和河堤树带。
function court(x,z){
 box(x,.18,z,5.46,.33,5.78,0xfff3d0)
 box(x,.37,z,4.32,.083,5.45,0x1db9b5)
 for(let s of [-1,1]){
  box(x+s*1.92,.424,z,.059,.025,5,ivory)
  box(x,.424,z+s*2.5,3.9,.026,.068,ivory)
  box(x,.43,z+s*1.92,1.55,.029,1.2,0xfc7344)
  cyl(x,1.03,z+s*2.45,.055,1.3,0x1053ad)
  box(x,1.7,z+s*2.39,.96,.63,.08,ivory)
  ring(x,1.5,z+s*2.15,.24,.24,0xfc4d28,.047)
  for(let j=0;j<2;j++)person(x+s*(.57+j*.35),z+s*(1.25-j*1.6),.44)
 }
 box(x,.433,z,3.84,.034,.045,ivory);ring(x,.452,z,.59,.59,ivory,.041)
}
court(-20,-4)
disk(-12,.17,-4,2.6,.3,2.6,0xffdb94)
disk(-12,.336,-4,1.72,.09,1.72,0x74c641)
tree(-12,-4,3.25,2,.4)
for(let s of [-1,1])bench(-12,-4+2.05*s,.34)
for(let i=0;i<100;i++){
 let x=R()*80-40,s=i%2?1:-1,z=river(x)+s*(bank(x)+1.52)
 if(!inside(x,z,.95)||odd(x)<1.44||odd(z)<1.17||district(x,z)||occupied(x,z,.65))continue
 tree(x,z,1.1+R()*.9,i%6===0?2:0)
}
for(let i=0;i<195;i++){
 let t=i*tau/195,x=42.45*Math.cos(t),z=36.6*Math.sin(t)
 if(waterDist(x,z)<1.22||occupied(x,z,.75)||odd(x)<1.26||odd(z)<1.24||hill(x,z)>.15||z<-22)continue
 if(i%3===0)tree(x,z,1.15+R()*1.2,i%4===0?2:0)
 else for(let j=0;j<4;j++)peb(x+R()*.8-.4,.26,z+R()*.73-.36,.23+R()*.19,pick([0x57ba57,0x40bb63,0x80cb33,0xff86ab]))
}
for(let a of [13.24,22.24,25.76,32.4])for(let i=0;i<4;i++){
 let z=16+i*2.5
 if(inside(a,z,.94)&&waterDist(a,z)>1.35)tree(a,z,1.8+i%2*.45,i===2?2:0)
}
contact()
// 微缩城市的像素地标
function voxel(rows,x,y,z,unit,colors,depth=1){
 moving(()=>{
 let w=rows[0].length,h=rows.length
 for(let j=0;j<h;j++){
  let row=rows[j]
  for(let i=0;i<w;){
   let v=row[i],end=i+1;while(row[end]===v&&end<w)end++
   if(colors[v])box(unit*((i+end-w)*.5),unit*((h-1)*.5-j),0,unit*(end-i),unit,unit*depth,colors[v])
   i=end
  }
 }
 },(obj,t)=>{
  const beat=(t+Math.abs(x)*.16)%3.7
  const pulse=Math.exp(-110*(beat-.6)**2)+.65*Math.exp(-110*(beat-.94)**2)
  obj.position.set(x,y+.58*Math.sin(t*1.65+x),z)
  obj.rotation.y=.21*Math.sin(.97*t+x)
  obj.rotation.z=(rows===heart?.05:.27)*Math.sin(t*2.27+x)
  obj.scale.setScalar(1+(rows===heart?.095*pulse:.12*Math.cos(t*3.1+x)))
 })
}
const heart=['.rrr...rrr.','rrrrr.rrrrr','rrwrrrrrrrr','rwrrrrrrrrr','rrrrrrrrrrr','.rrrrrrrrr.','..rrrrrrr..','...rrrrr...','....rrr....','.....r.....']
const star=['...y...','..yyy..','..yyy..','yyyyyyy','..yyy..','..yyy..','...y...']
const cols={r:0xff2b6d,w:0xffffff,y:0xffc006}
voxel(heart,29,14,-23,.65,cols,2)
voxel(star,36,13.5,-28,.46,cols,1.4)
voxel(star,26,18.5,-17,.32,cols,1.4)
voxel(star,-23.3,15.7,-19,.55,cols,1.5)
voxel(heart,-38,12.5,6,.35,cols,2)
voxel(star,-41,14.7,5,.28,cols,1.5)
// 让笑脸云朝向观众
let cloud=new T.Group()
const form=[
'.......wwwwww.......',
'.....wwwwwwwwww.....',
'....wwwwwwwwwwww....',
'...wwwwwwwwwwwwww...',
'..wwwwwwwwwwwwwwww..',
'.wwwwkbwwwwwwbkwwww.',
'wwwwwbbwwwwwwbbwwwww',
'wwwppwwwbwwbwwwppwww',
'wwwppwwwwbbwwwwppwww',
'.wwwwwwwwwwwwwwwwww.',
'..ssssssssssssssss..',
'....sssss..sssss....']
const eyes=new T.Group(),face=new T.Group()
cloud.add(face,eyes);live.add(cloud)
const cloudColors={w:0xffffff,s:0xd7ebff,p:0xff7ba4,b:0x212547,k:0x353957}
function layer(parent,eye){
 const pieces=[]
 for(const [j,row] of form.entries())for(let i=0;i<row.length;i++){
  const ch=row[i]
  if(ch==='.'||eye!==(j===5||j===6))continue
  if(eye&&ch!=='b'&&ch!=='k')continue
  pieces.push([i,j,ch])
 }
 const tiles=new T.InstancedMesh(geo.cube,new T.MeshStandardMaterial({emissive:eye?0:0x494968}),pieces.length)
 pieces.forEach(([i,j,ch],k)=>{
  dummy.rotation.set(0,0,0)
  dummy.position.set((i-9.5)*.84,(5.5-j)*.84,eye?1.752:0)
  dummy.scale.set(.842,.842,eye?.024:3.5);dummy.updateMatrix()
  tiles.setMatrixAt(k,dummy.matrix);tiles.setColorAt(k,new T.Color(cloudColors[ch]))
 })
 parent.add(tiles)
}
layer(face,false)
for(let j of [5,6]){
 const row=form[j],w=row.lastIndexOf('w')-row.indexOf('w')+1
 const panel=new T.Mesh(geo.cube,new T.MeshStandardMaterial({color:0xffffff,emissive:0x494968}))
 panel.position.set(0,(5.5-j)*.84,0);panel.scale.set(w*.84,.842,3.5);face.add(panel)
}
layer(eyes,true)
const offset=V()
motions.push(t=>{
 const u=t%6.1
 eyes.scale.y=1-.93*Math.max(0,1-Math.abs(u-4.8)/.13)
 cloud.quaternion.copy(cam.quaternion)
 cloud.rotateY(-.245+.075*Math.sin(t*1.2));cloud.rotateX(.16);cloud.rotateZ(.04*Math.sin(t*1.5))
 cloud.position.copy(offset.set(-28.5+1.05*Math.sin(t*.64),21.26+.73*Math.sin(t*1.56),0).applyQuaternion(cam.quaternion))
 cloud.position.y+=3
})
build(scene,groups,true)
let markers=[]
for(let i=0;i<150;i++){
 let a=i*2.39996+.68,r=Math.sqrt((i+.55)/150)
 let x=42.5*r*Math.cos(a),z=36*r*Math.sin(a)
 markers.push(V(x,Math.max(1.3,hill(x,z)+.54,1.7+8.6*Math.exp(-((x-5)**2+(z+14)**2)/178),9-0.12*(x*x+z*z))+R()*1.45,z))
}
for(let k=149;k>0;k--){let j=Math.floor(R()*(k+1));[markers[j],markers[k]]=[markers[k],markers[j]]}
let shiftX=0,shiftY=0;const standalone=document.body.classList.contains("inspect")
let W,H,zoom=1,az=.27,pitch=.536,dirty=true,pos=[],data=[],fx=[],start=0
// 相机静止时缓存街区颜色与深度，游船、风机等仍与建筑逐像素正确遮挡。
let cache
const composite=new T.Scene(),quadCam=new T.Camera()
if(renderer?.capabilities.isWebGL2){
 cache=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1),samples:Math.min(renderer.capabilities.maxSamples,innerWidth<840?2:4),
  colorSpace:T.SRGBColorSpace,magFilter:T.NearestFilter,minFilter:T.NearestFilter
 })
 const material=new T.ShaderMaterial({
  uniforms:{city:{value:cache.texture},depth:{value:cache.depthTexture}},
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D city,depth;varying vec2 uv0;
   void main(){
    gl_FragColor=texture2D(city,uv0);
    gl_FragDepth=texture2D(depth,uv0).x;
    #include <colorspace_fragment>
   }`,
  depthFunc:T.AlwaysDepth
 })
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),material)
 sheet.frustumCulled=false;composite.add(sheet)
}
function drawCity(t){
 if(!renderer)return
 for(const move of motions)move(reduced.matches?0:t/1000)
 renderer.render(cache?composite:scene,cache?quadCam:cam)
 renderer.autoClear=false;renderer.render(live,cam);renderer.autoClear=true
}
reduced.addEventListener?.('change',()=>dirty=true)
function view(){
 let span=Math.max(94,64.2*W/H)/zoom
 let sy=span*H/W
 shiftX=Math.max(-span*.78,Math.min(span*.78,shiftX));shiftY=Math.max(-sy*.78,Math.min(sy*.78,shiftY))
 cam.left=shiftX-span/2;cam.right=shiftX+span/2;cam.top=shiftY+sy/2;cam.bottom=shiftY-sy/2;cam.updateProjectionMatrix()
 cam.position.set(140*Math.sin(az)*Math.cos(pitch),140*Math.sin(pitch)+3,140*Math.cos(az)*Math.cos(pitch))
 cam.lookAt(0,3,0);cam.updateMatrixWorld()
 if(cache){
  renderer.setRenderTarget(cache);renderer.render(scene,cam);renderer.setRenderTarget(null)
 }
 pos=markers.map(p=>{let v=p.clone().project(cam);return [(1+v.x)*W/2,(1-v.y)*H/2]})
 dirty=false
}
function resize(){
 let d=Math.min(devicePixelRatio,2,4096/Math.max(1,stage.clientWidth));W=stage.clientWidth;H=stage.clientHeight
 sky.width=W*d;sky.height=H*d;ctx.setTransform(d,0,0,d,0,0)
 if(renderer){renderer.setPixelRatio(d);renderer.setSize(W,H,false);cache?.setSize(world.width,world.height)}
 dirty=true
}
new ResizeObserver(resize).observe(stage);resize()
let pointers=new Map(),dist=()=>Math.hypot(...['clientX','clientY'].map(k=>Array.from(pointers.values())[0][k]-Array.from(pointers.values())[1][k]))
const scale=f=>zoom=Math.max(.75,Math.min(standalone?3.3:1.85,zoom*f))
stage.onwheel=e=>{e.preventDefault();if(e.ctrlKey||e.metaKey)scale(Math.exp(-e.deltaY*.012));else{az+=e.deltaX*.003;scale(Math.exp(-e.deltaY*.001))}dirty=true}
stage.onpointerdown=e=>{pointers.set(e.pointerId,e);stage.setPointerCapture(e.pointerId)}
stage.onpointerup=stage.onpointercancel=e=>pointers.delete(e.pointerId)
stage.onpointermove=e=>{
 let old=pointers.get(e.pointerId),tip=$('#tip');tip.textContent=''
 if(old&&renderer){
 if(e.shiftKey||e.buttons===2||pointers.size===2){
 let factor=(cam.right-cam.left)/W/(pointers.size===2?2:1)
 shiftX-=(e.clientX-old.clientX)*factor;shiftY+=(e.clientY-old.clientY)*factor
 }
 if(pointers.size===2){let d=dist();pointers.set(e.pointerId,e);scale(dist()/Math.max(1,d))}
 else if(!e.shiftKey&&e.buttons!==2){az-=(e.clientX-old.clientX)*.006;pitch=Math.max(.27,Math.min(1.28,pitch+(e.clientY-old.clientY)*.005));pointers.set(e.pointerId,e)}
 dirty=true;return}
 let b=stage.getBoundingClientRect(),i=pos.findIndex(([x,y],i)=>i<data.length&&Math.hypot(x-e.clientX+b.left,y-e.clientY+b.top)<11)
 if(i>=0){tip.textContent='火种 #'+String(i+1).padStart(3,'0');tip.style.left=Math.max(tip.offsetWidth/2,Math.min(W-tip.offsetWidth/2,pos[i][0]))+'px';tip.style.top=Math.max(tip.offsetHeight*1.4,pos[i][1])+'px'}
}
stage.onpointerleave=()=>$('#tip').textContent=''
function glow(x,y,r,k=1){
 let g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba(255,247,163,'+k+')');g.addColorStop(.18,'rgba(255,163,44,'+k*.87+')');g.addColorStop(.52,'rgba(255,92,11,'+k*.35+')');g.addColorStop(1,'rgba(255,90,0,0)')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=c;ctx.fill()}
if(standalone){
 document.querySelector('#reset').onclick=()=>stage.ondblclick()
 document.querySelector('#plus').onclick=()=>{scale(1.25);dirty=true}
 document.querySelector('#minus').onclick=()=>{scale(.8);dirty=true}
}
let last=0,celebrate=-Infinity
const confetti=['#ff507a','#ffcd30','#24dfac','#ffffff','#4aaeff']
function festival(t,s){
 const u=(t-celebrate)/1000
 if(reduced.matches||u<0||u>6.5)return
 ctx.save()
 for(let j=0;j<132;j++){
  const p=u*.22-(j%17)/33
  if(p<0||p>1)continue
  const a=j*2.4,r=(.14+.22*(Math.sin(j)*.5+.5))*W
  const x=W*.5+r*Math.cos(a)*p+.02*W*Math.sin(p*13+j)
  const y=H*(.55-(1.75+.67*Math.sin(j*.77))*p+3*p*p)
  ctx.save();ctx.translate(x,y);ctx.rotate(a+p*12)
  ctx.fillStyle=confetti[j%confetti.length];ctx.globalAlpha=Math.min(1,4*(1-p))
  ctx.fillRect(-3*s,-5*s,6*s*Math.cos(j+p*17),10*s);ctx.restore()
 }
 ctx.restore()
}
function frame(t){
 requestAnimationFrame(frame)
 if(document.hidden)return
 if(!dirty&&(t-last<(cache?32:48)||((standalone||!data.length)&&reduced.matches&&!fx.length)))return
 last=t
 if(dirty||!reduced.matches){
  if(dirty)view()
  drawCity(t)
 }
 ctx.clearRect(0,0,W,H)
 let s=Math.min(W/965,H/606)*zoom
 if(!renderer){ctx.fillStyle='#62c790';ctx.beginPath();ctx.ellipse(W/2,H/2,42*W/100,.33*H,0,0,tau);ctx.fill()}
 ctx.globalCompositeOperation='source-over'
 for(let i=0;i<markers.length;i++){
  let [x,y]=pos[i],v=.86+.14*Math.sin(i*61+t*.003)
  if(standalone)continue
  if(!data[i]||fx.some(f=>f.i===i&&t-f.t<1450)){
   const twinkle=reduced.matches?0:Math.max(0,Math.cos(i*12.99+t*.00185))**24
   if(twinkle>.1)dot(x,y,(2.5+twinkle*2.8)*s,'rgba(255,255,255,'+twinkle*.46+')')
   dot(x,y,2.48*s,'#18619790');dot(x,y,1.5*s,'#f4ffff');continue
  }
  y+=Math.sin(i*17+t*.002)*1.2*s
  const crest=data.length>=150&&!reduced.matches
   ? Math.max(0,1-Math.abs((t%8500)/66-Math.hypot(markers[i].x,markers[i].z)-7)/6)**2 : 0
  const size=s*((.99-.19*clamp((data.length-70)/80))+.28*crest)
  glow(x,y,(14+10*crest)*s*v,.8+.2*crest)
  ctx.save();ctx.translate(x,y);ctx.scale(size,size)
  ctx.beginPath();ctx.moveTo(-.5,-9);ctx.lineTo(4,-4);ctx.lineTo(4.6,-6);ctx.bezierCurveTo(11,4,2,9,-4.5,5);ctx.bezierCurveTo(-10,0,-.2,-3,-.5,-9)
  ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=2.4;ctx.stroke();ctx.fillStyle='#ff4b27';ctx.fill()
  ctx.beginPath();ctx.moveTo(0,-3);ctx.bezierCurveTo(6,3,2,6,-1,5);ctx.bezierCurveTo(-5,4,-3,1,0,-3);ctx.fillStyle='#ffe33c';ctx.fill()
  ctx.restore()
 }
 fx=fx.filter(f=>t-f.t<3450)
 for(let f of fx){
 let u=(t-f.t)/1450,[x,y]=pos[f.i]
 if(u<0)continue
 if(u<1){
 ctx.save();ctx.globalCompositeOperation='source-over';ctx.font='bold '+Math.max(10,22*s)+'px sans-serif';ctx.textAlign='center';ctx.shadowBlur=8;ctx.shadowColor='#0a1633';ctx.fillStyle='#ffe5a0';ctx.fillText(f.label,f.x,f.y-16);ctx.restore()
 for(let k=0;k<56;k++){
 let v=Math.max(0,u-k/185),a=f.x*(1-v)+v*x,b=f.y*(1-v)+v*y-Math.sin(pi*v)*H*.25
 dot(a,b,3*s*(1-k/56),'rgba(255,74,42,'+(1-k/56)+')');if(!k)glow(a,b,32*s)
 }
 }else{
 let p=clamp((u-1)/1.38);glow(x,y,63*s,1-p)
 if(!reduced.matches){
  ctx.strokeStyle='rgba(255,250,205,'+(1-p)+')';ctx.lineWidth=3*s*(1-p)+.01
  ctx.beginPath();ctx.ellipse(x,y,56*s*Math.sqrt(p),28*s*Math.sqrt(p),0,0,tau);ctx.stroke()
 }
 for(let j=0;j<54;j++){let a=j*2.4,r=(20+56*(Math.sin(j)*.5+.5))*Math.sqrt(p)*s;dot(x+r*Math.cos(a),y+r*Math.sin(a)+p*p*30,2*s*(1-p),'#ffcf73')}
 }
 }
 festival(t,s)
 ctx.globalCompositeOperation='source-over'
}
stage.oncontextmenu=e=>e.preventDefault()
stage.ondblclick=()=>{shiftX=shiftY=0;zoom=1;az=.27;pitch=.536;dirty=true}
window.cityUpdate=(total,previous)=>{
 if(reduced.matches)dirty=true
 const visible=Math.min(650,total)
 while(markers.length<visible){
  const k=markers.length-150,a=k*2.39996+1.4,r=Math.sqrt(((k*73+43)%503+.5)/503)
  markers.push(V(41*r*Math.cos(a),2.5+2*Math.sin(a*3),35*r*Math.sin(a)));dirty=true
 }
 if(previous!==null&&total>previous){
   if(previous<150&&total>=150)celebrate=performance.now()+1800
   const from=Math.max(previous,total-28)
   for(let n=from;n<total;n++)fx.push({i:n%markers.length,label:'#'+String(n+1).padStart(3,'0'),t:performance.now()+(n-from)*Math.min(85,2200/(total-from)),x:W*(.16+R()*.68),y:H*.31})
 }else fx=[]
 data=new Array(visible).fill(true)
}
requestAnimationFrame(frame)
})()
