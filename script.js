{
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,DT=1/60,TAU=Math.PI*2,CX=660,CY=372,R=250,BAR=44;
const AMBER='#ffb347',REDC='#ff3b3b',WHITE='#f3f5f7';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const TF='"Bebas Neue",Impact,sans-serif',SF='Inter,system-ui,sans-serif';
// ore types: density decides how far out it settles (radius fraction = density × spin² × 0.5)
const ORE=[{c:'#6dffa8',d:1,n:'LIGHT'},{c:'#5ab8ff',d:2,n:'MEDIUM'},{c:'#ffc83d',d:3,n:'HEAVY'}];
const ringOf=f=>f<.4?0:f<.7?1:2;
const RINGS=[[.4,0],[.7,1],[1,2]];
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
const held={};

function loadLevel(i){
  lvl=i;const c=LEVELS[i],queue=[],nw=Math.ceil(c.ores/3);
  for(let wv=0;wv<nw;wv++){const batch=[],sl=Math.round(c.slag*(wv+1)/nw)-Math.round(c.slag*wv/nw),nOre=Math.min(3,c.ores-wv*3),nTot=nOre+sl,baseA=rnd(0,TAU);
    for(let k=0;k<nOre;k++)batch.push({ty:k,d:ORE[k].d*rnd(.95,1.05),f:.04,a:baseA+k*(TAU/nTot)+rnd(-.22,.22),locked:false});
    for(let k=0;k<sl;k++)batch.push({ty:-1,d:rnd(1,3),f:.04,a:baseA+(nOre+k)*(TAU/nTot)+rnd(-.22,.22),locked:false,slag:true});queue.push(batch)}
  G={c,ores:queue.shift(),queue,waveT:c.wave,total:c.ores,t:0,anim:0,left:c.time,w:0,thr:0,rot:0,aim:-Math.PI/2,hull:3,spikeT:c.spike?rnd(...c.spike):Infinity,warn:false,brace:0,
     flare:0,flares:c.flare,fx:[],parts:[],shake:0,flash:0,punch:0,slow:0,slowT:0,latchCd:0,hits:0,ended:false,ending:false,cam:{z:1,x:0,y:0,r:0},redFx:0,intakeFx:0};
  paused=false;held.l=held.r=0;mouseAim=null;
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
  if(got){G.punch=.18;clank();const left=G.ores.filter(o=>!o.locked&&!o.slag).length;if(!left&&!G.queue.length){burst(CX,CY,AMBER,45);finale()}}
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
  if(!G)return;const rawDt=dt;G.anim+=dt;
  if(S==='STORY'){story.t+=dt;G.rot+=dt*1.2;return}
  if(S!=='PLAY'||paused)return;
  if(held.l)G.aim-=3*dt;if(held.r)G.aim+=3*dt;
  // slow motion finale
  if(G.slow>0){G.slow-=dt;dt*=.22;if(G.slow<=0){end(true);return}}
  const c=G.c;G.t+=dt;if(!G.ended)G.left-=dt;
  // drum: spin eases toward the throttle; spikes knock it back, then it recovers by itself
  G.w+=(G.thr-G.w)*Math.min(1,dt*1.6);G.rot+=G.w*2.4*c.spin*dt;
  const wp=Math.max(0,G.w);
  for(const o of G.ores){if(o.locked)continue;o.f+=(clamp(o.d*wp*wp*.5,0,1)-o.f)*Math.min(1,2.4*dt);o.a+=G.w*2.4*c.spin*dt*(o.slag?.6:1)} // slag tumbles slower, so it drifts past the ore instead of shadowing it
  // spikes
  if(c.spike&&!G.ended){const wasWarn=G.warn;G.spikeT-=dt;G.warn=G.spikeT<1.6;if(!wasWarn&&G.warn)alarm();
    if(G.spikeT<=0){if(G.brace>0){G.fx.push({x:CX,y:CY-40,t:0,text:'BRACED',big:1});G.shake=.2;clank()}else{G.w=Math.max(0,G.w-.45);damage('TORQUE SPIKE')}G.spikeT=rnd(...c.spike);G.warn=false}}
  G.brace=Math.max(0,G.brace-dt);G.flare=Math.max(0,G.flare-dt);G.latchCd-=dt;
  // intake: the next wave drops in
  if(G.queue.length&&!G.ended){G.waveT-=dt;if(G.waveT<=0){G.waveT=c.wave;G.ores.push(...G.queue.shift());G.fx.push({x:CX,y:CY-60,t:0,text:'INTAKE · NEW ORE'});G.shake=Math.max(G.shake,.15);G.intakeFx=1;clank();burst(CX,CY,'#8a939b',30)}}
  G.shake=Math.max(0,G.shake-rawDt);G.flash=Math.max(0,G.flash-rawDt*1.5);G.punch=Math.max(0,G.punch-rawDt);G.redFx=Math.max(0,G.redFx-rawDt);G.intakeFx=Math.max(0,G.intakeFx-rawDt*1.8);
  for(let i=G.parts.length-1;i>=0;i--){const p=G.parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.t-=dt;if(p.t<=0){G.parts[i]=G.parts[G.parts.length-1];G.parts.pop()}}
  for(let i=G.fx.length-1;i>=0;i--){if((G.fx[i].t+=dt)>=1.4)G.fx.splice(i,1)}
  hum();
  if(G.left<=0&&!G.ended)end(false,pick(LOSE.time));
}
function end(win,why){
  if(S!=='PLAY')return;G.why=why||'';
  if(win){const c=G.c;G.starList=[true,G.hits===0,G.t<=c.par];G.stars=G.starList.filter(Boolean).length;
    G.score=Math.max(100,Math.round(1000+G.left*10+G.hull*150-G.hits*100));G.newBest=!(prog.best[lvl]>=G.score);
    prog.stars[lvl]=Math.max(prog.stars[lvl]||0,G.stars);prog.best[lvl]=Math.max(prog.best[lvl]||0,G.score);save();S='RESULT'}
  else{G.radio=pick(['Reset the drum, rookie. We go again.','Breathe. Then spin.','Again. The valley is waiting.']);S='LOSE';braam(2)}
  hum();
}

/* ---------- story flow ---------- */
function storyNext(){story.idx++;story.t=0;whoosh(.15);const ln=story.lines[story.idx];if(ln&&(ln[0]==='card'||ln[0]==='title'||ln[0]==='credits'))braam(ln[0]==='title'?1:0);if(story.idx>=story.lines.length)storyDone()}
function storyDone(){if(story.after==='play'){loadLevel(lvl);S='PLAY';story=null;return}S='MENU';G=null;story=null;menuSel=LEVELS.length-1}

/* ---------- film look: grain, vignette, letterbox ---------- */
const grain=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),im=g.createImageData(256,256),buf=new Uint32Array(im.data.buffer);
  for(let i=0;i<buf.length;i++){const v=(Math.random()*255)|0;buf[i]=(255<<24)|(v<<16)|(v<<8)|v}g.putImageData(im,0,0);return ctx.createPattern(c,'repeat')})();
