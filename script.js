{
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,DT=1/60,TAU=Math.PI*2,CX=660,CY=372,R=250,BAR=44;
const AMBER='#ffb347',REDC='#ff3b3b',WHITE='#f3f5f7';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const TF='"Bebas Neue",Impact,sans-serif',SF='Inter,system-ui,sans-serif';
// ore types: density decides how far out it settles (radius fraction = density × spin² × 0.5)
const ORE=[{c:'#6dffa8',d:1,n:'LIGHT'},{c:'#5ab8ff',d:2,n:'MEDIUM'},{c:'#ffc83d',d:3,n:'HEAVY'}];
const ringOf=f=>f<.4?0:f<.7?1:2;
const GREEN=[.71,.81]; // spin band where every ore type sits in its own ring

/* ---------- chapters ---------- */
const LEVELS=[
 // ores arrive in waves of 3 from the intake chute, every `wave` seconds
 {key:'PIT 7',sub:'Calm Intake',col:'#6dffa8',ores:6,slag:0,wave:7,cone:1.6,time:90,spike:null,spin:1,flare:0,par:30},
 {key:'LIGHTS OUT',sub:'Pit 9',col:'#5ab8ff',ores:9,slag:0,wave:7,cone:.55,time:90,spike:null,spin:1,flare:1,par:40},
 {key:'BACKSPIN',sub:'Pit 12',col:AMBER,ores:12,slag:0,wave:7,cone:.5,time:100,spike:[6,9],spin:1.15,flare:1,par:50},
 {key:'SLAG',sub:'Pit 14',col:'#ff6a3d',ores:12,slag:6,wave:7,cone:.45,time:100,spike:[7,10],spin:1.2,flare:1,par:55},
 {key:'THE CORE',sub:'Final Pit',col:REDC,ores:15,slag:8,wave:6,cone:.36,time:110,spike:[5,7],spin:1.35,flare:1,par:65}
];

/* ---------- story: shots with subtitles.  [shot, speaker|'', line]  shots: card, city, control, pit, mara, pip, voltz, alarm ---------- */
const STORY=[
 [['card','','THE VALLEY OF HALDEN'],['card','','FORTY THOUSAND HOMES'],['card','','ONE FAILING POWER GRID'],
  ['city','','Halden. 11:02 PM. Half the valley is already dark.'],
  ['voltz','V.O.L.T.Z.','Pit 7 reporting. The turbine is choking on mixed ore. Grid power at forty percent.'],
  ['mara','MARA','Welcome down, rookie. Spin the drum and the ore sorts itself. Heavy flies out, light stays in.'],
  ['pip','PIP','Set the spin with the arrow keys, the scroll wheel, or a click on the gauge. Keep it in the green!'],
  ['pit','MARA','When an ore reaches its own ring, it glows. Point the lamp at it and click. That’s the whole job.'],
  ['title','','PIT 7']],
 [['card','','THEN'],['card','','THE LIGHTS WENT OUT'],
  ['alarm','V.O.L.T.Z.','Pit 9. Main lighting offline. You will have the lamp, and nothing else.'],
  ['mara','MARA','You only see what the lamp touches. Sweep it slow. Listen to the drum.'],
  ['pip','PIP','I’m your eyes down here! Well. Eye. And press Q for my emergency flare. I only have one.'],
  ['title','','LIGHTS OUT']],
 [['card','','THE MACHINE'],['card','','FIGHTS BACK'],
  ['voltz','V.O.L.T.Z.','Warning. Backspin torque spikes detected in Pit 12.'],
  ['mara','MARA','When the alarm screams, press SHIFT to brace. Miss it, and the drum bucks and the hull cracks.'],
  ['pip','PIP','Three cracks and the flywheel tears loose. So… no pressure!'],
  ['title','','BACKSPIN']],
 [['card','','NOT EVERYTHING'],['card','','THAT GLOWS'],['card','','IS GOLD'],
  ['pit','MARA','Contaminated batch. See the red pieces? Slag. Latch one and it cracks the coil.'],
  ['voltz','V.O.L.T.Z.','Recommendation: do not latch the slag.'],
  ['pip','PIP','Thank you, VOLTZ. Super helpful.'],
  ['title','','SLAG']],
 [['card','','ONE PIT'],['card','','ONE CHANCE'],
  ['city','','11:51 PM. The last lights in Halden flicker.'],
  ['voltz','V.O.L.T.Z.','Final pit. Spikes every few seconds. Slag present. Grid at twelve percent.'],
  ['mara','MARA','The whole valley is in the dark, rookie. Everything rides on this spin.'],
  ['pip','PIP','I believe in you. Mostly. Okay, fully.'],
  ['title','','THE CORE']]
];
const ENDING=[
 ['card','','12:04 AM'],
 ['voltz','V.O.L.T.Z.','Turbines synchronised. Grid at one hundred percent.'],
 ['cityOn','PIP','Look! Every light in the valley is on!'],
 ['mara','MARA','Rookie? Not anymore. Welcome to the crew, engineer.'],
 ['cityOn','','Forty thousand homes. One spin.'],
 ['credits','','DYNAMO CENTRIFUGE']
];
const LOSE={hull:['The flywheel tore loose.','The coil cracked under the strain.'],time:['The turbine stalled. The valley stays dark.']};

/* ---------- progress ---------- */
let prog={stars:[],best:[]};
try{const p=JSON.parse(localStorage.getItem('dyn-prog')||'null');if(p&&p.stars)prog=p}catch(e){}
const save=()=>{try{localStorage.setItem('dyn-prog',JSON.stringify(prog))}catch(e){}};
const unlocked=i=>i===0||(prog.stars[i-1]||0)>0;

let S='MENU',lvl=0,G=null,menuSel=0,story=null,paused=false,muted=false,mouseAim=null;

function loadLevel(i){
  lvl=i;const c=LEVELS[i],queue=[],nw=Math.ceil(c.ores/3);
  for(let wv=0;wv<nw;wv++){const batch=[];for(let k=0;k<3&&wv*3+k<c.ores;k++)batch.push({ty:k,d:ORE[k].d*rnd(.95,1.05),f:.04,a:rnd(0,TAU),locked:false});
    const sl=Math.round(c.slag*(wv+1)/nw)-Math.round(c.slag*wv/nw);for(let k=0;k<sl;k++)batch.push({ty:-1,d:rnd(1,3),f:.04,a:rnd(0,TAU),locked:false,slag:true});queue.push(batch)}
  G={c,ores:queue.shift(),queue,waveT:c.wave,total:c.ores,t:0,anim:0,left:c.time,w:0,thr:0,rot:0,aim:-Math.PI/2,hull:3,spikeT:c.spike?rnd(...c.spike):Infinity,warn:false,brace:0,
     flare:0,flares:c.flare,fx:[],parts:[],shake:0,flash:0,punch:0,slow:0,slowT:0,latchCd:0,hits:0,ended:false,ending:false,cam:{z:1,x:0,y:0,r:0},redFx:0};
  paused=false;
}
function startLevel(i,withStory){loadLevel(i);if(withStory){story={lines:STORY[i],idx:0,t:0,after:'play'};S='STORY';braam()}else S='PLAY'}
function startEnding(){G.ending=true;story={lines:ENDING,idx:0,t:0,after:'menu'};S='STORY';braam()}

/* ---------- actions ---------- */
function setThrottle(v){if(S!=='PLAY'||paused)return;G.thr=clamp(Math.round(v*40)/40,0,1)}
function latch(){
  if(S!=='PLAY'||paused||G.ended||G.latchCd>0)return;G.latchCd=.25;const cone=G.c.cone;let got=0,slag=0;
  for(const o of G.ores){if(o.locked)continue;const da=Math.abs(Math.atan2(Math.sin(o.a-G.aim),Math.cos(o.a-G.aim)));if(da>cone&&G.flare<=0&&cone<1.5)continue; // a flare lights (and lets you latch) the whole pit
    if(o.slag){o.locked=true;slag++;continue}
    if(ringOf(o.f)===o.ty){o.locked=true;got++;const[x,y]=orePos(o);burst(x,y,ORE[o.ty].c,22);G.fx.push({x,y,t:0,text:'LATCHED'})}}
  if(slag){damage('SLAG IN THE COIL');}
  if(got){G.punch=.18;clank();const left=G.ores.filter(o=>!o.locked&&!o.slag).length;if(!left&&!G.queue.length)finale()}
  else if(!slag){tick();G.fx.push({x:CX,y:CY+R+30,t:0,text:G.ores.some(o=>!o.locked&&!o.slag&&Math.abs(Math.atan2(Math.sin(o.a-G.aim),Math.cos(o.a-G.aim)))<=cone)?'NOT IN ITS RING: CHECK THE SPIN':'NOTHING IN THE LAMP'})}
}
function brace(){if(S!=='PLAY'||paused||G.ended)return;if(G.brace>0)return;G.brace=1.2;whoosh(.3)}
function flare(){if(S!=='PLAY'||paused||G.flares<=0||G.flare>0)return;G.flares--;G.flare=4;G.flash=.6;whoosh(.6)}
function damage(why){G.hull--;G.hits++;G.shake=.6;G.redFx=.6;thud();G.fx.push({x:CX,y:CY-40,t:0,text:why,big:1});if(G.hull<=0)end(false,pick(LOSE.hull))}
function finale(){G.slow=1.6;G.slowT=1.6;G.ended=true;G.flash=1;braam(1)}
const slagInBeam=()=>G.ores.some(o=>o.slag&&!o.locked&&(Math.abs(Math.atan2(Math.sin(o.a-G.aim),Math.cos(o.a-G.aim)))<=G.c.cone||G.flare>0));
const orePos=o=>[CX+Math.cos(o.a)*o.f*(R-16),CY+Math.sin(o.a)*o.f*(R-16)];
function burst(x,y,c,n){for(let i=0;i<n;i++){const a=rnd(0,TAU),s=rnd(80,320);G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:rnd(.4,.9),c})}}

