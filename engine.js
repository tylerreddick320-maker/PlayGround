import * as THREE from 'three';
import { geometryForTrack } from './track-geometry.js';

let renderer, scene, camera, raf, runRef, updateCallback, last = 0;
let worldCars = [], playerMesh, trackGeometry;
const LEGACY_ROAD_WIDTH = 34;
const CAR_HALF_WIDTH = 1.25;
let chaseMode='close';
const CHASE_MODES={close:{distance:4.8,height:3.15,side:.12,look:.026},standard:{distance:7.1,height:4.25,side:.25,look:.032},distant:{distance:10.8,height:6.1,side:.42,look:.040}};

function normalizeProgress(v) { return ((v % 1) + 1) % 1; }
function roadWidth() { return trackGeometry?.spec.width || (runRef?.track?.type === 'road' ? 30 : LEGACY_ROAD_WIDTH); }
function racingLimit() { return roadWidth() / 2 - CAR_HALF_WIDTH; }

function trackPoint(t) { return trackGeometry.getTrackSample(normalizeProgress(t) * trackGeometry.length).position; }
function sampleFrame(t, offset = 0) { return trackGeometry.sampleFrame(normalizeProgress(t), offset); }
function pointAt(t, offset = 0) { return sampleFrame(t, offset).position; }
function ribbonGeometry(width, y = 0, from = 0, to = 1, offset = 0) {
  return trackGeometry.createRibbonGeometry(width, offset, from, to, y);
}

function carMesh(color,isPlayer=false,driver=null) {
  const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:new THREE.Color(color),metalness:.22,roughness:.34});
  const body=new THREE.Mesh(new THREE.BoxGeometry(2.25,.78,4.55),paint);body.position.y=.76;body.castShadow=true;g.add(body);
  const nose=new THREE.Mesh(new THREE.BoxGeometry(2.15,.25,1.12),paint);nose.position.set(0,1.05,1.28);g.add(nose);
  const rear=new THREE.Mesh(new THREE.BoxGeometry(2.18,.32,.72),paint);rear.position.set(0,1.1,-1.75);g.add(rear);
  const roof=new THREE.Mesh(new THREE.BoxGeometry(1.68,.72,1.58),new THREE.MeshStandardMaterial({color:0x18242b,roughness:.28,metalness:.12}));roof.position.set(0,1.38,-.16);g.add(roof);
  const windowMat=new THREE.MeshStandardMaterial({color:0x8eb3bd,transparent:true,opacity:.82,metalness:.22,roughness:.12});
  const windshield=new THREE.Mesh(new THREE.BoxGeometry(1.58,.48,.08),windowMat);windshield.position.set(0,1.38,.65);windshield.rotation.x=-.42;g.add(windshield);
  const spoiler=new THREE.Mesh(new THREE.BoxGeometry(2.42,.09,.34),new THREE.MeshStandardMaterial({color:0x101212,metalness:.32}));spoiler.position.set(0,1.38,-2.02);g.add(spoiler);
  for(const x of [-1.16,1.16])for(const z of [-1.46,1.46]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.48,.48,.32,18),new THREE.MeshStandardMaterial({color:0x0d1010,roughness:.9}));w.rotation.z=Math.PI/2;w.position.set(x,.53,z);w.castShadow=true;g.add(w)}
  const number=String(driver?.number||'');
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle=isPlayer?'#d9ff55':'#eef3f6';ctx.fillRect(12,8,232,112);ctx.fillStyle='#090d12';ctx.font='900 94px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(number,128,68);
  const decal=new THREE.Mesh(new THREE.PlaneGeometry(1.62,.81),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));decal.position.set(0,1.08,2.29);decal.rotation.x=-Math.PI/2;g.add(decal);
  if(isPlayer){const beacon=new THREE.Mesh(new THREE.RingGeometry(.18,.38,20),new THREE.MeshBasicMaterial({color:0xd9ff55,side:THREE.DoubleSide,transparent:true,opacity:.92}));beacon.position.set(0,3.15,0);beacon.rotation.x=-Math.PI/2;g.add(beacon)}
  g.scale.setScalar(isPlayer?1.07:.94);return g;
}