const vigGrad=(()=>{const v=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.95);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');return v})();
const pitGrad=(()=>{const g=ctx.createRadialGradient(CX,CY,40,CX,CY,620);g.addColorStop(0,'#1a2026');g.addColorStop(1,'#050607');return g})();
const flareGrad=(()=>{const fl=ctx.createRadialGradient(CX,CY,2,CX,CY,90);fl.addColorStop(0,'rgba(255,230,180,.9)');fl.addColorStop(.2,'rgba(255,180,90,.25)');fl.addColorStop(1,'rgba(255,160,80,0)');return fl})();
function film(bars){
  ctx.save();ctx.globalAlpha=.07;ctx.fillStyle=grain;ctx.translate(rnd(-128,0),rnd(-128,0));ctx.fillRect(0,0,W+256,H+256);ctx.restore();
  ctx.fillStyle=vigGrad;ctx.fillRect(0,0,W,H);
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
  ctx.fillStyle=pitGrad;ctx.fillRect(-100,-100,W+200,H+200);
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
  const inGreen=G.w>=GREEN[0]&&G.w<=GREEN[1];
  RINGS.forEach(([f,t])=>{ctx.strokeStyle=ORE[t].c;ctx.globalAlpha=inGreen?.58:.4;ctx.lineWidth=2;ctx.beginPath();ctx.arc(CX,CY,f*(R-16),0,TAU);ctx.stroke()});ctx.globalAlpha=1;
  for(const o of G.ores)if(o.locked&&!o.slag)drawOre(o,true,true);
  // hub + lamp lens flare
  ctx.fillStyle='#b8692c';ctx.beginPath();ctx.arc(CX,CY,16,0,TAU);ctx.fill();
  ctx.fillStyle=flareGrad;ctx.fillRect(CX-90,CY-90,180,180);
  ctx.fillStyle='rgba(255,200,140,.18)';ctx.fillRect(CX-260,CY-1.5,520,3);
  ctx.strokeStyle=sl?REDC:AMBER;ctx.lineWidth=3;ctx.beginPath();ctx.arc(CX,CY,R+32,G.aim-.06,G.aim+.06);ctx.stroke();
  if(G.intakeFx>0){ctx.strokeStyle='#8a939b';ctx.globalAlpha=G.intakeFx*.6;ctx.lineWidth=3;ctx.beginPath();ctx.arc(CX,CY,20+(1-G.intakeFx)*(R*.8),0,TAU);ctx.stroke();ctx.globalAlpha=1}
  G.parts.forEach(p=>{ctx.globalAlpha=clamp(p.t*1.5,0,1);ctx.fillStyle=p.c;ctx.fillRect(p.x,p.y,3,3)});ctx.globalAlpha=1;
  ctx.restore();
}
function drawOre(o,lit,locked){
  const[x,y]=orePos(o);if(!lit&&!locked)return;
  if(o.slag){const p=.6+.4*Math.sin(G.anim*8+o.a*5);ctx.fillStyle=`rgba(255,59,59,${p})`;ctx.shadowColor=REDC;ctx.shadowBlur=16;ctx.beginPath();
    for(let i=0;i<7;i++){const a=i/7*TAU,r=(i%2?7:12);ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ctx.fill();ctx.shadowBlur=0;return}
  const ready=ringOf(o.f)===o.ty,col=ORE[o.ty].c;
  if(ready&&!locked){ctx.strokeStyle=col;ctx.globalAlpha=.5+.5*Math.sin(G.anim*10);ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,17,0,TAU);ctx.stroke();
    ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(x,y,22,0,TAU);ctx.stroke();ctx.globalAlpha=1}
  ctx.shadowColor=col;ctx.shadowBlur=locked?6:ready?22:6;ctx.fillStyle=locked?col:ready?col:'rgba(200,210,220,.55)';ctx.beginPath();ctx.arc(x,y,locked?7:10,0,TAU);ctx.fill();ctx.shadowBlur=0;
  if(!ready&&!locked){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,10,0,TAU);ctx.stroke()}
}
function drawHUD(){
  const c=G.c;film(BAR);
  // letterbox HUD
  txt(`${c.key}`,24,30,c.col,30,'left',TF,400,2);
  ctx.font=`400 30px ${TF}`;if(ctx.letterSpacing!==undefined)ctx.letterSpacing='2px';
  const keyW=ctx.measureText(c.key).width;if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px';
  txt(c.sub.toUpperCase(),24+keyW+18,30,'#8a939b',16,'left',SF,600,3);
  const tl=Math.max(0,G.left);txt(`${Math.floor(tl/60)}:${String(Math.floor(tl%60)).padStart(2,'0')}`,W-24,32,tl<15?REDC:WHITE,32,'right',TF,400,2);
  txt(`PAR ${c.par}s`,W-110,30,G.t<=c.par?'#6dffa8':'#8a939b',16,'right',TF,400,2);
  if(muted)txt('MUTED [M]',W-210,30,AMBER,16,'right',TF,400,2);
  const got=G.ores.filter(o=>o.locked&&!o.slag).length,readyN=G.ores.filter(o=>!o.locked&&!o.slag&&ringOf(o.f)===o.ty).length;
  txt(`ORE ${got} / ${G.total}${readyN?` · ${readyN} READY`:''}`,W/2,32,WHITE,28,'center',TF,400,3);
  if(G.queue.length){const nw=Math.ceil(G.total/3);txt(`WAVE ${nw-G.queue.length}/${nw} · NEXT ${Math.ceil(G.waveT)}s`,360,H-16,'#8a939b',16,'center',TF,400,3)}
  for(let k=0;k<3;k++){ctx.fillStyle=k<G.hull?AMBER:'#2a2f34';ctx.fillRect(24+k*36,H-30,28,10)}txt('HULL',140,H-17,'#8a939b',15,'left',SF,600,3);
  if(G.c.flare){txt(`FLARE ×${G.flares}  [Q]`,W-24,H-16,G.flare>0?AMBER:G.flares?WHITE:'#555',18,'right',TF,400,2);
    if(G.flare>0){ctx.fillStyle='#2a2f34';ctx.fillRect(W-124,H-8,100,4);ctx.fillStyle=AMBER;ctx.fillRect(W-124,H-8,100*(G.flare/4),4)}}
  if(G.c.spike){txt(G.brace>0?'BRACING':'BRACE [SHIFT]',W/2,H-16,G.brace>0?AMBER:'#8a939b',20,'center',TF,400,3);
    if(G.brace>0){ctx.fillStyle='#2a2f34';ctx.fillRect(W/2-50,H-8,100,4);ctx.fillStyle=AMBER;ctx.fillRect(W/2-50,H-8,100*(G.brace/1.2),4)}}
  // spin gauge
  const gx=80,gy=150,gh=420,Y=v=>gy+gh-v*gh;
  ctx.fillStyle='rgba(10,12,14,.85)';ctx.fillRect(gx-30,gy-50,104,gh+108);ctx.strokeStyle='#2a2f34';ctx.lineWidth=2;ctx.strokeRect(gx-30,gy-50,104,gh+108);
  txt('SPIN',gx+22,gy-22,'#8a939b',20,'center',TF,400,4);
  ctx.fillStyle='#14181c';ctx.fillRect(gx,gy,44,gh);ctx.fillStyle='rgba(109,255,168,.3)';ctx.fillRect(gx,Y(GREEN[1]),44,Y(GREEN[0])-Y(GREEN[1]));
  ctx.fillStyle='rgba(255,255,255,.18)';[.25,.5,.75].forEach(v=>ctx.fillRect(gx-6,Y(v),6,1));
  ctx.strokeStyle='#6dffa8';ctx.lineWidth=2;ctx.strokeRect(gx,Y(GREEN[1]),44,Y(GREEN[0])-Y(GREEN[1]));
  const inG=G.w>=GREEN[0]&&G.w<=GREEN[1];ctx.fillStyle=inG?'#6dffa8':AMBER;ctx.fillRect(gx+10,Y(clamp(G.w,0,1)),24,gy+gh-Y(clamp(G.w,0,1)));
  ctx.fillStyle=WHITE;ctx.beginPath();ctx.moveTo(gx+48,Y(G.thr));ctx.lineTo(gx+62,Y(G.thr)-8);ctx.lineTo(gx+62,Y(G.thr)+8);ctx.fill();
  txt(`${Math.round(G.w*100)}%`,gx+22,gy+gh+50,'#8a939b',14,'center',SF,600,1);
  txt(inG?'IN THE GREEN':G.w<GREEN[0]?'SPIN UP ↑':'TOO FAST ↓',gx+22,gy+gh+28,inG?'#6dffa8':AMBER,17,'center',TF,400,2);
  // legend
  const lx=W-250;ORE.forEach((o,i)=>{ctx.fillStyle=o.c;ctx.beginPath();ctx.arc(lx,190+i*40,8,0,TAU);ctx.fill();txt(`${o.n} → ${RING_NAMES[i]}`,lx+20,196+i*40,'#c9d0d6',17,'left',TF,400,2)});
  if(G.c.slag){ctx.fillStyle=REDC;ctx.fillRect(lx-7,303,14,14);txt('SLAG → NEVER',lx+20,316,'#ff8a8a',17,'left',TF,400,2)}
  // alarms and messages
  if(G.c.slag&&slagInBeam()&&!G.ended)txt('SLAG IN THE BEAM · DON’T LATCH',CX,CY+R+70,'#ff8a8a',26,'center',TF,400,4);
  if(G.warn){const a=.18+.12*Math.sin(G.anim*24);ctx.fillStyle=`rgba(255,30,30,${a})`;ctx.fillRect(0,BAR,W,H-BAR*2);txt('TORQUE SPIKE INCOMING · PRESS SHIFT TO BRACE',W/2,96,'#ff9a9a',30,'center',TF,400,3)}
  if(lvl===0&&!G.ended&&G.t<25)txt(inG?'Ores glowing in their rings: point the lamp and CLICK':'Press ↑ (or click the gauge) to spin into the green band',W/2,96,WHITE,20,'center',SF,600);
  G.fx.forEach(f=>{ctx.globalAlpha=clamp(1.4-f.t,0,1);txt(f.text,f.x,f.y-f.t*30,f.big?REDC:WHITE,f.big?44:22,'center',TF,400,3);ctx.globalAlpha=1});
  if(G.redFx>0){ctx.fillStyle=`rgba(255,0,0,${G.redFx*.3})`;ctx.fillRect(0,0,W,H)}
  if(G.flash>0){ctx.fillStyle=`rgba(255,240,220,${G.flash*.6})`;ctx.fillRect(0,0,W,H)}
  if(G.slow>0){const k=1-G.slow/G.slowT;ctx.globalAlpha=clamp(k*2,0,1);txt('TURBINE ONLINE',W/2,H/2+8,WHITE,110,'center',TF,400,10);ctx.globalAlpha=1}
  if(paused)overlay('PAUSED',['Press Esc or P to resume'],'');
}

