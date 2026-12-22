import * as T from 'three'
import {GLTFLoader} from './assets/vendor/three/examples/jsm/loaders/GLTFLoader.js'
import {DRACOLoader} from './assets/vendor/three/examples/jsm/loaders/DRACOLoader.js'
import {Reflector} from './assets/vendor/three/examples/jsm/objects/Reflector.js'

const packed=!!document.querySelector('meta[name=lobby-pack]')
const mobile=matchMedia('(pointer:coarse)').matches
const textures=new T.TextureLoader()
const sharedTextures=new Map()
export function pbr(name,color,roughness,scale){
 const m=new T.MeshStandardMaterial({color,roughness})
 for(const [key,kind] of [['map','albedo'],['normalMap','normal'],['roughnessMap','rough']]){
  const local=['rubber_tiles','brown_leather','rough_linen','terrazzo_tiles','white_stucco','smoked_walnut_veneer','white_oak_veneer','clay_plaster','concrete_tiles'].includes(name)
  const path=local?'./web/'+name+'_'+kind+'.webp':name.startsWith('Marble') ? (packed?'./web/'+name+'_'+kind+'.webp':'./vault/'+name+'_'+kind+'.jpg') : './assets/textures/pbr_studio/'+name+'_'+kind+'.webp'
  if(!sharedTextures.has(path))sharedTextures.set(path,textures.load(path))
  const t=sharedTextures.get(path)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=mobile?4:12
  if(key==='map')t.colorSpace=T.SRGBColorSpace
  m[key]=t
 }
 m.normalScale.setScalar(({rough_linen:.19,white_stucco:.13,rubber_tiles:.32,brown_leather:.39,terrazzo_tiles:.26})[name]??.28)
 // Preserve grain size across walls of different lengths.
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    #ifdef USE_INSTANCING
      mat4 placement=instanceMatrix;
    #else
      mat4 placement=modelMatrix;
    #endif
    vec3 p=(placement*vec4(position,1.)).xyz;
    vec3 axis=abs(normalize(transpose(inverse(mat3(placement)))*normal));
    vec2 planar=axis.y>=max(axis.x,axis.z)?p.xz:vec2(axis.x>axis.z?p.z:p.x,p.y);
    ${name.endsWith('_veneer')?`
      vec3 dims=vec3(length(placement[0].xyz),length(placement[1].xyz),length(placement[2].xyz));
      if(axis.y>.7?dims.z>dims.x:dims.y>max(dims.x,dims.z))planar=vec2(planar.y,-planar.x);
      planar+=fract(placement[3].xz*vec2(1.739,2.131))*1.8;
    `:''}
    vMapUv=vNormalMapUv=vRoughnessMapUv=planar/${scale.toFixed(2)};
  `)
 }
 m.customProgramCacheKey=()=>name+scale
 return m
}
export function polish(scene,floor,ppm){
 const baked=textures.load(packed?'./web/light.webp':'./light.png')
 floor.onBeforeCompile=s=>{
  s.uniforms.baked={value:baked}
  s.vertexShader='varying vec2 lightUV;\n'+s.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    vec2 coord=(instanceMatrix*vec4(position,1.)).xz*${ppm}+vec2(690.,510.);
    lightUV=(coord-vec2(200.,370.))/vec2(1000.,320.);
    lightUV.y=1.-lightUV.y;
    vMapUv=vNormalMapUv=vRoughnessMapUv=coord/71.;
  `)
  s.fragmentShader='uniform sampler2D baked; varying vec2 lightUV;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float lux=texture2D(baked,lightUV).r;
    outgoingLight*=.09+1.32*lux*lux;
    #include <opaque_fragment>
  `)
 }
 floor.customProgramCacheKey=()=> 'bakedFloor'
 const shader=Reflector.ReflectorShader
 const mirror=new Reflector(new T.PlaneGeometry(68,21.8),{
  textureWidth:mobile?448:896,textureHeight:mobile?280:560,multisample:0,
  shader:{...shader,
   vertexShader:shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 deckOffset;')
    .replace('vec4( position, 1.0 )','vec4( position + vec3(deckOffset,0.), 1.0 )')
    .replace('vec4( position, 1.0 )','vec4( position + vec3(deckOffset,0.), 1.0 )'),
   fragmentShader:shader.fragmentShader.replace(
   'gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
   vec2 uv=vUv.xy/vUv.w;
   vec3 reflected=base.rgb*.24;
   for(int i=0;i<8;i++){
     float a=float(i)*2.4;
     reflected+=.095*texture2D(tDiffuse,uv+vec2(cos(a),sin(a))*vec2(.003,.008)*sqrt(float(i))).rgb;
   }
   gl_FragColor=vec4(reflected,.17);
   `)}
 })
 // Local Reflector skips passes beyond 9 m from its origin. Move the origin, not the floor.
 const offset={value:new T.Vector2()}
 mirror.material.uniforms.deckOffset=offset
 mirror.frustumCulled=false
 mirror.userData.positionOver=(x,z)=>{
  mirror.position.set(x,.003,z)
  offset.value.set(10/ppm-x,z-20/ppm)
 }
 mirror.userData.positionOver(0,0)
 mirror.rotation.x=-Math.PI/2
 mirror.material.transparent=true
 mirror.material.depthWrite=false
 mirror.renderOrder=-2
 scene.add(mirror)
 return mirror
}

