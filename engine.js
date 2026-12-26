import * as THREE from 'three';
let renderer,scene,camera,curve,worldCars=[],playerMesh,raf,runRef,updateCallback,trackWidth=13, last=0;
function trackPoint(t){t=((t%1)+1)%1;let a=t*Math.PI*2,x,z,shape=runRef.track.shape;if(shape==='road'){let pts=[[-40,-28],[8,-34],[32,-27],[40,-10],[32,-2],[20,0],[27,18],[9,31],[-8,25],[-12,13],[-31,15],[-40,1],[-26,-7],[-30,-20]],idx=t*pts.length,k=Math.floor(idx),f=idx-k,p0=pts[(k-1+pts.length)%pts.length],p1=pts[k%pts.length],p2=pts[(k+1)%pts.length],p3=pts[(k+2)%pts.length],cat=(v0,v1,v2,v3)=>.5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f);x=cat(p0[0],p1[0],p2[0],p3[0]);z=cat(p0[1],p1[1],p2[1],p3[1]);}else{let rx=42,rz=29;if(shape==='tri'){x=rx*Math.cos(a)+8*Math.cos(2*a);z=rz*Math.sin(a)+3*Math.sin(2*a);}else if(shape==='quad'){x=rx*Math.cos(a);z=rz*Math.sin(a)*(.85+.15*Math.cos(4*a));}else if(shape==='egg'){rx*=1+.16*Math.cos(a);x=rx*Math.cos(a);z=rz*Math.sin(a);}else if(shape==='street'){x=40*Math.cos(a)+7*Math.cos(3*a);z=31*Math.sin(a)+4*Math.sin(2*a);}else{x=rx*Math.cos(a);z=rz*Math.sin(a);}if(runRef.track.type==='short'){x*=.79;z*=.81;}}return new THREE.Vector3(x,0,z);}
function pointAt(t,offset=0){let p=trackPoint(t),d=trackPoint(t+.001).sub(trackPoint(t-.001)).normalize(),side=new THREE.Vector3(-d.z,0,d.x);return p.addScaledVector(side,offset);}
function ribbonGeometry(width,y=0){let verts=[],indices=[],n=500;for(let i=0;i<=n;i++){let t=i/n,l=pointAt(t,-width/2),r=pointAt(t,width/2);verts.push(l.x,y,l.z,r.x,y,r.z);if(i<n){let k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();return g;}
function carMesh(color,isPlayer=false){let group=new THREE.Group(),bodyMat=new THREE.MeshStandardMaterial({color:new THREE.Color(color),metalness:.12,roughness:.55});let body=new THREE.Mesh(new THREE.BoxGeometry(2.35,.78,4.6),bodyMat);body.position.y=.77;body.castShadow=true;group.add(body);let hood=new THREE.Mesh(new THREE.BoxGeometry(2.24,.23,1.1),new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.79)}));hood.position.set(0,1.18,1.25);group.add(hood);let roof=new THREE.Mesh(new THREE.BoxGeometry(1.7,.8,1.65),new THREE.MeshStandardMaterial({color:0x25333c,metalness:.1,roughness:.35}));roof.position.set(0,1.45,-.18);group.add(roof);let wind=new THREE.Mesh(new THREE.BoxGeometry(1.62,.55,.1),new THREE.MeshStandardMaterial({color:0x8eb2c3,metalness:.25,roughness:.16,transparent:true,opacity:.84}));wind.position.set(0,1.51,.68);wind.rotation.x=-.42;group.add(wind);let stripe=new THREE.Mesh(new THREE.BoxGeometry(.14,.025,3.7),new THREE.MeshStandardMaterial({color:0xf2e8d2}));stripe.position.set(0,1.18,-.06);group.add(stripe);for(let x of [-1.2,1.2])for(let z of [-1.48,1.48]){let wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.31,12),new THREE.MeshStandardMaterial({color:0x111314,roughness:.9}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.53,z);group.add(wheel);}group.scale.setScalar(isPlayer?1.07:.94);return group;}
function addTrack(){scene=new THREE.Scene();scene.background=new THREE.Color('#91adbc');scene.fog=new THREE.Fog('#91adbc',95,240);camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;document.querySelector('#gameMount').replaceChildren(renderer.domElement);scene.add(new THREE.HemisphereLight(0xcfe6ff,0x27351d,2));let sun=new THREE.DirectionalLight(0xffefcf,2.1);sun.position.set(-35,75,-20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);let ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0x547d44,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.25;scene.add(ground);let road=new THREE.Mesh(ribbonGeometry(trackWidth),new THREE.MeshStandardMaterial({color:0x333a40,roughness:.92,side:THREE.DoubleSide}));road.receiveShadow=true;scene.add(road);
for(let side of [-1,1]){let edge=new THREE.Mesh(ribbonGeometry(.42),new THREE.MeshBasicMaterial({color:side<0?0xb8bec0:0xe9e8df,side:THREE.DoubleSide}));edge.position.y=.045;scene.add(edge);for(let i=0;i<100;i+=2){let p=pointAt(i/100,side*8.5),box=new THREE.Mesh(new THREE.BoxGeometry(1.4,.14,1.4),new THREE.MeshStandardMaterial({color:i%4===0?0xe7e5df:0xd33c32}));box.position.copy(p);box.position.y=.12;scene.add(box);}}
for(let i=0;i<80;i++){let t=i/80,p=pointAt(t,-1.6),dash=new THREE.Mesh(new THREE.BoxGeometry(.22,.035,2.1),new THREE.MeshBasicMaterial({color:0xbec3bd})),d=trackPoint(t+.002).sub(trackPoint(t-.002));dash.position.set(p.x,.055,p.z);dash.rotation.y=Math.atan2(d.x,d.z);scene.add(dash);}let standMat=new THREE.MeshStandardMaterial({color:0x596a72,roughness:.9});for(let i=0;i<18;i++){let t=i/18,p=pointAt(t,19),stand=new THREE.Mesh(new THREE.BoxGeometry(14,3.4,5),standMat);stand.position.set(p.x,1.6,p.z);stand.rotation.y=-Math.atan2(trackPoint(t+.01).z-trackPoint(t-.01).z,trackPoint(t+.01).x-trackPoint(t-.01).x);scene.add(stand);}
worldCars=[];for(let d of runRef.entrants){let car=carMesh(d.color,d.isPlayer);car.userData.driver=d;scene.add(car);worldCars.push(car);if(d.isPlayer)playerMesh=car;}window.addEventListener('resize',resize);placeCars();}
function resize(){if(renderer){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}}
function placeCars(){let p=runRef.player;for(let i=0;i<worldCars.length;i++){let car=worldCars[i],d=car.userData.driver,progress=d.progress||0,offset=d.isPlayer?runRef.offset:((i%3)-1)*3.35,pos=pointAt(progress,offset);car.position.set(pos.x,0,pos.z);let tangent=trackPoint(progress+.002).sub(trackPoint(progress-.002)).normalize();car.rotation.y=Math.atan2(tangent.x,tangent.z);if(d.isPlayer){let back=pointAt(progress-.014,offset),aim=pointAt(progress+.024,offset);camera.position.set(back.x,8.3,back.z);camera.lookAt(aim.x,1.1,aim.z);}}}
function raceTick(now){
 if(!runRef)return;
 let dt=Math.min(.1,(now-last)/1000||.016);last=now;
 if(!runRef.paused&&!runRef.finished){
  let p=runRef.player,s=runRef.controls,speed=p.speed||0;
  let grip=THREE.MathUtils.clamp(.72+(p.tire/100)*.28-(p.damage/100)*.35,.42,1);
  let max=runRef.track.type==='superspeedway'?95:runRef.track.type==='road'?78:runRef.track.type==='short'?70:86;
  let steer=(s.right?1:0)-(s.left?1:0);let steerGain=(7.4-speed*.026)*grip;
  runRef.offset=THREE.MathUtils.clamp(runRef.offset+steer*steerGain*dt,-10.5,10.5);
  let drafting=runRef.entrants.some(d=>d!==p&&!d.finished&&Math.abs(d.progress-p.progress)<.022&&Math.abs((d.lane||0)-runRef.offset)<5.2);
  let accel=s.throttle?(30+(p.skill-75)*.12):(-8-speed*.04);if(s.brake)accel-=58;
  accel-=4+speed*.028+(runRef.track.bank||10)*.018;
  if(drafting)accel+=7;
  speed=THREE.MathUtils.clamp(speed+accel*dt,0,max*grip+(drafting?5:0));
  p.speed=speed;p.lane=runRef.offset;
  let offTrack=Math.abs(runRef.offset)>6.25;
  if(offTrack){p.speed*=Math.max(.88,1-dt*.46);p.damage=Math.min(100,p.damage+dt*.28);if(Math.random()<dt*.10)runRef.message='OFF TRACK — EASE OFF AND FIND THE LINE';}
  let fuelPenalty=p.fuel<=0?0.55:1,wear=1+(offTrack?1.4:0)+(p.damage/100)*.45;
  p.tire=Math.max(0,p.tire-dt*(.035+(speed/100)*.055)*wear);p.fuel=Math.max(0,p.fuel-dt*(.012+(speed/145)*.012));
  if(p.fuel<=0)runRef.message='OUT OF FUEL — PIT FOR SERVICE';
  else if(p.tire<18)runRef.message='TIRES FALLING OFF — PIT WINDOW OPEN';
  let lapRate=(p.speed/82)*.044*grip*fuelPenalty*(runRef.track.type==='road'?(.82+(p.road||80)*.002):1)*(runRef.track.type==='short'?(.9+(p.short||80)*.0011):1);
  p.progress+=lapRate*dt;

  for(let d of runRef.entrants){
   if(d.isPlayer||d.finished)continue;
   let trackSkill=d[runRef.track.type]||d.skill||78;
   let pace=.030+(trackSkill-78)*.00032+(d.consistency-75)*.00012+(d.tireManagement-70)*.000045;
   let wash=Math.sin(now*.00012+d.number*1.71)*.00105;
   let aiDraft=runRef.entrants.some(q=>q!==d&&!q.finished&&q.progress>d.progress&&q.progress-d.progress<.018&&Math.abs((q.lane||0)-(d.lane||0))<5);
   if(aiDraft&&runRef.track.type==='superspeedway')pace+=.0012;
   if(d.tire==null)d.tire=100;d.tire=Math.max(0,d.tire-dt*.018);
   pace*=.91+d.tire/1000;
   let targetLane=Math.sin(d.progress*Math.PI*2+(d.number||1)*.63)*4.8;
   if(aiDraft)targetLane+=(d.number%2?1:-1)*3.4;
   d.lane=(d.lane||targetLane)+((targetLane)-(d.lane||targetLane))*Math.min(1,dt*(.55+(d.overtaking||70)/100));
   d.progress+=pace*dt;
   if(d.progress>=runRef.laps){d.finished=true;d.finishTime=runRef.elapsed+dt;}
   d.progress+=wash*dt;
  }
  runRef.elapsed+=dt;

  for(let d of runRef.entrants){
   if(d.isPlayer||d.finished)continue;
   let along=Math.abs(d.progress-p.progress),side=Math.abs((d.lane||0)-p.lane);
   if(along<.0065&&side<2.15){
    p.speed=Math.max(0,p.speed-22*dt);d.progress=Math.max(0,d.progress-.0008);
    p.damage=Math.min(100,p.damage+dt*5.5);d.damage=Math.min(100,(d.damage||0)+dt*3.5);
    runRef.message='WHEEL CONTACT — PROTECT THE CAR';
   }
  }
  if(p.damage>82&&Math.random()<dt*.08)runRef.message='HEAVY DAMAGE — PIT SERVICE ADVISED';
  if(p.progress>=runRef.laps){
   p.finished=true;p.finishTime=runRef.elapsed;runRef.finished=true;
   if(runRef.onFinish)runRef.onFinish();
   return;
  }
 }
 placeCars();if(updateCallback)updateCallback(runRef);renderer.render(scene,camera);raf=requestAnimationFrame(raceTick);
}
export function startRaceEngine(run,onUpdate){stopRaceEngine();runRef=run;updateCallback=onUpdate;last=performance.now();addTrack();raf=requestAnimationFrame(raceTick);}
export function stopRaceEngine(){if(raf)cancelAnimationFrame(raf);if(renderer){renderer.dispose();renderer.domElement.remove();}renderer=null;scene=null;runRef=null;}
