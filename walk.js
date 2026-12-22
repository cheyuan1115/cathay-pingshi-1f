import {Reflector} from './assets/vendor/three/examples/jsm/objects/Reflector.js'
import {gym} from './gym.js?v=2'
import {pbr,waves,cacheReflection,polish,grove,furnish} from './detail.js?v=26'
import * as T from 'three'
import {RGBELoader} from './assets/vendor/three/examples/jsm/loaders/RGBELoader.js'

// Coordinates traced in a 1600-wide plan. Depth corrected for camera roll.
const ppm=14.65, H=4.6, eye=1.62
const $=id=>document.getElementById(id)
const touch=matchMedia('(pointer:coarse)').matches||(!matchMedia('(any-pointer:fine)').matches&&navigator.maxTouchPoints>1)
const renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:touch?'default':'high-performance'})
const view=renderer.domElement
document.body.append(view)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.035,135)
scene.userData.revision=0
const loading=T.DefaultLoadingManager
const failures=new Set()
let ready=false
loading.onError=url=>failures.add(url)
loading.onProgress=(_,done,total)=>{
 const progress=$('progress')
 progress.max=total
 progress.value=done
}
loading.onLoad=()=>{
 scene.userData.revision++
 renderer.shadowMap.needsUpdate=true
 ready=true
}
let suspended=false,recoveryTimer
view.addEventListener('webglcontextlost',e=>{
 e.preventDefault()
 suspended=true
 keys.clear()
 clearTimeout(window.startupTimer)
 $('loading').hidden=false
 $('status').textContent='3D 畫面暫停，正在原地恢復…'
 $('progress').hidden=true
 recoveryTimer=setTimeout(()=>window.failTour('裝置尚未恢復 3D 顯示，請重新載入。'),12000)
})
view.addEventListener('webglcontextrestored',()=>{
 clearTimeout(recoveryTimer)
 scene.userData.revision++
 renderer.shadowMap.needsUpdate=true
 quality.selectedIndex=2
 quality.onchange()
 $('retry').hidden=true
 $('progress').hidden=false
 $('status').textContent='正在恢復場景…'
 suspended=false
 last=sample=performance.now()
 frames=0
})
const sky=document.createElement('canvas')
sky.width=2;sky.height=512
const skyCtx=sky.getContext('2d'),skyGradient=skyCtx.createLinearGradient(0,0,0,512)
for(const [k,c] of [[0,'#44759c'],[.32,'#92bddb'],[.49,'#e1e8e5'],[.53,'#b6c5af'],[1,'#788169']])skyGradient.addColorStop(k,c)
skyCtx.fillStyle=skyGradient;skyCtx.fillRect(0,0,2,512)
const horizon=new T.CanvasTexture(sky)
horizon.colorSpace=T.SRGBColorSpace;horizon.mapping=T.EquirectangularReflectionMapping
scene.background=horizon
scene.fog=new T.Fog(0xd4e0dc,17,76)
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=.93
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
const sun=new T.DirectionalLight(0xfff3e6,2.75)
sun.position.set(17,25,18)
Object.assign(sun.shadow.camera,{left:-45,right:45,bottom:-36,top:36,far:100})
sun.shadow.mapSize.setScalar(touch?1024:4096)
sun.shadow.normalBias=.025
sun.castShadow=true
scene.add(sun,new T.HemisphereLight(0xf1f5f9,0xc6b9a6,1.25))
const decorate=furnish(scene,renderer,ppm)
new RGBELoader().load('./assets/hdri/arch_interior_1k.hdr',hdr=>{
 hdr.mapping=T.EquirectangularReflectionMapping
 scene.environment=hdr
 scene.environmentIntensity=.63
})
function surface(color,roughness=.65,metalness=0){
 return new T.MeshStandardMaterial({color,roughness,metalness})
}
const floor=pbr('Marble014',0xe3dfd7,.62,4)
const mirror=polish(scene,floor,ppm)
const creamStone=pbr('Marble014',0xeee8dc,.72,2.8),oak=pbr('smoked_walnut_veneer',0xfff7ef,.76,2.25)
const stone=creamStone,wood=oak
const nero=pbr('Marble016',0xffffff,.78,2.8)
const plaster=pbr('clay_plaster',0xfff8ef,.88,2.7)
const ceilingFinish=pbr('white_stucco',0xfffcf7,.94,2.6),ceilingReveal=surface(0x635a4b,.8)
const brass=surface(0xcab184,.23,.86),ink=surface(0x202522,.38,.56)
const fabric=pbr('rough_linen',0xc7a07e,.94,.44),cream=surface(0xece4d6,.81),sage=surface(0x526862,.84),leaf=surface(0x466844,.92),cork=surface(0x9b7958,.94)
const rugMaterial=pbr('linen',0x998c78,.95,.42),rugBorder=pbr('linen',0x6c6a5b,.96,.42)
const water=surface(0x08777e,.095,.52),glass=surface(0x95c5c9,.1)
const waveTime=waves(water)
Object.assign(glass,{transparent:true,opacity:.18,depthWrite:false})
const frostScreen=glass.clone();frostScreen.opacity=.68;frostScreen.roughness=.73
const glow=new T.MeshBasicMaterial({color:0xffe7c2,toneMapped:false})
const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,32),orb=new T.SphereGeometry(.5,16,10)
const groups=new Map(),pose=new T.Object3D(),blocks=[],walls=[]
const screenX=x=>(x-690)/ppm,screenZ=z=>(z-510)/ppm
function part(mat,x,z,w,d,y,h,shape=cube,angle=0){
 pose.position.set(screenX(x),y+h/2,screenZ(z))
 pose.scale.set(w/ppm,h,d/ppm)
 pose.rotation.y=angle
 pose.updateMatrix()
 if(!groups.has(mat))groups.set(mat,new Map())
 const batches=groups.get(mat)
 if(!batches.has(shape))batches.set(shape,[])
 batches.get(shape).push(pose.matrix.clone())
}
function block(x,z,w,d){blocks.push([x,z,w,d])}
function wall(x,z,w,d,mat=plaster){
 walls.push([x,z,w,d]);block(x,z,w,d)
 part(mat,x,z,w,d,0,H)
 part(ink,x,z,w+.3,d+.3,0,.11)
 part(brass,x,z,w+.2,d+.2,H-.4,.024)
}
function line(z,a,b,mat){wall((a+b)/2,z,b-a,2,mat)}
function side(x,a,b,mat){wall(x,(a+b)/2,2,b-a,mat)}
// Exterior and courtyard
part(sage,700,510,1360,790,-.2,.16)
const paving=pbr('concrete_tiles',0xc6bfb4,.85,3.2)
part(paving,700,510,1260,680,-.05,.04)
for(let x=212;x<1190;x+=24)for(let z=382;z<675;z+=24)
 if(z>390||x<520||x>1000)
 part(floor,x,z,24,24,-.07,.07,cube,Math.PI*((x+z)%5)/2)
