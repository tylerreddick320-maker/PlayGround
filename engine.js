import * as THREE from 'three';

let renderer, scene, camera, raf, runRef, updateCallback, last = 0;
let worldCars = [], playerMesh;
const TRACK_HALF_WIDTH = 6.5;

function normalizeProgress(v) { return ((v % 1) + 1) % 1; }

function trackPoint(t) {
  t = normalizeProgress(t);
  const a = t * Math.PI * 2;
  const shape = runRef.track.shape;
  let x, z;
  if (shape === 'road') {
    const pts = [[-40,-28],[8,-34],[32,-27],[40,-10],[32,-2],[20,0],[27,18],[9,31],[-8,25],[-12,13],[-31,15],[-40,1],[-26,-7],[-30,-20]];
    const idx = t * pts.length, k = Math.floor(idx), f = idx - k;
    const p0 = pts[(k - 1 + pts.length) % pts.length], p1 = pts[k % pts.length];
    const p2 = pts[(k + 1) % pts.length], p3 = pts[(k + 2) % pts.length];
    const cat = (v0,v1,v2,v3) => .5*((2*v1)+(-v0+v2)*f+(2*v0-5*v1+4*v2-v3)*f*f+(-v0+3*v1-3*v2+v3)*f*f*f);
    x = cat(p0[0],p1[0],p2[0],p3[0]); z = cat(p0[1],p1[1],p2[1],p3[1]);
  } else {
    let rx = 42, rz = 29;
    if (shape === 'tri') { x = rx*Math.cos(a)+8*Math.cos(2*a); z = rz*Math.sin(a)+3*Math.sin(2*a); }
    else if (shape === 'quad') { x = rx*Math.cos(a); z = rz*Math.sin(a)*(.85+.15*Math.cos(4*a)); }
    else if (shape === 'egg') { rx *= 1+.16*Math.cos(a); x=rx*Math.cos(a); z=rz*Math.sin(a); }
    else if (shape === 'street') { x=40*Math.cos(a)+7*Math.cos(3*a); z=31*Math.sin(a)+4*Math.sin(2*a); }
    else { x=rx*Math.cos(a); z=rz*Math.sin(a); }
    if (runRef.track.type === 'short') { x *= .79; z *= .81; }
  }
  return new THREE.Vector3(x,0,z);
}

function pointAt(t, offset = 0) {
  t = normalizeProgress(t);
  const p = trackPoint(t);
  const d = trackPoint(t+.001).sub(trackPoint(t-.001)).normalize();
  const side = new THREE.Vector3(-d.z,0,d.x);
  return p.addScaledVector(side,offset);
}

function ribbonGeometry(width, y = 0) {
  const verts=[], indices=[], n=500;
  for (let i=0;i<=n;i++) {
    const t=i/n, l=pointAt(t,-width/2), r=pointAt(t,width/2);
    verts.push(l.x,y,l.z,r.x,y,r.z);
    if (i<n) { const k=i*2; indices.push(k,k+1,k+2,k+1,k+3,k+2); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3)); g.setIndex(indices); g.computeVertexNormals(); return g;
}

function carMesh(color,isPlayer=false) {
  const group=new THREE.Group();
  const paint=new THREE.MeshStandardMaterial({color:new THREE.Color(color),metalness:.18,roughness:.38});
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.35,.78,4.6),paint); body.position.y=.77; body.castShadow=true; group.add(body);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(2.24,.24,1.15),paint); nose.position.set(0,1.08,1.3); nose.castShadow=true; group.add(nose);
  const rear=new THREE.Mesh(new THREE.BoxGeometry(2.28,.32,.72),paint); rear.position.set(0,1.12,-1.78); group.add(rear);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.72,.72,1.62),new THREE.MeshStandardMaterial({color:0x1d2b34,roughness:.3,metalness:.1})); roof.position.set(0,1.42,-.18); roof.castShadow=true; group.add(roof);
  const windowMat=new THREE.MeshStandardMaterial({color:0x91bcc9,transparent:true,opacity:.82,roughness:.12,metalness:.3});
  const windscreen=new THREE.Mesh(new THREE.BoxGeometry(1.62,.5,.08),windowMat); windscreen.position.set(0,1.42,.67); windscreen.rotation.x=-.42; group.add(windscreen);
  const spoiler=new THREE.Mesh(new THREE.BoxGeometry(2.5,.09,.35),new THREE.MeshStandardMaterial({color:0x111517,metalness:.3,roughness:.5})); spoiler.position.set(0,1.42,-2.05); group.add(spoiler);
  for(const x of [-1.2,1.2]) for(const z of [-1.48,1.48]) {
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,16),new THREE.MeshStandardMaterial({color:0x101212,roughness:.88})); wheel.rotation.z=Math.PI/2; wheel.position.set(x,.53,z); wheel.castShadow=true; group.add(wheel);
  }
  group.scale.setScalar(isPlayer?1.07:.94); return group;
}

