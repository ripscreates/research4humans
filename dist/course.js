const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#fff8f2', pink = '#ee8ca7', dark = '#63132e';
let playing = !preference.matches, clock = 2.5, previous, frame;
function line(points, color, width = 2) {
  ctx.beginPath();
  points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}
function face(points, fill) {
  ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = pink; ctx.lineWidth = 1.6; ctx.stroke();
}
function circle(x,y,r,color,fill=true) {
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
  if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=4;ctx.stroke()}
}
function block(x,y,w,end=y) {
  const dx=19,dy=-11,bottom=390;
  face([[x,y],[x+w,end],[x+w,bottom],[x,bottom]],dark);
  ctx.save();ctx.clip();
  for(let j=x-180;j<x+w;j+=8)line([[j,bottom],[j+160,bottom-160]],'#a84160',1);
  ctx.restore();
  face([[x+w,end],[x+w+dx,end+dy],[x+w+dx,bottom+dy],[x+w,bottom]],'#8b3050');
  face([[x,y],[x+dx,y+dy],[x+w+dx,end+dy],[x+w,end]],'#dc7796');
}
function grip(angle){return [458+110*Math.sin(angle),74+110*Math.cos(angle)]}
function draw() {
  const box=canvas.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(box.width*dpr)),h=Math.max(1,Math.round(box.height*dpr));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const scale=Math.min(w/830,h/418);
  ctx.setTransform(scale,0,0,scale,(w-830*scale)/2,(h-418*scale)/2);ctx.clearRect(-1000,-1000,3000,3000);
  ctx.lineCap='round';ctx.lineJoin='round';
  for(let x=12;x<830;x+=18)for(let y=32;y<395;y+=18)circle(x,y,.9,'#b34b68');
  line([[10,392],[810,392]],'#bd5d78',1);
  block(12,333,95);block(166,295,63);block(292,267,58);block(558,277,78);block(636,277,94,192);block(730,192,64);
  line([[352,83],[388,61],[582,61]],pink,3);line([[352,83],[547,83],[582,61]],pink,3);
  line([[547,83],[547,254]],'#bc5d79',3);
  const t=clock%13;
  const swing=Math.min(1,Math.max(0,(t-6)/2.5));
  const angle=-.78+1.56*(1-Math.cos(Math.PI*swing))/2;
  const [gx,gy]=grip(angle);
  line([[458,74],[gx,gy-8]],pink,3);circle(gx,gy,9,ink,false);
  let x,y,pose='run',hand;
  function leap(a,b,start,end,u,height){x=a+(b-a)*u;y=start+(end-start)*u-4*height*u*(1-u);pose='leap'}
  if(t<1.4){x=28+66*t/1.4;y=331}
  else if(t<2.8)leap(94,184,331,293,(t-1.4)/1.4,62);
  else if(t<3.5){x=184+32*(t-2.8)/.7;y=293}
  else if(t<4.9)leap(216,310,293,265,(t-3.5)/1.4,62);
  else if(t<6){const [a,b]=grip(-.78);leap(310,a-9,265,b+92,(t-4.9)/1.1,32)}
  else if(t<8.5){x=gx-9;y=gy+92;pose='hang';hand=[gx,gy]}
  else if(t<9.8){const [a,b]=grip(.78);leap(a-9,583,b+92,275,(t-8.5)/1.3,42)}
  else{x=583+205*(t-9.8)/3.2;y=275-Math.min(94,Math.max(0,x-636))*85/94}
  ctx.save();ctx.globalAlpha=Math.min(1,t/.28,(13-t)/.3);
  const stride=Math.sin(t*10), hip=[x,y-34],neck=[x+7,y-63];
  line([hip,neck],ink,12);circle(x+11,y-79,11,ink);
  const running=pose==='run',hanging=pose==='hang';
  for(const side of [-1,1]){
    const step=side*stride;
    const knee=running?[x+6+12*step,y-19-4*step]:[x+side*14+6,y-23-side*6];
    const foot=running?[x-4+21*step,y-2-Math.max(0,-step)*10]:[x+side*24-3,y-8-side*8];
    line([hip,knee,foot,[foot[0]+6,foot[1]]],ink,8);
    const elbow=hanging?[gx+side*15,gy+25]:[x+4-side*(running?stride:1)*15,y-46];
    const palm=hanging?[hand[0]+side*4,hand[1]+6]:[elbow[0]+side*14,elbow[1]-11-side*7];
    line([neck,elbow,palm],ink,7);
  }
  ctx.restore();
}
function tick(now){if(previous!==undefined)clock+=Math.min(.1,(now-previous)/1000);previous=now;draw();frame=requestAnimationFrame(tick)}
function refresh(){cancelAnimationFrame(frame);previous=undefined;draw();button.textContent=playing?'Ⅱ  Pause animation':'▷  Play animation';if(playing&&!document.hidden)frame=requestAnimationFrame(tick)}
button.hidden=false;button.onclick=()=>{playing=!playing;refresh()};
preference.addEventListener('change',()=>{playing=!preference.matches;refresh()});
document.addEventListener('visibilitychange',refresh);new ResizeObserver(draw).observe(canvas);refresh();
