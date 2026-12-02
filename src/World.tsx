import React, {useLayoutEffect, useRef} from 'react';
import AUDIO from './audio-data.json';

const W=1920,H=1080,TAU=Math.PI*2;
export const BAR=8/7;
export const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const ease=(v:number)=>1-Math.pow(1-clamp(v),3);
const fract=(v:number)=>v-Math.floor(v);
const rand=(n:number)=>fract(Math.sin(n*127.1+311.7)*43758.5453123);
type Vec=[number,number,number];
type Shot={at:number,end:number,kind:string,variant:number};
const cuts=[0,2,4,6,8,10,12,14,16,18,20,22,24,26,28,30,32,34,36,38,40,42,44,46,48,50,52,54,56,58,60,62,64,66,68,70,72,74,76];
const kinds=['monolith','monolith','corridor','iris','corridor','monolith','iris','corridor','iris','monolith','corridor','iris','monolith','corridor','iris','corridor','monolith','iris','corridor','iris','eye','eye','eye','eye','iris','corridor','iris','monolith','iris','corridor','iris','monolith','corridor','iris','iris','corridor','monolith','iris','ending'];
export const SHOTS:Shot[]=cuts.map((b,i)=>({at:b*BAR,end:i<cuts.length-1?cuts[i+1]*BAR:90,kind:kinds[i],variant:i}));
export function getShot(t:number){return SHOTS.find(s=>t>=s.at&&t<s.end)||SHOTS[SHOTS.length-1];}

