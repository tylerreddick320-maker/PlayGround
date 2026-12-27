import * as THREE from 'three';
import {startRaceEngine,stopRaceEngine,setChaseCameraMode,getChaseCameraMode} from './engine.js';
import {previewPoints} from './track-geometry.js';

const TRACKS=[
 {name:'Daytona International Speedway',short:'DAYTONA',city:'Daytona Beach, Florida',type:'superspeedway',laps:4,shape:'tri',length:2.5,bank:31},
 {name:'Atlanta Motor Speedway',short:'ATLANTA',city:'Hampton, Georgia',type:'superspeedway',laps:4,shape:'tri',length:1.54,bank:28},
 {name:'Las Vegas Motor Speedway',short:'LAS VEGAS',city:'Las Vegas, Nevada',type:'intermediate',laps:4,shape:'oval',length:1.5,bank:20},
 {name:'Phoenix Raceway',short:'PHOENIX',city:'Avondale, Arizona',type:'short',laps:4,shape:'oval',length:1,bank:11},
 {name:'Bristol Motor Speedway',short:'BRISTOL',city:'Bristol, Tennessee',type:'short',laps:5,shape:'oval',length:.533,bank:28},
 {name:'Circuit of the Americas',short:'COTA',city:'Austin, Texas',type:'road',laps:4,shape:'road',length:3.41,bank:12},
 {name:'Richmond Raceway',short:'RICHMOND',city:'Richmond, Virginia',type:'short',laps:4,shape:'oval',length:.75,bank:14},
 {name:'Martinsville Speedway',short:'MARTINSVILLE',city:'Ridgeway, Virginia',type:'short',laps:5,shape:'oval',length:.526,bank:12},
 {name:'Texas Motor Speedway',short:'TEXAS',city:'Fort Worth, Texas',type:'intermediate',laps:4,shape:'quad',length:1.5,bank:24},
 {name:'Talladega Superspeedway',short:'TALLADEGA',city:'Lincoln, Alabama',type:'superspeedway',laps:4,shape:'tri',length:2.66,bank:33},
 {name:'Dover Motor Speedway',short:'DOVER',city:'Dover, Delaware',type:'intermediate',laps:4,shape:'oval',length:1,bank:24},
 {name:'Kansas Speedway',short:'KANSAS',city:'Kansas City, Kansas',type:'intermediate',laps:4,shape:'tri',length:1.5,bank:20},
 {name:'Darlington Raceway',short:'DARLINGTON',city:'Darlington, South Carolina',type:'intermediate',laps:4,shape:'egg',length:1.366,bank:25},
 {name:'North Wilkesboro Speedway',short:'N. WILKESBORO',city:'North Wilkesboro, North Carolina',type:'short',laps:4,shape:'oval',length:.625,bank:14},
 {name:'Charlotte Motor Speedway',short:'CHARLOTTE',city:'Concord, North Carolina',type:'intermediate',laps:4,shape:'quad',length:1.5,bank:24},
 {name:'World Wide Technology Raceway',short:'WWT RACEWAY',city:'Madison, Illinois',type:'intermediate',laps:4,shape:'egg',length:1.25,bank:11},
 {name:'Sonoma Raceway',short:'SONOMA',city:'Sonoma, California',type:'road',laps:4,shape:'road',length:2.52,bank:15},
 {name:'Iowa Speedway',short:'IOWA',city:'Newton, Iowa',type:'short',laps:4,shape:'oval',length:0.875,bank:12},
 {name:'Pocono Raceway',short:'POCONO',city:'Long Pond, Pennsylvania',type:'intermediate',laps:4,shape:'tri',length:2.5,bank:14},
 {name:'Michigan International Speedway',short:'MICHIGAN',city:'Brooklyn, Michigan',type:'intermediate',laps:4,shape:'oval',length:2,bank:18},
 {name:'Nashville Superspeedway',short:'NASHVILLE',city:'Lebanon, Tennessee',type:'intermediate',laps:4,shape:'oval',length:1.333,bank:14},
 {name:'New Hampshire Motor Speedway',short:'NEW HAMPSHIRE',city:'Loudon, New Hampshire',type:'short',laps:4,shape:'oval',length:1.058,bank:7},
 {name:'Indianapolis Motor Speedway',short:'INDIANAPOLIS',city:'Speedway, Indiana',type:'intermediate',laps:4,shape:'quad',length:2.5,bank:9},
 {name:'Watkins Glen International',short:'WATKINS GLEN',city:'Watkins Glen, New York',type:'road',laps:4,shape:'road',length:2.45,bank:10},
 {name:'Homestead-Miami Speedway',short:'HOMESTEAD',city:'Homestead, Florida',type:'intermediate',laps:4,shape:'oval',length:1.5,bank:20},
 {name:'Chicago Street Course',short:'CHICAGO',city:'Chicago, Illinois',type:'road',laps:4,shape:'street',length:2.2,bank:5},
 {name:'Rockingham Speedway',short:'ROCKINGHAM',city:'Rockingham, North Carolina',type:'intermediate',laps:4,shape:'oval',length:1.017,bank:22}
];
// Correct numeric keys written explicitly after declaration for clarity.
TRACKS[13].length=0.625; TRACKS[17].length=0.875; TRACKS[26].length=1.017;
const schedule=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,9,14,12,4,5,3,0,24,9];
const firstNames=['Ty Reddick','Kyle Larsonn','Chase Elliot','William Byronn','Denny Hamlin','Ryan Blaney','Joey Logano','Christopher Bell','Ross Chastain','Bubba Wallas','Alex Bowmann','Brad Keselowski','Chris Buescher','Martin Truex Jr.','Tyler Gibbs','Daniel Suarezz','Erik Jones','Kyle Buschh','Austin Cindric','Noah Gragson','Ricky Stenhouse','Chase Briscoe','Austin Dillon','Michael McDowell','Corey LaJoie','Todd Gilliland','Justin Haley','Harrison Burton','Zane Smith','Josh Berry','Shane van Gisbergen','AJ Allmendinger','Ryan Preece','Carson Hocevar','John Hunter Nemechek','Cole Custer','Daniel Hemric','David Ragan','Jimmie Johnson','Brett Moffitt','Parker Retzlaff'];
const teams=['Apex Velocity Racing','Redline Performance','Summit Motorsports','Frontier Racing Co.','Ironclad Competition','Highpoint Autosport','Crownline Racing','Northstar Speedworks','Blue Ridge Motorsports','Pinnacle Racing Group'];
const makes=['Chevra','Forden','Toyoda'];
const colors=['#e34535','#2991c5','#e0b840','#dfdfdf','#46a06c','#883ca8','#ee7437','#4392a5'];
const drivers=firstNames.map((name,i)=>({id:`d${i}`,name,number:i===0?45:(i===1?5:i+1),team:teams[i%teams.length],make:makes[i%3],skill:i===0?97:78+((i*13)%16),consistency:i===0?96:65+((i*17)%31),aggression:i===0?85:45+((i*19)%51),tireManagement:i===0?96:62+((i*11)%34),overtaking:i===0?95:58+((i*17)%38),qualifying:i===0?96:64+((i*19)%33),style:i===0?'Calculated / late charge':['Smooth / tire saver','Hard charger','Patient racer','Draft specialist','Late braker'][i%5],road:i===0?96:60+((i*11)%38),intermediate:i===0?98:69+((i*7)%30),superspeedway:i===0?96:65+((i*23)%35),short:i===0?94:65+((i*29)%35),points:0,wins:0,top5:0,top10:0,starts:0,performanceBonus:0,available:true,injury:null,missed:0,replacement:false,color:colors[i%colors.length]}));
const player={id:'player',name:'Rookie Driver',number:27,team:'Independent',make:'Chevra',skill:86,consistency:76,aggression:67,tireManagement:76,overtaking:78,qualifying:78,style:'You set the pace',road:82,intermediate:86,superspeedway:82,short:80,points:0,wins:0,top5:0,top10:0,starts:0,performanceBonus:0,available:true,injury:null,missed:0,replacement:false,color:'#f04435',isPlayer:true};
const roster=[player,...drivers];
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let career=null, currentRun=null, engine=null, soundOn=true, input={left:false,right:false,throttle:false,brake:false},lastTime=0, controlsInstalled=false;
const pointerSources=new Map();
function freshCareer(config={}){const ds=roster.map(d=>({...d,points:0,wins:0,top5:0,top10:0,starts:0,performanceBonus:0,available:true,injury:null,missed:0,replacement:false}));let p=ds[0];Object.assign(p,{name:config.name||'Rookie Driver',number:config.number||27,make:config.make||'Chevra',color:config.color||'#f04435'});return {version:1,season:2026,raceIndex:0,mode:'championship',drivers:ds,playerId:'player',completed:[],qualified:[],playoffRound:0,champion:null,injuryLog:[],history:[],selectedTrack:null};}
function save(){if(career) localStorage.setItem('apexCupCareer',JSON.stringify(career));}
function load(){try{let s=JSON.parse(localStorage.getItem('apexCupCareer'));if(s?.version===1&&Array.isArray(s.drivers)){career=s;career.drivers.forEach(d=>{d.points=Number.isFinite(d.points)?d.points:0;d.wins=d.wins||0;d.top5=d.top5||0;d.top10=d.top10||0;d.starts=d.starts||0;d.performanceBonus=d.performanceBonus||0;d.tireManagement=d.tireManagement||70;d.overtaking=d.overtaking||70;d.qualifying=d.qualifying||70;});career.completed=career.completed||[];career.qualified=career.qualified||[];return true}}catch{}return false;}
function showScreen(id){$$('.screen').forEach(x=>x.classList.remove('active'));$('#'+id).classList.add('active');}
function scheduleTrack(index){return TRACKS[schedule[Math.min(index,35)]||0]}
function activeField(){return career.drivers.filter(d=>d.available&&!d.replacement);}
function upcomingField(){let active=career.drivers.filter(d=>d.available&&!d.replacement);return active.filter(d=>!d.isPlayer);}
function getPlayer(){return career.drivers.find(d=>d.isPlayer)}
function standings(list=career.drivers){return [...list].sort((a,b)=>b.points-a.points||b.wins-a.wins||b.top5-a.top5)}
function setHub(){if(!career)return;const i=career.raceIndex;let track=scheduleTrack(i);$('#hubTitle').textContent=i>=36?'SEASON COMPLETE':'RACE WEEK.';$('#hubSubtitle').textContent=i>=36?(career.champion?`${career.champion} is your 2026 champion.`:'The 2026 season has concluded.'):`Round ${i+1} of 36 · ${track.city}`;$('#raceNumberBadge').textContent=`ROUND ${String(i+1).padStart(2,'0')} / 36`;$('#nextTrack').textContent=i>=36?'SEASON FINALE':track.name.toUpperCase();$('#nextVenue').textContent=i>=36?'Championship complete':`${track.name} · ${track.city}`;$('#raceFormat').textContent=`${track.laps} LAPS · ${upcomingField().length+(getPlayer()?.available?1:0)} CARS`;$('#raceBtn').disabled=i>=36;$('#qualifyBtn').disabled=i>=36;renderMiniStandings();$('#continueCareer').style.display='none';save();}
function renderMiniStandings(){let s=standings().slice(0,5);$('#topStandings').innerHTML=s.map((d,i)=>`<div class="mini-row"><span class="rank">${String(i+1).padStart(2,'0')}</span><strong>${escapeHTML(d.name)}${d.name==='Ty Reddick'?' <span style="color:#f04435">★</span>':''}</strong><span class="points">${d.points} PTS</span></div>`).join('');}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function numberOptions(){const taken=new Set(drivers.map(d=>d.number));let el=$('#carNumber');for(let n=2;n<=99;n++)if(!taken.has(n)){let o=document.createElement('option');o.value=n;o.textContent=`#${n}`;el.append(o);}}
function goPanel(kind){showScreen('panel');const c=$('#panelContent');if(kind==='standings')renderStandings(c);else if(kind==='calendar')renderCalendar(c);else if(kind==='drivers')renderDrivers(c);else renderAvailability(c);}
function panelHeader(kicker,title,desc){return `<div class="eyebrow">${kicker}</div><h2>${title}</h2><p class="table-note">${desc}</p>`;}
function renderStandings(c){let order=standings();let cut=career.raceIndex>=26?career.qualified:[];const leader=order[0]?.points||0;
c.innerHTML=panelHeader('POINTS BATTLE','CHAMPIONSHIP STANDINGS',career.raceIndex<26?`${Math.max(0,26-career.raceIndex)} races to playoff cutoff · Top 16 qualify.`:`Playoffs · ${career.playoffRound>=3?'Final four championship contenders':'Round '+career.playoffRound+' of 3'}`)+`<div class="table-wrap"><table class="data-table"><thead><tr><th>POS</th><th>DRIVER</th><th>#</th><th>TEAM</th><th>WINS</th><th>TOP 5</th><th>TOP 10</th><th>POINTS</th><th>LEADER GAP</th></tr></thead><tbody>${order.map((d,i)=>`<tr class="${d.isPlayer?'player-row':''} ${d.name==='Ty Reddick'?'rival-row':''}"><td>${i+1}</td><td>${escapeHTML(d.name)}</td><td>${d.number}</td><td>${escapeHTML(d.team)}</td><td>${d.wins||0}</td><td>${d.top5||0}</td><td>${d.top10||0}</td><td><strong>${d.points||0}</strong></td><td>${i===0?'—':`-${leader-(d.points||0)}`}</td></tr>`).join('')}</tbody></table></div>`;}
function renderCalendar(c){let i=career.raceIndex;c.innerHTML=panelHeader('36 ROUNDS · 27 VENUES','SEASON CALENDAR','Schedule includes 27 unique American venues, with marquee tracks returning for multiple dates.')+`<div class="table-wrap"><table class="data-table"><thead><tr><th>ROUND</th><th>EVENT</th><th>LOCATION</th><th>TYPE</th><th>STAGE</th><th>STATUS</th></tr></thead><tbody>${schedule.map((n,r)=>{let t=TRACKS[n],play=r>=26;let stage=r<26?'REGULAR SEASON':r<29?'ROUND OF 16':r<32?'ROUND OF 12':r<35?'ROUND OF 8':'CHAMPIONSHIP';return `<tr class="${r===i?'player-row':''}"><td>${String(r+1).padStart(2,'0')}</td><td>${t.name}</td><td>${t.city}</td><td>${t.type.toUpperCase()}</td><td>${stage}</td><td>${r<i?'COMPLETE':r===i?'UP NEXT':play?'LOCKED':'SCHEDULED'}</td></tr>`}).join('')}</tbody></table></div>`;}
function renderDrivers(c){let list=career.drivers.slice(1).sort((a,b)=>b.skill-a.skill);let p=getPlayer();c.innerHTML=panelHeader('THE GRID · 42 SEATS','DRIVER ROSTER','Driver ability, consistency and race style shape the field. The Ty Reddick rivalry is the season-long benchmark.')+`<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>DRIVER</th><th>TEAM</th><th>PACE</th><th>CONSISTENCY</th><th>STYLE</th><th>SEASON</th></tr></thead><tbody><tr class="player-row"><td>${p.number}</td><td>${escapeHTML(p.name)} (YOU)</td><td>${p.team}</td><td>${p.skill}</td><td>${p.consistency}</td><td>${p.style}</td><td>${p.starts} starts</td></tr>${list.map(d=>`<tr class="${d.name==='Ty Reddick'?'rival-row':''}"><td>${d.number}</td><td>${escapeHTML(d.name)}</td><td>${d.team}</td><td>${d.skill}</td><td>${d.consistency}</td><td>${d.style}</td><td>${d.available?'ACTIVE':`RECOVERING (${d.missed} missed)`}</td></tr>`).join('')}</tbody></table></div>`;}
function renderAvailability(c){let all=career.drivers.filter(d=>d.injury||!d.available);c.innerHTML=panelHeader('MEDICAL & TEAM SERVICES','DRIVER AVAILABILITY',`Injuries are uncommon, non-graphic season events. Teams field a reserve when a regular is unavailable. ${career.injuryLog.length} incident(s) recorded.`)+`<div class="table-wrap"><table class="data-table"><thead><tr><th>DRIVER</th><th>STATUS</th><th>EXPECTED RETURN</th><th>RACES MISSED</th><th>REPLACEMENT</th></tr></thead><tbody>${(all.length?all.map(d=>`<tr><td>${escapeHTML(d.name)} #${d.number}</td><td><span class="status-pill injured">${escapeHTML(d.injury?.label||'RECOVERING')}</span></td><td>${d.available?'Returned':`Race ${Math.min(36,career.raceIndex+(d.injury?.remaining||1)+1)}`}</td><td>${d.missed}</td><td>${escapeHTML(d.injury?.replacement||'Team reserve')}</td></tr>`):'<tr><td colspan="5">All full-time drivers are currently available.</td></tr>')}</tbody></table></div><h3 style="font:700 17px var(--display);margin:25px 0 8px">RECENT MEDICAL NOTES</h3><div class="table-note">${career.injuryLog.slice(-8).reverse().map(x=>`Race ${x.race}: ${escapeHTML(x.name)} — ${escapeHTML(x.note)}. ${escapeHTML(x.replacement)} stepped in.`).join('<br>')||'No incidents this season.'}</div>`;}

function qualifying(){
 if(!career)return;
 const track=scheduleTrack(career.raceIndex);
 const field=upcomingField();
 const baseMiles=track.type==='superspeedway'?180:track.type==='intermediate'?175:track.type==='short'?110:135;
 const qualified=field.map((d,index)=>{
   const pace=d[track.type]||d.skill||75;
   const skill=d.qualifying||d.skill||75;
   const laneVariance=((index*37+d.number*11)%17-8)*.0012;
   const consistency=(d.consistency||75)/100;
   const lapSeconds=3600/baseMiles*(track.length||1)+(103-skill)*.018+(100-pace)*.012+laneVariance+((1-consistency)*(.7+((index*13)%7)/10));
   return {...d,qualifyingTime:lapSeconds,qualifyingSpeed:3600/(lapSeconds/(track.length||1))};
 }).sort((a,b)=>a.qualifyingTime-b.qualifyingTime||a.qualifyingSpeed-b.qualifyingSpeed);
 career.qualified=qualified.map(d=>d.id);
 career.qualifyingHistory=career.qualifyingHistory||[];
 career.qualifyingHistory.push({round:career.raceIndex+1,track:track.name,results:qualified.map(d=>({id:d.id,name:d.name,number:d.number,time:d.qualifyingTime,speed:d.qualifyingSpeed}))});
 save();
 const pole=qualified[0], player=qualified.find(d=>d.isPlayer);
 const rank=qualified.findIndex(d=>d.isPlayer)+1;
 const rows=qualified.map((d,i)=>`<tr class="${d.isPlayer?'player-row':''}"><td>${i+1}</td><td>${d.isPlayer?'YOU':escapeHTML(d.name)}</td><td>${d.number}</td><td>${d.qualifyingTime.toFixed(3)} s</td><td>${d.qualifyingSpeed.toFixed(1)} mph</td></tr>`).join('');
 alert(`${track.name} — OFFICIAL QUALIFYING\nPole: ${pole.name}\nYour position: ${rank} of ${qualified.length}\n\n${qualified.map((d,i)=>`${i+1}. #${d.number} ${d.name} — ${d.qualifyingTime.toFixed(3)} s`).join('\n')}`);
}

function pitService(run){
 const p=run.player;p.tire=100;p.fuel=100;p.damage=Math.max(0,p.damage-35);run.elapsed+=20;run.message='4-TIRE PIT STOP — RESET AND GO';save();
}

function injuryTick(){
 for(const d of career.drivers){
  if(d.injury){d.injury.remaining-=1;if(d.injury.remaining<=0){d.available=true;d.injury=null;d.replacement=false;}}
 }
 if(career.raceIndex>0&&Math.random()<0.025){
  const candidate=career.drivers.filter(d=>d.available&&!d.isPlayer)[Math.floor(Math.random()*career.drivers.filter(d=>d.available&&!d.isPlayer).length)];
  if(candidate){candidate.available=false;candidate.missed=1;candidate.injury={label:'Medical evaluation',remaining:1,replacement:'Team reserve'};career.injuryLog.push({race:career.raceIndex+1,name:candidate.name,note:'Minor racing injury',replacement:candidate.injury.replacement});}
 }
}

function awardPoints(results,track){
 const points=[40,35,34,33,32,31,30,29,28,27,26,25,24,23,22,21,20,19,18,17,16,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1];
 results.forEach((d,i)=>{
  d.starts=(d.starts||0)+1; d.top10=d.top10||0; d.top5=d.top5||0; d.wins=d.wins||0; d.performanceBonus=d.performanceBonus||0;
  let bonus=0;if(i===0)bonus+=3;if(i<5)bonus+=1;if(i<10)bonus+=1;
  d.points=(d.points||0)+(points[i]||1)+bonus;d.performanceBonus+=bonus;
  if(i===0)d.wins++;if(i<5)d.top5++;if(i<10)d.top10++;
 });
}

function setupPlayoffs(){
 if(career.raceIndex===26&&!career.qualified.length){career.qualified=standings().slice(0,16).map(d=>d.id);career.playoffRound=1;}
}

function applyPlayoffCut(){
 const i=career.raceIndex;
 if(i===29||i===32||i===35){
  let pool=(i===29||i===32)?(career.qualified.length?career.qualified.map(id=>career.drivers.find(d=>d.id===id)).filter(Boolean):standings().slice(0,16)):career.qualified;
  pool=standings(pool).slice(0,i===29?12:i===32?8:4);
  career.qualified=pool.map(d=>d.id);career.playoffRound=i===29?2:i===32?3:4;
 }
}

function seasonChampion(){
 if(career.raceIndex>=36){career.champion=standings(career.qualified.map(id=>career.drivers.find(d=>d.id===id)).filter(Boolean))[0]?.name||standings()[0].name;save();}
}

function buildEntrants(track){
 const field=career.drivers.filter(d=>d.available&&!d.replacement).map(d=>({...d,progress:0,finished:false,speed:0,lane:0,tire:100,fuel:100,damage:0}));
 const p=field.find(d=>d.isPlayer);if(!p){const player={...career.drivers.find(d=>d.isPlayer),progress:0,finished:false,speed:0,lane:0,tire:100,fuel:100,damage:0};field.unshift(player);}return field.sort((a,b)=>a.isPlayer?-1:b.isPlayer?1:0);
}

function startRace(exhibition=false){
 if(!career||career.raceIndex>=36&&!exhibition)return;
 const track=exhibition?(career.selectedTrack||TRACKS[0]):scheduleTrack(career.raceIndex);
 const entrants=buildEntrants(track);
 const player=entrants.find(d=>d.isPlayer);player.progress=0;player.offset=0;
 const storedOrder=(exhibition?career.qualifyingHistory?.at(-1)?.results?.map(r=>r.id):career.qualified)||[];
 const knownIds=new Set(entrants.map(d=>d.id));
 const qualifyingOrder=[...storedOrder.filter(id=>knownIds.has(id)),...entrants.map(d=>d.id).filter(id=>!storedOrder.includes(id))];
 currentRun={track,laps:track.laps,entrants,player,controls:input,elapsed:0,paused:false,finished:false,offset:0,message:'STARTING GRID',incidents:[],exhibition,qualifyingOrder,phase:'intro',introTime:0,startingGridConfirmed:false,onFinish(){finishRace();}};
 showScreen('race');$('#hudTrack').textContent=track.short;$('#hudRound').textContent=`RACE ${String(career.raceIndex+(exhibition?0:1)).padStart(2,'0')} / 36`;$('#hudCarId').textContent=`#${player.number} · ${String(player.make||'UNKNOWN').toUpperCase()}`;$('#lapTotal').textContent=`/ ${track.laps}`;$('#pauseOverlay').classList.add('hidden');$('#finishOverlay').classList.add('hidden');
 installControls();presentationForGrid(currentRun);startRaceEngine(currentRun,updateRaceHud);
}

function lapLengthForHud(track){
 return (track.length||1)*1609.344;
}

function presentationForGrid(run){
 const track=run.track,grid=$('#startingGrid'),rows=$('#gridRows'),intro=$('#trackIntro');
 if(!grid||!rows||!intro)return;
 $('#introRound').textContent=String(career.raceIndex+(run.exhibition?0:1)).padStart(2,'0');
 $('#introLocation').textContent=(track.city||track.location||track.short||'APEX COUNTRY').toUpperCase();
 $('#introTrackName').textContent=track.name.toUpperCase();
 $('#introCategory').textContent=`${track.type.toUpperCase()} · ${track.length} MI`;
 $('#gridTrackName').textContent=track.short;$('#gridTrackCategory').textContent=`${track.type.toUpperCase()} · OFFICIAL QUALIFYING`;
 let qual=[...run.entrants].sort((a,b)=>(b.qualifying||70)-(a.qualifying||70));
 const rank=new Map((run.qualifyingOrder||[]).map((id,i)=>[id,i]));
 if(rank.size)qual.sort((a,b)=>(rank.get(a.id)??999)-(rank.get(b.id)??999));
 const half=Math.ceil(qual.length/2);
 const column=(items,offset)=>`<div class="grid-column">${items.map((d,i)=>`<div class="grid-driver ${d.isPlayer?'player':''}"><span class="grid-position">${offset+i+1}</span><span class="grid-number">#${d.number}</span><span class="grid-name">${d.isPlayer?'YOU — ':''}${escapeHTML(d.name)}</span><span class="grid-make">${escapeHTML(d.make||'UNKNOWN')}</span></div>`).join('')}</div>`;
 rows.innerHTML=column(qual.slice(0,half),0)+column(qual.slice(half),half);
 intro.classList.remove('hidden');
 const showGrid=()=>{intro.classList.add('hidden');grid.classList.remove('hidden');run.phase='grid';run.message='STARTING GRID';};
 $('#skipIntro').onclick=showGrid;
 run.introTimer=setTimeout(showGrid,6000);
 $('#confirmGrid').onclick=()=>{grid.classList.add('hidden');run.phase='formation';run.formationTime=0;run.startingGridConfirmed=true;run.message='FORMATION LAP';};
 $$('[data-camera]').forEach(btn=>{btn.classList.toggle('active',btn.dataset.camera==='close');btn.onclick=()=>{setChaseCameraMode(btn.dataset.camera);$$('[data-camera]').forEach(x=>x.classList.toggle('active',x===btn))};});
}

function updateRaceHud(run){
 if(!run)return;const p=run.player;const lap=Math.min(run.laps,Math.floor(p.progress)+1);$('#lapCount').textContent=lap;$('#lapFill').style.width=`${Math.min(100,(p.progress/run.laps)*100)}%`;$('#speedValue').textContent=String(Math.round(p.speed)).padStart(3,'0');$('#tireValue').textContent=`${Math.round(p.tire)}%`;$('#fuelValue').textContent=`${Math.round(p.fuel)}%`;$('#tireBar').style.width=`${p.tire}%`;$('#fuelBar').style.width=`${p.fuel}%`;$('#raceMessage').textContent=run.message||'';
 const standings=[...run.entrants].sort((a,b)=>{if(a.finished!==b.finished)return a.finished?-1:1;if(a.finished&&b.finished)return (a.finishTime||9999)-(b.finishTime||9999);return (b.progress-a.progress)||(b.speedMps-a.speedMps)||(b.skill-a.skill)});
 const position=standings.findIndex(d=>d.isPlayer)+1;$('#playerPosition').textContent=position;
 const leader=standings[0],lapMeters=lapLengthForHud(run.track),gap=d=>d===leader?'LEADER':`${Math.max(0,(leader.progress-d.progress)*lapMeters/1609.344).toFixed(1)} MI`;
 const rows=$('#leaderRows');if(rows)rows.innerHTML=standings.slice(0,5).map((d,i)=>`<div class="live-row ${d.isPlayer?'is-player':''}"><span>${i+1}</span><b>#${d.number}</b><strong>${d.isPlayer?'YOU':escapeHTML(d.name.split(' ').at(-1))}</strong><em>${gap(d)}</em></div>`).join('');
 const playerRow=$('#livePlayerRow');if(playerRow){playerRow.innerHTML=position<=5?'':`<span>${position}</span><b>#${p.number}</b><strong>YOU</strong><em>${gap(p)}</em>`;playerRow.classList.toggle('visible',position>5)}
 const drafting=run.entrants.some(d=>d!==p&&!d.finished&&Math.abs(d.progress-p.progress)<.018&&Math.abs((d.lane||0)-run.offset)<6);$('#draftIndicator').classList.toggle('active',drafting);$('#draftIndicator span').textContent=drafting?'ON':'OFF';
}

function finishRace(){
 if(!currentRun||currentRun.completed)return;currentRun.completed=true;const run=currentRun;stopRaceEngine();
 const finishers=[run.player,...run.entrants.filter(d=>d!==run.player&&!d.finished)];
 run.entrants.filter(d=>d!==run.player&&d.finished).forEach(d=>finishers.push(d));
 const sorted=[...run.entrants].sort((a,b)=>(b.progress-a.progress)||(a.finishTime||9999)-(b.finishTime||9999)||(b.skill-a.skill));
 if(run.exhibition){$('#finishTitle').innerHTML='EXHIBITION <em>COMPLETE.</em>';$('#finishSummary').textContent=`${run.track.name} · ${sorted.findIndex(d=>d.isPlayer)+1}th place.`;}else{awardPoints(sorted,run.track);career.completed.push({round:career.raceIndex+1,track:run.track.name,results:sorted.slice(0,10).map(d=>d.name),playerPosition:sorted.findIndex(d=>d.isPlayer)+1});career.raceIndex++;injuryTick();setupPlayoffs();applyPlayoffCut();seasonChampion();$('#finishTitle').innerHTML='RACE <em>COMPLETE.</em>';$('#finishSummary').textContent=`Round ${career.raceIndex} · ${run.track.name} — you finished ${sorted.findIndex(d=>d.isPlayer)+1}.`;}
 const pos=sorted.findIndex(d=>d.isPlayer)+1;$('#finishStats').innerHTML=`<div><small>FINISH</small><b>${pos}</b></div><div><small>POINTS</small><b>${run.exhibition?'—':sorted.find(d=>d.isPlayer).points}</b></div><div><small>RIVAL</small><b>${sorted.findIndex(d=>d.name==='Ty Reddick')+1}</b></div>`;$('#finishResults').innerHTML=sorted.slice(0,10).map((d,i)=>`<div><span>${i+1}</span><strong>${escapeHTML(d.name)}</strong><b>${d.isPlayer?'YOU':d.team}</b></div>`).join('');save();$('#finishOverlay').classList.remove('hidden');
}

function exhibitionSvg(track){
 const pts=previewPoints(track); if(!pts.length)return '';
 const xs=pts.map(p=>p[0]), zs=pts.map(p=>p[1]);
 const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
 const scale=Math.min(260/Math.max(1,maxX-minX),150/Math.max(1,maxZ-minZ));
 const cx=(minX+maxX)/2,cz=(minZ+maxZ)/2;
 const d=pts.map((p,i)=>`${i?'L':'M'} ${(p[0]-cx)*scale+140} ${(p[1]-cz)*scale+82}`).join(' ')+' Z';
 return `<svg viewBox="0 0 280 164" role="img" aria-label="${track.name} layout"><path d="${d}"/><circle cx="${(pts[0][0]-cx)*scale+140}" cy="${(pts[0][1]-cz)*scale+82}" r="4"/></svg>`;
}
function openExhibition(){
 if(!career)return;
 const choices=['DAYTONA','BRISTOL','WATKINS GLEN'].map(short=>TRACKS.find(t=>t.short===short)).filter(Boolean);
 $('#exhibitionTracks').innerHTML=choices.map(t=>`<article class="exhibition-card"><div class="exhibition-preview">${exhibitionSvg(t)}</div><div class="exhibition-meta"><small>${t.type.toUpperCase()} · ${t.length} MI</small><h3>${t.name}</h3><p>${t.city}</p><button class="primary" data-exhibition-track="${t.short}">START RACE <span>→</span></button></div></article>`).join('');
 showScreen('exhibition');
 $$('[data-exhibition-track]').forEach(b=>b.addEventListener('click',()=>{career.selectedTrack=TRACKS.find(t=>t.short===b.dataset.exhibitionTrack)||choices[0];startRace(true)}));
}

function installControls(){
 if(controlsInstalled)return;controlsInstalled=true;
 window.addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))input.left=true;if(['ArrowRight','d','D'].includes(e.key))input.right=true;if(['ArrowUp','w','W'].includes(e.key))input.throttle=true;if(['ArrowDown','s','S',' '].includes(e.key))input.brake=true;if(e.key==='Escape'&&currentRun&&!currentRun.finished){currentRun.paused=!currentRun.paused;$('#pauseOverlay').classList.toggle('hidden',!currentRun.paused)}});
 window.addEventListener('keyup',e=>{if(['ArrowLeft','a','A'].includes(e.key))input.left=false;if(['ArrowRight','d','D'].includes(e.key))input.right=false;if(['ArrowUp','w','W'].includes(e.key))input.throttle=false;if(['ArrowDown','s','S',' '].includes(e.key))input.brake=false;});
 $$('[data-control]').forEach(btn=>{const c=btn.dataset.control;
  btn.addEventListener('pointerdown',e=>{e.preventDefault();pointerSources.set(e.pointerId,c);input[c]=true;if(btn.setPointerCapture)try{btn.setPointerCapture(e.pointerId)}catch{}});
  const release=e=>{if(!pointerSources.has(e.pointerId))return;pointerSources.delete(e.pointerId);const stillHeld=[...pointerSources.values()].includes(c);input[c]=stillHeld};
  btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release);
 });
}

