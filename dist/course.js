const canvas = document.querySelector('#scene');
const ctx = canvas.getContext('2d');
const button = document.querySelector('#motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
const ink = '#fff8f2', pink = '#ee8ca7', dark = '#63132e';
const gallery = document.querySelector('.stage');
const caption = document.querySelector('#caption');
const related = document.querySelector('#related');
const progress = document.querySelector('#progress');
const slides = [
  [3, 'Would you trust this voice?', 'Explore the Same Words study concept', '#voice', 6],
  [2, 'How much of an expression is enough?', 'Explore Cue Lens', '/case-study/cue-lens/', 10],
  [4, 'What can we understand without understanding the words?', 'Explore the Sound-Lab Playground', '/sound-lab/playground/', 3],
  [1, 'What makes an interaction feel human?', 'Read the research questions', '#questions', 11.5],
  [5, 'Can we communicate without speaking?', 'Explore the interactive demos', '/agenda/#demos', 7],
  [0, 'How do we decide what to do next?', 'Explore Cognition Lab', '/cognitive-experiments/', 2.5],
  [6, 'When AI suggests our next move, who decides?', 'Read about advice taking', '/notes/taking-advice/', 6]
].map(([scene, question, link, href, still]) => ({
  scene, question, link, href, still, duration: scene === 0 ? 13 : 15
}));
let index = 0, playing = !preference.matches, clock, previous, frame;
function showSlide(position) {
  index = (position + slides.length) % slides.length;
  const slide = slides[index];
  clock = playing ? 0.5 : slide.still;
  document.querySelector('#question').textContent = slide.question;
  related.textContent = slide.link;
  related.href = slide.href;
  progress.textContent = (index + 1) + ' / ' + slides.length;
}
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
  const {scene, duration} = slides[index];
  const t = clock;
  const description = [
    'A stick figure navigates an obstacle course.',
    'The imitation game, reimagined. A human asks a question across a divider. Three seated contestants answer and one transforms into a robot.',
    'Cue Lens illustration. Three views of the same portrayed expression show voice only, silent face, and face with voice. A viewer considers the emotion.'
    ,'Would you change your answer? Two deliveries of the same advice.', 'Across the language barrier. One phrase, two pitch contours.', 'The quiet cursor. A thought guides a cursor toward a dot.', 'The runner chooses between a suggested route and another path.'
  ][scene];
  if (canvas.getAttribute('aria-label') !== description) canvas.setAttribute('aria-label', description);
  ctx.save();
  ctx.globalAlpha = playing ? Math.min(1, (duration - t) / .4) : 1;
  if (scene === 0) obstacleCourse(t);
  else if (scene === 1) imitationGame(t);
  else if(scene===2) cueLens(t);
  else nextScene(scene,t);
  ctx.restore();
}
function obstacleCourse(t) {
  block(12,333,95);block(166,295,63);block(292,267,58);block(558,277,78);block(636,277,94,192);block(730,192,64);
  line([[352,83],[388,61],[582,61]],pink,3);line([[352,83],[547,83],[582,61]],pink,3);
  line([[547,83],[547,254]],'#bc5d79',3);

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
  ctx.save();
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
function label(words, x, y, size = 24, color = ink) {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(words, x, y);
}
function panel(x, y, w, h, radius, fill, edge = pink) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3;
  ctx.stroke();
}
function bubble(x, y, words, width) {
  panel(x - width / 2, y - 27, width, 55, 17, ink, ink);
  face([[x-10,y+24],[x-20,y+43],[x+9,y+24]],ink);
  label(words,x,y+9,28,dark);
}
function seated(x, robot, gesture) {
  const top = 264;
  line([[x-24,top+7],[x+24,top+7]],pink,9);
  for (const side of [-1,1]) {
    line([[x+side*15,top+11],[x+side*24,345]],pink,5);
  }
  line([[x-19,318],[x+19,318]],pink,3);
  if (robot) {
    panel(x-23,152,46,37,5,ink,ink);
    line([[x,152],[x,140]],ink,4);
    circle(x,137,5,pink);
    for (const side of [-1,1]) circle(x+side*9,168,4,dark);
    line([[x-7,180],[x+7,180]],dark,3);
    panel(x-15,198,30,51,4,ink,ink);
  } else {
    circle(x,171,20,ink);
    line([[x,200],[x+3,254]],ink,13);
  }
  for (const side of [-1,1]) {
    line([[x,254],[x+side*24,268],[x+side*18,306],[x+side*29,308]],ink,9);
  }
  line([[x,205],[x+21,235],[x+15,250]],ink,8);
  line([[x-3,205],[x-24,224],[x-34,231-gesture*39]],ink,8);
}
function imitationGame(t) {
  label('The imitation game',415,43,32);
  block(55,350,714);
  face([[260,346],[260,100],[270,94],[270,340]],'#d37996');
  circle(143,179,22,ink);
  line([[142,210],[138,270]],ink,14);
  line([[138,270],[117,304],[117,345]],ink,10);
  line([[138,270],[159,306],[168,345]],ink,10);
  line([[141,213],[166,237],[187,219]],ink,9);
  line([[141,214],[118,240],[125,258]],ink,9);
  if(t>.65 && t<13.9) bubble(163,107,'?',72);
  const replies=['A memory.','A song.','A face.'];
  for(let i=0;i<3;i++){
    const x=362+i*162, start=2.7+i*2.7;
    const speaking=t>=start && t<start+2.6;
    const morph=i===1 && t>=10.8;
    const shift=morph && t<11.65 ? Math.sin((t-10.8)*18)*7 : 0;
    ctx.save();ctx.translate(shift,0);
    seated(x,morph && (t>11.24 || shift<0),speaking ? .8+.2*Math.sin(t*5) : 0);
    ctx.restore();
    if(morph && t<11.8){
      for(let j=0;j<3;j++)line([[x-38+shift,162+17*j],[x+31+shift,162+17*j]],pink,3);
    }
    if(speaking)bubble(x,95,replies[i],i===0?151:127);
  }
}
function cueLens(t) {
  label('Cue Lens',415,44,34);
  const trial=Math.min(2,Math.floor(t/4));
  const phase=Math.min(1,(t-trial*4)/2.6);
  const mode=['Voice only','Silent face','Face + voice'][trial];
  panel(120,74,590,245,17,dark);
  label(mode,415,113,29,pink);
  const showFace=trial!==0, showVoice=trial!==1;
  if(showFace){
    const x=trial===2 ? 306 : 415;
    circle(x,201,48,ink);
    for(const side of [-1,1])circle(x+side*16,192,4,dark);
    ctx.beginPath();ctx.moveTo(x-19,212);ctx.quadraticCurveTo(x,212+phase*34,x+19,212);
    ctx.lineWidth=5;ctx.strokeStyle=dark;ctx.stroke();
    line([[x-42,275],[x-24,260],[x+24,260],[x+42,275]],ink,8);
  }
  if(showVoice){
    const x=trial===2 ? 510 : 415;
    for(let j=-12;j<=12;j++){
      const envelope=Math.cos(j*Math.PI/26);
      const amp=3+envelope*(8+17*Math.abs(Math.sin(j*1.4+phase*8))+14*Math.abs(Math.sin(j*.5-phase*12)));
      line([[x+j*8,206-amp],[x+j*8,206+amp]],ink,4);
    }
  }
  line([[155,298],[675,298]],'#a84160',3);
  line([[155,298],[155+520*phase,298]],pink,4);
  label('One performance, three ways to perceive it.',415,368,26);
}
function tick(now) {
  if (previous !== undefined) clock += Math.min(.1, (now - previous) / 1000);
  previous = now;
  if (clock >= slides[index].duration) showSlide(index + 1);
  draw();
  frame = requestAnimationFrame(tick);
}
function refresh() {
  cancelAnimationFrame(frame);
  previous = undefined;
  caption.setAttribute('aria-live', playing ? 'off' : 'polite');
  button.textContent = playing ? 'Pause' : 'Play';
  button.setAttribute('aria-label', button.textContent + ' animation');
  draw();
  if (playing && !document.hidden) frame = requestAnimationFrame(tick);
}
function step(direction) {
  playing = false;
  caption.setAttribute('aria-live', 'polite');
  showSlide(index + direction);
  refresh();
}
document.querySelector('#prev').onclick = () => step(-1);
document.querySelector('#next').onclick = () => step(1);
button.onclick = () => { playing = !playing; refresh(); };
function pauseForLink() {
  if (playing) { playing = false; refresh(); }
}
related.addEventListener('focus', pauseForLink);
related.addEventListener('pointerenter', pauseForLink);
preference.addEventListener('change', () => {
  if (preference.matches) step(0);
});
document.addEventListener('visibilitychange', refresh);
gallery.hidden = false;
showSlide(0);
new ResizeObserver(draw).observe(canvas);
refresh();