// Cache still views, including the actual camera projection after a device rotation.
export function cacheReflection(mirror){
 const renderReflection=mirror.onBeforeRender
 const priorView=new T.Matrix4(),priorLens=new T.Matrix4()
 let refreshed=-Infinity,version=-1
 mirror.onBeforeRender=function(renderer,scene,camera){
  const now=performance.now()
  const unchanged=priorView.equals(camera.matrixWorld)&&priorLens.equals(camera.projectionMatrix)
  if(version===scene.userData.revision&&unchanged&&now-refreshed<1250)return
  if(mobile&&!unchanged&&now-refreshed<32)return
  priorView.copy(camera.matrixWorld);priorLens.copy(camera.projectionMatrix)
  refreshed=now;version=scene.userData.revision
  renderReflection.call(this,renderer,scene,camera)
 }
}

const palette={
 Wood:0x573628,Accent:0xb79159,Sheepskin:0xc58f61,Dark:0x252120,Fabric:0xbead96,
 PillowA:0x354d49,PillowB:0x975e38,Marble:0x60584f,Steel:0xb9a074,
 CeramicL:0xe6dac5,CeramicD:0x45594f,Glass:0x839995
}
function upholster(source,name){
 source.scene.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(name==='nordic_icons/table_fritz_pk61'&&!m.name.startsWith('LuxSteel'))o.visible=false
  if(name==='vault/teapot'){
   o.material=new T.MeshStandardMaterial({color:m.name==='Sphere.002_Baked'?0x9c7948:0x49645f,roughness:.22,metalness:.1})
   return
  }
  if(name==='vault/waterglass'&&m.name!=='Coaster'){
   o.material=new T.MeshStandardMaterial({color:0xcbdce0,transparent:true,opacity:m.name==='Glass'?.32:.18,depthWrite:false,roughness:.1,metalness:.28})
   return
  }
  if(name==='vault/espresso'&&m.name==='Coffee_Baked'){
   o.material=new T.MeshStandardMaterial({color:0x401d0a,roughness:.17})
   return
  }
  if(name==='vault/opallamp'){
   o.material=m.name.startsWith('Metal')?
    new T.MeshStandardMaterial({color:0xc79859,roughness:.24,metalness:.85}):
    new T.MeshStandardMaterial({color:0xfff7eb,roughness:.45,emissive:0xffc781,emissiveIntensity:.83})
   return
  }
  if(name==='vault/changing_vanity'&&m.name==='Cube.004_Baked'){
   // The baked mirror is replaced by the room's actual reflected view.
   o.visible=false
  }
  if(name==='vault/changing_lockers'&&m.name==='Plane.007_Baked'){
   m.normalScale.setScalar(({rough_linen:.19,white_stucco:.13,rubber_tiles:.32,brown_leather:.39,terrazzo_tiles:.26})[name]??.28)
   m.metalness=0;m.roughness=.79;m.metalnessMap=null;m.color.setHex(0xc2bab0)
  }
  if(name==='vault/changing_lockers'&&m.name==='Cube.009_Baked')o.visible=false
  if(name==='vault/changing_vanity'&&m.name==='Cube.002_Baked'){
   m.normalScale.setScalar(.12);m.metalness=0;m.roughness=.75;m.metalnessMap=null
  }
  if(name==='vault/changing_bench'&&m.name==='bench_long_seat_Baked'){
   m.color.setHex(0xc7b399);m.normalScale.setScalar(.25);m.metalness=0;m.roughness=.83
  }
  if(/Broadleaf Dense Tree Leaf/.test(m.name)){
   m.transparent=false
   m.alphaTest=.45
   m.depthWrite=true
   m.color.setHex(0x83aa72)
   m.roughness=.86
   m.needsUpdate=true
  }
  if(m.name==='Seat part_Baked'){
   // The source diffuse bake contains dark seam artifacts. Use the studio linen
   // texture on the sculpted upholstery, retaining the original geometry.
   const path='./assets/textures/pbr_studio/linen_albedo.webp'
   if(!sharedTextures.has(path)){
    const t=textures.load(path)
    t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
    sharedTextures.set(path,t)
   }
   const upholstery=sharedTextures.get(path).clone()
   upholstery.channel=m.map?.channel??0
   upholstery.repeat.set(5,5);upholstery.needsUpdate=true
   m.map=upholstery;m.color.setHex(0xd9cdb9)
   m.metalness=0
   m.roughness=.91
   m.roughnessMap=null
   m.metalnessMap=null
   m.normalMap=null
   m.needsUpdate=true
  }
  // Remap baked channels beyond the four supported by this Three.js release.
  for(const tex of Object.values(m)){
   if(!tex?.isTexture||tex.channel<=3)continue
   const uv=o.geometry.getAttribute('texcoord_'+tex.channel)||o.geometry.getAttribute('uv'+tex.channel)
   if(uv)o.geometry.setAttribute('uv3',uv)
   tex.channel=uv?3:0
  }
  // The bathroom assets already contain their own authored surfaces.
  if(name?.startsWith('vault/changing_'))return
  if(/Bloke Sofa|Black and white dining/.test(m.name)){
   m.metalness=0;m.roughness=.8;m.roughnessMap=null
   m.color.setHex(0xffe4c7)
   if(m.name.startsWith('Bloke')){m.map=null;m.color.setHex(0x526962)}
  }
  const key=o.material.name.split('.')[0].replace(/^Lux/,'')
  if(!(key in palette))return
  const metal=['Steel','Accent'].includes(key)
  o.material=new T.MeshStandardMaterial({color:palette[key],metalness:metal?.84:0,roughness:metal?.23:.64})
  if(['Fabric','PillowA','PillowB','Sheepskin'].includes(key)){
   o.material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float thread=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      diffuseColor.rgb*=.83+.34*thread;
    `)
   }
  }
 })
 return source
}
export function waves(mat){
 const time={value:0}
 mat.onBeforeCompile=s=>{
  s.uniforms.clockTime=time
  s.vertexShader='varying vec2 pond;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pond=(instanceMatrix*vec4(position,1.)).xz;
  `)
  s.fragmentShader='uniform float clockTime; varying vec2 pond;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec2 p=pond*5.;
   float t=clockTime;
   float a=sin(p.x+p.y*1.4+t+sin(p.y*1.7-t));
   float b=sin(p.y*3.-p.x*.7+t*.7+cos(p.x+t));
   float c=cos(p.x*4.+p.y*2.-t*1.3);
   normal=normalize(normal+mat3(viewMatrix)*vec3(.08*a+.045*c,0.,.09*b-.04*c));
   diffuseColor.rgb*=.84+.16*a*b+.28*pow(abs(a*b),6.);
  `)
 }
 return time
}
const loader=new GLTFLoader(),models=new Map()
loader.setDRACOLoader(new DRACOLoader().setDecoderPath('./assets/vendor/three/draco/').setWorkerLimit(2))
export function furnish(scene,renderer,ppm){
 const zones=new Map()
 const visibleSets=[]
 // Filter distant interiors on the main camera, before any reflection passes.
 function update(x,z){
  for(const batch of visibleSets){
   const b=batch.boundingSphere
   const dx=b.center.x-x,dz=b.center.z-z
   const reach=batch.userData.range+b.radius
   batch.visible=dx*dx+dz*dz<reach*reach
  }
 }
 // One GPU instance batch per primitive and room, instead of one call per chair.
 function addModel(group,key){
  if(!zones.has(key))zones.set(key,new Map())
  const batches=zones.get(key)
  group.updateMatrixWorld(true)
  group.traverse(part=>{
   if(!part.isMesh||!part.visible)return
   const id=part.geometry.uuid+part.material.uuid
   let batch=batches.get(id)
   if(!batch||batch.count===batch.instanceMatrix.count){
    batch=new T.InstancedMesh(part.geometry,part.material,32)
    batch.count=0
    batch.castShadow=batch.receiveShadow=true
    batch.userData.range=/vault\/(pencil|notebook|espresso|waterglass|journals|tablet|teapot):/.test(key)?(mobile?5:8):key.includes('tree_')?(mobile?40:65):key.includes('plant_')?(mobile?9:13):(mobile?12:17)
    visibleSets.push(batch)
    scene.add(batch)
    batches.set(id,batch)
   }
   batch.setMatrixAt(batch.count++,part.matrixWorld)
   batch.instanceMatrix.needsUpdate=true
   batch.computeBoundingSphere()
  })
 }

 function place(name,x,z,width,yaw=0,y=0){
  const pendant=['vault/mountain','vault/jabuticaba'].includes(name)
  if(!models.has(name)){
   const assetPath=(name.startsWith('vault/')?'./'+name:packed?'./web/'+name.split('/').pop():'./assets/models/'+name)+'.glb'
   const revision=['vault/changing_lockers','vault/changing_vanity','vault/changing_bench','vault/changing_rack'].includes(name)?'?v=5':''
   models.set(name,loader.loadAsync(assetPath+revision).then(source=>upholster(source,name)))
  }
  models.get(name).then(({scene:source})=>{
   const obj=source.clone()
   // Both imported pendants have the ceiling plate at their local minimum Y.
   if(pendant)obj.rotateOnWorldAxis(new T.Vector3(1,0,0),Math.PI)
   if(name==='vault/wc')obj.rotateOnWorldAxis(new T.Vector3(1,0,0),Math.PI/2)
   if(name==='vault/changing_rack')obj.rotateOnWorldAxis(new T.Vector3(1,0,0),Math.PI/2)
   const box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
   const group=new T.Group()
   group.add(obj)
   obj.position.sub(new T.Vector3(center.x,pendant?box.max.y:box.min.y,center.z))
   const aligned=['vault/notebook','vault/journals','vault/wc','vault/shower','vault/coffee'].includes(name)
   group.rotation.y=yaw+(!aligned&&size.z>size.x*1.2?Math.PI/2:0)
   group.scale.setScalar(width/Math.max(size.x,size.z))
   group.position.set((x-690)/ppm,y,(z-510)/ppm)
   addModel(group,name+':'+Math.floor(x/115)+':'+Math.floor(z/100))
   scene.userData.revision++
   renderer.shadowMap.needsUpdate=true
  }).catch(err=>{console.error(err);T.DefaultLoadingManager.itemError(name)})
 }
 place.update=update
 return place
}

// Low planting against the perimeter. Full trees are imported as separate models.
export function grove(scene,ppm){
 let seed=34
 function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
 const c=document.createElement('canvas');c.width=c.height=512
 const g=c.getContext('2d')
 function twig(x,y,a,len,n){
  const X=x+Math.cos(a)*len,Y=y+Math.sin(a)*len
  g.strokeStyle='#544533';g.lineWidth=n*1.4
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()
  if(n>0){
   for(let i=-1;i<=1;i++)twig(X,Y,a+i*.62+rnd()*.4-.2,len*.68,n-1)
  }else for(let j=0;j<13;j++){
   g.fillStyle='hsl('+(70+rnd()*35)+',38%,'+(18+rnd()*35)+'%)'
   g.beginPath();g.ellipse(X+rnd()*50-25,Y+rnd()*50-25,4,10,rnd()*3,0,7);g.fill()
  }
 }
 twig(256,510,-1.57,143,5)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const leaves=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:.37})
 const poses=[],o=new T.Object3D()
 for(const z of [750,790])for(let x=80;x<1320;x+=7){
  if(z>700&&Math.abs(x-690)<96)continue
  o.position.set((x-690)/ppm,.25+rnd()*.55,(z-510)/ppm+rnd())
  o.rotation.set(.2,rnd()*2,0)
  o.scale.setScalar(1.2+rnd());o.updateMatrix();poses.push(o.matrix.clone())
 }
 for(const x of [147,1240])for(let z=340;z<710;z+=6){
  o.position.set((x-690)/ppm+rnd(),.55+rnd()*.4,(z-510)/ppm)
  o.rotation.set(.12,Math.PI/2+rnd()-.5,.25*rnd())
  o.scale.setScalar(1.6+rnd());o.updateMatrix();poses.push(o.matrix.clone())
 }
 const mesh=new T.InstancedMesh(new T.PlaneGeometry(),leaves,poses.length)
 poses.forEach((m,i)=>mesh.setMatrixAt(i,m))
 mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh)
}