$('#newCareer')?.addEventListener('click',()=>showScreen('setup'));$$('.back-link').forEach(b=>b.addEventListener('click',()=>showScreen(b.dataset.screen)));
$$('[data-panel]').forEach(b=>b.addEventListener('click',()=>goPanel(b.dataset.panel)));
$('#createCareer')?.addEventListener('click',()=>{career=freshCareer({name:$('#driverName').value.trim()||'Rookie Driver',number:+$('#carNumber').value,make:document.querySelector('.manufacturer.active')?.dataset.make||'Chevra',color:document.querySelector('.swatch.active')?.dataset.color||'#f04435'});save();showScreen('hub');setHub();});
$('#continueCareer')?.addEventListener('click',()=>{if(load()){showScreen('hub');setHub()}else showScreen('setup')});
$('#raceBtn')?.addEventListener('click',()=>startRace(false));$('#qualifyBtn')?.addEventListener('click',qualifying);$('#exhibitionBtn')?.addEventListener('click',openExhibition);
$('#pauseBtn')?.addEventListener('click',()=>{if(currentRun){currentRun.paused=true;$('#pauseOverlay').classList.remove('hidden')}});$('#resumeBtn')?.addEventListener('click',()=>{if(currentRun){currentRun.paused=false;$('#pauseOverlay').classList.add('hidden')}});$('#pitBtn')?.addEventListener('click',()=>{if(currentRun){pitService(currentRun);currentRun.paused=false;$('#pauseOverlay').classList.add('hidden')}});$('#quitRaceBtn')?.addEventListener('click',()=>{stopRaceEngine();currentRun=null;showScreen('hub');setHub();});$('#finishContinue')?.addEventListener('click',()=>{showScreen('hub');setHub();});
$('#resetCareer')?.addEventListener('click',()=>{if(confirm('Start a completely new career?')){localStorage.removeItem('apexCupCareer');career=null;showScreen('setup');numberOptions();}});
$$('.manufacturer').forEach(b=>b.addEventListener('click',()=>{$$('.manufacturer').forEach(x=>x.classList.remove('active'));b.classList.add('active')}));$$('.swatch').forEach(b=>b.addEventListener('click',()=>{$$('.swatch').forEach(x=>x.classList.remove('active'));b.classList.add('active');$('#previewCar').style.setProperty('--paint',b.dataset.color)}));
$('#driverName')?.addEventListener('input',e=>{$('#previewNumber').textContent=$('#carNumber').value||27});$('#carNumber')?.addEventListener('change',e=>{$('#previewNumber').textContent=e.target.value});

numberOptions();if(load()){career=career;$('#continueCareer').style.display='inline-flex';}else{$('#continueCareer').style.display='none';}