/* ---------- cinematic shots ---------- */
function shot(kind,t,who){
  const kz=1.04+t*.012;ctx.save();ctx.translate(W/2,H/2);ctx.scale(kz,kz);ctx.translate(-W/2-t*6,-H/2);
  if(kind==='city'||kind==='cityOn'){const on=kind==='cityOn'?clamp(t/3,0,1):.35;
    const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,on>.9?'#1a2a50':'#05070c');g.addColorStop(1,on>.9?'#40304a':'#11141a');ctx.fillStyle=g;ctx.fillRect(-100,0,W+300,H);
    ctx.fillStyle='rgba(255,255,255,.6)';for(let i=0;i<80;i++)ctx.fillRect((i*137)%W,(i*71)%260,1.4,1.4);
    ctx.fillStyle='#0a0c10';ctx.beginPath();ctx.moveTo(-100,H);for(let x=-100;x<W+300;x+=40)ctx.lineTo(x,330-60*Math.abs(Math.sin(x*.004))-30*Math.sin(x*.011));ctx.lineTo(W+300,H);ctx.fill();
    for(let i=0;i<46;i++){const x=-60+i*34,h=60+((i*97)%140),y=H-120-h;ctx.fillStyle='#07080b';ctx.fillRect(x,y,30,h+120);
      for(let r=0;r<h/16;r++)for(let q=0;q<3;q++){const lit=((i*7+r*13+q*5)%100)/100<on*(kind==='cityOn'?Math.min(1,t/(1+((i*3)%10)/5)):1)*.7;if(lit){ctx.fillStyle='rgba(255,200,110,.85)';ctx.fillRect(x+4+q*9,y+8+r*16,5,7)}}}
    ctx.fillStyle='rgba(255,180,90,.08)';ctx.fillRect(-100,H-200,W+300,200);
    ctx.strokeStyle='rgba(180,200,220,.25)';ctx.lineWidth=1;for(let i=0;i<60;i++){const x=(i*61+t*300)%W,y=(i*97+t*700)%H;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+16);ctx.stroke()}}
  else if(kind==='pit'){ctx.fillStyle='#050607';ctx.fillRect(-100,0,W+300,H);ctx.save();ctx.translate(W/2,H/2+60);ctx.scale(1,.42);
    ctx.fillStyle='#14181c';ctx.beginPath();ctx.arc(0,0,420,0,TAU);ctx.fill();ctx.strokeStyle='#b8692c';ctx.lineWidth=16;ctx.setLineDash([24,14]);ctx.rotate(G.anim*.5);ctx.beginPath();ctx.arc(0,0,430,0,TAU);ctx.stroke();ctx.setLineDash([]);ctx.restore();
    const bg=ctx.createRadialGradient(W/2,H/2+60,10,W/2,H/2+60,420);bg.addColorStop(0,'rgba(255,200,120,.35)');bg.addColorStop(1,'rgba(255,200,120,0)');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    silhouette('M',W*.72,H-60,1.4)}
  else if(kind==='control'||kind==='voltz'){ctx.fillStyle='#040608';ctx.fillRect(-100,0,W+300,H);
    for(let i=0;i<6;i++){const x=80+i*200,y=140+(i%2)*40;ctx.fillStyle='#0b1c24';ctx.fillRect(x,y,170,110);ctx.strokeStyle='rgba(90,184,255,.6)';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<34;k++)ctx.lineTo(x+5+k*4.8,y+60+Math.sin(k*.6+G.anim*3+i)*20*Math.sin(k*.2));ctx.stroke()}
    const r=120+8*Math.sin(G.anim*6);ctx.strokeStyle='#c792ff';ctx.lineWidth=4;ctx.beginPath();for(let k=0;k<=120;k++){const a=k/120*TAU,rr=r+(k%2?1:-1)*12*Math.abs(Math.sin(G.anim*9+k*.7));ctx.lineTo(W/2+Math.cos(a)*rr,H/2+60+Math.sin(a)*rr)}ctx.stroke();
    const vg=ctx.createRadialGradient(W/2,H/2+60,10,W/2,H/2+60,200);vg.addColorStop(0,'rgba(199,146,255,.35)');vg.addColorStop(1,'rgba(199,146,255,0)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H)}
  else if(kind==='alarm'){ctx.fillStyle='#070203';ctx.fillRect(-100,0,W+300,H);const a=G.anim*3;
    ctx.save();ctx.translate(W/2,170);ctx.rotate(a);const rg=ctx.createLinearGradient(0,0,700,0);rg.addColorStop(0,'rgba(255,40,40,.55)');rg.addColorStop(1,'rgba(255,40,40,0)');ctx.fillStyle=rg;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(700,-120);ctx.lineTo(700,120);ctx.fill();ctx.restore();
    ctx.fillStyle=REDC;ctx.beginPath();ctx.arc(W/2,170,26,0,TAU);ctx.fill();silhouette('P',W*.3,H-40,1.2)}
  else if(kind==='mara'||kind==='pip'){ // rim-lit close-up silhouettes
    const g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'#020304');g.addColorStop(1,kind==='mara'?'#2a1608':'#08202a');ctx.fillStyle=g;ctx.fillRect(-100,0,W+300,H);
    silhouette(kind==='mara'?'M':'P',W*.62,H+40,3.2,true)}
  ctx.restore();
}
function silhouette(who,x,y,s,rim){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);const rc=who==='M'?'rgba(255,170,80,.95)':'rgba(110,231,255,.95)';
  ctx.fillStyle='#000';
  if(who==='M'){ctx.beginPath();ctx.moveTo(-70,0);ctx.quadraticCurveTo(-66,-80,-26,-92);ctx.lineTo(-20,-118);ctx.quadraticCurveTo(-30,-150,-8,-166);ctx.quadraticCurveTo(26,-180,36,-150);ctx.lineTo(40,-130);ctx.lineTo(34,-116);ctx.lineTo(30,-100);ctx.quadraticCurveTo(66,-86,72,0);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.ellipse(6,-162,40,14,0,Math.PI,0);ctx.fill();ctx.fillRect(-36,-164,86,8); // hard hat
    if(rim){ctx.strokeStyle=rc;ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(48,-160);ctx.quadraticCurveTo(46,-150,36,-150);ctx.lineTo(40,-130);ctx.lineTo(34,-116);ctx.lineTo(30,-100);ctx.quadraticCurveTo(66,-86,72,0);ctx.stroke()}
    ctx.fillStyle=AMBER;ctx.beginPath();ctx.arc(30,-160,4,0,TAU);ctx.fill()}
  else{ctx.beginPath();ctx.ellipse(0,-120,46,34,0,0,TAU);ctx.fill();ctx.fillRect(-70,-150,140,6);ctx.fillRect(-4,-160,8,14);
    const e=ctx.createRadialGradient(16,-120,1,16,-120,30);e.addColorStop(0,'#e8ffff');e.addColorStop(.3,'#6ee7ff');e.addColorStop(1,'rgba(110,231,255,0)');ctx.fillStyle=e;ctx.beginPath();ctx.arc(16,-120,30,0,TAU);ctx.fill();
    if(rim){ctx.strokeStyle=rc;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,-120,46,34,0,-1.2,1.2);ctx.stroke()}
    ctx.strokeStyle='rgba(110,231,255,.3)';ctx.beginPath();ctx.moveTo(0,-86);ctx.lineTo(-30,0);ctx.lineTo(30,0);ctx.closePath();ctx.stroke()}
  ctx.restore();
}
function drawStory(){
  const ln=story.lines[story.idx];if(!ln)return;const[kind,who,line]=ln,t=story.t;
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  if(kind==='card'){const a=clamp(t*1.4,0,1)*clamp((4-t)*2,.35,1);ctx.globalAlpha=a;fitTxt(line,W/2,H/2+30,WHITE,96,4+Math.min(t,2)*5);ctx.globalAlpha=1;film(90);txt('Enter ▸',W-30,H-34,'#666',18,'right',TF,400,2);return}
  if(kind==='title'){const lv=LEVELS[lvl];const a=clamp(t*2,0,1);ctx.globalAlpha=a;
    const gl=ctx.createLinearGradient(W/2-400,0,W/2+400,0);const p=(t*.5)%1.6-.3;gl.addColorStop(clamp(p-.1,0,1),'#9aa3ab');gl.addColorStop(clamp(p,0,1),'#ffffff');gl.addColorStop(clamp(p+.1,0,1),'#9aa3ab');
    txt(`CHAPTER ${lvl+1}`,W/2,H/2-90,lv.col,30,'center',TF,400,12);ctx.font=`400 170px ${TF}`;ctx.textAlign='center';ctx.fillStyle=gl;if(ctx.letterSpacing!==undefined)ctx.letterSpacing='8px';ctx.fillText(line,W/2,H/2+70);if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px';
    txt(lv.sub.toUpperCase(),W/2,H/2+120,'#9aa3ab',24,'center',SF,600,8);ctx.globalAlpha=1;film(90);txt('PRESS ENTER TO BEGIN',W/2,H-34,AMBER,24,'center',TF,400,6);return}
  if(kind==='credits'){const y=H-t*60;fitTxt('DYNAMO CENTRIFUGE',W/2,y,WHITE,90,6);
    [['A GAME BY','Sakthi Harish R'],['STARRING','MARA · PIP · V.O.L.T.Z.'],['AND','YOU, ENGINEER'],['',''],['THANK YOU FOR PLAYING','']].forEach(([a,b],i)=>{txt(a,W/2,y+130+i*110,'#8a939b',22,'center',SF,600,6);txt(b,W/2,y+170+i*110,WHITE,40,'center',TF,400,4)});
    film(90);txt('Enter ▸',W-30,H-34,'#666',18,'right',TF,400,2);return}
  shot(kind,t,who);film(90);
  const a=clamp(t*3,0,1);ctx.globalAlpha=a;
  if(who)txt(who,W/2,H-58-(line.length>80?36:0),who==='MARA'?AMBER:who==='PIP'?'#6ee7ff':'#c792ff',20,'center',TF,400,6);
  wrapC(line,W/2,H-24-(line.length>80?36:0)+(who?0:-14),1000,34,WHITE,26);ctx.globalAlpha=1;
  txt('S · SKIP   ENTER ▸',W-30,30,'#666',16,'right',TF,400,3);
}
function overlay(head,lines,cta,starList){
  ctx.fillStyle='rgba(0,0,0,.78)';ctx.fillRect(0,0,W,H);txt(head,W/2,220,WHITE,100,'center',TF,400,6);let y=250;
  if(starList){['CLEARED','NO HULL DAMAGE',`UNDER ${G.c.par}s`].forEach((n,k)=>{const x=W/2-240+k*240,on=starList[k];ctx.save();ctx.translate(x,y+60);ctx.fillStyle=on?AMBER:'#2a2f34';ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?16:38;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)}ctx.fill();ctx.restore();txt(n,x,y+128,on?WHITE:'#555',20,'center',TF,400,3)});y+=150}
  lines.forEach((s,i)=>txt(s,W/2,y+50+i*34,'#c9d0d6',22,'center',SF));if(cta)txt(cta,W/2,y+50+lines.length*34+56,AMBER,32,'center',TF,400,4);
}
const RING_NAMES=['INNER','MIDDLE','OUTER'];
const MENU_HINTS=['Learn the spin','Lamp only','Torque spikes','Avoid the slag','Everything'];
const MENU_CARDS=LEVELS.map((L,i)=>({x:70+i*232,y:300,w:212,h:300,i}));
function drawMenu(){
  if(!G)G={anim:performance.now()/1000,rot:0};
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);shot('city',(G.anim*.2)%6,'');
  fitTxt('DYNAMO CENTRIFUGE',W/2,170,WHITE,110,6,W-200);txt('A VALLEY IN THE DARK.  ONE SPINNING DRUM.  ONE ENGINEER.',W/2,218,'#c9d0d6',22,'center',SF,600,4);
  const total=prog.stars.reduce((a,b)=>a+(b||0),0),bestSum=prog.best.reduce((a,b)=>a+(b||0),0);
  txt(`SELECT CHAPTER  ·  ★ ${total}/15${bestSum?`  ·  TOTAL ${bestSum}`:''}`,W/2,272,AMBER,28,'center',TF,400,5);
  MENU_CARDS.forEach(({x,y,w,h,i})=>{const L=LEVELS[i],on=i===menuSel,open=unlocked(i),st=prog.stars[i]||0;
    ctx.fillStyle=on?'rgba(30,34,38,.95)':'rgba(10,12,14,.9)';ctx.fillRect(x,y,w,h);ctx.strokeStyle=on?L.col:'#2a2f34';ctx.lineWidth=on?3:1.5;ctx.strokeRect(x,y,w,h);
    txt(`CHAPTER ${i+1}`,x+w/2,y+36,open?L.col:'#555',20,'center',TF,400,5);fitTxt(L.key,x+w/2,y+92,open?WHITE:'#555',44,1,w-24);
    if(!open){txt('LOCKED',x+w/2,y+170,'#555',30,'center',TF,400,6);txt('FINISH',x+w/2,y+206,'#555',16,'center',TF,400,3);txt(`${LEVELS[i-1].key} FIRST`,x+w/2,y+228,'#555',16,'center',TF,400,3);return}
    txt(MENU_HINTS[i],x+w/2,y+140,'#c9d0d6',16,'center',SF,600);
    txt(`${L.ores} ORE · ${L.time}s`,x+w/2,y+170,'#8a939b',18,'center',TF,400,3);
    for(let k=0;k<3;k++)txt('★',x+w/2-30+k*30,y+230,k<st?AMBER:'#2a2f34',30,'center',SF,600);
    txt(prog.best[i]?`BEST ${prog.best[i]}`:'NOT PLAYED',x+w/2,y+270,prog.best[i]?'#6dffa8':'#555',18,'center',TF,400,3)});
  film(44);txt('CLICK A CHAPTER OR PRESS 1–5',W/2,H-14,'#8a939b',18,'center',TF,400,4);
}
function syncButtons(){
  const play=S==='PLAY'&&!paused&&G;
  $('bUp').disabled=!play;$('bDown').disabled=!play;
  $('bBrace').disabled=!play||!G.c.spike;
  $('bFlare').disabled=!play||G.flares<=0||G.flare>0;
  $('bStart').disabled=!!play;
  $('bRestart').disabled=S==='MENU'||S==='STORY';
  $('bLevels').disabled=S==='MENU';
  $('bSkip').disabled=S!=='STORY';
}
function render(){
  syncButtons();
  if(S==='MENU'){drawMenu();return}
  if(S==='STORY'){drawStory();return}
  drawPit();drawHUD();
  if(S==='RESULT'){const last=lvl===LEVELS.length-1;overlay(`${G.c.key} · STABLE`,[`Time ${G.t.toFixed(1)}s · hull ${G.hull}/3 · score ${G.score}${G.newBest?' · NEW BEST':''}`],last?'ENTER: THE VALLEY':`ENTER: ${LEVELS[lvl+1].key}   ·   R: REPLAY   ·   L: CHAPTERS`,G.starList)}
  if(S==='LOSE')overlay('PIT LOST',[G.why,`Mara: “${G.radio}”`],'R: RETRY   ·   L: CHAPTERS');
}