function addTrack() {
  scene=new THREE.Scene();scene.background=new THREE.Color('#91adbc');scene.fog=new THREE.Fog('#91adbc',150,340);
  camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,600);
  const lowPower=matchMedia('(max-width: 800px), (prefers-reduced-motion: reduce)').matches;
  renderer=new THREE.WebGLRenderer({antialias:!lowPower,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,lowPower?1.25:1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=!lowPower;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;
  document.querySelector('#gameMount').replaceChildren(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe6f1ff,0x36502a,2.2));
  const sun=new THREE.DirectionalLight(0xffefcf,2.5);sun.position.set(-45,90,-30);sun.castShadow=!lowPower;sun.shadow.mapSize.set(lowPower?1024:2048,lowPower?1024:2048);scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshStandardMaterial({color:0x557f43,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-.25;ground.receiveShadow=true;scene.add(ground);
  const road=new THREE.Mesh(ribbonGeometry(roadWidth()),new THREE.MeshStandardMaterial({color:0x343a3e,roughness:.88,side:THREE.DoubleSide}));road.receiveShadow=true;scene.add(road);
  for(const side of [-1,1]){
    const edge=new THREE.Mesh(ribbonGeometry(.42),new THREE.MeshBasicMaterial({color:side<0?0xbfc6c7:0xe9e8df,side:THREE.DoubleSide}));edge.position.y=.065;scene.add(edge);
    for(let i=0;i<140;i++){
      const t=i/140,p=pointAt(t,side*(roadWidth()/2+1.15)),box=new THREE.Mesh(new THREE.BoxGeometry(.55,.48,1.7),new THREE.MeshStandardMaterial({color:i%2?0xd5dde0:0xb33b32,metalness:.12,roughness:.6}));box.position.set(p.x,.24,p.z);box.castShadow=true;scene.add(box);
    }
  }
  for(let i=0;i<110;i++){
    const t=i/110,p=pointAt(t,-5.8),d=trackPoint(t+.002).sub(trackPoint(t-.002)).normalize();
    const dash=new THREE.Mesh(new THREE.BoxGeometry(.18,.035,2.7),new THREE.MeshBasicMaterial({color:0xc5c9c3}));dash.position.set(p.x,.055,p.z);dash.rotation.y=Math.atan2(d.x,d.z);scene.add(dash);
  }
  // Pit road and walls follow the authored centerline when a venue-specific geometry exists.
  const pit=new THREE.Mesh(ribbonGeometry(5, .03, trackGeometry?.spec.pitLane?.start ?? 0.0, trackGeometry?.spec.pitLane?.end ?? 0.12, trackGeometry?.spec.pitLane?.offset ?? roadWidth()/2+7),new THREE.MeshStandardMaterial({color:0x252d31,roughness:.9,side:THREE.DoubleSide}));scene.add(pit);
  const standMat=new THREE.MeshStandardMaterial({color:0x56666d,roughness:.85});
  for(let i=0;i<24;i++){const t=i/24,p=pointAt(t,roadWidth()/2+7.5),stand=new THREE.Mesh(new THREE.BoxGeometry(9,3.8,4.8),standMat);stand.position.set(p.x,1.65,p.z);const d=trackPoint(t+.01).sub(trackPoint(t-.01));stand.rotation.y=Math.atan2(d.x,d.z);stand.castShadow=true;scene.add(stand)}
  worldCars=[];for(const d of runRef.entrants){const car=carMesh(d.color,d.isPlayer,d);car.userData.driver=d;scene.add(car);worldCars.push(car);if(d.isPlayer)playerMesh=car}
  window.addEventListener('resize',resize);
}

function resize(){if(renderer){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}}

function orientFromFrame(mesh, frame, steer=0) {
  const tangent = frame.tangent.clone().normalize();
  const normal = frame.surfaceNormal.clone().normalize();
  const lateral = new THREE.Vector3().crossVectors(normal, tangent).normalize();
  const matrix = new THREE.Matrix4().makeBasis(lateral, normal, tangent).multiply(new THREE.Matrix4().makeRotationY(steer));
  mesh.position.copy(frame.position);
  mesh.quaternion.setFromRotationMatrix(matrix);
}
function placeCars(initial=false){
  if(!runRef)return;
  const p=runRef.player;
  for(const car of worldCars){
    const d=car.userData.driver,progress=d.progress||0,offset=d.isPlayer?runRef.offset:(d.lane||0);
    const frame=sampleFrame(progress,offset);
    orientFromFrame(car,frame,(d.steerYaw||0)*.16);
  }
  if(playerMesh){
    const mph=Math.max(0,(p.speedMps||0)*2.236936),offset=p.lane||0,progress=p.progress||0;
    const mode=CHASE_MODES[chaseMode]||CHASE_MODES.close;
    const motion=(runRef.phase==='intro'||runRef.phase==='grid'||runRef.phase==='formation')?0:1;
    const backProgress=progress-mode.distance*.0023-Math.min(mph/3000,.012)*motion;
    const back=sampleFrame(backProgress,offset),aim=sampleFrame(progress+(mode.look*(1+mph/170))*motion,offset);
    const speedStretch=Math.min(mph*.018,3.2);
    const desired=back.position.clone()
      .addScaledVector(back.surfaceNormal,mode.height+speedStretch*.18)
      .addScaledVector(back.tangent,-mode.distance-speedStretch*.12)
      .addScaledVector(back.lateral,mode.side);
    camera.position.lerp(desired,initial?.18:(.055+Math.min(mph/260,.06)));
    const steering=(p.steerYaw||0)*Math.min(.22,mode.look*5);
    const aimPosition=aim.position.clone().addScaledVector(aim.surfaceNormal,1.05).addScaledVector(aim.lateral,steering);
    camera.up.lerp(back.surfaceNormal.clone().lerp(new THREE.Vector3(0,1,0),.45).normalize(),.12).normalize();
    camera.lookAt(aimPosition);
  }
}

function lapLengthMeters(track){return track.length*1609.344}
function targetTopSpeed(track){
  // Competitive simulation equilibrium, kept in m/s for frame-independent physics.
  if(track.type==='superspeedway') return 96;
  if(track.type==='intermediate') return 88;
  if(track.type==='short') {
    if(track.length>=.9) return 68;
    if(track.length>=.7) return 62;
    return 54;
  }
  if(track.type==='road') return 66;
  return 82;
}

function setupStartingGrid(){
  const lap=lapLengthMeters(runRef.track),entrants=runRef.entrants;
  let sorted=[...entrants].sort((a,b)=>(b.qualifying||70)-(a.qualifying||70));
  const playerRank=sorted.findIndex(d=>d.isPlayer),qual=runRef.qualifyingOrder;
  if(Array.isArray(qual)&&qual.length){const rank=new Map(qual.map((id,i)=>[id,i]));sorted.sort((a,b)=>(rank.get(a.id)??999)-(rank.get(b.id)??999))}
  else if(playerRank<0&&sorted.length){}
  for(let i=0;i<42&&i<sorted.length;i++){
    const d=sorted[i],row=Math.floor(i/2),side=i%2===0?-1:1;
    const stagger=row%2===0?0:1.6;
    const offset=THREE.MathUtils.clamp(side*(6.25+stagger),-racingLimit(),racingLimit());
    const behind=row*.018;
    d.startIndex=i;d.lane=offset;d.progress=-behind;d.distanceM=d.progress*lap;d.speedMps=0;d.started=false;
  }
  runRef.formationTime=0;runRef.phase=(runRef.phase==='intro'||runRef.phase==='grid')?runRef.phase:'formation';runRef.greenTime=-1;runRef.message=runRef.phase==='intro'?'INTRO':(runRef.phase==='grid'?'STARTING GRID':'FORMATION LAP');
  const playerIndex=sorted.findIndex(d=>d.isPlayer);runRef.player.progress=playerIndex>=0?sorted[playerIndex].progress:0;
}

function raceTick(now){
  if(!runRef)return;
  const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(!runRef.paused&&!runRef.finished){
    const p=runRef.player,s=runRef.controls,lapLength=lapLengthMeters(runRef.track);
    p.speedMps=p.speedMps||0;p.distanceM=p.distanceM||0;p.tire=p.tire??100;p.fuel=p.fuel??100;p.damage=p.damage||0;

    if(runRef.phase==='intro'||runRef.phase==='grid'){
      // Throttle and steering remain inactive until the grid confirmation launches formation.
      p.speedMps=0;p.speed=0;
    }else if(runRef.phase==='formation'){
      runRef.formationTime+=dt;
      const target=runRef.formationTime<7?12:18;
      for(const d of runRef.entrants){d.speedMps=THREE.MathUtils.lerp(d.speedMps||0,target,.035);d.distanceM=(d.distanceM||0)+d.speedMps*dt;d.progress=d.distanceM/lapLength}
      runRef.message=runRef.formationTime<7?'FORMATION LAP — HOLD POSITION':`ONE LAP TO GREEN — ${Math.max(0,Math.ceil(12-runRef.formationTime))}`;
      if(runRef.formationTime>=12){runRef.phase='green';runRef.greenTime=runRef.elapsed;runRef.message='GREEN FLAG — GO GO GO!'}
    }else{
      const steer=(s.right?1:0)-(s.left?1:0),tireGrip=THREE.MathUtils.clamp(.72+p.tire/250-p.damage/180,.38,1),speedMph=p.speedMps*2.236936;
      const steerResponse=1-Math.exp(-7.5*dt*(1-Math.min(.55,speedMph/300)));p.steerRate=THREE.MathUtils.lerp(p.steerRate||0,steer,steerResponse);p.steerYaw=(p.steerYaw||0)+(p.steerRate||0)*dt*(.42+speedMph/130);p.steerYaw*=Math.pow(.42,dt);
      runRef.offset=THREE.MathUtils.clamp(runRef.offset+(p.steerYaw*dt*3.4)+(p.steerRate||0)*speedMph*.008*dt,-racingLimit(),racingLimit());p.lane=runRef.offset;
      const drafting=runRef.entrants.some(d=>d!==p&&!d.finished&&Math.abs(d.progress-p.progress)<.018&&Math.abs((d.lane||0)-runRef.offset)<6);
      const throttle=s.throttle?1:0,mass=1540+p.fuel*.72,engineForce=throttle*(292000/(1+p.speedMps*.72))*(.76+(p.skill-75)*.0022)*(p.damage>70?.72:1),aero=.47*1.225*.68*p.speedMps*p.speedMps,rolling=.012*mass*9.81,brakeForce=s.brake?62000:0,draftingForce=drafting?10500:0;
      p.speedMps=THREE.MathUtils.clamp(p.speedMps+(engineForce-aero-rolling-brakeForce+draftingForce)/mass*dt,0,targetTopSpeed(runRef.track)*(.84+p.tire/625-p.damage/400)*(drafting?1.025:1));
      const offTrack=Math.abs(runRef.offset)>racingLimit()-1;if(offTrack){p.speedMps*=Math.max(.82,1-dt*.38);p.damage=Math.min(100,p.damage+dt*.22)}
      p.distanceM+=p.speedMps*dt;p.progress=p.distanceM/lapLength;
      p.tire=Math.max(0,p.tire-dt*(.018+(p.speedMps/300)*.025)*(offTrack?1.8:1)*(1+p.damage/160));p.fuel=Math.max(0,p.fuel-dt*(.009+(p.speedMps/100)*.012));
      for(const d of runRef.entrants){if(d.isPlayer||d.finished)continue;d.tire=d.tire??100;d.speedMps=d.speedMps||0;d.progress=d.progress||0;const pace=d[runRef.track.type]||d.skill||78,targetMps=targetTopSpeed(runRef.track)*(.88+(pace-78)*.0023)*(.94+d.tire/1500)*(d.name==='Ty Reddick'?1.018:1);d.speedMps=THREE.MathUtils.lerp(d.speedMps,targetMps,1-Math.exp(-1.25*dt*(.6+d.consistency/200)));
        const pacePhase=(d.progress*3.0+d.number*.071)%1;
        const baseLane=Math.sin(d.progress*Math.PI*2+d.number*.63)*8.2+Math.sin(pacePhase*Math.PI*2)*2.3;
        let targetLane=baseLane;
        for(const rival of runRef.entrants){if(rival===d||rival.finished)continue;const gap=Math.abs(d.progress-rival.progress);if(gap<.006&&Math.abs((d.lane||0)-(rival.lane||0))<2.4){targetLane=(d.lane||0)+(d.number%2?3.2:-3.2);break}}
        d.lane=THREE.MathUtils.clamp(d.lane+(targetLane-d.lane)*dt*(.72+(d.overtaking||75)/110),-racingLimit(),racingLimit());
        d.distanceM=(d.distanceM||d.progress*lapLength)+d.speedMps*dt;d.progress=d.distanceM/lapLength;d.tire=Math.max(0,d.tire-dt*.016);if(d.progress>=runRef.laps)d.finished=true;
      }
      for(const d of runRef.entrants){if(d.isPlayer||d.finished)continue;const longitudinal=p.progress-d.progress,lateral=Math.abs(p.lane-(d.lane||0));if(Math.abs(longitudinal)<.006&&lateral<2.2){p.speedMps=Math.max(0,p.speedMps-dt*12);d.speedMps=Math.max(0,d.speedMps-dt*4);p.damage=Math.min(100,p.damage+dt*5);d.damage=Math.min(100,(d.damage||0)+dt*3);runRef.offset=THREE.MathUtils.clamp(runRef.offset+(p.lane<=d.lane?-1:1)*dt*3,-racingLimit(),racingLimit());runRef.message='WHEEL CONTACT — PROTECT THE CAR'}}
      p.speed=p.speedMps*2.236936;if(p.progress>=runRef.laps){p.finished=true;p.finishTime=runRef.elapsed;runRef.finished=true;if(runRef.onFinish)runRef.onFinish();return}
    }
    runRef.elapsed+=dt;p.speed=p.speedMps*2.236936;
  }
  placeCars();if(updateCallback)updateCallback(runRef);renderer.render(scene,camera);raf=requestAnimationFrame(raceTick);
}

export function startRaceEngine(run,onUpdate){stopRaceEngine();runRef=run;trackGeometry=geometryForTrack(run.track);updateCallback=onUpdate;last=performance.now();const lap=lapLengthMeters(run.track);for(let i=0;i<run.entrants.length;i++){const d=run.entrants[i];d.progress=d.progress||0;d.distanceM=d.progress*lap;d.speedMps=d.speedMps||0;d.tire=d.tire??100;d.fuel=d.fuel??100;d.damage=d.damage||0}setupStartingGrid();addTrack();raf=requestAnimationFrame(raceTick)}

export function setChaseCameraMode(mode){if(CHASE_MODES[mode])chaseMode=mode}
export function getChaseCameraMode(){return chaseMode}
export function stopRaceEngine(){if(raf)cancelAnimationFrame(raf);if(renderer){renderer.dispose();renderer.domElement.remove()}renderer=null;scene=null;trackGeometry=null;runRef=null;raf=0}