function person(x,y,lean=0,stride=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(lean);
  circle(3,-84,14,ink);line([[2,-64],[0,-36]],ink,11);
  line([[0,-36],[-12-stride,-18],[-12-2*stride,0]],ink,8);
  line([[0,-36],[13+stride,-20],[12+2*stride,0]],ink,8);
  line([[2,-61],[17,-46],[30,-53]],ink,7);
  line([[1,-61],[-14,-45],[-21,-51]],ink,7);ctx.restore();
}
function nextScene(scene,t){
  const u=Math.min(1,t/10);
  const titles=['Same Words','Across the language barrier','The quiet cursor','The runner chooses'];
  label(titles[scene-3],415,48,34);
  if(scene===3){
    if(t<4){
      person(235,300);label('My estimate: 52',246,340);
      for(let j=0;j<54;j++)circle(390+(j*73%222),125+(j*59%133),4,pink);
    }else{
      line([[415,80],[415,328]],pink);
      for(let side=0;side<2;side++){
        const x=205+side*420;
        const elapsed=t-4;
        const phrase=elapsed<(side?3.8:1.3)?'My estimate':'My estimate is sixty.';
        panel(x-191,97,382,62,17,ink,ink);label(phrase,x,136,26,dark);
        person(x-51,284);line([[x-115,300],[x+115,300]],pink,4);
        for(const [offset,n] of [[-25,'52'],[83,'60']]){circle(x+offset,300,5,ink);label(n,x+offset,332,23)}
        line([[x-22,231],[x-12,253],[x-25,280]],ink,7);
      }
    }
  }else if(scene===4){
    person(195,309);person(624,309,-.12*u);
    bubble(244,132,'◇  ∿  ◌',170);
    const points=[];
    for(let i=0;i<=80*Math.min(1,(t%7.5)/3);i++)points.push([330+i*2.6,198+Math.sin(i/16)*(t<7.5?17:-34)]);
    line(points,pink,5);
  }else if(scene===5){
    seated(174,false,0);bubble(208,94,'•',79);
    panel(333,112,328,172,12,dark);line([[497,285],[497,314],[448,314],[545,314]],pink,5);
    circle(578,165,12,pink,false);
    const x=388+179*u,y=245-75*u;
    face([[x,y],[x+7,y+26],[x+13,y+17],[x+26,y+13]],ink);
  }else{
    line([[41,308],[355,308],[675,162]],pink,6);
    line([[355,308],[740,335]],pink,6);
    line([[379,287],[379,181]],pink,5);
    face([[332,149],[416,149],[439,165],[416,181],[332,181]],t>3?'#dd819c':dark);
    const x=t<5?80+t*49:t<10?325:325+(t-10)*72;
    const y=308+Math.max(0,x-355)*.07;
    ctx.save();ctx.globalAlpha*=Math.min(1,(15-t)/.65);
    person(x,y,t>6&&t<10?-.12:.12,t<5||t>10?8*Math.sin(t*9):0);ctx.restore();
  }
}