/* ---------- loop ---------- */
let acc=0,lastT=performance.now();
function frame(n){requestAnimationFrame(frame);acc+=Math.min((n-lastT)/1000,.25);lastT=n;while(acc>=DT){update(DT);acc-=DT}render()}
requestAnimationFrame(frame);

/* ---------- input ---------- */
function pos(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]}
function chooseLevel(i){if(!unlocked(i)){thud();return}menuSel=i;audioOn();startLevel(i,true)}
function aimAt(x,y){if(S==='PLAY'&&G&&!paused){G.aim=Math.atan2(y-CY,x-CX);mouseAim=1}}
let dragGauge=false;
const gaugeHit=(x,y)=>x>=50&&x<=154&&y>=100&&y<=600;
cv.addEventListener('pointermove',e=>{const[x,y]=pos(e);if(dragGauge&&S==='PLAY'){setThrottle((150+420-y)/420);return}aimAt(x,y)});
cv.addEventListener('pointerdown',e=>{audioOn();cv.focus();const[x,y]=pos(e);
  if(S==='MENU'){const c=MENU_CARDS.find(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h);if(c)chooseLevel(c.i);return}
  if(S==='STORY'){storyNext();return}
  if(S!=='PLAY'){enter();return}
  if(gaugeHit(x,y)){dragGauge=true;setThrottle((150+420-y)/420);return} // click or drag the gauge to set spin
  aimAt(x,y);latch()});