/* ---------- update ---------- */
function update(dt){
  if(!G)return;G.anim+=dt;
  if(S==='STORY'){story.t+=dt;G.rot+=dt*1.2;return}
  if(S!=='PLAY'||paused)return;
  // slow motion finale
  if(G.slow>0){G.slow-=dt;dt*=.22;if(G.slow<=0){end(true);return}}
  const c=G.c;G.t+=dt;if(!G.ended)G.left-=dt;
  // drum: spin eases toward the throttle; spikes knock it back, then it recovers by itself
  G.w+=(G.thr-G.w)*Math.min(1,dt*1.6);G.rot+=G.w*2.4*c.spin*dt;
  const wp=Math.max(0,G.w);
  for(const o of G.ores){if(o.locked)continue;o.f+=(clamp(o.d*wp*wp*.5,0,1)-o.f)*Math.min(1,2.4*dt);o.a+=G.w*2.4*c.spin*dt*(o.slag?.6:1)} // slag tumbles slower, so it drifts past the ore instead of shadowing it
  // spikes
  if(c.spike&&!G.ended){G.spikeT-=dt;G.warn=G.spikeT<1.6;
    if(G.spikeT<=0){if(G.brace>0){G.fx.push({x:CX,y:CY-40,t:0,text:'BRACED',big:1});G.shake=.2;clank()}else{G.w=Math.max(0,G.w-.45);damage('TORQUE SPIKE')}G.spikeT=rnd(...c.spike);G.warn=false}}
  G.brace=Math.max(0,G.brace-dt);G.flare=Math.max(0,G.flare-dt);G.latchCd-=dt;
  // intake: the next wave drops in
  if(G.queue.length&&!G.ended){G.waveT-=dt;if(G.waveT<=0){G.waveT=c.wave;G.ores.push(...G.queue.shift());G.fx.push({x:CX,y:CY-60,t:0,text:'INTAKE · NEW ORE'});G.shake=Math.max(G.shake,.15);clank();burst(CX,CY,'#8a939b',30)}}
  G.shake=Math.max(0,G.shake-dt);G.flash=Math.max(0,G.flash-dt*1.5);G.punch=Math.max(0,G.punch-dt);G.redFx=Math.max(0,G.redFx-dt);
  G.parts.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.t-=dt});G.parts=G.parts.filter(p=>p.t>0);
  G.fx=G.fx.filter(f=>(f.t+=dt)<1.4);
  hum();
  if(G.left<=0&&!G.ended)end(false,pick(LOSE.time));
}
function end(win,why){
  if(S!=='PLAY')return;G.why=why||'';
  if(win){const c=G.c;G.starList=[true,G.hits===0,G.t<=c.par];G.stars=G.starList.filter(Boolean).length;
    G.score=Math.max(100,Math.round(1000+G.left*10+G.hull*150-G.hits*100));G.newBest=!(prog.best[lvl]>=G.score);
    prog.stars[lvl]=Math.max(prog.stars[lvl]||0,G.stars);prog.best[lvl]=Math.max(prog.best[lvl]||0,G.score);save();S='RESULT'}
  else{G.radio=pick(['Reset the drum, rookie. We go again.','Breathe. Then spin.','Again. The valley is waiting.']);S='LOSE';braam(2)}
}

/* ---------- story flow ---------- */
function storyNext(){story.idx++;story.t=0;whoosh(.15);const ln=story.lines[story.idx];if(ln&&(ln[0]==='card'||ln[0]==='title'||ln[0]==='credits'))braam(ln[0]==='title'?1:0);if(story.idx>=story.lines.length)storyDone()}
function storyDone(){if(story.after==='play'){loadLevel(lvl);S='PLAY';story=null;return}S='MENU';G=null;story=null;menuSel=LEVELS.length-1}

}