function addTrack() {
  scene=new THREE.Scene(); scene.background=new THREE.Color('#91adbc'); scene.fog=new THREE.Fog('#91adbc',95,240);
  camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);
  renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,1.6)); renderer.setSize(innerWidth,innerHeight);
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace;
  document.querySelector('#gameMount').replaceChildren(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xddeeff,0x27351d,2.2));
  const sun=new THREE.DirectionalLight(0xffefcf,2.4); sun.position.set(-35,75,-20); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,600),new THREE.MeshStandardMaterial({color:0x547d44,roughness:1})); ground.rotation.x=-Math.PI/2; ground.position.y=-.25; ground.receiveShadow=true; scene.add(ground);
  const road=new THREE.Mesh(ribbonGeometry(TRACK_HALF_WIDTH*2),new THREE.MeshStandardMaterial({color:0x343a3e,roughness:.88,side:THREE.DoubleSide})); road.receiveShadow=true; scene.add(road);
  for(const side of [-1,1]) {
    const edge=new THREE.Mesh(ribbonGeometry(.42),new THREE.MeshBasicMaterial({color:side<0?0xb8bec0:0xe9e8df,side:THREE.DoubleSide})); edge.position.y=.045; scene.add(edge);
    for(let i=0;i<100;i+=2) {
      const p=pointAt(i/100,side*8.5), box=new THREE.Mesh(new THREE.BoxGeometry(1.4,.14,1.4),new THREE.MeshStandardMaterial({color:i%4===0?0xe7e5df:0xd33c32})); box.position.copy(p); box.position.y=.12; box.castShadow=true; scene.add(box);
    }
  }
  for(let i=0;i<80;i++) {
    const t=i/80,p=pointAt(t,-1.6),d=trackPoint(t+.002).sub(trackPoint(t-.002));
    const dash=new THREE.Mesh(new THREE.BoxGeometry(.22,.035,2.1),new THREE.MeshBasicMaterial({color:0xbec3bd})); dash.position.set(p.x,.055,p.z); dash.rotation.y=Math.atan2(d.x,d.z); scene.add(dash);
  }
  const standMat=new THREE.MeshStandardMaterial({color:0x596a72,roughness:.9});
  for(let i=0;i<18;i++) {
    const t=i/18,p=pointAt(t,19), stand=new THREE.Mesh(new THREE.BoxGeometry(14,3.4,5),standMat); stand.position.set(p.x,1.6,p.z); stand.rotation.y=-Math.atan2(trackPoint(t+.01).z-trackPoint(t-.01).z,trackPoint(t+.01).x-trackPoint(t-.01).x); stand.castShadow=true; scene.add(stand);
  }
  worldCars=[]; for(const d of runRef.entrants) { const car=carMesh(d.color,d.isPlayer); car.userData.driver=d; scene.add(car); worldCars.push(car); if(d.isPlayer)playerMesh=car; }
  window.addEventListener('resize',resize); placeCars();
}

function resize(){ if(renderer){ renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); } }

function placeCars() {
  const p=runRef.player;
  for(const car of worldCars) {
    const d=car.userData.driver, progress=d.progress||0;
    const offset=d.isPlayer?runRef.offset:(d.lane||0);
    const pos=pointAt(progress,offset); car.position.set(pos.x,.02,pos.z);
    const tangent=trackPoint(progress+.002).sub(trackPoint(progress-.002)).normalize();
    car.rotation.y=Math.atan2(tangent.x,tangent.z)+((d.steerYaw||0)*.18);
    if(d.isPlayer) {
      const speedKmh=Math.max(0,(d.speedMps||0)*2.236936);
      const cameraBack=.014+(speedKmh/200)*.012;
      const back=pointAt(progress-cameraBack,offset), aim=pointAt(progress+.024+(speedKmh/200)*.018,offset);
      camera.position.lerp(new THREE.Vector3(back.x,8.3+(speedKmh/200)*1.2,back.z),.12);
      camera.lookAt(aim.x,1.1,aim.z);
    }
  }
}