window.addEventListener('pointerup',()=>{dragGauge=false});
window.addEventListener('pointercancel',()=>{dragGauge=false});
cv.addEventListener('wheel',e=>{if(S!=='PLAY')return;e.preventDefault();setThrottle(G.thr+(e.deltaY<0?.025:-.025))},{passive:false});
function enter(){audioOn();if(S==='MENU')chooseLevel(menuSel);else if(S==='STORY')storyNext();
  else if(S==='RESULT'){if(lvl<LEVELS.length-1){menuSel=lvl+1;startLevel(lvl+1,true)}else startEnding()}else if(S==='LOSE')startLevel(lvl,false)}
function restart(){audioOn();if(S==='MENU'||S==='STORY')return;startLevel(lvl,false)}
function toMenu(){S='MENU';story=null;paused=false;held.l=held.r=0;mouseAim=null;menuSel=lvl;G=null;hum()}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();
  if(k===' '||k.startsWith('arrow'))e.preventDefault();
  if(S==='PLAY'&&!paused){if(k==='arrowleft'||k==='a')held.l=1;if(k==='arrowright'||k==='d')held.r=1}
  if(e.repeat&&!(k==='arrowup'||k==='arrowdown'||k==='w'||k==='s'))return;
  if(k==='enter'){enter();return}
  if(S==='STORY'){if(k===' ')storyNext();if(k==='s')storyDone();return}
  if(k==='l'&&S!=='MENU'){toMenu();return}
  if(k==='r'){restart();return}
  if(k==='m'){muted=!muted;hum();if(S==='PLAY'&&G)G.fx.push({x:W-140,y:96,t:0,text:muted?'AUDIO MUTED':'AUDIO ON'});return}
  if(S==='MENU'){const L=LEVELS.length;if(/^[1-9]$/.test(k)&&+k<=L)chooseLevel(+k-1);if(k==='arrowright'||k==='d'){menuSel=(menuSel+1)%L;tick()}if(k==='arrowleft'||k==='a'){menuSel=(menuSel+L-1)%L;tick()}return}
  if(S!=='PLAY')return;
  if(k==='escape'||k==='p'){paused=!paused;hum();return}
  if(k==='arrowup'||k==='w')setThrottle(G.thr+.025);if(k==='arrowdown'||k==='s')setThrottle(G.thr-.025);
  if(k===' '||k==='f')latch();if(k==='shift')brace();if(k==='q')flare();
});
window.addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a')held.l=0;if(k==='arrowright'||k==='d')held.r=0});
window.addEventListener('blur',()=>{held.l=held.r=0;dragGauge=false});
const $=id=>document.getElementById(id);
$('bUp').onclick=()=>{audioOn();setThrottle(G?G.thr+.025:0);cv.focus()};$('bDown').onclick=()=>{audioOn();setThrottle(G?G.thr-.025:0);cv.focus()};
$('bBrace').onclick=()=>{audioOn();brace();cv.focus()};$('bFlare').onclick=()=>{audioOn();flare();cv.focus()};
$('bStart').onclick=()=>{enter();cv.focus()};$('bRestart').onclick=()=>{restart();cv.focus()};
$('bLevels').onclick=()=>{audioOn();toMenu();cv.focus()};$('bSkip').onclick=()=>{audioOn();if(S==='STORY')storyDone();cv.focus()};

