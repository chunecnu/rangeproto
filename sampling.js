;(()=>{
 const get=id=>document.getElementById('rp'+id), slider=get('share'), btn=get('replay')
 const colors=['#27679f','#008375','#c65c28'], labels=[T('近距','Near'),T('中距','Mid'),T('远距','Far')]
 const shape=new Path2D('M4 116 L4 89 Q4 79 17 77 L65 65 L113 31 Q126 22 145 22 L219 22 Q243 22 259 34 L308 65 L373 78 Q392 83 394 101 L397 117 L385 123 L350 123 A33 33 0 0 0 284 123 H119 A33 33 0 0 0 53 123 L12 121 Z M78 65 L119 36 L132 33 L124 65 Z M135 65 L143 32 L186 32 L186 65 Z M198 65 L198 32 L223 32 Q236 32 251 42 L288 65 Z')
 for(const x of [86,317]){shape.moveTo(x+29,123);shape.arc(x,123,29,0,2*Math.PI);shape.moveTo(x+17,123);shape.arc(x,123,17,0,2*Math.PI);shape.moveTo(x+7,123);shape.arc(x,123,7,0,2*Math.PI)}
 const test=document.createElement('canvas').getContext('2d')
 const cars=[10,30,60].map((r,i)=>{
  const d=r*.2*Math.PI/180, pts=[], box=document.createElement('div')
  box.innerHTML='<b style="color:'+colors[i]+'">'+labels[i]+' · '+r+' m</b><canvas width="900" height="344" aria-hidden="true"></canvas><span>'+T('束间距 ','Spacing ')+(100*d).toFixed(2)+' cm</span><i>　·　</i><span></span>'
  get('cars').append(box)
  const ctx=box.querySelector('canvas').getContext('2d')
  ctx.scale(2,2);ctx.translate(25,0)
  for(let x=200;x<400;x+=d*85)for(let y=88-Math.floor(88/(85*d))*85*d;y<156;y+=85*d)
   for(const a of x===200?[x]:[x,400-x])if(test.isPointInPath(shape,a,y,'evenodd'))pts.push([a,y])
  return f=>{
   ctx.clearRect(-25,0,450,172);ctx.strokeStyle='#cad6df';ctx.lineWidth=1;ctx.stroke(shape)
   ctx.fillStyle=colors[i];ctx.beginPath();let n=0
   for(const [x,y] of pts)if(x<=400*f){n++;const radius=[1.14,2.12,2.85][i];ctx.moveTo(x+radius,y);ctx.arc(x,y,radius,0,2*Math.PI)}
   ctx.fill();if(f<1){ctx.fillRect(400*f,8,1.6,153)}
   box.lastChild.textContent=n+T(' 个采样点',' points')
  }
 })
 const centers=[[66,115],[204,89],[344,48]]
 let svg='<path d="M66 115L204 89L344 48" fill="none" stroke="#9fabb7" stroke-dasharray="4 4"/>'
 centers.forEach(([x,y],i)=>{
  svg+='<g transform="translate('+x+' '+y+')" fill="'+colors[i]+'"><ellipse rx="47" ry="25" transform="rotate(-12)" opacity=".08"/>'
  for(let j=1;j<=15;j++)for(const sign of [-1,1]){
   let a=sign*10*Math.sqrt(j)*Math.cos(j*2.4),b=sign*5*Math.sqrt(j)*Math.sin(j*2.4)
   svg+='<circle cx="'+a+'" cy="'+(b-.2*a)+'" r="2.35" opacity=".62"/>'
  }
  svg+='<text y="44" font-size="13" font-weight="bold" text-anchor="middle">'+labels[i]+'</text></g>'
 })
 get('plot').innerHTML=svg+'<g id="rpstar"><path d="M0 -12L3 -4L12 -4L5 2L7 11L0 6L-7 11L-5 2L-12 -4L-3 -4Z" fill="#10223b" stroke="white" stroke-width="1.5"/><path d="M0 -14V-26" stroke="#10223b"/><text y="-31" text-anchor="middle" font-size="14" font-weight="bold" fill="#10223b">'+T('全局中心','Global mean')+'</text></g>'
 get('key').textContent=T('● 各距离的示意特征　 ★ 逐点平均后的类别中心','● Illustrative features　 ★ Point-weighted mean')
 function update(n){
  slider.value=n;get('percent').textContent=n+'%'
  const counts=[10*n,Math.round((100-n)*7.5),0];counts[2]=1000-counts[0]-counts[1]
  get('numbers').innerHTML=counts.map((v,i)=>'<span style="color:'+colors[i]+'">'+labels[i]+' '+v+'</span>').join('')
  const pos=[0,1].map(j=>counts.reduce((s,v,i)=>s+v*centers[i][j]/1000,0))
  get('star').setAttribute('transform','translate('+pos.join(' ')+')')
 }
 let frame,started=false
 const end=()=>{started=true;cancelAnimationFrame(frame);btn.onclick=play;btn.textContent=T('↻ 重播','↻ Replay')}
 slider.oninput=()=>{end();cars.forEach(draw=>draw(1));update(+slider.value)}
 function play(){
  end();btn.textContent=T('Ⅱ 暂停','Ⅱ Pause')
  let start=performance.now()
  function tick(now){
   const t=(now-start)/1000
   if(t<3||!tick.done){cars.forEach(draw=>draw(Math.min(1,t/3)));tick.done=t>=3}
   const f=Math.min(1,Math.max(0,(t-3.2)/3.6))
   update(Math.round(20+30*(1-Math.cos(Math.PI*f))))
   if(f<1)frame=requestAnimationFrame(tick);else end()
  }
  frame=requestAnimationFrame(tick)
  btn.onclick=function pause(){
   cancelAnimationFrame(frame)
   const elapsed=performance.now()-start
   btn.textContent=T('▷ 继续','▷ Resume')
   btn.onclick=()=>{
    start=performance.now()-elapsed
    btn.textContent=T('Ⅱ 暂停','Ⅱ Pause')
    btn.onclick=pause
    frame=requestAnimationFrame(tick)
   }
  }
 }
 cars.forEach(draw=>draw(1));update(80)
 btn.onclick=play
 new IntersectionObserver(([entry],observer)=>{
  if(entry.isIntersecting&&!started){observer.disconnect();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()}
 },{threshold:.25}).observe(document.getElementById('sampling'))
})()
