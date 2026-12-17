window.createSuperVRenderer=function(s){
 const {C}=s;let ctx=s.ctx,spriteOverride=null;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function inCamera(x,w=0){return x+w>=s.camera.x-32&&x<=s.camera.x+C.W+32}
 function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
 function mixColor(a,b,t){const parse=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=parse(a),y=parse(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
 function drawBackground(){
  const {level,camera,worldFrame,player}=s,theme=level.theme||'dungeon';
  let colors={dungeon:['#11101e','#211633','#34234c'],forest:['#0b1518','#102529','#18363a'],castle:['#100c1c','#27142c','#462044'],spire:['#241b43','#42345e','#786b8b'],crypt:['#08121c','#0f2333','#17384a'],void:['#07040f','#1a0a2e','#2d0f45']}[theme];
  if(theme==='spire'){
   const topY=level.spireChase&&level.spireChase.sourceY||level.goalY;
   const progress=clamp((level.floor-(player.y+player.h/2))/(level.floor-topY),0,1);
   colors=colors.map((c,i)=>mixColor(c,['#d9c2c1','#f0d7b3','#ffe7bc'][i],progress));
  }
  const g=ctx.createLinearGradient(0,0,0,C.H);g.addColorStop(0,colors[0]);g.addColorStop(.7,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fillRect(0,0,C.W,C.H);
  for(let layerN=0;layerN<3;layerN++){
   const parallax=camera.x*(.12+layerN*.14),baseline=C.H+camera.y*(.08+layerN*.05);
   ctx.fillStyle=theme==='crypt'?['#0d1d28aa','#0b1822cc','#08121bee'][layerN]:['#191526aa','#171121cc','#100e19ee'][layerN];
   for(let i=-1;i<8;i++){
    const x=((i*100-parallax)%800+800)%800-80,h=72+((i*37+layerN*19)%72);
    if(theme==='forest'){ctx.beginPath();ctx.moveTo(x+38,baseline-h);ctx.lineTo(x+70,baseline-h-60);ctx.lineTo(x+102,baseline-h);ctx.fill();ctx.fillRect(x+64,baseline-h,12,h)}
    else{ctx.fillRect(x+18,baseline-h,18,h);ctx.fillRect(x,baseline-h-12,54,13);ctx.fillRect(x+8,baseline-h-23,38,12);ctx.fillRect(x+24,baseline-h-39,7,18)}
   }
  }
  for(let i=0;i<12;i++){
   const x=(i*57-worldFrame*(.16+i%3*.08))%520,y=((i*31+Math.sin(worldFrame*.02+i)*10-camera.y*.035)%235+235)%235;
   ctx.fillStyle=`rgba(180,126,255,${.11+(i%3)*.07})`;ctx.fillRect(x,y,2,2);
  }
 }
 function drawEnemy(e){
  if(!e.alive||!inCamera(e.x,e.w))return;
  const warn=e.alert>0||e.swoop&&e.swoop.stage==='wind';
  if(warn){ctx.save();ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillStyle=s.contrast?'#ffe66d':'#ff8798';ctx.fillText('!',e.x+e.w/2,e.y-5);ctx.restore()}
  ctx.save();ctx.translate(e.x+e.w/2+(e.swoop&&e.swoop.stage==='wind'?Math.sin(e.t*60)*1.5:0),e.y);ctx.scale(e.dir,1);
  const colors={soldier:'#ad8be0',wisp:'#69e7f0',crawler:'#edbd62',archer:'#d7c8b7',drowned:'#8fd9c8'},c=e.hit?'#fff':colors[e.type];
  ctx.shadowColor=c;ctx.shadowBlur=e.hit?14:8;ctx.fillStyle=c;
  if(e.type==='drowned'){
   const sway=Math.sin(e.t*3)*1.5;
   if(e.dormant){ctx.globalAlpha=.75;ctx.shadowBlur=3;ctx.fillRect(-7,15,14,7);ctx.fillRect(-5,11,10,5);ctx.fillStyle='#0b1f24';ctx.fillRect(-3,13,2,2);ctx.fillRect(2,13,2,2);ctx.fillStyle=c;ctx.fillRect(8,17,2,5);ctx.fillRect(10,16,2,2)}
   else{ctx.fillRect(-6,9,12,11);ctx.fillRect(-5,1,10,9);ctx.fillStyle='#0b1f24';ctx.fillRect(-3,4,2,3);ctx.fillRect(2,4,2,3);ctx.fillRect(-2,8,5,1);ctx.fillStyle=c;ctx.fillRect(5,10+sway,7,3);ctx.fillRect(10,7+sway,2,4);ctx.fillRect(-8,12-sway,3,7);ctx.fillStyle='#5fb3a3';for(let i=-6;i<6;i+=3)ctx.fillRect(i,20,2,2+((i+e.t*6)&1))}
  }else if(e.type==='wisp'){
   ctx.beginPath();ctx.arc(0,9,8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#0c2430';ctx.fillRect(-4,7,2,3);ctx.fillRect(3,7,2,3);
   ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-5,16);ctx.lineTo(-2,21);ctx.lineTo(1,16);ctx.lineTo(4,21);ctx.lineTo(7,15);ctx.closePath();ctx.fill();
  }else if(e.type==='crawler'){
   ctx.beginPath();ctx.moveTo(-11,20);ctx.lineTo(-8,7);ctx.lineTo(-4,13);ctx.lineTo(0,4);ctx.lineTo(4,13);ctx.lineTo(8,7);ctx.lineTo(11,20);ctx.closePath();ctx.fill();
   ctx.fillStyle='#241b13';ctx.fillRect(3,14,4,3);ctx.fillRect(-12,21,24,4);
  }else if(e.type==='archer'){
   ctx.fillRect(-7,8,14,15);ctx.fillRect(-6,1,12,9);ctx.fillStyle='#17131a';ctx.fillRect(-3,4,2,3);ctx.fillRect(3,4,2,3);
   ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(8,14,7,-1.2,1.2);ctx.stroke();ctx.fillRect(-6,23,4,4);ctx.fillRect(2,23,4,4);
  }else{
   ctx.fillRect(-7,8,14,15);ctx.fillRect(-6,1,12,9);ctx.fillStyle='#f8efff';ctx.fillRect(1,4,3,2);ctx.fillStyle='#342840';ctx.fillRect(-9,21,18,5);
   ctx.fillStyle=c;ctx.fillRect(-9,11,3,8);ctx.fillRect(6,11,3,8);
  }
  ctx.shadowBlur=0;ctx.restore();
 }
 function drawBoss(){
  const {boss,level,worldFrame}=s;if(!boss||!inCamera(boss.x,boss.w))return;
  ctx.save();ctx.translate(boss.x+boss.w/2,0);
  const dying=!!boss.dying;
  if(dying){ctx.globalAlpha=clamp(boss.deathTimer/.6,0,1);ctx.translate(0,Math.sin(worldFrame*.5)*2);ctx.scale(1+(.6-boss.deathTimer)*.18,1-(.6-boss.deathTimer)*.45)}
  if(!dying){roundRect(-24,level.floor-72,48,6,2,'#24172d','#a78bfa');ctx.fillStyle='#e7a5ff';ctx.fillRect(-22,level.floor-70,44*boss.hp/boss.maxHp,2)}
  ctx.scale(boss.face||1,1);if(boss.hue)ctx.filter=`hue-rotate(${boss.hue}deg)`;ctx.shadowColor='#a24fff';ctx.shadowBlur=dying?5:16;
  ctx.fillStyle='#17111f';ctx.beginPath();ctx.moveTo(-15,level.floor-53);ctx.lineTo(-24,level.floor-18);ctx.lineTo(-10,level.floor-10);ctx.lineTo(1,level.floor-24);ctx.lineTo(14,level.floor-12);ctx.lineTo(24,level.floor-21);ctx.lineTo(15,level.floor-54);ctx.closePath();ctx.fill();
  ctx.fillStyle=boss.hit?'#e7d9ff':'#21172b';ctx.fillRect(-16,level.floor-49,32,34);
  ctx.fillStyle='#493052';ctx.beginPath();ctx.moveTo(-21,level.floor-45);ctx.lineTo(-11,level.floor-52);ctx.lineTo(-6,level.floor-43);ctx.lineTo(-12,level.floor-34);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(21,level.floor-45);ctx.lineTo(11,level.floor-52);ctx.lineTo(6,level.floor-43);ctx.lineTo(12,level.floor-34);ctx.closePath();ctx.fill();
  ctx.fillStyle='#0c0912';ctx.beginPath();ctx.moveTo(-12,level.floor-58);ctx.lineTo(-17,level.floor-72);ctx.lineTo(-5,level.floor-63);ctx.lineTo(0,level.floor-68);ctx.lineTo(6,level.floor-63);ctx.lineTo(17,level.floor-72);ctx.lineTo(13,level.floor-55);ctx.lineTo(10,level.floor-46);ctx.lineTo(-10,level.floor-46);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c5a5ff';ctx.fillRect(-9,level.floor-54,5,3);ctx.fillRect(4,level.floor-54,5,3);
  ctx.fillStyle='#7e55af';ctx.fillRect(-14,level.floor-16,11,14);ctx.fillRect(3,level.floor-16,11,14);
  ctx.fillStyle='#282033';ctx.fillRect(-17,level.floor-3,15,3);ctx.fillRect(2,level.floor-3,15,3);
  ctx.save();ctx.translate(16,level.floor-39);ctx.rotate(boss.swing>0?-.95*(boss.swing/.42):-.1);
  ctx.fillStyle='#251829';ctx.fillRect(-3,-2,6,10);ctx.fillStyle='#bd9aff';ctx.fillRect(-1,-1,2,8);
  ctx.strokeStyle='#d9c8ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(2,30);ctx.lineTo(0,38);ctx.lineTo(-2,30);ctx.closePath();ctx.stroke();
  ctx.strokeStyle='#7b4bb0';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(2,29);ctx.stroke();ctx.restore();
  ctx.filter='none';
  if(boss.windup>0){
   const blink=.45+Math.sin(worldFrame*.3)*.25;ctx.globalAlpha=blink;ctx.textAlign='center';ctx.font='bold 9px sans-serif';
   if(boss.pendingPattern===0){ctx.fillStyle='#d7b3ff';ctx.fillText('EMBER',0,level.floor-79);for(let i=-1;i<=1;i++){ctx.beginPath();ctx.arc(i*9,level.floor-69,3,0,Math.PI*2);ctx.fill()}}
   else if(boss.pendingPattern===1){ctx.fillStyle='#ff8798';ctx.fillText('SPIKES',0,level.floor-79);for(const x of boss.spikeTargets){const tx=x-(boss.x+boss.w/2);ctx.beginPath();ctx.moveTo(tx,level.floor);ctx.lineTo(tx+10,level.floor-9);ctx.lineTo(tx+20,level.floor);ctx.closePath();ctx.strokeStyle='#ff8798';ctx.stroke();ctx.fillStyle='#ff8798';ctx.fillRect(tx,level.floor-2,20,2)}}
   else if(boss.pendingPattern===3){ctx.fillStyle='#ffd36d';ctx.fillText('QUAKE · JUMP',0,level.floor-79);ctx.strokeStyle='#ffd36d';ctx.lineWidth=2;for(const d of [-1,1]){ctx.beginPath();ctx.moveTo(d*14,level.floor-6);ctx.lineTo(d*34,level.floor-6);ctx.lineTo(d*28,level.floor-11);ctx.moveTo(d*34,level.floor-6);ctx.lineTo(d*28,level.floor-1);ctx.stroke()}}
   else{const tx=boss.teleportTarget-(boss.x+boss.w/2);ctx.fillStyle='#d8c8ff';ctx.fillText('SHIFT',tx,level.floor-66);ctx.strokeStyle='#d8c8ff';ctx.beginPath();ctx.moveTo(tx,level.floor-61);ctx.lineTo(tx+7,level.floor-54);ctx.lineTo(tx,level.floor-47);ctx.lineTo(tx-7,level.floor-54);ctx.closePath();ctx.stroke()}
  }
  ctx.restore();
 }
 const LOOK={cape:'#171522',trim:'#33283e',flame:'#8b35d8',glow:'#bd63ff',slash:'#e3c9ff',slashGlow:'#a78bfa'};
 function drawPlayer(){
  const p=spriteOverride||s.player,worldFrame=spriteOverride?spriteOverride.frame:s.worldFrame,L=s.look||LOOK;if(p.dead&&!p.respawnPending)return;
  ctx.save();if(p.respawnPending){ctx.globalAlpha=clamp(p.deathTimer/.4,0,1);ctx.filter='hue-rotate(245deg) saturate(1.7)'}else if(p.invuln>0&&Math.floor(worldFrame/3)%2)ctx.globalAlpha=.48;
  const cx=p.x+p.w/2,run=Math.abs(p.vx)>30&&p.onGround,step=run?Math.sin(p.anim)*2:0,tail=run?Math.sin(p.anim)*3:Math.sin(worldFrame*.035)*1.3,flame=Math.sin(worldFrame*.3)*1.5;
  ctx.translate(cx,p.y+p.h);ctx.scale(p.face*p.squashX,p.squashY);ctx.translate(0,-p.h);
  if(p.form>0||p.dash>0){ctx.strokeStyle=p.form>0?'#d7c6ffbb':'#a66cff99';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,15,14+Math.sin(worldFrame*.2)*2,20,0,0,Math.PI*2);ctx.stroke()}
  ctx.fillStyle='#0b0b12';ctx.fillRect(-6+step,21,5,7);ctx.fillRect(2-step,21,5,7);ctx.fillStyle='#343146';ctx.fillRect(-8+step,27,8,3);ctx.fillRect(1-step,27,8,3);
  ctx.fillStyle=L.cape;ctx.beginPath();ctx.moveTo(-8,9);ctx.lineTo(-5,8);ctx.lineTo(-7,21);ctx.lineTo(-13-tail,29);ctx.lineTo(-5,25);ctx.lineTo(-1,20);ctx.lineTo(3,25);ctx.lineTo(10+tail,29);ctx.lineTo(8,19);ctx.lineTo(7,9);ctx.closePath();ctx.fill();
  ctx.fillStyle=L.trim;ctx.fillRect(-10-tail,27,6,2);ctx.fillRect(7+tail,27,5,2);
  ctx.fillStyle='#201c2b';ctx.beginPath();ctx.moveTo(-8,8);ctx.lineTo(-7,4);ctx.lineTo(-9,0);ctx.lineTo(-7,-5);ctx.lineTo(-4,-9);ctx.lineTo(2,-10);ctx.lineTo(7,-7);ctx.lineTo(10,-2);ctx.lineTo(8,5);ctx.lineTo(6,10);ctx.closePath();ctx.fill();
  ctx.fillStyle='#383246';ctx.fillRect(-8,-4,2,11);ctx.fillRect(6,-4,2,9);ctx.fillStyle='#13111b';ctx.fillRect(-7,-8,12,5);ctx.fillRect(-5,-10,8,3);
  ctx.fillStyle='#e8b79a';ctx.fillRect(-4,-3,9,8);ctx.fillRect(4,0,2,3);ctx.fillStyle='#121019';ctx.fillRect(-5,-5,10,3);ctx.fillRect(-2,-3,2,2);ctx.fillRect(3,-4,3,3);
  ctx.fillStyle='#d8c1ff';ctx.shadowColor='#b586ff';ctx.shadowBlur=7;ctx.fillRect(-3,-1,2,2);ctx.fillRect(3,-1,2,2);ctx.shadowBlur=0;
  ctx.fillStyle='#111019';ctx.beginPath();ctx.moveTo(-7,6);ctx.lineTo(-10,8);ctx.lineTo(-8,13);ctx.lineTo(-5,10);ctx.lineTo(0,13);ctx.lineTo(5,10);ctx.lineTo(8,13);ctx.lineTo(10,8);ctx.lineTo(6,6);ctx.lineTo(3,9);ctx.lineTo(0,7);ctx.lineTo(-3,9);ctx.closePath();ctx.fill();
  ctx.fillStyle='#16141f';ctx.fillRect(-5,12,10,10);ctx.fillStyle='#3b3548';ctx.fillRect(-7,18,14,2);ctx.fillStyle='#bc9bff';ctx.fillRect(-1,18,3,2);ctx.fillStyle='#5e4d72';ctx.fillRect(-8,12,2,7);ctx.fillRect(7,12,2,7);
  ctx.save();ctx.translate(-13,15);ctx.shadowColor=L.glow;ctx.shadowBlur=10;ctx.fillStyle=L.flame;ctx.beginPath();ctx.moveTo(-3,3);ctx.lineTo(-4,-1);ctx.lineTo(-2,-4-flame);ctx.lineTo(0,-2);ctx.lineTo(2,-8-flame);ctx.lineTo(3,-3);ctx.lineTo(6,-5);ctx.lineTo(5,0);ctx.lineTo(3,4);ctx.closePath();ctx.fill();ctx.fillStyle='#e7c4ff';ctx.fillRect(-1,-2,3,4);ctx.fillStyle='#e8b79a';ctx.fillRect(-5,5,9,3);ctx.restore();
  ctx.save();ctx.translate(8,16);ctx.strokeStyle='#e8b79a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(3,2);ctx.stroke();ctx.strokeStyle='#4b3b57';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(2,1);ctx.lineTo(7,5);ctx.stroke();ctx.strokeStyle='#a76aff';ctx.lineWidth=4;ctx.shadowColor='#a45bff';ctx.shadowBlur=8;ctx.beginPath();ctx.moveTo(6,4);ctx.quadraticCurveTo(13,9,20,9);ctx.quadraticCurveTo(15,13,9,11);ctx.stroke();ctx.strokeStyle='#e7caff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(7,4);ctx.quadraticCurveTo(14,9,20,9);ctx.stroke();ctx.restore();
  if(p.slash>0){ctx.strokeStyle=L.slash;ctx.lineWidth=3;ctx.shadowColor=L.slashGlow;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(4,14,21,-1.15,.85);ctx.stroke();ctx.shadowBlur=0}
  ctx.restore();
 }
 // Draws Super V anywhere (result portraits, the ending): o = {x, y (feet), scale, face, frame, pose: idle|run|slash}
 function drawSprite(target,o){const saved=ctx;ctx=target;spriteOverride={x:o.x-7.5,y:o.y-29,w:15,h:29,vx:o.pose==='run'?100:0,vy:0,face:o.face||1,onGround:true,anim:o.frame*.2,invuln:0,form:0,dash:0,slash:o.pose==='slash'?.1:0,squashX:1,squashY:1,dead:false,respawnPending:false,frame:o.frame};
  target.save();target.translate(o.x,o.y);target.scale(o.scale,o.scale);target.translate(-o.x,-o.y);try{drawPlayer()}finally{target.restore();ctx=saved;spriteOverride=null}}
 // Enemy shots are diamonds and the player's bolts are round, so they differ by shape, not only colour
 function drawProjectile(p){if(!inCamera(p.x,8))return;ctx.save();const enemy=p.team==='enemy',hc=s.contrast;ctx.fillStyle=enemy?(hc?'#ffe14d':'#ff7189'):'#bd91ff';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.beginPath();
  if(enemy){const r=p.type==='arrow'?4:5;ctx.moveTo(p.x,p.y-r);ctx.lineTo(p.x+r,p.y);ctx.lineTo(p.x,p.y+r);ctx.lineTo(p.x-r,p.y);ctx.closePath()}else ctx.arc(p.x,p.y,4,0,7);
  ctx.fill();if(enemy&&hc){ctx.shadowBlur=0;ctx.strokeStyle='#120a00';ctx.lineWidth=1.5;ctx.stroke()}ctx.restore()}
 function drawWater(t){
  const {camera,worldFrame,level}=s,top=t.y,x0=camera.x-10,w=C.W+20;if(top>level.floor+40)return;
  const V=level.theme==='void',g=ctx.createLinearGradient(0,top,0,top+80);g.addColorStop(0,V?'#b36bff66':'#3fd2d866');g.addColorStop(1,V?'#2a0a4aaa':'#0a3b4daa');ctx.fillStyle=g;ctx.fillRect(x0,top,w,level.floor+100-top);
  ctx.strokeStyle=t.warning?(s.contrast?'#ffe14d':'#ff9fb0'):V?'#e0b3ff':'#9ff4f2';ctx.lineWidth=t.warning?3:2;ctx.setLineDash(t.warning?[6,4]:[]);ctx.globalAlpha=.85;ctx.beginPath();
  for(let x=Math.floor(x0/8)*8;x<=x0+w;x+=8){const y=top+Math.sin(x*.05+worldFrame*.08)*2.2;x===Math.floor(x0/8)*8?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  // warning by shape too: pulsing ▲ markers on the high-water line (a gentle pulse, not a hard blink)
  if(t.warning){ctx.globalAlpha=.6+.4*Math.sin(worldFrame*.2);ctx.fillStyle=s.contrast?'#ffe14d':'#ffc2cc';for(let x=Math.floor(x0/96)*96+36;x<x0+w;x+=96){ctx.beginPath();ctx.moveTo(x,t.high-12);ctx.lineTo(x+6,t.high-2);ctx.lineTo(x-6,t.high-2);ctx.fill();ctx.fillStyle='#1a0d10';ctx.fillRect(x-.5,t.high-9,1.5,4);ctx.fillRect(x-.5,t.high-4,1.5,1.5);ctx.fillStyle=s.contrast?'#ffe14d':'#ffc2cc'}ctx.globalAlpha=1}
  // high-water mark on the walls, so players can see how far the tide will rise
  ctx.fillStyle=V?'#e0b3ff55':'#9ff4f255';for(let x=Math.floor(x0/48)*48;x<x0+w;x+=48)ctx.fillRect(x,t.high-1,22,2)}
 function drawLevel(){
  const {level,camera,worldFrame,runePulse,player,items,enemies,boss,hazards,projectiles}=s;
  drawBackground();ctx.save();ctx.translate(-camera.x,-camera.y);ctx.drawImage(level.staticLayer,0,0);
  if(level.theme==='forest')for(const z of level.fogZones){if(z.x+z.w<camera.x-50||z.x>camera.x+C.W+50)continue;const fog=ctx.createLinearGradient(z.x,0,z.x+z.w,0);fog.addColorStop(0,'#86c9ce00');fog.addColorStop(.5,'#86c9ce24');fog.addColorStop(1,'#86c9ce00');ctx.fillStyle=fog;ctx.fillRect(z.x,52,z.w,level.floor-52)}
  for(const z of level.windZones||[]){ctx.save();ctx.globalAlpha=.15;ctx.fillStyle='#a5eaff';ctx.fillRect(z.x,z.y,z.w,z.h);ctx.strokeStyle='#c2f3ff';ctx.lineWidth=1;for(let i=0;i<4;i++){const y=z.y+((i*17+worldFrame*1.6)%z.h);ctx.beginPath();ctx.moveTo(z.x,y);ctx.quadraticCurveTo(z.x+z.w/2,y-5,z.x+z.w,y);ctx.stroke()}ctx.restore()}
  for(const p of level.platforms){if(!p.moving&&!p.temporary)continue;ctx.fillStyle='#3d3150';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#a78bfa';ctx.fillRect(p.x,p.y,p.w,2);ctx.fillStyle='#171421';for(let x=p.x+8;x<p.x+p.w;x+=19)ctx.fillRect(x,p.y+5,3,3)}
  for(const r of level.runes||[]){ctx.save();ctx.translate(r.x,r.baseY-18);const runeScale=1+runePulse*.32;ctx.scale(runeScale,runeScale);ctx.shadowBlur=10+runePulse*18;ctx.shadowColor='#a78bfa';ctx.fillStyle=r.active?'#d8c8ff':'#8b5cf6';ctx.fillRect(-6,-13,12,22);ctx.fillStyle='#191322';ctx.fillRect(-3,-8,6,9);ctx.fillStyle='#e2d5ff';ctx.fillRect(-1,-6,2,5);ctx.restore()}
  if(level.vertical){ctx.save();ctx.translate(level.goalX,level.goalY);ctx.shadowColor=level.spireChase&&level.spireChase.active?'#ffe5bd':'#c4b5fd';ctx.shadowBlur=16;ctx.strokeStyle='#d9c8ff';ctx.lineWidth=2;ctx.strokeRect(-10,-19,20,38);ctx.fillStyle='#8b5cf6';ctx.beginPath();ctx.arc(0,0,4+Math.sin(worldFrame*.12)*1.5,0,Math.PI*2);ctx.fill();ctx.restore()}
  if(level.spireChase&&level.spireChase.active){const chase=level.spireChase;const voidGlow=ctx.createLinearGradient(0,chase.voidY,0,chase.voidY+52);voidGlow.addColorStop(0,'#ff577955');voidGlow.addColorStop(1,'#300b2455');ctx.fillStyle=voidGlow;ctx.fillRect(0,chase.voidY,level.width,level.floor+320-chase.voidY);ctx.fillStyle='#ff8690';ctx.globalAlpha=.7;ctx.fillRect(0,chase.voidY,level.width,2);ctx.globalAlpha=1}
  hazards.forEach(h=>{if(!inCamera(h.x,h.w||0))return;if(h.type==='spikes'){const baseY=h.y+h.h,hc=s.contrast;ctx.fillStyle=hc?'#ffffff':'#d5cced';ctx.strokeStyle='#14101c';ctx.lineWidth=1;for(let x=h.x;x<h.x+h.w;x+=10){ctx.beginPath();ctx.moveTo(x,baseY);ctx.lineTo(x+5,baseY-9);ctx.lineTo(x+10,baseY);ctx.fill();if(hc)ctx.stroke()}ctx.fillStyle='#fa7a86';ctx.fillRect(h.x,baseY-2,h.w,2)}});
  // boss quake shockwaves: a low violet crest rolling along the floor (jump over it)
  hazards.forEach(h=>{if(h.type!=='wave'||!inCamera(h.x,h.w))return;ctx.save();ctx.fillStyle='#c48bff';ctx.shadowColor='#c48bff';ctx.shadowBlur=10;const crest=Math.sin(h.t*30)*1.5;ctx.beginPath();ctx.moveTo(h.x,h.y+h.h);ctx.quadraticCurveTo(h.x+h.w/2,h.y-4+crest,h.x+h.w,h.y+h.h);ctx.fill();ctx.fillStyle='#fff1';ctx.fillRect(h.x-h.vx*.05,h.y+h.h-3,h.w,3);ctx.restore()});
  hazards.forEach(h=>{if(h.type!=='blade'||!inCamera(h.anchorX))return;ctx.save();ctx.strokeStyle='#9181a4';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(h.anchorX,h.anchorY);ctx.lineTo(h.cx||h.anchorX,h.cy||h.anchorY+h.length);ctx.stroke();ctx.translate(h.cx||h.anchorX,h.cy||h.anchorY+h.length);ctx.rotate(h.angle||0);ctx.fillStyle='#d7cfeb';ctx.shadowColor='#ae8fff';ctx.shadowBlur=7;ctx.beginPath();ctx.moveTo(-5,-9);ctx.lineTo(5,-9);ctx.lineTo(3,8);ctx.lineTo(0,12);ctx.lineTo(-3,8);ctx.closePath();ctx.fill();ctx.restore()});
  hazards.forEach(h=>{if(h.type!=='falling'||!inCamera(h.x,h.w))return;ctx.fillStyle=h.triggered?'#70556c':'#352c43';ctx.fillRect(h.x,h.y,h.w,h.h);ctx.strokeStyle='#d69bb2';ctx.strokeRect(h.x+.5,h.y+.5,h.w-1,h.h-1);ctx.fillStyle='#b9a2c6';ctx.fillRect(h.x+4,h.y+5,3,3);ctx.fillRect(h.x+12,h.y+12,4,3)});
  items.forEach(it=>{const distance=Math.hypot(player.x+player.w/2-it.x,player.y+player.h/2-it.y);if(it.got||!inCamera(it.x,8)||it.hidden&&distance>120)return;const bob=Math.sin(worldFrame*.06+it.x)*2;ctx.save();ctx.translate(it.x,it.y+bob);
   if(it.type==='coin'){ctx.shadowBlur=10;ctx.shadowColor=s.palette.gold;ctx.fillStyle=s.palette.gold;ctx.beginPath();ctx.ellipse(0,0,5,7,0,0,7);ctx.fill();ctx.fillStyle='#fff0a0';ctx.fillRect(-1,-4,2,8)}
   else{const col=it.type==='star'?'#fff092':it.type==='health'?'#ff8baf':it.type==='mana'?'#74e8ff':it.type==='life'?'#ff728c':'#bf96ff';if(it.type==='star'&&it.hidden){ctx.globalAlpha=.16+clamp(1-distance/120,0,1)*.34;ctx.strokeStyle=col;ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,9+Math.sin(worldFrame*.14)*2,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=it.hidden?.18+clamp(1-distance/120,0,1)*.82:1;ctx.shadowBlur=13;ctx.shadowColor=col;ctx.fillStyle=col;ctx.beginPath();ctx.arc(0,0,6,0,7);ctx.fill();ctx.fillStyle='#fff';ctx.fillRect(-2,-2,4,4)}
   ctx.restore();
  });
  enemies.forEach(drawEnemy);if(boss)drawBoss();drawPlayer();projectiles.forEach(drawProjectile);if(level.tide)drawWater(level.tide);ctx.restore();
 }
 return {drawLevel,drawWater,drawEnemy,drawBoss,drawPlayer,drawProjectile,drawSprite,inCamera};
};