/* ---------- sound design: trailer braams, whooshes, a hum that follows the drum ---------- */
let AC=null,humO=null,humG=null;
function audioOn(){if(AC){if(AC.state==='suspended')AC.resume();return}try{AC=new (window.AudioContext||window.webkitAudioContext)();humO=AC.createOscillator();humG=AC.createGain();const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=400;
  humO.type='sawtooth';humO.frequency.value=40;humG.gain.value=0;humO.connect(f).connect(humG).connect(AC.destination);humO.start()}catch(e){AC=null}}
function hum(){if(!AC||!humG)return;const active=!muted&&S==='PLAY'&&!paused&&G;humG.gain.setTargetAtTime(active?.03+.05*G.w:0,AC.currentTime,.1);if(active)humO.frequency.setTargetAtTime(38+G.w*70,AC.currentTime,.1)}
function braam(kind=0){if(!AC||muted)return;try{const t=AC.currentTime;[55,82.4,110].forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain(),lp=AC.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(kind===2?f*.8:f,t);if(kind===2)o.frequency.exponentialRampToValueAtTime(f*.5,t+2);
  lp.type='lowpass';lp.frequency.setValueAtTime(200,t);lp.frequency.exponentialRampToValueAtTime(kind===1?1800:900,t+.25);lp.frequency.exponentialRampToValueAtTime(150,t+2.2);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.06);g.gain.exponentialRampToValueAtTime(.0001,t+2.4);o.connect(lp).connect(g).connect(AC.destination);o.start(t);o.stop(t+2.5)})}catch(e){}}
function noise(d,f0,f1,v){if(!AC||muted)return;try{const n=AC.sampleRate*d,b=AC.createBuffer(1,n,AC.sampleRate),dd=b.getChannelData(0);for(let i=0;i<n;i++)dd[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/n);
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain(),t=AC.currentTime;s.buffer=b;fl.type='bandpass';fl.frequency.setValueAtTime(f0,t);fl.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.value=v;s.connect(fl).connect(g).connect(AC.destination);s.start()}catch(e){}}
const whoosh=(v=.3)=>noise(.5,300,2400,v),clank=()=>noise(.12,2500,900,.35),tick=()=>noise(.05,1800,1800,.15);
function alarm(){if(!AC||muted)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='triangle';o.frequency.setValueAtTime(660,t);o.frequency.setValueAtTime(880,t+.09);g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+.22);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.24)}catch(e){}}
function thud(){if(!AC||muted)return;try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(40,t+.4);g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.0001,t+.5);o.connect(g).connect(AC.destination);o.start();o.stop(t+.55)}catch(e){}}
}