function lapLengthMeters(track) { return track.length * 1609.344; }

function targetTopSpeed(track) {
  if(track.type==='superspeedway') return 86.4 + (runRef.track.bank||28)*.12;
  if(track.type==='intermediate') return 78.0;
  if(track.type==='short') return 48.0 + (runRef.track.length||.5)*18;
  if(track.type==='road') return 61.0 + (runRef.track.length||3)*2;
  return 68.0;
}

function raceTick(now) {
  if(!runRef)return;
  const dt=Math.min(.05,(now-last)/1000||.016); last=now;
  if(!runRef.paused&&!runRef.finished) {
    const p=runRef.player, s=runRef.controls;
    const lapLength=lapLengthMeters(runRef.track);
    p.speedMps=p.speedMps||0; p.distanceM=p.distanceM||0;
    p.tire=p.tire??100; p.fuel=p.fuel??100; p.damage=p.damage||0;

    const steer=(s.right?1:0)-(s.left?1:0);
    const tireGrip=THREE.MathUtils.clamp(.72+p.tire/250-p.damage/180,.38,1);
    const speedMph=p.speedMps*2.236936;
    p.steerRate=THREE.MathUtils.lerp(p.steerRate||0,steer,.10*(1-Math.min(.55,speedMph/300)));
    p.steerYaw=(p.steerYaw||0)+(p.steerRate||0)*dt*(.42+speedMph/130);
    p.steerYaw*=Math.pow(.42,dt);
    const curveLoad=Math.abs(p.steerYaw)*(p.speedMps*p.speedMps/85);
    if(curveLoad>12*tireGrip) p.speedMps*=Math.pow(.985,dt*12);

    runRef.offset=THREE.MathUtils.clamp(runRef.offset+(p.steerYaw*dt*3.4)+(p.steerRate||0)*speedMph*.008*dt,-TRACK_HALF_WIDTH,TRACK_HALF_WIDTH);
    p.lane=runRef.offset;

    const drafting=runRef.entrants.some(d=>d!==p&&!d.finished&&Math.abs(d.progress-p.progress)<.018&&Math.abs((d.lane||0)-runRef.offset)<5);
    const throttle=s.throttle?1:0;
    const mass=1540+p.fuel*0.72;
    const engineForce=throttle*(258000/(1+p.speedMps*.95))*(.72+(p.skill-75)*.0018)*(p.damage>70?.72:1);
    const aero=.47*1.225*0.68*p.speedMps*p.speedMps;
    const rolling=0.012*mass*9.81*(1+p.tireDamageRate||0);
    const brakeForce=s.brake?56000:0;
    const draftingForce=drafting?8500:0;
    const force=engineForce-aero-rolling-brakeForce+draftingForce;
    p.speedMps=THREE.MathUtils.clamp(p.speedMps+(force/mass)*dt,0,targetTopSpeed(runRef.track)*.44704*(.84+p.tire/625-p.damage/400)*(drafting?1.025:1));

    const offTrack=Math.abs(runRef.offset)>TRACK_HALF_WIDTH*.96;
    if(offTrack){ p.speedMps*=Math.max(.82,1-dt*.38); p.damage=Math.min(100,p.damage+dt*.22); runRef.message=runRef.elapsed%1>.7?'OFF TRACK — EASE OFF AND FIND THE LINE':runRef.message; }

    p.distanceM+=p.speedMps*dt;
    p.progress=(p.distanceM/lapLength);

    const wear=(.018+(p.speedMps/300)*.025)*(offTrack?1.8:1)*(1+p.damage/160);
    p.tire=Math.max(0,p.tire-dt*wear);
    p.fuel=Math.max(0,p.fuel-dt*(.009+(p.speedMps/100)*.012));

    for(const d of runRef.entrants) {
      if(d.isPlayer||d.finished)continue;
      d.tire=d.tire??100; d.speedMps=d.speedMps||0;
      d.progress=d.progress||0;
      const trackPace=d[runRef.track.type]||d.skill||78;
      const targetMps=targetTopSpeed(runRef.track)*.44704*(.88+(trackPace-78)*.0023)*(.94+d.tire/1500);
      const rivalBonus=d.name==='Ty Reddick'?1.018:1;
      d.speedMps=THREE.MathUtils.lerp(d.speedMps,targetMps*rivalBonus,.018*(.6+d.consistency/200));

      const baseLane=Math.sin(d.progress*Math.PI*2+d.number*.63)*4.8;
      let targetLane=baseLane;
      const ahead=runRef.entrants.filter(q=>q!==d&&!q.finished&&q.progress>d.progress&&q.progress-d.progress<.012);
      if(ahead.length) targetLane=baseLane+(d.number%2?2.4:-2.4);
      d.lane=(d.lane??baseLane)+THREE.MathUtils.clamp(targetLane-(d.lane??baseLane),-1,1)*dt*(.7+d.overtaking/100);
      d.distanceM=(d.distanceM||d.progress*lapLength)+d.speedMps*dt;
      d.progress=d.distanceM/lapLength;
      d.tire=Math.max(0,d.tire-dt*.016*(1+(d.name==='Ty Reddick'?.3:0))); d.damage=d.damage||0;
      if(d.progress>=runRef.laps){ d.finished=true; d.finishTime=runRef.elapsed+dt; }
    }

    runRef.elapsed+=dt;

    for(const d of runRef.entrants) {
      if(d.isPlayer||d.finished)continue;
      const longitudinal=p.progress-d.progress;
      const lateral=Math.abs(p.lane-(d.lane||0));
      if(Math.abs(longitudinal)<.006 && lateral<2.15) {
        p.speedMps=Math.max(0,p.speedMps-dt*12); d.speedMps=Math.max(0,d.speedMps-dt*4);
        p.damage=Math.min(100,p.damage+dt*5); d.damage=Math.min(100,(d.damage||0)+dt*3);
        const overlap=(2.15-lateral)*.5;
        if(p.lane<=d.lane)runRef.offset-=overlap*dt*8;else runRef.offset+=overlap*dt*8;
        runRef.offset=THREE.MathUtils.clamp(runRef.offset,-TRACK_HALF_WIDTH,TRACK_HALF_WIDTH);
        runRef.message='WHEEL CONTACT — PROTECT THE CAR';
      }
    }

    if(p.fuel<=0)runRef.message='OUT OF FUEL — PIT FOR SERVICE';
    else if(p.tire<18)runRef.message='TIRES FALLING OFF — PIT WINDOW OPEN';
    if(p.damage>82&&Math.random()<dt*.08)runRef.message='HEAVY DAMAGE — PIT SERVICE ADVISED';

    p.speed=p.speedMps*2.236936;
    if(p.progress>=runRef.laps) {
      p.finished=true; p.finishTime=runRef.elapsed; runRef.finished=true;
      if(runRef.onFinish)runRef.onFinish(); return;
    }
  }
  placeCars(); if(updateCallback)updateCallback(runRef);
  renderer.render(scene,camera); raf=requestAnimationFrame(raceTick);
}

export function startRaceEngine(run,onUpdate){ stopRaceEngine(); runRef=run; updateCallback=onUpdate; last=performance.now();
  const lap=lapLengthMeters(run.track);
  for(let i=0;i<run.entrants.length;i++) { const d=run.entrants[i]; d.progress=d.progress||0; d.distanceM=d.progress*lap; d.speedMps=d.speedMps||0; d.tire=d.tire??100; d.fuel=d.fuel??100; d.damage=d.damage||0; d.lane=d.isPlayer?0:(i%3-1)*3.35; }
  run.player.progress=0; run.player.distanceM=0; run.player.speedMps=0; run.offset=0; run.player.lane=0;
  addTrack(); raf=requestAnimationFrame(raceTick);
}

export function stopRaceEngine(){ if(raf)cancelAnimationFrame(raf); if(renderer){renderer.dispose();renderer.domElement.remove();} renderer=null; scene=null; runRef=null; raf=0; }
