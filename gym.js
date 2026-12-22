import {Reflector} from './assets/vendor/three/examples/jsm/objects/Reflector.js'
import * as T from 'three'

// All local equipment dimensions are metres. Batch repeated parts for tablet GPUs.
export function gym(scene,ppm,block,pbr,fitnessFloor){
 const machines=new T.Group()
 scene.add(machines)
 const batches=new Map(),o=new T.Object3D()
 const mat=(color,metalness=.15,roughness=.48)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const graphite=mat(0x292e31,.65,.3), rubber=mat(0x131517,0,.87), belt=mat(0x343739,0,.8)
 const steel=mat(0xa5adb0,.84,.24), bronze=mat(0xb98554,.67,.32), pad=pbr('brown_leather',0xfff8ef,.78,.56)
 const light=new T.MeshBasicMaterial({color:0xffc980})
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,20)
 const axle=new T.CylinderGeometry(.5,.5,1,40).rotateZ(Math.PI/2)
 const ring=new T.TorusGeometry(.21,.016,8,44).rotateY(Math.PI/2)
 const cushionShape=new T.Shape()
 cushionShape.moveTo(-.44,-.5)
 cushionShape.lineTo(.44,-.5).quadraticCurveTo(.5,-.5,.5,-.36)
 cushionShape.lineTo(.5,.36).quadraticCurveTo(.5,.5,.44,.5)
 cushionShape.lineTo(-.44,.5).quadraticCurveTo(-.5,.5,-.5,.36)
 cushionShape.lineTo(-.5,-.36).quadraticCurveTo(-.5,-.5,-.44,-.5)
 const cushion=new T.ExtrudeGeometry(cushionShape,{depth:.84,bevelThickness:.08,bevelSize:.022,bevelSegments:4,curveSegments:5}).center().rotateX(-Math.PI/2)
 const mask=document.createElement('canvas')
 mask.width=mask.height=96
 const ctx=mask.getContext('2d')
 const fade=ctx.createRadialGradient(48,48,0,48,48,48)
 fade.addColorStop(0,'#080705cd');fade.addColorStop(.55,'#08070588');fade.addColorStop(1,'#08070500')
 ctx.fillStyle=fade;ctx.fillRect(0,0,96,96)
 const occlusion=new T.MeshBasicMaterial({map:new T.CanvasTexture(mask),transparent:true,depthWrite:false})
 const patch=new T.PlaneGeometry().rotateX(-Math.PI/2)
 let X,Z
 function origin(x,z,w,d){
  X=(x-690)/ppm;Z=(z-510)/ppm
  if(w){
   block(x,z,w*ppm,d*ppm)
   put(occlusion,0,.003,0,w+.55,1,d+.53,patch)
  }
 }
 function put(m,x,y,z,w,h,d,g=cube,a=0){
  o.position.set(X+x,y+.018,Z+z);o.scale.set(w,h,d);o.rotation.set(a,0,0);o.updateMatrix()
  if(!batches.has(m))batches.set(m,new Map())
  const b=batches.get(m)
  if(!b.has(g))b.set(g,[])
  b.get(g).push(o.matrix.clone())
 }
 function bar(m,a,b,r){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start)
  put(m,...start.lerp(end,.5).toArray(),r,dir.length(),r,tube)
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());o.updateMatrix()
  batches.get(m).get(tube).at(-1).copy(o.matrix)
 }
 function label(title,metrics){
  const c=document.createElement('canvas');c.width=768;c.height=400
  const g=c.getContext('2d')
  g.fillStyle='#10191d';g.fillRect(0,0,768,400)
  g.fillStyle='#dfb677';g.font='bold 32px Arial';g.fillText(title,44,62)
  if(metrics){
   g.fillStyle='#eef6fc';g.font='64px Arial';g.fillText('6.0      01:28      98',44,160)
   g.font='25px Arial';g.fillText('KM / H                  TIME                         BPM',46,205)
   for(let i=0;i<48;i++){g.fillStyle=i<18?'#ffc56e':'#437c80';g.fillRect(44+i*14,350,11,-35-60*Math.sin(i*.21)**2)}
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
 }
 const display=label('ENDURANCE   /   01',true)
 const cycle=label('RIDE   /   INTERVALS',true)
 const compact=matchMedia('(pointer:coarse)').matches
 const wallMirror=new Reflector(new T.PlaneGeometry(5.92,2.42),{
  color:0x787c80,textureWidth:compact?640:1200,textureHeight:compact?384:720,multisample:0
 })
 wallMirror.position.set((1131-690)/ppm,1.62,(565.7-510)/ppm)
 scene.add(wallMirror)
 origin(1131,565.7)
 for(const x of [-3,-1,1,3])put(bronze,x,1.6,.018,.022,2.48,.036)
 for(const y of [.37,2.83]){
  put(graphite,0,y,.014,6.07,.05,.05)
  put(light,0,y,.043,6,.014,.009)
 }
 // Dual adjustable cable station with guided stacks.
 origin(1036,575,2.28,1.19)
 for(const s of [-1,1]){
  const x=s*.88
  put(graphite,x,.065,0,.42,.115,1.11)
  put(graphite,x,1.13,-.41,.43,2.19,.14)
  put(steel,x,1.12,.32,.08,2.12,.08)
  put(graphite,x,2.19,-.02,.46,.13,.95)
  for(const dx of [-.13,.13])bar(steel,[x+dx,.12,-.14],[x+dx,2.12,-.14],.026)
  for(let k=0;k<17;k++){
   put(rubber,x,.16+k*.056,-.14,.37,.049,.24)
   put(k===6?light:steel,x,.16+k*.056,-.016,.034,.016,.009)
   put(rubber,x,.38+k*.096,.361,.018,.018,.003)
  }
  for(const z of [-.14,.32]){
   put(rubber,x,2.09,z,.066,.136,.136,axle)
   put(bronze,x,2.09,z,.093,.048,.048,axle)
  }
  bar(rubber,[x,1.06,-.14],[x,2.15,-.14],.012)
  bar(rubber,[x,2.15,-.14],[x,2.15,.32],.012)
  bar(rubber,[x,2.12,.39],[x,1.45,.39],.012)
  put(graphite,x,1.44,.36,.145,.19,.128)
  put(bronze,x,1.44,.453,.07,.07,.07,axle)
  for(const dx of [-.105,.105])bar(steel,[x,1.41,.455],[x+dx,1.16,.51],.015)
  bar(rubber,[x-.12,1.16,.51],[x+.12,1.16,.51],.039)
  bar(steel,[s*.22,2.23,.25],[s*.62,2.16,.33],.04)
 }
 put(graphite,0,2.18,-.29,1.85,.14,.17)
 put(bronze,0,2.18,-.196,1.23,.022,.01)
 bar(graphite,[-.23,2.23,.25],[.23,2.23,.25],.045)
 bar(graphite,[0,2.18,-.29],[0,2.23,.25],.06)
 const saddle=new T.SphereGeometry(.5,20,10)
 origin(1099,606)
 put(fitnessFloor,0,-.012,0,11.55,.018,5.65)
 for(let i=-5;i<=5;i++)put(rubber,i,0,0,.005,.003,5.65)
 for(let i=-2;i<=2;i++)put(rubber,0,0,i,11.55,.003,.005)
 // Five window-facing treadmills with an incline housing, grab rails and console.
 for(let i=0;i<5;i++){
  origin(1030+i*21,627,.95,2.1)
  put(graphite,0,.117,0,.88,.15,2.03)
  put(belt,0,.202,-.085,.596,.022,1.81)
  put(rubber,0,.225,.87,.83,.2,.36,cube,.16)
  put(graphite,0,.298,.84,.79,.09,.36,cube,.16)
  for(const s of [-1,1]){
   put(steel,s*.37,.193,-.08,.12,.045,1.82)
   put(rubber,s*.365,.221,-.08,.09,.015,1.77)
   for(let j=0;j<21;j++)put(graphite,s*.365,.232,j*.075-.85,.08,.005,.012)
   bar(graphite,[s*.395,.16,.79],[s*.395,1.18,.52],.097)
   bar(steel,[s*.395,.86,.59],[s*.395,1.07,.18],.05)
   bar(rubber,[s*.395,1.08,-.06],[s*.395,1.1,.62],.064)
   put(bronze,s*.395,1.08,-.06,.063,.063,.038,tube,Math.PI/2)
   put(graphite,s*.34,.12,-.93,.16,.16,.16,axle)
   put(rubber,s*.36,.051,-.75,.1,.08,.17)
   put(rubber,s*.36,.051,.84,.1,.08,.17)
  }
  bar(graphite,[-.43,1.12,.51],[.43,1.12,.51],.084)
  put(graphite,0,1.23,.51,.16,.27,.085)
  put(graphite,0,1.435,.545,.58,.34,.068,cube,.26)
  put(display,0,1.447,.508,.525,.28,.005,cube,.26)
  put(steel,0,1.13,.37,.59,.055,.2,cube,.24)
  for(let j=-2;j<=2;j++)put(j?rubber:bronze,j*.09,1.16,.34,.056,.019,.045,cube,.24)
 }
 for(const x of [1138,1166]){
  origin(x,627,.76,1.55)
  for(const s of [-1,1]){
   bar(graphite,[-.33,.07,s*.5],[.33,.07,s*.5],.083)
   for(const k of [-1,1])put(rubber,s*.28,.03,k*.5,.1,.06,.12)
  }
  bar(steel,[0,.1,-.52],[0,.1,.52],.085)
  bar(graphite,[0,.1,-.48],[0,.75,.28],.11)
  bar(graphite,[0,.1,.48],[0,.87,-.34],.1)
  bar(steel,[0,.63,-.2],[0,1,-.39],.048)
  bar(steel,[0,.44,.44],[0,1.13,.28],.06)
  put(rubber,0,1,-.39,.205,.09,.31,saddle)
  bar(steel,[0,.34,-.1],[0,.39,.37],.062)
  put(bronze,0,.34,-.1,.19,.16,.16,axle)
  put(graphite,0,.39,.37,.094,.48,.48,axle)
  for(const s of [-1,1]){
   put(bronze,s*.054,.39,.37,1,1,1,ring)
   put(steel,s*.067,.39,.37,.022,.13,.13,axle)
   bar(steel,[s*.11,.34,-.1],[s*.11,.34+s*.14,-.1],.036)
   put(rubber,s*.16,.34+s*.14,-.1,.12,.03,.09)
   bar(rubber,[s*.23,1.13,.29],[s*.23,1.23,.5],.05)
  }
  bar(rubber,[-.25,1.13,.28],[.25,1.13,.28],.05)
  bar(graphite,[0,1.13,.28],[0,1.25,.4],.038)
  put(graphite,0,1.25,.4,.265,.165,.035,cube,.56)
  put(cycle,0,1.262,.38,.24,.14,.005,cube,.56)
 }
 // Dumbbell rack and adjustable bench
 origin(1153,573,3.42,.61)
 for(const side of [-1,1]){
  bar(graphite,[side*1.58,.03,.26],[side*1.58,1.03,-.18],.08)
  put(graphite,side*1.58,.05,0,.1,.08,.59)
 }
 for(let k=0;k<3;k++){
  const y=.2+k*.36,z=.16-k*.15
  put(graphite,0,y,z,3.36,.05,.21)
  for(let j=-4;j<=4;j++){
   const r=.23-k*.04
   put(steel,j*.36,y+r/2+.025,z,.29,.032,.032,axle)
   for(const side of [-1,1]){
    put(rubber,j*.36+side*.1,y+r/2+.025,z,.085,r,r,axle)
    put(bronze,j*.36+side*.144,y+r/2+.025,z,.005,r*.43,r*.43,axle)
   }
  }
 }
 origin(1104,580,1.7,.64)
 for(const s of [-1,1])bar(graphite,[s*.54,.05,-.28],[s*.54,.05,.28],.08)
 bar(steel,[-.54,.06,0],[.54,.38,0],.08)
 bar(graphite,[.54,.06,0],[-.54,.38,0],.08)
 put(pad,-.51,.46,0,.43,.11,.41,cushion)
 put(pad,.23,.655,0,1.01,.11,.41,cushion)
 o.rotation.z=.38;o.updateMatrix()
 batches.get(pad).get(cushion).at(-1).copy(o.matrix)
 bar(steel,[.54,.08,0],[.43,.66,0],.051)
 bar(graphite,[-.32,.375,0],[.73,.785,0],.064)
 for(const s of [-1,1])put(bronze,-.27,.39,s*.11,.06,.06,.064,tube,Math.PI/2)
 origin(1100,605)
 const lamp=new T.PointLight(0xffe2bc,30,6)
 lamp.position.set(X+1.1,3.05,Z-1.16)
 scene.add(lamp)
 for(const z of [-1.45,1.45]){
  put(graphite,0,4.51,z,10.7,.075,.09)
  put(light,0,4.465,z,10.6,.02,.055)
 }
 for(const [m,geos] of batches)for(const [g,items] of geos){
  const mesh=new T.InstancedMesh(g,m,items.length)
  items.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.castShadow=mesh.receiveShadow=m!==occlusion
  machines.add(mesh)
 }
 wallMirror.userData.machines=machines
 return wallMirror
}

