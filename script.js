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

/* ---------- film look: grain, vignette, letterbox ---------- */
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){const v=Math.random()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}g.putImageData(im,0,0);return ctx.createPattern(c,'repeat')})();
function film(bars){
  ctx.save();ctx.globalAlpha=.07;ctx.fillStyle=grain;ctx.translate(rnd(-128,0),rnd(-128,0));ctx.fillRect(0,0,W+256,H+256);ctx.restore();
  const v=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,bars);ctx.fillRect(0,H-bars,W,bars);
}
function txt(s,x,y,c,sz,al='center',fam=SF,w=400,sp=0){ctx.font=`${w} ${sz}px ${fam}`;ctx.textAlign=al;ctx.fillStyle=c;if(sp&&ctx.letterSpacing!==undefined)ctx.letterSpacing=sp+'px';ctx.fillText(s,x,y);if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px'}
function fitTxt(s,x,y,c,sz,sp,maxW=W-140){ctx.font=`400 ${sz}px ${TF}`;if(ctx.letterSpacing!==undefined)ctx.letterSpacing=sp+'px';let w=ctx.measureText(s).width;if(w>maxW){sz*=maxW/w;sp*=maxW/w}txt(s,x,y,c,sz,'center',TF,400,sp)}
function wrapC(s,x,y,maxW,lh,c,sz){ctx.font=`400 ${sz}px ${SF}`;const words=s.split(' '),lines=[];let line='';for(const w of words){const t=line?line+' '+w:w;if(ctx.measureText(t).width>maxW&&line){lines.push(line);line=w}else line=t}lines.push(line);
  lines.forEach((l,i)=>{ctx.textAlign='center';ctx.lineWidth=5;ctx.strokeStyle='rgba(0,0,0,.85)';ctx.strokeText(l,x,y+i*lh);ctx.fillStyle=c;ctx.fillText(l,x,y+i*lh)})}

/* ---------- the pit (gameplay view) ---------- */
function drawPit(){
  const c=G.c,cam=G.cam;
  // camera: drift, a gentle push toward the lamp, punch on latch, shake on spikes, zoom during the finale
  const tz=1+(G.slow>0?.25*(1-G.slow/G.slowT):0)+G.punch*.15+(G.warn?.03:0);cam.z+=(tz-cam.z)*.12;
  const lx=Math.cos(G.aim)*18,ly=Math.sin(G.aim)*12;cam.x+=(lx-cam.x)*.05;cam.y+=(ly-cam.y)*.05;cam.r+=((G.slow>0?.05:0)-cam.r)*.06;
  ctx.save();const sh=G.shake*14;ctx.translate(W/2+rnd(-sh,sh),H/2+rnd(-sh,sh));ctx.rotate(cam.r);ctx.scale(cam.z,cam.z);ctx.translate(-W/2-cam.x,-H/2-cam.y);
  // concrete pit
  const g=ctx.createRadialGradient(CX,CY,40,CX,CY,620);g.addColorStop(0,'#1a2026');g.addColorStop(1,'#050607');ctx.fillStyle=g;ctx.fillRect(-100,-100,W+200,H+200);
  ctx.strokeStyle='rgba(255,255,255,.04)';ctx.lineWidth=2;for(let k=0;k<14;k++){ctx.beginPath();ctx.arc(CX,CY,R+40+k*28,0,TAU);ctx.stroke()}
  // drum
  ctx.save();ctx.translate(CX,CY);ctx.rotate(G.rot);
  ctx.fillStyle='#0d1114';ctx.beginPath();ctx.arc(0,0,R+8,0,TAU);ctx.fill();
  ctx.strokeStyle='#b8692c';ctx.lineWidth=12;ctx.setLineDash([18,10]);ctx.beginPath();ctx.arc(0,0,R+20,0,TAU);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='rgba(255,255,255,.06)';ctx.lineWidth=3;for(let i=0;i<10;i++){ctx.rotate(TAU/10);ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(R,0);ctx.stroke()}
  ctx.restore();
  // ores
  const lit=o=>{const da=Math.abs(Math.atan2(Math.sin(o.a-G.aim),Math.cos(o.a-G.aim)));return da<=c.cone||G.flare>0||c.cone>1.5};
  for(const o of G.ores)if(!o.locked)drawOre(o,lit(o));
  // darkness with the lamp cone cut out
  if(c.cone<1.5){ctx.save();ctx.beginPath();ctx.rect(-200,-200,W+400,H+400);ctx.moveTo(CX,CY);ctx.arc(CX,CY,R+60,G.aim-c.cone,G.aim+c.cone);ctx.closePath();
    ctx.fillStyle=`rgba(0,0,0,${G.flare>0?.35:.93})`;ctx.fill('evenodd');ctx.restore()}
  // lamp beam (volumetric) + dust
  ctx.save();ctx.beginPath();ctx.moveTo(CX,CY);ctx.arc(CX,CY,R+60,G.aim-Math.min(c.cone,1.2),G.aim+Math.min(c.cone,1.2));ctx.closePath();ctx.clip();
  const sl=slagInBeam(),bg=ctx.createRadialGradient(CX,CY,10,CX,CY,R+60);bg.addColorStop(0,sl?'rgba(255,60,50,.4)':'rgba(255,200,120,.28)');bg.addColorStop(1,sl?'rgba(255,40,40,.06)':'rgba(255,190,110,.03)');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,230,190,.5)';for(let i=0;i<40;i++){const a=G.aim+Math.sin(i*12.9898)*Math.min(c.cone,1.2),r=((i*53+G.anim*20)%(R+50));ctx.fillRect(CX+Math.cos(a)*r,CY+Math.sin(a)*r,1.6,1.6)}ctx.restore();
  // ring guides
  [[.4,0],[.7,1],[1,2]].forEach(([f,t])=>{ctx.strokeStyle=ORE[t].c;ctx.globalAlpha=.4;ctx.lineWidth=2;ctx.beginPath();ctx.arc(CX,CY,f*(R-16),0,TAU);ctx.stroke()});ctx.globalAlpha=1;
  for(const o of G.ores)if(o.locked&&!o.slag)drawOre(o,true,true);
  // hub + lamp lens flare
  ctx.fillStyle='#b8692c';ctx.beginPath();ctx.arc(CX,CY,16,0,TAU);ctx.fill();
  const fl=ctx.createRadialGradient(CX,CY,2,CX,CY,90);fl.addColorStop(0,'rgba(255,230,180,.9)');fl.addColorStop(.2,'rgba(255,180,90,.25)');fl.addColorStop(1,'rgba(255,160,80,0)');ctx.fillStyle=fl;ctx.fillRect(CX-90,CY-90,180,180);
  ctx.fillStyle='rgba(255,200,140,.18)';ctx.fillRect(CX-260,CY-1.5,520,3);
  G.parts.forEach(p=>{ctx.globalAlpha=clamp(p.t*1.5,0,1);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3)});ctx.globalAlpha=1;
  ctx.restore();
}
function drawOre(o,lit,locked){
  const[x,y]=orePos(o);if(!lit&&!locked)return;
  if(o.slag){const p=.6+.4*Math.sin(G.anim*8+o.a*5);ctx.fillStyle=`rgba(255,59,59,${p})`;ctx.shadowColor=REDC;ctx.shadowBlur=16;ctx.beginPath();
    for(let i=0;i<7;i++){const a=i/7*TAU,r=(i%2?7:12);ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.fill();ctx.shadowBlur=0;return}
  const ready=ringOf(o.f)===o.ty,col=ORE[o.ty].c;
  if(ready&&!locked){ctx.strokeStyle=col;ctx.globalAlpha=.5+.5*Math.sin(G.anim*10);ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,17,0,TAU);ctx.stroke();ctx.globalAlpha=1}
  ctx.shadowColor=col;ctx.shadowBlur=locked?6:ready?22:6;ctx.fillStyle=locked?col:ready?col:'rgba(200,210,220,.55)';ctx.beginPath();ctx.arc(x,y,locked?7:10,0,TAU);ctx.fill();ctx.shadowBlur=0;
  if(!ready&&!locked){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,10,0,TAU);ctx.stroke()}
}
}