// Both pools use one optical sheet. Ray intersections are in metres.
function aquaticCourt(){
 const layout=[[873,312,370,77],[635,300,59,47]]
 const coping=pbr('terrazzo_tiles',0xfff6df,.89,2.1),shore=pbr('travertine',0xb5a794,.85,2.4),metal=surface(0xc6c7c1,.17,.90)
 const weave=pbr('rough_linen',0xffefd9,.95,.54),teak=pbr('smoked_walnut_veneer',0xbb936a,.74,1.8)
 const channel=surface(0x423c32,.54)

 // A pair of rectangles, sharing one reflection target and a common waterline.
 const vertices=[],indices=[]
 for(const [x,z,w,d] of layout){
  block(x,z,w,d)
  const n=vertices.length/3
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   vertices.push(screenX(x+a*w/2),-screenZ(z+b*d/2),0)
  }
  indices.push(n,n+2,n+1,n,n+3,n+2)
  // Mitred coping, gutters, and transverse seams.
  for(const s of [-1,1]){
   const a=z+s*(d/2+2.8),b=x+s*(w/2+2.8)
   part(coping,x,a,w+11.2,5.6,-.01,.091)
   part(coping,b,z,5.6,d,-.01,.091)
   part(channel,x,a+s*2.35,w+11,.28,.081,.004)
   part(channel,b+s*2.35,z,.28,d,.081,.004)
   for(let t=0;t<w;t+=14.5)part(shore,x-w/2+t,a,.07,5.6,.081,.003)
   for(let t=0;t<d;t+=14.5)part(shore,b,z-d/2+t,5.6,.07,.081,.003)
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geometry.setIndex(indices)
 const low=matchMedia('(pointer:coarse)').matches
 const spec=Reflector.ReflectorShader
 const shader={...spec,name:'CourtyardWater',
  uniforms:{...spec.uniforms,clockTime:{value:0},reflection:{value:0},pixels:{value:ppm}},
  vertexShader:`
   uniform mat4 textureMatrix;
   varying vec4 viewUV;
   varying vec3 surfaceWorld;
   void main(){
    // Keep the reflected camera anchored at the eye while the two basins stay fixed.
    surfaceWorld=vec3(position.x,modelMatrix[3].y,-position.y);
    vec3 local=position-vec3(modelMatrix[3].x,-modelMatrix[3].z,0.);
    viewUV=textureMatrix*vec4(local,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(surfaceWorld,1.);
   }`,
  fragmentShader:`
   uniform sampler2D tDiffuse;
   uniform float clockTime,reflection,pixels;
   varying vec4 viewUV;
   varying vec3 surfaceWorld;
   float rnd(vec2 a){
    vec3 p=fract(vec3(a.xyx)*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+1.),f.x),f.y);
   }
   float lightWeb(vec2 p,float t){
    vec2 q=p*3.;
    float a=sin(q.x+.85*sin(q.y+t))+cos(q.y*1.37+t*.82+cos(q.x-t));
    float b=cos(q.x*1.3-q.y*.82+t)+sin(q.y*2.+a-t*.6);
    return pow(max(0.,1.-abs(a*.64+b*.42)),6.);
   }
   void main(){
    vec2 u=surfaceWorld.xz* pixels+vec2(690.,510.);
    bool spa=u.x<680.;
    vec2 p=(u-(spa?vec2(635.,300.):vec2(873.,312.)))/pixels;
    vec2 halfSize=(spa?vec2(29.5,23.5):vec2(185.,38.5))/pixels;
    float depth=spa?.85:1.32;
    float t=clockTime;
    vec3 eye=normalize(cameraPosition-surfaceWorld);
    vec2 a=p*vec2(2.35,4.1);
    vec2 slope=vec2(noise(a+vec2(t*.48,0.)),noise(a.yx-vec2(.2,.6)*t))-.5;
    slope+=.46*(vec2(noise(a.yx*2.2+t*.56),noise(a*2.8-t*.6))-.5);
    slope+=.12*vec2(sin(p.x*8.+t+p.y),cos(p.y*10.-1.3*t+p.x));
    vec3 n=normalize(vec3(slope.x*(spa?.145:.084),1.,slope.y*(spa?.19:.125)));
    vec3 ray=refract(-eye,n,.7502);
    vec2 walls=(halfSize-sign(ray.xz)*p)/max(abs(ray.xz),vec2(.00001));
    float floorT=depth/max(-ray.y,.001);
    // The spa has a shallow perimeter seat and a deeper footwell.
    if(spa){
     float seatT=.39/max(-ray.y,.001);
     vec2 atSeat=abs(p+ray.xz*seatT);
     vec2 inner=halfSize-vec2(.51);
     if(any(greaterThan(atSeat,inner)))floorT=seatT;
     else{
      vec2 riser=(inner-sign(ray.xz)*p)/max(abs(ray.xz),vec2(.00001));
      walls=min(walls,riser);
     }
    }
    float path=min(min(walls.x,walls.y),floorT);
    vec3 hit=vec3(p.x,0.,p.y)+ray*path;
    bool bottom=path>=floorT-.0001;
    vec2 tileUV=bottom?hit.xz:vec2(walls.x<walls.y?hit.z:hit.x,hit.y);
    vec2 tile=tileUV*(spa?19.:13.);
    vec2 f=abs(fract(tile)-.5);
    vec2 edge=smoothstep(.415-fwidth(tile)*.35,.50+fwidth(tile)*.35,f);
    float grout=max(edge.x,edge.y);
    float variation=rnd(floor(tile));
    vec3 porcelain=mix(vec3(.075,.31,.32),vec3(.35,.71,.71),variation);
    if(spa)porcelain=mix(vec3(.06,.34,.37),vec3(.48,.85,.74),variation);
    porcelain=mix(porcelain,vec3(.65,.79,.77),grout*.45);
    if(!spa&&bottom){
     float track=abs(abs(hit.z)-halfSize.y*.5);
     float endZone=abs(halfSize.x-abs(hit.x)-1.20);
     if((track<.085&&abs(hit.x)<halfSize.x-1.18)||(endZone<.075&&track<.46))porcelain*=vec3(.14,.29,.42);
    }
    float web=lightWeb(tileUV,t*.65)+.6*lightWeb(tileUV.yx*1.42+.5,t*.87);
    float shade=bottom?smoothstep(.0,.78,min(halfSize.x-abs(hit.x),halfSize.y-abs(hit.z))):.26;
    vec3 bed=porcelain*(.31+.52*shade+web*.77);
    vec3 absorb=exp(-path*vec3(.99,.36,.24));
    vec3 waterColor=bed*absorb+(1.-absorb)*(spa?vec3(.015,.30,.28):vec3(.01,.19,.235));
    vec2 uv=viewUV.xy/viewUV.w;
    vec2 warped=uv+vec2(n.x,n.z)*vec2(.28,.48);
    vec3 reflectionColor=texture2D(tDiffuse,clamp(warped,.002,.998)).rgb;
    float valid=smoothstep(0.,.05,min(min(warped.x,1.-warped.x),min(warped.y,1.-warped.y)));
    reflectionColor=mix(vec3(.44,.62,.7),reflectionColor,reflection*valid);
    float fresnel=.035+.93*pow(1.-clamp(dot(eye,n),0.,1.),4.45);
    vec3 rgb=mix(waterColor,reflectionColor,clamp(fresnel,0.,.93));
    float sun=max(0.,dot(reflect(-eye,n),normalize(vec3(.58,.47,.52))));
    rgb+=vec3(1.,.88,.63)*(pow(sun,290.)*3.4+pow(sun,42.)*.095);
    if(spa){
     vec2 q=abs(p)-vec2(1.17,.78);
     float dist=length(q);
     float plume=exp(-7.*dot(q,q));
     float rings=sin(56.*dist-6.*t+3.*noise(p*8.+t*.5));
     rgb+=vec3(.22,.37,.34)*plume*pow(max(0.,rings),4.);
     float foam=smoothstep(.53,.86,noise(p*29.+slope*6.+vec2(t,-t)));
     rgb+=vec3(.77,.91,.86)*plume*(foam*1.7+.19);
    }
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}
 const sheet=new Reflector(geometry,{shader,textureWidth:low?768:1280,textureHeight:low?480:780,multisample:0})
 sheet.rotation.x=-Math.PI/2
 sheet.position.y=.026
 sheet.frustumCulled=false
 const pass=sheet.onBeforeRender
 sheet.onBeforeRender=function(r,s,c){
  if(c!==camera||!this.material.uniforms.reflection.value)return
  pass.call(this,r,s,c)
 }
 cacheReflection(sheet);scene.add(sheet)
 // Chrome handrails bending continuously from coping to the immersion edge.
 function rail(points,r=.022){
  const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(screenX(x),y,screenZ(z))))
  const pipe=new T.Mesh(new T.TubeGeometry(curve,32,r,12,false),metal)
  pipe.castShadow=true;scene.add(pipe)
 }
 for(const [x,z,s] of [[713,273.5,1],[1033,350.5,-1],[634,276.5,1]]){
  for(const dx of [-4.6,4.6]){
   const k=x+dx
   rail([[k,.08,z-s*4.3],[k,.54,z-s*4.3],[k,.72,z-s*2.5],[k,.72,z+s*1.3],[k,.53,z+s*3.1],[k,.021,z+s*3.1]])
   part(metal,k,z-s*4.3,1.65,1.65,.08,.028,round)
  }
  part(metal,x,z+s*3,10,1.5,.029,.038)
  block(x,z-s*2,11,6)
 }
 // Cabana at the end of the lane, with daybeds and a timber screen.
 for(let x=1068;x<1180;x+=4)part(wood,x,312,3.92,93,0,.038)
 for(const x of [1073,1173])for(const z of [273,352]){
  part(wood,x,z,2.6,2.6,0,3.18);block(x,z,2.6,2.6)
 }
 for(const z of [273,352])part(teak,1123,z,105,3,3,.17)
 for(let x=1070;x<1179;x+=4.6)part(wood,x,312,2,88,3.17,.117)
 for(let z=274;z<354;z+=3.1)part(wood,1174,z,1.4,1.65,0,3.11)
 for(const z of [288,312,336]){
  part(wood,1138,z,33,13,.18,.15)
  part(weave,1131,z,19,12.6,.33,.095)
  for(const dx of [-13,13])for(const dz of [-5,5])part(teak,1138+dx,z+dz,1,1,.04,.15)
  const back=new T.Mesh(new T.BoxGeometry(.97,.11,.85),weave)
  back.position.set(screenX(1147),.59,screenZ(z));back.rotation.z=.48
  back.receiveShadow=back.castShadow=true;scene.add(back)
  part(sage,1150,z,3.3,11,.68,.235,orb)
  block(1138,z,33,13)
  part(wood,1140,z+9,5.6,5.6,.038,.42,round)
  part(stone,1140,z+9,6.7,6.7,.458,.05,round)
  block(1140,z+9,6.7,6.7)
 }
 for(const x of [554,669,784,899,1014,1129]){
  part(shore,x,230,114,24,.01,.53)
  part(plaster,x,230,114,24,.54,.075)
  part(soil,x,230,110,20,.615,.012)
  part(glow,x,242.2,108,.22,.41,.022)
  block(x,230,114,24)
 }
 for(let x=495;x<1190;x+=34){
  part(wood,x,183,33.92,3,0,2.58)
  part(brass,x,184.6,.64,.22,0,2.58)
 }
 block(840,183,714,3)
 return sheet
}

grove(scene,ppm)
// Use two textured canopy species with alternating heights and natural spacing.
for(const z of [205,800])for(let i=0;i<20;i++){
 const x=103+i*64+Math.sin(i*2.14)*9
 if(z>700&&Math.abs(x-690)<115)continue
 const tall=i%6===2
 decorate(tall?'vault/tree_multistem':'vault/tree_broadleaf',x,z+Math.sin(i*3.14)*7,tall?5.5:5.05+Math.sin(i*1.6)*.7,i*2.399)
}
// Stone-edged planting beds leave the entrance axis and both pool paths clear.
const soil=surface(0x302b22,.97)
const poolSheet=aquaticCourt()
// Folded leaf blades in the pool planters. Each blade curves from a buried root.
function poolGarden(){
 let seed=813
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const coords=[],colors=[],index=[]
 const green=new T.Color(),tint=new T.Color()
 const greens=[0x385737,0x68863a,0x9eab52,0x416452,0x537457,0x889b54]
 for(let k=0;k<209;k++){
  const x=screenX(500+k*3.26),z=screenZ(224+random()*12),size=.27+random()*.58
  green.setHex(greens[Math.floor(random()*greens.length)])
  for(let j=0;j<16;j++){
   const a=j*2.4+random(),c=Math.cos(a),s=Math.sin(a)
   const reach=size*(.32+random()*.55),height=size*(.5+random()*.86)
   const start=coords.length/3
   for(let i=0;i<=4;i++){
    const f=i*.25,r=reach*f*f,w=.012+size*.132*Math.sin(f*Math.PI)
    for(let u=-1;u<2;u++){
     coords.push(x+c*r+s*u*w,.594+height*(1.64*f-.92*f*f)+(u===0?.26*w:0),z+s*r-c*u*w)
     tint.copy(green).multiplyScalar((.44+f*.56)*(u===0?1.33:1))
     colors.push(tint.r,tint.g,tint.b)
    }
    if(i>0)for(let u=0;u<2;u++){
     const p=start+3*(i-1)+u
     index.push(p,p+3,p+1,p+1,p+3,p+4)
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(index);geo.computeVertexNormals()
 const hedge=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 hedge.castShadow=hedge.receiveShadow=true;scene.add(hedge)
 // Pool-side changing room screens and a recessed illuminated eave.
 for(const x of [555,836]){
  part(ink,x,388.6,57,1,.05,4.48)
  for(let i=-26;i<=26;i+=2)part(wood,x+i,387.8,.96,1.4,.12,4.2)
  part(brass,x,387.2,57,.7,4.31,.05)
  part(glow,x,387.2,57,.7,.16,.02)
  part(ink,x,379,59,19,3.47,.11)
  part(glow,x,374,56,1,3.43,.05)
 }
 for(const x of [498,886,974,1062,1150]){
  part(ink,x,377,1.2,2.6,0,4.52)
  part(brass,x,375.5,.35,.3,0,4.52)
 }
 for(const x of [575,949]){
  part(ink,x,372,4.2,4.2,0,.52)
  part(glow,x,372,4,4,.52,.11)
  part(wood,x,372,4.5,4.5,.63,.045)
  block(x,372,4.5,4.5)
 }
}
poolGarden()

function planter(x,z,w,d){
 block(x,z,w,d)
 part(plaster,x,z,w,d,0,.39)
 part(stone,x,z,w+.6,d+.6,.39,.06)
 part(soil,x,z,w-3,d-3,.45,.015)
}
for(const x of [152,1246])for(const z of [390,514,638])planter(x,z,28,112)
for(const x of [230,478,905,1150])planter(x,758,218,32)
for(const x of [180,400,895,1110])for(const z of [695,700,705]){
 part(wood,x,z,32,4.8,.4,.055)
 for(const dx of [-12,12])part(ink,x+dx,z,1,4.7,0,.4)
 if(z===700)block(x,z,32,15)
}
for(const x of [173,1220])for(const z of [340,456,570,690]){
 part(ink,x,z,3.5,3.5,0,.57,round)
 part(glow,x,z,3.4,3.4,.57,.11,round)
 part(brass,x,z,3.7,3.7,.68,.04,round)
 block(x,z,3.7,3.7)
}

// The sculpture court uses stone paving instead of an artificial green platform.
part(plaster,690,450,145,107,0,.1)
for(let x=630;x<760;x+=18)part(ink,x,450,.07,105,.101,.002)
for(let z=406;z<504;z+=18)part(ink,690,z,143,.07,.101,.002)
for(const x of [618,762])part(brass,x,450,.25,106,.101,.004)
for(const z of [397,503])part(brass,690,z,144,.25,.101,.004)
part(stone,690,450,85,85,.1,.4,round)
part(water,690,450,79,79,.5,.02,round)
block(690,450,85,85)
const art=new T.Mesh(new T.TorusKnotGeometry(.91,.165,240,24,2,3),brass)
art.position.set(0,2,screenZ(450));art.scale.y=1.22;art.castShadow=true;scene.add(art)
part(ink,690,450,21,21,.52,.32,round)
// Roof, lobby entrance, glass garden elevations
for(const [x,z,w,d] of [[403,510,410,280],[995,510,390,280],[704,600,192,171]]){
 part(x===704?oak:ceilingFinish,x,z,w,d,H,.22)
 for(let i=x-w/2+9;i<x+w/2;i+=22)
  for(let j=z-d/2+10;j<z+d/2;j+=24)part(glow,i,j,2,2,H-.04,.04,round)
}
// A lighter recessed central ceiling sets off the brass chandelier and timber border.
part(ceilingReveal,704,600,152,134,H-.15,.15)
part(ceilingFinish,704,600,146,128,H-.17,.17)
for(const x of [628,780])part(glow,x,600,.6,132,H-.154,.026)
for(const z of [533,667])part(glow,704,z,151,.6,H-.154,.026)
for(const x of [651,677,730,756])for(const z of [551,649]){
 part(ceilingReveal,x,z,3.1,3.1,H-.195,.025,round)
 part(glow,x,z,2.1,2.1,H-.199,.014,round)
}
function windowRow(z,a,b){
 line(z,a,b,glass)
 for(let x=a;x<=b;x+=22)part(ink,x,z,1,2.5,0,H)
}
windowRow(650,205,520);windowRow(650,822,1185)
windowRow(680,610,668);windowRow(680,712,822)
// Keep the view through the centre glazing clear of the sculpture.
line(520,608,793,glass)
for(const x of [608,633,658,683,717,742,767,793])part(ink,x,520,.86,2.5,0,H)
windowRow(378,205,567);windowRow(378,835,1185)
side(205,378,650);side(1185,378,650,glass)
for(const x of [205,365,520,610,763,855,1017,1184])
 for(const z of [380,514,650])if(!([610,763].includes(x)&&z===380)){
  wall(x,z,17,17,wood)
  for(let i=-7;i<=7;i+=3)part(brass,x+i,z+8.6,.42,.5,0,H)
 }
// Plaza cores
for(const x of [416,963]){
 wall(x,427,106,94,wood)
 for(const dx of [-29,0,29]){
  part(ink,x+dx,475,25,2,0,2.85)
  for(const s of [-1,1])part(brass,x+dx+s*5.7,476,11.2,1,0,2.6)
  part(glow,x+dx,476,5,1,2.68,.07)
 }
}
side(320,378,491);side(320,518,566)
line(566,205,320);line(558,350,480,wood)
side(260,566,572);side(260,592,614);side(260,635,650);line(608,205,260)
side(523,558,684);side(617,558,621);side(617,642,680)
line(558,523,551);line(558,574,617);line(620,523,617)
line(680,523,610)
for(const x of [824,907,1012])side(x,563,650,wood)
for(const [a,b] of [[756,831],[852,944],[968,1059],[1082,1185]])line(563,a,b)
side(1025,378,448);line(464,1048,1185,wood)
wall(1083,503,64,66)
const fitnessFloor=pbr('rubber_tiles',0xffffff,.93,3)
part(fitnessFloor,1150,514,68,96,.002,.014)
// Twin adjustable pulleys, selector stacks and high crossbar.
const chrome=surface(0xc0c5c3,.21,.88),grip=surface(0x161719,.72)
block(1152,478,40,19)
part(ink,1152,473,38,1.6,2.24,.13)
part(chrome,1152,476,34,.54,2.22,.04)
for(const sign of [-1,1]){
 const u=1152+sign*16
 part(ink,u,478,2,19,.016,.086)
 part(ink,u,473,6,9,2.2,.15)
 part(ink,u,470,5,.9,.1,2.1)
 for(const dx of [-2,2]){
  part(chrome,u+dx,473,.48,.48,.1,2.1,round)
  part(ink,u+dx,476,.9,1,.1,2.12)
  part(brass,u+dx,476.55,.19,.13,.12,2.04)
 }
 for(let n=0;n<19;n++){
  part(grip,u,473,5.4,3,.11+n*.047,.041)
  part(chrome,u,474.55,.22,.23,.12+n*.047,.014)
 }
 part(brass,u,475,.44,1.1,.49,.024)
 part(chrome,u,478,.8,.8,.1,2.14,round)
 for(let n=0;n<21;n++)part(grip,u,478.39,.21,.08,.21+n*.093,.013)
 part(ink,u,479,2,3,1.38,.19)
 part(brass,u,480.5,.46,.6,1.46,.032)
 part(grip,u,481,.12,.12,1.15,.32,round)
 for(const dx of [-1.3,1.3])part(ink,u+dx,481,.22,.22,.94,.22)
 part(chrome,u,481,2.9,.22,1.14,.018)
 part(grip,u,481,2.9,.58,.92,.04)
 part(ink,u,475,1,6,2.2,.08)
 part(grip,u-sign*4,476,6,.68,2.217,.048)
 part(glow,u,490,19,1,H-.08,.025)
}
part(oak,1116,503,1,66,.02,2.8)
part(brass,1116.6,503,.3,66,2.76,.045)
part(glow,1116.7,503,.2,66,2.72,.02)
for(const x of [555,836]){
 side(x-28,390,479);side(x+28,390,479)
 line(390,x-28,x+28);line(479,x-28,x-9);line(479,x+9,x+28)
 block(x-21.5,437,9,77)
}

function chair(x,z,dir=1,mat=cream,w=11){
 block(x,z,w,10)
 if(w===32){
  if(x>850)decorate('vault/bloke',x,z,1.78,dir>0?Math.PI:0)
  else decorate('nordic_icons/sofa_audo_eave',x,z,2.22,dir>0?Math.PI:0)
  return
 }
 const [model,width]=x>1000?['lily',.67]:x>270?['kennedy',.61]:z>565?['porto',.54]:['ash',.61]
 decorate('vault/'+model,x,z,width,dir>0?Math.PI:0)
}
function table(x,z,w=18,d=13,shape=cube){
 block(x,z,w,d)
 if(shape===round)decorate('vault/haiv',x,z,1.29)
 else if(w<25)decorate('vault/dining',x,z,1.14)
 else decorate('vault/skane',x,z,2.28)
 for(const s of [-1,1])chair(x,z+s*(d/2+5),s,sage)
}
// Tops are aligned with the imported meshes in metres.
const china=surface(0xfff6e2,.24),satin=surface(0xd4c9b6,.21,.87)
const napkin=pbr('rough_linen',0xfff2d5,.93,.27)
const tableLinen=pbr('rough_linen',0xb5aaa0,.93,.52)
const profile=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),32)
const porcelain=profile([[0,0],[.26,0],[.29,.12],[.45,.62],[.5,.82],[.5,1],[.47,1],[.38,.61],[.28,.31],[0,.28]])
const rim=new T.TorusGeometry(.49,.009,6,36).rotateX(Math.PI/2)
const goblet=profile([[0,0],[.33,0],[.33,.022],[.04,.043],[.036,.4],[.28,.46],[.47,.57],[.5,.7],[.39,1],[.37,1],[.475,.7],[.44,.59],[.26,.49],[0,.44]])
const crystal=surface(0xe0f1f2,.09,.28)
Object.assign(crystal,{transparent:true,opacity:.39,depthWrite:false,side:T.DoubleSide})
const shade=document.createElement('canvas')
shade.width=shade.height=64
const brush=shade.getContext('2d'),gradient=brush.createRadialGradient(32,32,0,32,32,32)
gradient.addColorStop(0,'#21150799');gradient.addColorStop(.55,'#21150755');gradient.addColorStop(1,'#21150700')
brush.fillStyle=gradient;brush.fillRect(0,0,64,64)
const shadow=new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false})
const patch=new T.PlaneGeometry().rotateX(-Math.PI/2)
function contact(x,z,w,d,y){
 part(shadow,x,z,w,d,y+.0007,.0001,patch)
}
function demitasse(x,z,y,a){
 contact(x,z,3.1,3.1,y)
 part(china,x,z,2.15,2.15,y,.015,porcelain)
 part(brass,x,z,2.1,2.1,y+.014,.036,rim)
 decorate('vault/espresso',x,z,.99/ppm,a,y+.005)
}
function lounge(x,z){
 part(rugBorder,x,z,60,60,.007,.012,round)
 part(rugMaterial,x,z,56,56,.019,.007,round)
 for(const s of [-1,1]){
  block(x,z+s*21,32,12)
  decorate('vault/sofa_taipei',x,z+s*21,2.05,s>0?Math.PI:0)
 }
 if(typeof decorate!=='undefined'){
  decorate('nordic_icons/table_fritz_pk61',x,z,1.02,0,.026)
  contact(x-1.6,z+3,6.6,7.5,.267)
  contact(x+1.7,z-2.4,4.1,3.3,.267)
  part(nero,x,z,11,15,.238,.029)
  decorate('vault/journals',x-1.6,z+3,.33,.13,.267)
  decorate('vault/teapot',x+1.7,z-2.4,.245,-.6,.267)
  demitasse(x-2.2,z-3.6,.267,.36)
  demitasse(x+2.1,z+3.9,.267,-1.2)
  for(const s of [-1,1])decorate('vault/chair_amarantha',x+s*20,z,.93,-s*Math.PI/2)
 }
 block(x,z,15,15)
 for(const s of [-1,1])block(x+s*20,z,12,12)
}
lounge(782,604);lounge(878,608)
// Quiet, coordinated triptych brings a finished gallery detail to the lounge wall.
function loungeArtwork(){
 const paintings=[]
 for(let i=0;i<6;i++){
  const c=document.createElement('canvas');c.width=384;c.height=576
  const g=c.getContext('2d')
  const variation=i%3
  const wash=g.createLinearGradient(0,0,384,576)
  wash.addColorStop(0,['#d7cbb4','#c5c3a8','#ded0b8'][variation])
  wash.addColorStop(.55,['#a8aa91','#9da78f','#b5ab90'][variation])
  wash.addColorStop(1,['#686f5e','#707865','#777363'][variation])
  g.fillStyle=wash;g.fillRect(0,0,384,576)
  // Fine linen grain and layered, low contrast ridgelines.
  let seed=712+variation*137
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let n=0;n<1500;n++){
   const x=random()*384,y=random()*576
   g.fillStyle=`rgba(52,47,37,${.025+random()*.06})`;g.fillRect(x,y,1+random()*2,1)
  }
  for(let ridge=0;ridge<4;ridge++){
   const base=260+ridge*64
   g.beginPath();g.moveTo(0,base+35)
   for(let x=0;x<=384;x+=8){
   const y=base+Math.sin(x*.018+variation*1.7+ridge*.7)*21+Math.sin(x*.047+ridge*2.1)*9
    g.lineTo(x,y)
   }
   g.lineTo(384,576);g.lineTo(0,576);g.closePath()
   g.fillStyle=['#777966','#68745f','#5a6557','#454f46'][ridge];g.globalAlpha=.72-ridge*.07;g.fill()
  }
  g.globalAlpha=1
  const sunX=190+(variation-1)*35,sunY=171+(variation%2)*24
  const halo=g.createRadialGradient(sunX,sunY,2,sunX,sunY,82)
  halo.addColorStop(0,'rgba(238,218,167,.34)');halo.addColorStop(1,'rgba(238,218,167,0)')
  g.fillStyle=halo;g.fillRect(sunX-85,sunY-85,170,170)
  g.beginPath();g.arc(sunX,sunY,22,0,Math.PI*2);g.fillStyle='#d7bd82';g.globalAlpha=.78;g.fill();g.globalAlpha=1
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  const art=new T.Mesh(new T.PlaneGeometry(17/ppm-.15,1.42),new T.MeshStandardMaterial({map:tex,roughness:.9}))
  const wall=i<3?823:906
  art.position.set(screenX(wall-2.19),2.04,screenZ(586+variation*20));art.rotation.y=-Math.PI/2
  paintings.push(art)
 }
 return paintings
}
const loungePaintings=loungeArtwork()
scene.add(...loungePaintings)
// Repeat the lounge landscapes on the entrance-facing wall.
for(let j=0;j<3;j++){
 const u=773+j*20
 const print=loungePaintings[j].clone()
 print.rotation.y=0
 print.position.set(screenX(u),2.05,screenZ(565.3))
 scene.add(print)
 part(brass,u,564.55,18,1,1.19,1.72)
 part(cream,u,565.05,17,.36,1.23,1.64)
 part(brass,u,566.1,13,1,3.04,.045)
 part(glow,u,566.1,12,.8,3.023,.018)
}
for(const u of [823,906]){
 for(let j=0;j<3;j++){
  const v=586+j*20
  part(brass,u-1.3,v,1,18,1.18,1.72)
  part(stone,u-1.9,v,.5,17,1.24,1.60)
  part(glow,u-2,v,.7,16,2.95,.026)
 }
}
decorate('vault/mountain',878,604,1.68,0,H)
decorate('vault/jabuticaba',655,594,2.25,Math.PI/2,H)
for(const x of [782]){
 for(let i=0;i<5;i++){
  const z=605+Math.sin(i*2.51)*10,u=x+Math.cos(i*2.51)*10,y=2.57+i*.17
  part(brass,u,z,.28,.28,y,H-y,round)
  part(glow,u,z,4,4,y-.2,.28,orb)
 }
}
for(const x of [1074,1131]){
 table(x,414,18,18,round)
 contact(x,414,3,3,.701)
 decorate('vault/opallamp',x,414,.148,0,.701)
 decorate('vault/waterglass',x-4,417,.29,.37,.701)
 demitasse(x+4.6,411,.701,.8)
 for(const dir of [-1,1]){
  decorate('vault/lily',x+dir*14,414,.67,-dir*Math.PI/2)
  block(x+dir*14,414,10,10)
 }
}
block(1133,457,58,10)
part(ink,1133,457,56,8,0,.13)
part(oak,1133,457,57,9,.13,.77)
for(let i=-27;i<=27;i++)part(oak,1133+i,452.3,.64,.6,.13,.77)
part(glow,1133,452.5,56,.3,.115,.015)
part(brass,1133,457,58,10,.89,.018)
part(creamStone,1133,457,59,11,.908,.045)
part(nero,1133,462.6,59,.45,.95,1.49)
for(const level of [1.52,2.37]){
 part(oak,1133,460,59,5,level,.046)
 part(brass,1133,457.46,59,.13,level,.037)
 part(glow,1133,458,58,.24,level-.016,.016)
}
for(const u of [1104,1123,1142,1162])part(brass,u,459,.34,.34,1.56,.82,round)
const bottleGlass=surface(0x243c30,.17,.29)
for(let i=0;i<9;i++){
 const u=1107+i*1.65,h=.19+.019*(i%3)
 part(bottleGlass,u,460,1.18,1.18,1.57,h,round)
 part(bottleGlass,u,460,1.16,1.16,1.57+h-.035,.074,orb)
 part(bottleGlass,u,460,.44,.44,1.57+h,.12,round)
 part(i%2?cream:cork,u,460,1.2,1.2,1.61,.085,round)
 part(brass,u,460,.49,.49,1.67+h,.03,round)
}
for(let i=0;i<7;i++){
 const u=1126+i*2.12
 part(glass,u,460,1.24,1.24,1.57,.012,round)
 part(glass,u,460,.14,.14,1.58,.09,round)
 part(glass,u,460,1.4,1.4,1.66,.125,orb)
}
decorate('vault/coffee',1148,457,.49,Math.PI,.953)
decorate('vault/deco',1110,457,.28,0,.953)
demitasse(1141,455,.953,.1)
demitasse(1138,455,.953,-.25)
decorate('vault/tablet',1121,457,.34,.18,.953)
for(const z of [416,466,519]){
 table(257,z,34,16)
 for(const dx of [-12,12])for(const s of [-1,1])chair(257+dx,z+s*13,s)
}
for(const z of [583,629])table(231,z)
for(const x of [303,370,438,492]){
 table(x,607,34,14)
 for(const dx of [-12,12])for(const s of [-1,1])chair(x+dx,607+s*12,s)
}
// Imported textured books with real cover artwork, irregular spine widths and page edges.
for(let bay=0;bay<8;bay++){
 const x=333.5+bay*15
 part(wood,x,561,15,1.5,0,2.38)
 part(wood,x-7.25,564,.55,6,0,2.38)
 for(let j=0;j<=5;j++){
  const y=j*.46
  part(wood,x,564,15,6,y,.046)
  if(j===5)break
  part(glow,x,566.6,13.8,.25,y+.445,.012)
  const alternate=(bay+j)%2===0
  const width=(bay+2*j)%5===0?.64:.86
  decorate(alternate?'vault/books_modern_a':'vault/books_modern_b',x-1.1+Math.sin(bay*2+j)*.8,564.8,width,0,y+.046)
 }
}
part(wood,453.6,564,.55,6,0,2.38)
block(386,564,136,6)
// Parcel shelving and delivery cubbies have separate openings and labels.
const cartons=pbr('white_stucco',0xd3a370,.95,.38)
for(const [x,z,w,n] of [[593,566,35,3],[569,655,63,5]]){
 for(let j=0;j<=4;j++)part(wood,x,z,w,8,j*.52,.04)
 for(let k=0;k<=n;k++){
  const u=x-w/2+k*w/n
  part(ink,u,z,.4,8,0,2.12)
  if(k===n)continue
  for(let j=0;j<4;j++){
   if((k*3+j)%5===0)continue
   const a=u+w/(2*n),b=.52*j+.04,h=.2+((j+k)%3)*.085
   part(cartons,a,z,8,6,b,h)
   part(cream,a,z,1.2,6.06,b+h,.005)
   for(const sign of [-1,1]){
    part(cream,a-1.4,z+3.02*sign,2.3,.055,b+.04,.11)
    part(cream,a,z+3.02*sign,1.2,.05,b+h-.06,.06)
    for(let i=0;i<11;i++)part(ink,a-2.3+i*.17,z+3.06*sign,.045+.035*((i+j)%3),.02,b+.06,.045)
   }
  }
 }
 block(x,z,w,8)
}
// Library task lights, books, reading pads and dining place settings.
for(const x of [303,370,438,492]){
 for(const dx of [-11,11]){
  contact(x+dx,607,4.1,4.1,.735)
  decorate('vault/opallamp',x+dx,607,.205,dx>0?Math.PI:0,.735)
 }
 for(const side of [-1,1]){
  const v=607+side*4.2,angle=side>0?0:Math.PI
  part(tableLinen,x,v,9.6,5.75,.735,.004)
  contact(x-.45,v,6.9,5.5,.739)
  if((x%2===0)===(side>0))decorate('vault/notebook',x-.5,v,.239,angle+.08,.739)
  else decorate('vault/book_open',x-.45,v,.346,angle-.045,.739)
  decorate('vault/pencil',x+3,v,.153,1.44,.739)
 }
}
const matShape=new T.Shape(),corner=.09
matShape.moveTo(-.5+corner,-.5);matShape.lineTo(.5-corner,-.5);matShape.quadraticCurveTo(.5,-.5,.5,-.5+corner)
matShape.lineTo(.5,.5-corner);matShape.quadraticCurveTo(.5,.5,.5-corner,.5)
matShape.lineTo(-.5+corner,.5);matShape.quadraticCurveTo(-.5,.5,-.5,.5-corner)
matShape.lineTo(-.5,-.5+corner);matShape.quadraticCurveTo(-.5,-.5,-.5+corner,-.5)
const yogaMatGeo=new T.ExtrudeGeometry(matShape,{depth:1,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:.025,bevelThickness:.025,curveSegments:5})
yogaMatGeo.rotateX(-Math.PI/2);yogaMatGeo.center()
const ikebanaShape=new T.Shape()
ikebanaShape.moveTo(0,0);ikebanaShape.bezierCurveTo(-.13,.2,-.16,.65,0,1);ikebanaShape.bezierCurveTo(.17,.64,.12,.2,0,0)
const ikebanaGeo=new T.ShapeGeometry(ikebanaShape,8)
const ikebanaMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.72,side:T.DoubleSide})
const ikebana=[],ikebanaObject=new T.Object3D()
for(const z of [416,466,519]){
 for(const dx of [-11,0,11])for(const side of [-1,1]){
  const v=z+side*4.25
  const u=257+dx
  part(tableLinen,u,v,8.7,5.7,.735,.005)
  contact(u,v,5.7,5.7,.74)
  part(china,u,v,4.05,4.05,.74,.028,porcelain)
  part(brass,u,v,3.99,3.99,.768,.06,rim)
  part(china,u,v,3.08,3.08,.751,.035,porcelain)
  part(napkin,u,v,1.32,2.3,.769,.018,cube,.15)
  part(brass,u,v,.27,2.38,.787,.003,cube,.15)
  for(const k of [-1,1]){
   const px=u+k*side*2.78
   part(satin,px,v+side*.53,.24,1.8,.741,.018)
   if(k===1)part(satin,px,v-side*.92,.29,1.38,.745,.009)
   else{
    part(satin,px,v-side*.61,.39,.52,.743,.013)
    for(let t=-1.5;t<2;t++)part(satin,px+t*.108,v-side*1.19,.055,.72,.745,.009)
   }
  }
  part(crystal,u+side*3.68,v-side*2,1.33,1.33,.74,.205,goblet)
 }
 part(china,257,z,2.5,2.5,.735,.225,orb)
 part(brass,257,z,1.24,1.24,.925,.09,round)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3+z*.017,h=.22+.035*((i*7+z)%4)
  ikebanaObject.position.set(screenX(257+Math.cos(a)*1.5),1.015,screenZ(z+Math.sin(a)*1.5))
  ikebanaObject.rotation.set(.08*Math.sin(a*2),a,.28*Math.cos(a*1.7))
  ikebanaObject.scale.set(.25,h,.25)
  ikebanaObject.updateMatrix();ikebana.push([ikebanaObject.matrix.clone(),new T.Color([0x344f3a,0x516d49,0x718053][i%3])])
 }
}
const ikebanaMesh=new T.InstancedMesh(ikebanaGeo,ikebanaMat,ikebana.length)
ikebana.forEach(([m,c],i)=>{ikebanaMesh.setMatrixAt(i,m);ikebanaMesh.setColorAt(i,c)})
scene.add(ikebanaMesh)
// Gathered aerial silks. Arc-length UVs keep the weave continuous through the sling.
function silkGeometry(drop,phase){
 const rows=100,cols=40,vertices=[],uv=[],indices=[]
 let distance=0,previous
 for(let i=0;i<=rows;i++){
  const t=Math.PI*(i/rows-.5)
  const spread=Math.cos(t)**6
  const x=.52*Math.sin(t),y=drop*(1-Math.cos(t))
  if(previous)distance+=Math.hypot(x-previous.x,y-previous.y)
  previous={x,y}
  for(let j=0;j<=cols;j++){
   const v=j/cols-.5
   const pleat=Math.sin(44*v+phase+.55*Math.sin(t*3))+.32*Math.sin(79*v-t)
   const fold=(.015+.022*spread)*pleat
   const edge=spread*(.48*v*v+.12*v)
   vertices.push(x-Math.sin(t)*fold,y+edge+Math.cos(t)*fold,
    v*(.085+.57*spread)+.04*Math.sin(t*4)*Math.cos(t))
   uv.push(v+.5,distance*1.55)
   if(i&&j){
    const k=i*(cols+1)+j
    indices.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}
const silkMap=new T.TextureLoader().load('./assets/textures/pbr_studio/linen_normal.webp')
silkMap.wrapS=silkMap.wrapT=T.RepeatWrapping
const silk=new T.MeshPhysicalMaterial({color:0x427775,roughness:.53,side:T.DoubleSide,
 sheen:.85,sheenColor:0xabcfc3,sheenRoughness:.52,normalMap:silkMap,normalScale:new T.Vector2(.09,.09)})
const matFinish=pbr('rough_linen',0x62756b,.94,.28)
const attachment=new T.TorusGeometry(.047,.009,8,24)
for(const z of [596,631]){
 part(ink,959,z,88,2.2,H-.115,.115)
 part(brass,959,z,88,1.2,H-.122,.009)
 for(const x of [939,979]){
  const seat=.86+.035*Math.sin(x+z)
  const cloth=new T.Mesh(silkGeometry(3.78-seat,x+z),silk)
  cloth.position.set(screenX(x),seat,screenZ(z))
  cloth.castShadow=cloth.receiveShadow=true
  scene.add(cloth)
  block(x,z,16,8)
  for(const sign of [-1,1]){
   const u=x+sign*.52*ppm
   part(ink,u,z,2.2,2.3,4.41,.07)
   part(ink,u,z,.67,.23,3.87,.55)
   part(brass,u,z,.96,.9,3.748,.055,round)
   const clip=new T.Mesh(attachment,brass)
   clip.position.set(screenX(u),3.83,screenZ(z))
   clip.scale.y=1.36
   scene.add(clip)
  }
  part(matFinish,x,z,11,27,.01,.012,yogaMatGeo)
  for(const sign of [-1,1])part(cream,x,z+sign*11,6,.12,.023,.001)
 }
}
// Keep props at the side wall, clear of the entrance and the suspension bays.
part(wood,1006,604,7,49,.04,.38)
part(stone,1006,604,7.2,49,.42,.035)
block(1006,604,7,49)
for(const z of [586,591,596,601]){
 part(sage,1006,z,3,3,.455,.69,round)
 part(ink,1006,z,1.5,1.5,1.145,.002,round)
 part(fabric,1006,z,3.08,3.08,.71,.065,round)
}
for(const z of [612,617,622]){
 for(let i=0;i<2;i++)part(cork,1006,z,2.2,3.4,.455+i*.093,.092)
}
const wallMirror=gym(scene,ppm,block,pbr,fitnessFloor)
for(let i=0;i<41;i++)part(wood,1085+i*2.3,564.5,1.8,.9,0,H)
part(glow,1131,565.1,94,.18,2.95,.027)
part(ink,1131,565,94,.15,.02,.13)
// Concierge desk, fluted backdrop and suspended brass rings
block(655,594,14,58)
part(wood,655,594,14,58,0,1.06)
part(nero,655.5,623,15.4,1.1,.16,.94)
part(nero,655,594,16,60,1.06,.08)
decorate('vault/deco',655,616,.315,0,1.14)
contact(655,616,6.2,6.2,1.14)
contact(656,605,8,7,1.14)
decorate('vault/tablet',656,605,.353,-Math.PI/2,1.14)
decorate('vault/notebook',655,582,.24,-1.48,1.14)
decorate('vault/pencil',655,579,.157,.1,1.14)
part(glow,662,594,.4,58,.12,.045)
part(satin,653,595,2.8,4.6,1.14,.016)
part(satin,653,595,.35,1.35,1.156,.21)
part(ink,653,595,.48,8.6,1.266,.342)
part(satin,653.27,595,.08,8.49,1.269,.335)
part(brass,653.34,595,.06,.63,1.409,.042)
part(ink,650,595,1.85,6.4,1.14,.014)
for(let row=0;row<4;row++)for(let col=0;col<15;col++)
 part(ceilingReveal,649.37+row*.41,592.13+col*.41,.35,.35,1.154,.006)
for(let i=0;i<28;i++)part(wood,619,559+i*2.2,2,1.4,0,H)
// Reveal lighting and recessed ceiling rails
for(const [x,z,w,d] of [[630,597,1,148],[805,597,1,148],[717,531,176,1],[717,668,176,1]]){
 part(wood,x,z,w+2,d+2,H-.09,.09)
 part(glow,x,z,w,d,H-.1,.02)
}
for(let i=0;i<8;i++){
 part(wood,656,571+i*6,14,5.8,.2,.78)
 part(brass,662.1,571+i*6,.4,.28,.2,.78)
}
part(nero,662.7,594,1,54,.19,.9)
part(brass,663.3,594,.35,34,.97,.03)
decorate('commercial_studio/plant_caladium_pot',655,574,.49,0,1.14)
// Placeable signage uses the same world axes as the floor plan.
function displayPanel(x,z,y,width,height,yaw,heading,subheading,style='night'){
 const c=document.createElement('canvas');c.width=768;c.height=384
 const g=c.getContext('2d')
 const grad=g.createLinearGradient(0,0,768,384)
 grad.addColorStop(0,style==='night'?'#102622':'#31474b');grad.addColorStop(1,'#15211e')
 g.fillStyle=grad;g.fillRect(0,0,768,384)
 g.fillStyle='#ddc697';g.textAlign='center';g.font='32px Georgia'
 g.fillText(subheading,384,264)
 g.font='500 76px system-ui';g.fillStyle='#faf1db';g.fillText(heading,384,180)
 g.fillStyle='#bca577';g.fillRect(330,211,108,2)
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace
 const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}))
 panel.position.set(screenX(x),y,screenZ(z));panel.rotation.y=yaw;scene.add(panel)
}
for(const x of [416,963]){
 const letter=x>700?'A':'B'
 for(const [i,dx] of [-29,0,29].entries()){
  displayPanel(x+dx,477.1,2.735,.43,.2,0,'1 F',letter+' 0'+(i+1))
  for(const side of [-1,1])part(brass,x+dx+side*12.6,476.4,.48,.5,0,2.85)
  for(const side of [-1,1])part(ink,x+dx+side*11.4,476.63,.31,.26,.04,2.54)
  part(ink,x+dx,476.65,.14,.3,.03,2.56)
  part(nero,x+dx,478.3,24.4,3.4,.008,.022)
 }
 for(const dx of [-14.5,14.5]){
  part(ink,x+dx,476,2.24,.68,.99,.53)
  for(const y of [1.13,1.31]){
   part(brass,x+dx,476.5,1.2,.44,y,.083)
   part(glow,x+dx,476.74,.46,.1,y+.028,.025)
  }
 }
 for(let i=0;i<4;i++)part(glow,x,481+i*10,88,.7,H-.065,.022)
 displayPanel(x-47,474.3,1.71,.67,.36,0,letter,'P L A Z A')
 displayPanel(x+47,474.3,1.71,.67,.36,0,'01','F L O O R')
}
// Spa changing rooms. Fixtures are imported from the private asset library.
const changingTileWarm=pbr('Marble014',0xd4cabe,.93,2.6)
const changingTileCool=pbr('Marble014',0xb6b9b5,.93,2.6)
const changingGrout=surface(0x817e73,.98)
const lockerPlates=Array.from({length:12},(_,index)=>{
 const c=document.createElement('canvas');c.width=128;c.height=64
 const g=c.getContext('2d');g.fillStyle='#bda579';g.fillRect(0,0,128,64)
 g.strokeStyle='#776448';g.strokeRect(3,3,122,58)
 g.font='34px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#302a20'
 g.fillText(String(index+1).padStart(2,'0'),64,33)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,metalness:.15,roughness:.48})
})
const lockerPlateGeometry=new T.PlaneGeometry(.105,.054)
for(const x of [555,836]){
 const finish=x===555?changingTileWarm:changingTileCool
 part(changingGrout,x,434.5,54,87,.004,.018)
 for(let i=0;i<6;i++)for(let j=0;j<10;j++){
  part(finish,x-22.5+i*9,395.35+j*8.7,8.91,8.61,.021,.014)
 }
 // Integrated locker bank, a continuous header and concealed illumination.
 part(wood,x-26.2,437,1.2,77,.035,2.6)
 part(wood,x-21.4,417.7,9.8,38.4,2.12,.23)
 part(ink,x-16.35,417.7,.65,38.4,2.33,.045)
 part(glow,x-16.1,417.7,.4,37,2.31,.021)
 for(const v of [437,456,475]){
  part(finish,x-17,v,19,.85,.035,2.37)
  part(brass,x-7.45,v,.24,.94,.035,2.37)
  block(x-17,v,19,.85)
 }
 for(const [model,v] of [['wc',446.5],['shower',465.5]]){
  if(model==='wc')decorate('vault/wc',x-20,v,.74,Math.PI/2,.035)
  else {
   part(finish,x-25.35,v,.65,18,.035,2.37)
   decorate('vault/shower',x-23.95,v,.26,Math.PI/2,.79)
   part(chrome,x-24.6,v,.38,.38,1.1,1.01,round)
   part(chrome,x-20.8,v,7.9,.42,2.08,.03)
   part(chrome,x-17,v,4.9,4.9,2.035,.045,round)
   part(ink,x-17,v,4.6,4.6,2.03,.006,round)
  }
  part(frostScreen,x-7.5,v-4.6,.35,8.4,.09,2.16)
  part(brass,x-7.4,v-.4,.45,.25,.09,2.16)
  part(brass,x-7,v-1.2,.35,.35,.83,.38)
  block(x-7.5,v-4.6,.35,8.4)
 }
 part(ink,x-11,465.5,.8,13,.036,.008)
 for(let j=-6;j<=6;j++)part(brass,x-11,465.5+j,.82,.14,.044,.002)
 for(let bay=0;bay<3;bay++){
  const v=405+bay*12.6
  decorate('vault/changing_lockers',x-22.3,v,.84,Math.PI/2,.035)
  part(ink,x-18.82,v,.13,.12,.055,2.02)
  for(const [j,s] of [-1,1].entries()){
   const doorZ=v+s*3.14
   const plate=new T.Mesh(lockerPlateGeometry,lockerPlates[bay*2+j]);plate.rotation.y=Math.PI/2
   plate.position.set(screenX(x-18.78),1.7,screenZ(doorZ));scene.add(plate)
   part(ink,x-18.78,doorZ-s*1.2,.27,.73,1.02,.105)
   part(brass,x-18.6,doorZ-s*1.2,.08,.48,1.085,.02)
   part(brass,x-18.66,doorZ-s*1.2,.2,.26,.82,.16)
  }
 }

 // Floating double basin, brass-framed mirror and stone splashback.
 part(stone,x+4,391.3,37,.45,.035,2.76)
 decorate('vault/changing_vanity',x+4,395.7,2.03,0,.035)
 block(x+4,395.7,30,8.5)
 part(ink,x+4,391.78,37.8,.36,1.23,1.36)
 part(brass,x+4,392.02,37.2,.25,1.26,1.3)
 for(const u of [-18.4,18.4])part(glow,x+4+u,392.24,.35,.2,1.31,1.18)
 part(glow,x+4,392.24,36.5,.2,2.51,.022)

 // Solid timber benches, a single folded textile zone and a dedicated hamper.
 part(wood,x+26.5,441,1,48,.035,2.28)
 part(brass,x+25.91,441,.16,48,2.3,.05)
 part(glow,x+25.8,441,.12,46,2.27,.025)
 for(const v of [426,454]){
  decorate('vault/changing_bench',x+21.7,v,1.43,Math.PI/2,.035)
  block(x+21.7,v,6.5,21)
 }
 decorate('vault/changing_rack',x+24.6,426,.64,-Math.PI/2,.68)
 for(const v of [422.4,425.3])decorate('vault/changing_towel',x+21.6,v,.265,Math.PI/2,.395)
 decorate('vault/changing_hamper',x+21.3,472,.56,Math.PI/2,.035)
 block(x+21.3,472,5,9)

 displayPanel(x+25.8,454,1.75,1.12,.6,-Math.PI/2,x===555?'女更衣室':'男更衣室','P O O L   /   0 1')
 part(ceilingFinish,x,435,53,87,3.12,.08)
 for(const u of [-19,19]){
  part(ceilingReveal,x+u,435,1.65,80,3.09,.038)
  part(glow,x+u,435,.85,78,3.082,.018)
 }
 for(const z of [414,442,467]){
  part(ink,x+2,z,2.25,2.25,3.09,.035,round)
  part(glow,x+2,z,1.58,1.58,3.08,.018,round)
 }
 for(const z of [409,453]){
  const light=new T.PointLight(0xffebd4,9,4.6)
  light.position.set(screenX(x+4),2.7,screenZ(z));scene.add(light)
 }
}
for(const z of [583,629]){
 part(wood,206.8,z,1.3,37,0,3.26)
 part(ink,207.6,z,.64,25,1.02,1.02)
 displayPanel(208.05,z,1.53,1.64,.91,Math.PI/2,z<600?'會 議 室  01':'會 議 室  02','P I N G S H I     /     M E E T I N G')
 part(wood,209,z,4,29,.56,.12)
 part(ink,209,z,1.7,11,.68,.083)
 for(const sign of [-1,1])part(brass,231+sign*7,z,.33,.33,2.18,H-2.18,round)
 part(brass,231,z,21,1.08,2.13,.056)
 part(glow,231,z,20,.98,2.1,.03)
 contact(230,z+2.2,6.7,6.5,.771)
 contact(232,z-2.85,4.5,5.8,.771)
 decorate('vault/tablet',230,z+2.2,.308,.06,.771)
 decorate('vault/notebook',232,z-2.85,.223,Math.PI-.1,.771)
 decorate('vault/pencil',234,z-2.85,.15,1.45,.771)
 decorate('vault/waterglass',226.9,z-1.6,.235,.15,.771)
}
for(const z of [416,466,519]){
 for(const dx of [-11,0,11]){
  const y=2.29+(dx===0?.18:0)
  part(brass,257+dx,z,.32,.32,y,H-y,round)
  part(glow,257+dx,z,5.4,5.4,y-.24,.36,orb)
  part(brass,257+dx,z,3.3,3.3,y+.04,.11,round)
 }
 for(let i=0;i<4;i++){
  const v=z-14+i*9
  part(wood,206.4,v,.7,8.8,.14,3.84)
  part(brass,206.84,v+4,.21,.27,.14,3.84)
  part(glow,206.84,v+3.6,.17,.18,.56,2.99)
 }
}
for(const x of [926,955,985]){
 for(let i=-6;i<=6;i++)part(wood,x+2*i,565,.9,1.2,0,3.2)
 part(glow,x,565.7,26,.25,3.16,.042)
}
for(const i of [0,1,2,3,4]){
 const z=575+i*14
 part(brass,909,z,1,13.95,.2,2.51)
 part(glass,909.65,z,.36,13.5,.24,2.43)
}
for(const x of [912,1007])part(glow,x,605,.6,78,H-.082,.052)
const studioWood=pbr('white_oak_veneer',0xf8ebda,.82,2.4)
function roomMirror(u,v,w,h,y,rotation,color=0x797d80){
 const compact=matchMedia('(pointer:coarse)').matches
 const face=new Reflector(new T.PlaneGeometry(w,h),{
  textureWidth:compact?640:1024,textureHeight:compact?420:640,color,multisample:0
 })
 face.position.set(screenX(u),y,screenZ(v))
 face.rotation.y=rotation
 face.visible=false;cacheReflection(face);scene.add(face)
 return face
}
const changingMirrors=[555,836].map(u=>roomMirror(u+4,392.23,2.46,1.22,1.91,0,0xb2b4b3))
const studioMirror=roomMirror(910,603,4.6,2.42,1.46,Math.PI/2)
for(let v=568;v<=638;v+=14)part(brass,910.12,v,.22,.16,.21,2.49)
for(let i=0;i<26;i++)part(studioWood,910+i*3.91,606,3.87,84,.001,.008)
for(let i=0;i<8;i++){
 const u=532+i*10.4
 part(wood,u,621.6,10.2,1,.12,2.84)
 part(brass,u+4.8,622.2,.22,.24,.12,2.84)
}
displayPanel(573,622.4,1.74,1.69,.74,0,'外 送 取 餐','P I C K   U P')
part(wood,526,594,4.1,31,.8,.11)
displayPanel(527,594,1.65,1.62,.81,Math.PI/2,'宅 配 服 務','P A R C E L')
part(cream,568,665,90,42,H,.22)
for(const u of [537,566,596])part(glow,u,661,1,32,H-.04,.032)


// Soft grounding beneath furniture
// Soft baked-style contact falloff on the floor along each wall face.
const falloff=document.createElement('canvas')
falloff.width=4;falloff.height=128
const fc=falloff.getContext('2d'),fade=fc.createLinearGradient(0,0,0,128)
for(const [k,c] of [[0,'#150f0890'],[.12,'#150f0850'],[.45,'#150f081d'],[1,'#150f0800']])fade.addColorStop(k,c)
fc.fillStyle=fade;fc.fillRect(0,0,4,128)
const edgeShade=new T.MeshBasicMaterial({map:new T.CanvasTexture(falloff),transparent:true,depthWrite:false})
for(const [x,z,w,d] of walls){
 for(const sign of [-1,1]){
  part(edgeShade,x,z+sign*(d/2+3),w,6,.012,.001,patch,sign===1?0:Math.PI)
  part(edgeShade,x+sign*(w/2+3),z,d,6,.012,.001,patch,sign*Math.PI/2)
 }
}
for(const [x,z,w,d] of blocks){
 if(w<=80&&d<=80&&Math.min(w,d)>3)part(shadow,x,z,w+19,d+19,((x>520&&x<586||x>807&&x<865)&&z>390&&z<480)?.037:.029,.001,patch)
}
const logo=document.createElement('canvas')
logo.width=1024;logo.height=256
const ctx=logo.getContext('2d')
ctx.fillStyle='#ffe0a3';ctx.font='96px serif';ctx.textAlign='center'
ctx.fillText('國 泰 平 實',512,112)
ctx.font='36px serif';ctx.fillText('C A T H A Y    •    P I N G S H I',512,200)
const lettering=new T.CanvasTexture(logo)
lettering.colorSpace=T.SRGBColorSpace
lettering.anisotropy=8
part(surface(0x192b25,.75,.16),620.55,590,1,63,1.62,1.68)
for(const y of [1.66,3.23])part(brass,621.11,590,.18,62,y,.022)
const sign=new T.Mesh(new T.PlaneGeometry(4.15,1.04),new T.MeshBasicMaterial({map:lettering,transparent:true,toneMapped:false}))
sign.rotation.y=Math.PI/2;sign.position.set(screenX(621.25),2.45,screenZ(590));scene.add(sign)
for(let i=0;i<4;i++){
 const radius=1.6-i*.24,level=3.79-i*.27
 const ring=new T.Mesh(new T.TorusGeometry(radius,.034,12,128),brass)
 ring.rotation.x=1.48+i*.08
 ring.position.set(screenX(707),level,screenZ(590))
 const diffuser=new T.Mesh(new T.TorusGeometry(radius,.022,10,128),glow)
 diffuser.position.z=.032
 ring.add(diffuser)
 for(let k=0;k<3;k++){
  const a=k*2*Math.PI/3+i*.36
  const dx=radius*Math.cos(a),dy=radius*Math.sin(a)
  const u=707+dx*ppm,v=590+dy*Math.sin(ring.rotation.x)*ppm
  const top=level+dy*Math.cos(ring.rotation.x)
  part(brass,u,v,.11,.11,top,H-.17-top,round)
  part(brass,u,v,.75,.75,H-.2,.03,round)
 }
 scene.add(ring)
}
for(const x of [648,773]){
 const light=new T.PointLight(0xffdeab,31,8)
 light.position.set(screenX(x),3,screenZ(593));scene.add(light)
}
// Keep planting to the composed feature beds and the central water court.
// Discrete pots scattered around circulation read as temporary staging, so they are omitted.
for(const [mat,batches] of groups)for(const [shape,items] of batches){
 const mesh=new T.InstancedMesh(shape,mat,items.length)
 items.forEach((m,i)=>mesh.setMatrixAt(i,m))
 mesh.castShadow=mat!==shadow&&mat!==edgeShade&&mat!==glass&&mat!==glow
 if(mat===shadow)mesh.renderOrder=2
 mesh.receiveShadow=true
 scene.add(mesh)
}
cacheReflection(mirror)
cacheReflection(wallMirror)
export const spots=[
 ['大廳',723,673,.23],['會客室',839,574,-2.42],['空中瑜珈室',957,568,Math.PI],
 ['健身房',1021,597,-1.81],['Plaza A',948,535,0],['運動吧',1038,451,-1],
 ['泳池',676,344,-1.35],['SPA 池',601,333,-.71],['男更衣室',840,467,.12],
 ['女更衣室',559,467,.12],['Plaza B',411,534,0],['多功能宴會廳',302,544,.5],
 ['會議室',252,594,1.19],['閱覽室',465,581,2],['宅配室',565,609,0],['外送區',603,637,1.9]
]
const places=$('places'),quality=$('quality'),map=$('map'),pen=map.getContext('2d')
function plaque(number,x,z,facing){
 const panel=document.createElement('canvas')
 panel.width=512;panel.height=220
 const ctx=panel.getContext('2d')
 ctx.fillStyle='#232927';ctx.fillRect(0,0,512,220)
 ctx.strokeStyle='#cbac75';ctx.lineWidth=5;ctx.strokeRect(8,8,496,204)
 ctx.textAlign='center';ctx.fillStyle='#deb976';ctx.font='36px Georgia'
 ctx.fillText('01   /   '+String(number).padStart(2,'0'),256,66)
 ctx.fillStyle='#fff3df';ctx.font='56px system-ui';ctx.fillText(spots[number-1][0],256,152)
 const texture=new T.CanvasTexture(panel)
 texture.colorSpace=T.SRGBColorSpace
 const nameplate=new T.Mesh(new T.PlaneGeometry(.79,.34),new T.MeshBasicMaterial({map:texture}))
 nameplate.position.set(screenX(x),1.61,screenZ(z));nameplate.rotation.y=facing
 scene.add(nameplate)
}
for(const [number,x] of [[2,863],[3,980],[4,1094]])plaque(number,x,561.82,Math.PI)
plaque(15,586,556.82,Math.PI)
plaque(16,618.2,656,Math.PI/2)
plaque(12,321.2,478,Math.PI/2)
plaque(13,261.2,601,Math.PI/2)
plaque(14,456,556.82,Math.PI)
plaque(6,1023.8,433,-Math.PI/2)
plaque(9,855,480.2,0)
plaque(10,574,480.2,0)
let x,z,yaw,pitch,ratio=1
export function free(a,b){
 return a>85&&a<1315&&b>170&&b<850&&!blocks.some(([u,v,w,d])=>Math.abs(u-a)<w/2+3.5&&Math.abs(v-b)<d/2+3.5)
}
spots.forEach(([name,a,b],i)=>{
 places.add(new Option((i+1)+'　'+name,i))
 if(!free(a,b))console.error('Blocked spawn',name)
})
// Shared occupancy raster for guided walks, using the same clearance as manual controls.
const stride=1400
let solid
function raster(){
 if(solid)return solid
 const grid=new Uint8Array(stride*900).fill(1)
 for(let v=171;v<850;v++)grid.fill(0,v*stride+86,v*stride+1315)
 for(const [u,v,w,d] of blocks){
  const a=Math.floor(u-w/2-3.5)+1,b=Math.ceil(u+w/2+3.5)
  for(let j=Math.floor(v-d/2-3.5)+1;j<v+d/2+3.5;j++)grid.fill(1,j*stride+a,j*stride+b)
 }
 solid=grid;return grid
}
// Clip a segment against each expanded obstacle. The swept path must clear corners.
export function clearPath(a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1]
 for(const [u,v,w,d] of blocks){
  const left=u-w/2-3.499,right=u+w/2+3.499,top=v-d/2-3.499,bottom=v+d/2+3.499
  if(Math.max(a[0],b[0])<left||Math.min(a[0],b[0])>right||
     Math.max(a[1],b[1])<top||Math.min(a[1],b[1])>bottom)continue
  const tx=(left-a[0])/(dx||1e-10),ux=(right-a[0])/(dx||1e-10)
  const tz=(top-a[1])/(dz||1e-10),uz=(bottom-a[1])/(dz||1e-10)
  if(Math.max(0,Math.min(tx,ux),Math.min(tz,uz))<=Math.min(1,Math.max(tx,ux),Math.max(tz,uz)))return false
 }
 return true
}
function cell(point){
 const [a,b]=point
 for(let r=0;r<4;r++){
  for(let j=Math.round(b)-r;j<=Math.round(b)+r;j++)
   for(let i=Math.round(a)-r;i<=Math.round(a)+r;i++)
    if(!raster()[j*stride+i]&&clearPath(point,[i,j]))return j*stride+i
 }
 return -1
}
const prev=new Int32Array(stride*900),pending=new Int32Array(stride*900)
export function route(from,to){
 if(clearPath(from,to))return [to]
 const start=cell(from),end=cell(to)
 if(start<0||end<0)return []
 const grid=raster(),dirs=[-1,1,-stride,stride]
 prev.fill(0);prev[start]=-1;pending[0]=start
 for(let head=0,tail=1;head<tail&&!prev[end];head++){
  const k=pending[head]
  for(const step of dirs){
   const next=k+step
   if(!grid[next]&&!prev[next]){prev[next]=k;pending[tail++]=next}
  }
 }
 if(!prev[end])return []
 const raw=[to]
 for(let i=end;i!==-1;i=prev[i]){
  raw.push([i%stride,Math.floor(i/stride)])
 }
 // Skip intermediate cells only when the whole straight segment is walkable.
 const result=[]
 let pos=from
 for(let i=raw.length-1;i>=0;){
  let target=i
  while(target>0&&clearPath(pos,raw[target-1]))target--
  if(!clearPath(pos,raw[target]))return []
  pos=raw[target];result.push(pos);i=target-1
 }
 return result
}
let trip=null,guided=false,clean=false,toastTimer
const anchors=['lobby','lounge','yoga','gym','plaza-a','bar','pool','spa','men','women','plaza-b','banquet','meeting','library','parcel','delivery']
const titleFor=i=>spots[i][0]
const posOf=i=>spots[i].slice(1,3)
const lookDown=i=>i===0 ? .046 : i===2 ? .105 : [1,3,5,6,7,11,12,13].includes(i) ? -.18 : -.035
function inform(text,retry=false){
 clearTimeout(toastTimer);$('message').textContent=text;$('note').hidden=false
 $('reload').hidden=!retry
 toastTimer=setTimeout(()=>$('note').hidden=true,retry?15000:3100)
}
function address(key){history.replaceState(null,'','#'+key)}
function stopGuide(){
 if(trip)places.value=trip.from
 trip=null;$('journey').hidden=true;if(!$('plan').hidden)draw()
}
function jump(i){
 stopGuide()
 ;[,x,z,yaw]=spots[i];pitch=lookDown(i);places.value=i
}
function showPlan(open){
 $('plan').hidden=!open;$('toggle').setAttribute('aria-expanded',String(open))
 if(open)draw()
}
function selectPlace(i){
 const old=anchors.indexOf(location.hash.slice(1))
 if(!guided){jump(i);address(anchors[i]);if(innerWidth<730)showPlan(false);return}
 stopGuide()
 const points=route([x,z],posOf(i))
 if(!points.length){places.value=Math.max(0,old);inform('目前位置沒有可行走的路線，可切換為立即前往。');return}
 trip={points,i,from:Math.max(0,old)}
 places.value=i
 $('journey').hidden=false;$('destination').textContent=titleFor(i)
 if(innerWidth>=820)showPlan(true)
 else showPlan(false)
}
function lead(dt){
 if(!trip)return
 const {points,i}=trip
 const p=points[0]
 if(!p){
  const diff=spots[i][3]-yaw
  const turn=Math.atan2(Math.sin(diff),Math.cos(diff))
  yaw+=T.MathUtils.clamp(turn,-dt*2.15,dt*2.15)
  pitch+=(lookDown(i)-pitch)*Math.min(1,dt*6)
  if(Math.abs(turn)<.035){jump(i);address(anchors[i])}
  return
 }
 const dx=p[0]-x,dz=p[1]-z,d=Math.hypot(dx,dz)
 const remaining=points.reduce((m,v,j)=>j?m+Math.hypot(v[0]-points[j-1][0],v[1]-points[j-1][1]):m,d)
 $('distance').textContent='約 '+Math.ceil(remaining/ppm)+' m'
 const dir=d>.01?Math.atan2(-dx,-dz):yaw
 const delta=Math.atan2(Math.sin(dir-yaw),Math.cos(dir-yaw))
 yaw+=T.MathUtils.clamp(delta,-dt*2.1,dt*2.1)
 pitch+=(-.10-pitch)*Math.min(1,dt*3)
 if(Math.abs(delta)>.78)return
 const step=Math.min(d,dt*ppm*2.15)
 if(step>=d){x=p[0];z=p[1];points.shift()}
 else{x+=step*dx/d;z+=step*dz/d}
}
places.onchange=()=>{selectPlace(+places.value);places.blur()}
$('guided').onclick=()=>{
 stopGuide();guided=!guided
 $('guided').textContent=guided?'沿路步行':'立即前往'
 $('guided').setAttribute('aria-pressed',String(guided))
 inform(guided?'選擇目的地，開始步行帶路。':'選擇目的地，直接切換視角。')
}
$('skip').onclick=()=>{if(trip){const i=trip.i;jump(i);address(anchors[i])}}
$('stop').onclick=stopGuide
function gymAngle(strength){
 jump(3)
 if(strength){x=1124;z=606;yaw=.15;pitch=-.19}
}
function followLink(){
 if(location.hash==='#strength')gymAngle(true)
 else jump(Math.max(0,anchors.indexOf(location.hash.slice(1))))
}
$('angles').onclick=()=>{const next=x<1080;gymAngle(next);address(next?'strength':'gym')}
window.addEventListener('hashchange',followLink)
followLink()
$('toggle').onclick=()=>showPlan($('plan').hidden)
$('dismiss').onclick=()=>showPlan(false)
function minimal(value){
 clean=value;document.body.classList.toggle('clean',clean);$('reveal').hidden=!clean
}
$('clean').onclick=()=>minimal(true);$('reveal').onclick=()=>minimal(false)
$('help').onclick=()=>{stopGuide();$('guide').showModal()}
$('closeGuide').onclick=()=>$('guide').close()
const mapX=90,mapZ=174,mapScale=.79
function draw(){
 pen.resetTransform();pen.clearRect(0,0,map.width,map.height)
 pen.setTransform(mapScale,0,0,mapScale,-mapX*mapScale,-mapZ*mapScale)
 pen.fillStyle='#394942';pen.fillRect(205,378,980,272)
 pen.fillStyle='#23352e';pen.fillRect(608,378,185,141)
 pen.fillStyle='#788174'
 for(const [u,v,w,d] of blocks)pen.fillRect(u-w/2,v-d/2,w,d)
 pen.fillStyle='#579f9f';pen.fillRect(688,273.5,370,77);pen.fillRect(605,277,59,47)
 pen.fillStyle='#e5d8bb'
 walls.forEach(([u,v,w,d])=>pen.fillRect(u-w/2,v-d/2,Math.max(4,w),Math.max(4,d)))
 if(trip){
  pen.beginPath();pen.moveTo(x,z)
  for(const point of trip.points)pen.lineTo(...point)
  pen.lineWidth=6;pen.strokeStyle='#ffc164';pen.lineJoin='round';pen.stroke()
 }
 pen.font='600 29px system-ui';pen.textAlign='center';pen.textBaseline='middle'
 spots.forEach(([,u,v],i)=>{
  pen.fillStyle=trip?.i===i||hoveredSpot===i?'#f1cd8d':'#f5f2e8'
  pen.beginPath();pen.arc(u,v,23,0,Math.PI*2);pen.fill()
  pen.lineWidth=3;pen.strokeStyle='#172b26';pen.stroke()
  pen.fillStyle='#182b25';pen.fillText(i+1,u,v+1)
 })
 pen.translate(x,z);pen.rotate(-yaw);pen.fillStyle='#ffb84d';pen.strokeStyle='#362209';pen.lineWidth=3
 pen.beginPath();pen.moveTo(0,-34);pen.lineTo(-17,18);pen.lineTo(0,10);pen.lineTo(17,18);pen.closePath();pen.fill();pen.stroke()
}
let hoveredSpot=-1
const mapLabel=document.querySelector('#plan .row span')
const defaultLabel=mapLabel.textContent
function mapSpot(e){
 const r=map.getBoundingClientRect()
 const a=(e.clientX-r.left)*map.width/r.width/mapScale+mapX,b=(e.clientY-r.top)*map.height/r.height/mapScale+mapZ
 const dist=spots.map(([,u,v])=>Math.hypot(u-a,v-b))
 const nearest=dist.indexOf(Math.min(...dist))
 return dist[nearest]<66?nearest:-1
}
function previewSpot(i){
 if(i===hoveredSpot)return
 hoveredSpot=i
 mapLabel.textContent=i<0?defaultLabel:(i+1)+'　'+titleFor(i)
 map.style.cursor=i<0?'default':'pointer'
 draw()
}
map.onpointermove=e=>{if(e.pointerType==='mouse')previewSpot(mapSpot(e))}
map.onpointerleave=()=>previewSpot(-1)
map.onclick=e=>{
 const i=mapSpot(e)
 if(i>=0)selectPlace(i)
}

const keys=new Set()
onkeydown=e=>{
 if(e.code==='Escape'){stopGuide();minimal(false);return}
 if($('guide').open||e.target.tagName==='SELECT')return
 if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))stopGuide()
 keys.add(e.code)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>keys.clear()
for(const btn of document.querySelectorAll('[data-key]')){
 btn.onpointerdown=e=>{stopGuide();btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.key)}
 btn.onlostpointercapture=()=>keys.delete(btn.dataset.key)
}
let drag,activeDrag
view.onpointerdown=e=>{
 if(activeDrag!==undefined)return
 stopGuide()
 activeDrag=e.pointerId
 view.setPointerCapture(e.pointerId)
 drag=[e.clientX,e.clientY]
}
view.onlostpointercapture=()=>{activeDrag=undefined}
view.onpointermove=e=>{
 if(e.pointerId!==activeDrag||!view.hasPointerCapture(e.pointerId))return
 yaw-=(e.clientX-drag[0])*.004
 pitch=T.MathUtils.clamp(pitch-(e.clientY-drag[1])*.004,-1.4,1.4)
 drag=[e.clientX,e.clientY]
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 const scale=touch?Math.min(ratio,Math.sqrt(1800000/(innerWidth*innerHeight))):ratio
 renderer.setDrawingBufferSize(innerWidth,innerHeight,scale)
 view.style.width=innerWidth+'px';view.style.height=innerHeight+'px'
}
onresize=resize
quality.onchange=()=>{
 ratio=[Math.min(devicePixelRatio,touch?1:1.35),Math.min(1.65,devicePixelRatio*1.5),.72][quality.selectedIndex]
 resize()
}
quality.onchange()
let lastX,lastZ,lastYaw
let last=performance.now(),sample=last,frames=0
const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
function frame(now){
 if(suspended||document.hidden){last=sample=now;frames=0;requestAnimationFrame(frame);return}
 const dt=Math.min(.05,(now-last)/1000);last=now
 lead(dt)
 yaw+=axis('ArrowLeft','ArrowRight')*dt*1.65
 const f=axis('KeyW','KeyS')||axis('ArrowUp','ArrowDown'),s=axis('KeyD','KeyA')
 const step=dt*ppm*(keys.has('ShiftLeft')?4:1.65)/Math.max(1,Math.hypot(f,s))
 const a=x+(s*Math.cos(yaw)-f*Math.sin(yaw))*step,b=z-(f*Math.cos(yaw)+s*Math.sin(yaw))*step
 if(free(a,z))x=a
 if(free(x,b))z=b
 camera.position.set(screenX(x),eye,screenZ(z))
 camera.rotation.set(pitch,yaw,0,'YXZ')
 decorate.update(camera.position.x,camera.position.z)
 wallMirror.userData.machines.visible=x>855&&z>414
 waveTime.value=now*.001
 poolSheet.position.x=camera.position.x
 poolSheet.position.z=camera.position.z
 poolSheet.material.uniforms.clockTime.value=now*.001
 const reflective=quality.selectedIndex===1||(!touch&&quality.selectedIndex===0)
 const studio=reflective&&x>908&&x<1011&&z>562&&z<651
 const changing=reflective&&z>=390&&z<=479&&(Math.abs(x-555)<28||Math.abs(x-836)<28)
 studioMirror.visible=studio
 changingMirrors[0].visible=changing&&x<700
 changingMirrors[1].visible=changing&&x>=700
 poolSheet.material.uniforms.reflection.value=reflective&&!changing&&z<416&&x>420&&x<1270?1:0
 // Only one live reflector at once. The gym has a matte rubber floor.
 const inGym=x>1012&&x<1185&&z>563&&z<650
 if($('angles').hidden===inGym)$('angles').hidden=!inGym
 const angleName=x<1080?'看重訓區':'看跑步機'
 if(inGym&&$('angles').textContent!==angleName)$('angles').textContent=angleName
 wallMirror.visible=inGym&&reflective
 mirror.userData.positionOver(camera.position.x,camera.position.z)
 mirror.visible=reflective&&!studio&&!changing&&!poolSheet.material.uniforms.reflection.value&&!inGym&&z>365&&z<690&&x>200&&x<1200
 renderer.render(scene,camera)
 if(ready&&!$('loading').hidden&&!renderer.getContext().isContextLost()){
  clearTimeout(window.startupTimer)
  $('loading').hidden=true
  sample=now;frames=0
  if(failures.size)inform('\u90e8\u5206\u6a21\u578b\u6216\u6750\u8cea\u672a\u8f09\u5165\uff0c\u8acb\u6aa2\u67e5\u9023\u7dda\u3002',true)
 }
 if(!$('plan').hidden&&(x!==lastX||z!==lastZ||yaw!==lastYaw)){
  draw()
  lastX=x;lastZ=z;lastYaw=yaw
 }
 frames++
 if(now-sample>1600){
  const fps=Math.round(frames*1000/(now-sample))
  $('fps').textContent=' · '+fps+' FPS'
  if(!quality.selectedIndex){
   const next=T.MathUtils.clamp(ratio+(fps<27?-.1:fps>52?.07:0),touch?.72:.9,Math.min(devicePixelRatio,touch?1:1.5))
   if(next!==ratio){ratio=next;resize()}
  }
  frames=0;sample=now
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)