function rotate(p:Vec,rx:number,ry:number,rz:number):Vec{
 let[x,y,z]=p;let c=Math.cos(rx),s=Math.sin(rx);[y,z]=[y*c-z*s,y*s+z*c];
 c=Math.cos(ry);s=Math.sin(ry);[x,z]=[x*c+z*s,-x*s+z*c];
 c=Math.cos(rz);s=Math.sin(rz);return[x*c-y*s,x*s+y*c,z];
}
function color(a:string,b:string,k:number){const aa=a.match(/\w\w/g)!.map(x=>parseInt(x,16)),bb=b.match(/\w\w/g)!.map(x=>parseInt(x,16));return aa.map((x,i)=>Math.round(mix(x,bb[i],k)));}
function line(ctx:CanvasRenderingContext2D,pts:number[][],col:string,width=1,close=false){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();}
function polygon(ctx:CanvasRenderingContext2D,pts:number[][],fill:string,stroke?:string,width=1){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}}
function glow(ctx:CanvasRenderingContext2D,x:number,y:number,r:number,c:number[],a:number,sx=1,sy=1){ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(${c.join(',')},${a})`);g.addColorStop(.18,`rgba(${c.join(',')},${a*.65})`);g.addColorStop(1,`rgba(${c.join(',')},0)`);ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();}
const RAIN=Array.from({length:310},(_,i)=>({x:rand(i+1),y:rand(i+800),z:rand(i+1400),speed:rand(i+2800),l:rand(i+4000)}));
const MOTES=Array.from({length:90},(_,i)=>({x:rand(i+7000),y:rand(i+7600),z:rand(i+9000)}));

export function drawWorld(ctx:CanvasRenderingContext2D,frame:number){
 const t=frame/30,shot=getShot(t),local=t-shot.at,duration=shot.end-shot.at,progress=local/duration,v=shot.variant;
 const f=AUDIO.features[Math.min(frame,2699)],amp=f[0],bass=f[1];
 const beat=t*3.5,beatPulse=Math.exp(-fract(beat)*7),bridge=t>=40*BAR&&t<48*BAR,hero=t>=56*BAR&&t<76*BAR;
 let warm=hero?(.92+.06*Math.sin(t*.3)):t>=76*BAR?.35:0;
 if(t>=48*BAR&&t<56*BAR)warm=clamp((t-60)/4)*.32;
 const rgb=color('68e6e1','f0b67b',warm),accent=`rgb(${rgb.join(',')})`,alpha=(a:number)=>`rgba(${rgb.join(',')},${a})`;
 let thunder=0;
 for(const at of AUDIO.thunder){const dt=t-at;if(dt>=0&&dt<.7)thunder=Math.max(thunder,Math.exp(-dt*10)*(.6+.4*Math.pow(Math.cos(dt*70),2)));}
 ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#050a11';ctx.fillRect(0,0,W,H);
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#050a11');sky.addColorStop(.55,hero?'#1a2024':'#12232f');sky.addColorStop(1,'#060e17');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const camSway=Math.sin(t*.37)*9;
 glow(ctx,W*.57,H*.43,850,rgb,.075+amp*.035+thunder*.075,1,.62);
 // Distant topographical fog. No full-frame white flash: lightning lights a local cloud bank.
 for(let i=0;i<5;i++){
  ctx.beginPath();ctx.moveTo(-100,420+i*38);
  for(let x=-100;x<=W+100;x+=40){const y=420+i*38+Math.sin(x*.004+i*1.7+t*.08)*(30+i*9)+Math.sin(x*.011+i*3)*10;ctx.lineTo(x,y);}
  ctx.lineTo(W+100,H);ctx.lineTo(-100,H);ctx.closePath();ctx.fillStyle=`rgba(13,27,38,${.25-i*.027})`;ctx.fill();
 }
 ctx.save();ctx.translate(camSway,Math.sin(t*.29)*5);
 const drawIris=(isEye=false)=>{
  const ending=shot.kind==='ending';
  const cx=ending?960:960+(v%3-1)*135+Math.sin(t*.27)*35,cy=ending?465:isEye?485:535;
  const radius=ending?220:isEye?260:350+(v%3)*45+progress*24;
  const rx=isEye?.12:Math.sin(v*1.4)*.75+Math.sin(local*.33)*.08,ry=isEye?.05:Math.cos(v*.8)*.45,rz=ending?-.2:Math.sin(v*2)*.35;
  const proj=(p:Vec)=>{const q=rotate(p,rx,ry,rz),k=1100/(1100+q[2]);return[cx+q[0]*k,cy+q[1]*k,q[2]];};
  glow(ctx,cx,cy,radius*1.6,rgb,(isEye?.09:.16)+bass*.035,1,.85);
  // An eclipsed solid core: the rings have mass, rather than being a spectrum visualizer.
  if(!isEye&&!ending){const g=ctx.createRadialGradient(cx-100,cy-140,5,cx,cy,radius*.7);g.addColorStop(0,'#172630');g.addColorStop(.62,'#08121b');g.addColorStop(1,'#030810');ctx.beginPath();ctx.arc(cx,cy,radius*.61,0,TAU);ctx.fillStyle=g;ctx.fill();}
  const rings=isEye?3:hero?5:4;
  const faces:{pts:number[][],z:number,fill:string,stroke:string}[]=[];
  for(let ring=0;ring<rings;ring++){
   const r=radius*(.75+ring*.145),segments=ring===0?40:56,spin=(ring%2?-1:1)*(t*(isEye?.06:.12+ring*.013))+v*.5;
   for(let k=0;k<segments;k++){
    const a=k/segments*TAU+spin,b=(k+.83)/segments*TAU+spin;
    const segmentGlow=(k+Math.floor(beat*.5)+ring*3)%13===0;
    const thick=isEye?2:9+ring*2;
    const z=Math.sin(a*3+t*.2+ring)*6+ring*12;
    const p=[[Math.cos(a)*r,Math.sin(a)*r,z],[Math.cos(b)*r,Math.sin(b)*r,z],[Math.cos(b)*(r+thick),Math.sin(b)*(r+thick),z-9],[Math.cos(a)*(r+thick),Math.sin(a)*(r+thick),z-9]].map(p=>proj(p as Vec));
    faces.push({pts:p,z:p.reduce((sum,p)=>sum+p[2],0)/4,fill:segmentGlow?alpha(.5+beatPulse*.25):ring%2?'#14232d':'#0a151e',stroke:alpha(isEye?.24:segmentGlow?.9:.18+ring*.035)});
   }
  }
  faces.sort((a,b)=>b.z-a.z).forEach(f=>polygon(ctx,f.pts,f.fill,f.stroke,1.1));
  // Thin light rails, segmented draw-on, with a counter-rotating second voice after bar 56.
  for(let j=0;j<(hero?4:2);j++){
   const r=radius*(1.03+j*.11),pts=[];const phase=t*(j%2?-.33:.21)+j*1.8;
   for(let k=0;k<85;k++){const a=phase+k/84*TAU*(j%2?.4:.71);pts.push(proj([Math.cos(a)*r,Math.sin(a)*r,j*8-30]));}
   ctx.shadowBlur=9;ctx.shadowColor=accent;line(ctx,pts,alpha(isEye?.22:.62),j===0?2.1:1.2);ctx.shadowBlur=0;
  }
  const orbital=t*.43;const point=proj([Math.cos(orbital)*radius*1.18,Math.sin(orbital)*radius*1.18,-20]);
  glow(ctx,point[0],point[1],40,rgb,.22);ctx.fillStyle=accent;ctx.fillRect(point[0]-3,point[1]-3,6,6);
  if(!ending){
   const bracketR=(radius*1.32)*(1+.3*(1-ease(local/.23))),len=31;
   for(const[x,y]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const px=cx+x*bracketR,py=cy+y*bracketR*.84;line(ctx,[[px-x*len,py],[px,py],[px,py-y*len]],alpha(.28),1.4);}
  }
  if(hero){
   // The storm breaks open: a second luminous axis and radially deployed shards.
   const deploy=ease((t-64)/.65);
   ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.035);
   for(let j=0;j<32;j++){
    const a=j/32*TAU;const r1=radius*(1.45+rand(j+300)*.2),r2=r1+(24+rand(j+340)*110)*deploy;
    line(ctx,[[Math.cos(a)*r1,Math.sin(a)*r1*.81],[Math.cos(a)*r2,Math.sin(a)*r2*.81]],alpha(.07+.13*rand(j+370)),j%4===0?1.6:1);
   }
   ctx.restore();
   const core=proj([0,0,-30]);
   glow(ctx,core[0],core[1],radius*.6,rgb,.26,.2,1);
   ctx.shadowBlur=16;ctx.shadowColor=accent;
   line(ctx,[proj([0,-radius*.34*deploy,-30]),proj([0,radius*.34*deploy,-30])],alpha(.7+beatPulse*.25),3.2);
   ctx.shadowBlur=0;
   const closeNote=AUDIO.reply.filter(e=>e.at<=t&&e.at+e.dur+.14>=t).at(-1);
   const noteBright=closeNote?1:.2;
   const pts=[];for(let k=0;k<100;k++){const a=-t*.65+k/99*TAU*.55;pts.push(proj([Math.cos(a)*radius*.52,Math.sin(a)*radius*.52,Math.sin(a*2)*50]));}
   line(ctx,pts,`rgba(240,184,125,${noteBright*.75})`,2.3);
  }
  if(isEye){line(ctx,[[cx-37,cy],[cx+37,cy]],alpha(.36),1);line(ctx,[[cx,cy-37],[cx,cy+37]],alpha(.36),1);}
 };
 const drawMonolith=()=>{
  const close=v%3===1;
  const cx=v<2?1200:close?1020:930+(v%3-1)*220,cy=v<2?470:520;
  const s=(v<2?.82:close?1.34:.95)*(1+progress*.07),rx=-.11+Math.sin(v)*.15,ry=.52+Math.sin(local*.2+v)*.13,rz=v%2?.09:-.1;
  const p=(q:Vec)=>{const r=rotate(q,rx,ry,rz),k=1000/(1000+r[2]);return[cx+r[0]*s*k,cy+r[1]*s*k,r[2]];};
  glow(ctx,cx,cy,540,rgb,.18+thunder*.1,1,.85);
  // The sculptural split monolith, two solid shafts with a lit seam.
  const cuboid=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
   const V:Vec[]=[[x-w/2,y-h/2,z-d/2],[x+w/2,y-h/2,z-d/2],[x+w/2,y+h/2,z-d/2],[x-w/2,y+h/2,z-d/2],[x-w/2,y-h/2,z+d/2],[x+w/2,y-h/2,z+d/2],[x+w/2,y+h/2,z+d/2],[x-w/2,y+h/2,z+d/2]];
   const points=V.map(p),F=[[0,1,2,3],[1,5,6,2],[0,4,5,1],[4,7,6,5],[3,2,6,7],[0,3,7,4]];
   F.map((ids,i)=>({pts:ids.map(i=>points[i]),z:ids.reduce((a,i)=>a+points[i][2],0)/4,i})).sort((a,b)=>b.z-a.z).forEach(f=>polygon(ctx,f.pts,['#0b1620','#172833','#23313a','#050b13','#0a1620','#12212b'][f.i],alpha(.12),1));
   for(let i=0;i<7;i++){const yy=y-h/2+(i+1)/8*h;line(ctx,[p([x-w/2,yy,z-d/2-1]),p([x+w/2,yy,z-d/2-1])],alpha(.1),1);}
  };
  cuboid(-87,0,0,130,600,165);cuboid(77,-10,17,135,650,190);
  const left=p([-16,-301,-90]),right=p([-16,307,-90]);ctx.shadowBlur=17;ctx.shadowColor=accent;line(ctx,[left,right],alpha(.8+beatPulse*.2),4);ctx.shadowBlur=0;
  glow(ctx,(left[0]+right[0])/2,(left[1]+right[1])/2,360,rgb,.18,.15,1.1);
  // Broken orbital rails and floating masonry establish foreground parallax.
  for(let j=0;j<3;j++){const pts=[];for(let k=0;k<80;k++){const a=k/79*TAU*.77+t*.09+j*1.9;pts.push(p([Math.cos(a)*(300+j*38),Math.sin(a)*(110+j*18),Math.sin(a)*180]));}line(ctx,pts,alpha(j===1?.31:.12),j===1?1.8:1);}
  for(let j=0;j<8;j++){
   const a=j/8*TAU+t*.05;const xx=Math.cos(a)*(340+j*12),yy=Math.sin(a)*(210+j*9);
   const pt=p([xx,yy,100+Math.sin(a)*100]);ctx.save();ctx.translate(pt[0],pt[1]);ctx.rotate(a*.5);ctx.fillStyle=j%2?'#13232e':'#07121b';ctx.fillRect(-12,-24,24+j*2,48+j*6);ctx.strokeStyle=alpha(.18);ctx.strokeRect(-12,-24,24+j*2,48+j*6);ctx.restore();
  }
  const ground=p([0,530,40]);glow(ctx,ground[0],950,600,rgb,.1,1,.1);
 };
 const drawCorridor=()=>{
  const side=v%3-1,vx=960+side*240+Math.sin(local*.4)*35,vy=485+Math.cos(v*.7)*90;
  const roll=(v%2?1:-1)*.035+Math.sin(local*.3)*.012;
  ctx.translate(vx,vy);ctx.rotate(roll);ctx.translate(-vx,-vy);
  glow(ctx,vx,vy,390,rgb,.23+amp*.05,.8,.58);
  const speed=hero?1.5:.9;
  // Draw far to near. Every point is determined by t, no accumulated simulation.
  for(let n=28;n>=0;n--){
   const z=((n*105-t*speed*160)%3000+3000)%3000+80,k=800/z;
   if(k>6)continue;
   const bend=Math.sin(n*.31+v)*18;
   const left=vx-(170+bend)*k,right=vx+(170-bend)*k,top=vy-190*k,bottom=vy+230*k;
   const fade=clamp(1-z/3300),col=alpha(fade*.25);
   if(n%2===0){polygon(ctx,[[left-80*k,top-100*k],[left,top],[left,bottom],[left-70*k,bottom+70*k]],'#09131d',col,1);polygon(ctx,[[right,top],[right+105*k,top-70*k],[right+70*k,bottom+100*k],[right,bottom]],n%4?'#101d27':'#17262f',col,1);}
   line(ctx,[[left,bottom],[vx,bottom+14*k],[right,bottom]],alpha(fade*.29),Math.min(1.5,k*.6));
   if(n%3===0){line(ctx,[[left,top],[left,bottom]],alpha(fade*.65),Math.min(3,k));line(ctx,[[right,top],[right,bottom]],alpha(fade*.45),Math.min(2,k));line(ctx,[[left,top],[right,top]],alpha(fade*.11),1);}
  }
  // Continuous rails converge to the physical vanishing point, not an arbitrary HUD centre.
  for(let j=0;j<7;j++){const x=(j-3)*360;line(ctx,[[vx,vy+6],[vx+x,H+180]],alpha(j===3?.5:.09),j===3?2:1);}
  const floor=ctx.createLinearGradient(0,vy,0,H);floor.addColorStop(0,alpha(.07));floor.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=floor;ctx.fillRect(0,vy,W,H-vy);
  // A small slit at infinity binds this shot to the original monolith.
  ctx.shadowBlur=16;ctx.shadowColor=accent;line(ctx,[[vx,vy-48],[vx,vy+55]],alpha(.9),3);ctx.shadowBlur=0;
 };
 if(shot.kind==='monolith')drawMonolith();else if(shot.kind==='corridor')drawCorridor();else drawIris(shot.kind==='eye');
 ctx.restore();
 // Rain, as a continuous three-depth field. The bridge reduces density rather than switching weather off.
 const density=bridge?85:hero?310:210;
 for(let layer=0;layer<3;layer++){
  ctx.beginPath();
  for(let i=layer;i<density;i+=3){const q=RAIN[i],depth=.3+q.z*.7,x=fract(q.x-t*(.025+depth*.028))*(W+240)-100,y=fract(q.y+t*(.32+q.speed*.18)*depth)*(H+200)-100,l=(15+q.l*55)*depth*(hero?1.3:1);ctx.moveTo(x,y);ctx.lineTo(x-l*.25,y+l);}
  ctx.strokeStyle=alpha(bridge?.065:.09+layer*.035);ctx.lineWidth=.7+layer*.35;ctx.stroke();
 }
 // Sparse air matter: slow in the eye, faster outward flow in the climax.
 for(let i=0;i<MOTES.length;i++){
  const q=MOTES[i],x=fract(q.x+t*(hero?.027:.007)*(q.z+.4))*W,y=fract(q.y-t*.008)*H;
  ctx.fillStyle=alpha((hero?.32:.14)*q.z);ctx.fillRect(x,y,q.z>0.7?2.3:1.2,q.z>0.7?2.3:1.2);
 }
 // Side-light lightning, restrained to one vein; onset is the real thunder cue.
 if(thunder>.22){const id=AUDIO.thunder.filter(a=>a<=t).length,pts=[];let x=260+rand(id*9)*1200;for(let j=0;j<9;j++){x+=(rand(id*21+j)-.5)*90;pts.push([x,50+j*42]);}ctx.shadowBlur=12;ctx.shadowColor=accent;line(ctx,pts,alpha(thunder*.55),1.6);ctx.shadowBlur=0;}
 const vg=ctx.createRadialGradient(960,500,280,960,540,1130);vg.addColorStop(0,'rgba(1,5,10,0)');vg.addColorStop(.7,'rgba(1,5,10,.15)');vg.addColorStop(1,'rgba(1,5,10,.78)');ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 // Fine horizontal film texture, not flickering noise.
 ctx.fillStyle='rgba(0,0,0,.08)';for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
 // Two-frame dark cut, never full-screen white.
 if(frame>0&&local<2/30){ctx.fillStyle=`rgba(0,0,0,${.22*(1-local/(2/30))})`;ctx.fillRect(0,0,W,H);}
 // Composed ending remains visible all the way through the final frame.
 if(shot.kind==='ending'){const g=ctx.createLinearGradient(0,300,0,1000);g.addColorStop(0,'rgba(3,8,14,0)');g.addColorStop(.55,'rgba(3,8,14,.8)');g.addColorStop(1,'rgba(3,8,14,.9)');ctx.fillStyle=g;ctx.fillRect(0,300,W,780);}
}

export const World:React.FC<{frame:number}>=({frame})=>{
 const canvas=useRef<HTMLCanvasElement>(null);
 useLayoutEffect(()=>{const c=canvas.current;if(c)drawWorld(c.getContext('2d')!,frame);},[frame]);
 return <canvas ref={canvas} width={W} height={H} style={{position:'absolute',inset:0,width:W,height:H}}/>;
};
