;(()=>{
 const el=id=>document.getElementById('rp'+id), data=window.rangeScans
 const names=[T('汽车','Car'),T('摩托车骑手','Motorcyclist'),T('行人','Pedestrian')]
 const bands=[T('近距','Near'),T('中距','Mid'),T('远距','Far')], colors=['#246ca6','#007e76','#bc501e']
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 let active,idx=0,timer,playing=false,visible=false,auto=!reduced,images,token=0
 const buttons=(id,labels,fn)=>labels.forEach((s,i)=>{
  const b=document.createElement('button');b.textContent=s;b.onclick=()=>fn(i);el(id).append(b)
 })
 const press=(id,i)=>Array.from(el(id).children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 function features(a){
  const sum=a.n.reduce((s,n)=>s+n), share=(100*a.n[0]/sum).toFixed(1)
  el('story').textContent=T('在 160 帧中，'+names[active]+'的 '+share+'% 特征点来自 20 米以内。逐点平均会把类别中心拉向近距。切换权重，观察星标移动。',share+'% of '+names[active].toLowerCase()+' features in 160 scans come from within 20 m. Toggle weights to see how point counts pull the mean closer.')
  el('mix').innerHTML=colors.map(c=>'<span style="background:'+c+'"></span>').join('')
  const xy=a.m.map(([x,y])=>[70+310*x/a.m[2][0],145-310*y/a.m[2][0]])
  let s='<path d="M'+xy.join('L')+'Z" fill="#f1f7fa" stroke="#aabdc8" stroke-dasharray="4 3"/>'
  a.scatter.forEach((pts,j)=>{
   s+='<g fill="'+colors[j]+'" opacity=".45">'+pts.map(([u,v])=>'<circle cx="'+u+'" cy="'+v+'" r="1.55"/>').join('')+'</g>'
  })
  xy.forEach(([x,y],k)=>{
   s+='<g transform="translate('+x+' '+y+')" fill="'+colors[k]+'"><circle r="13" opacity=".13"/><circle r="6"/><text y="'+(k===1?-14:28)+'" stroke="white" stroke-width="4" paint-order="stroke" text-anchor="middle" font-weight="bold" font-size="14">'+bands[k]+'</text></g>'
  })
  el('plot').innerHTML=s+'<g id="rpstar"><path d="M0 -12L3 -4L12 -4L5 2L7 11L0 6L-7 11L-5 2L-12 -4L-3 -4Z" fill="#10223b" stroke="white" stroke-width="1.5"/></g>'
  function set(k){
   press('weights',k)
   const w=a.n.map((n,i)=>k?1/3:n/sum)
   w.forEach((v,i)=>el('mix').children[i].style.flex=v)
   el('counts').innerHTML=w.map((v,i)=>'<span style="color:'+colors[i]+'">'+bands[i]+' '+(100*v).toFixed(1)+'%</span>').join('')
   const [x,y]=[0,1].map(j=>xy.reduce((s,z,i)=>s+z[j]*w[i],0))
   el('star').style.transform='translate('+x+'px,'+y+'px)'
   el('key').textContent=T('小点为特征抽样　● 分段中心　★ ','Samples · ● Means · ★ ')+(k?T('等权中心（对照）','Equal-bin mean'):T('全局类别中心','Global mean'))
  }
  el('weights').innerHTML=''
  buttons('weights',[T('逐点平均','Per point'),T('距离段等权','Equal bins')],set)
  set(0)
 }
 function label(){
  el('play').textContent=playing?T('Ⅱ 暂停','Ⅱ Pause'):idx===images.length-1?T('↻ 重播','↻ Replay'):T('▶ 播放','▶ Play')
 }
 function stop(){clearTimeout(timer);playing=false;auto=false;label()}
 function draw(i){
  clearTimeout(timer)
  const id=++token, a=data[active], [f,r,n,x,y]=a.frames[i], ox=active?1060:300
  const im=images[i]
  im.fetchPriority='high'
  if(!im.src)im.src='assets/range/'+f+'.webp'
  el('map').classList.toggle('waiting',!im.complete)
  label()
  function paint(){
   if(id!==token)return
   el('map').classList.remove('waiting')
   el('image').src=im.src
   for(let j=i+1;playing&&j<Math.min(i+4,images.length);j++){
    if(!images[j].src)images[j].src='assets/range/'+a.frames[j][0]+'.webp'
   }
   idx=i;el('seek').value=i
   el('time').textContent='08 / '+String(f).padStart(6,'0')
   el('live').textContent=r.toFixed(1)+' m  ·  '+n+T(' 点',' pts')
   el('frame').textContent=(i+1)+' / '+images.length
   const radius=active?26:51
   el('overlay').innerHTML='<path d="M'+ox+' 360L'+x+' '+y+'" stroke="#ffd7a7" stroke-dasharray="6 6" stroke-width="2"/><g transform="translate('+ox+' 360)"><circle r="15" fill="#061831" stroke="white" stroke-width="2"/><path d="M10 0L-7 -7L-4 0L-7 7Z" fill="white"/></g><g transform="translate('+x+' '+y+')"><circle r="'+radius+'" fill="#ffc06a" fill-opacity=".09" stroke="#ffb45a" stroke-width="3"/><circle r="5" fill="#ffac47"/></g>'
   Array.from(el('picks').children).forEach((b,k)=>b.classList.toggle('active',k===(r<20?0:r<40?1:2)))
   if(i===images.length-1)playing=false
   label()
   if(playing&&visible)timer=setTimeout(()=>draw(i+1),a.picks.includes(i)?1150:270)
  }
  if(im.complete&&im.naturalWidth)paint();else im.onload=paint
 }
 function select(k,run){
  clearTimeout(timer);active=k;press('tabs',k)
  const a=data[k];images=a.frames.map(()=>new Image())
  el('live').textContent=T('加载中…','Loading…')
  el('time').textContent=names[k]
  el('overlay').innerHTML=''
  el('image').removeAttribute('src')
  el('seek').value=idx=0
  el('frame').textContent='—'
  for(const j of a.picks)images[j].src='assets/range/'+a.frames[j][0]+'.webp'
  el('seek').max=images.length-1
  el('picks').innerHTML=a.picks.map((i,j)=>{
   const [f,r,n]=a.frames[i]
   return '<button style="--accent:'+colors[j]+'"><img alt="" src="assets/range/obj'+f+'.webp"><span><b style="color:var(--accent)">'+bands[j]+' · '+r.toFixed(1)+' m</b><strong>'+n.toLocaleString('en-US')+T(' 点',' pts')+'</strong><small>08 / '+String(f).padStart(6,'0')+'</small></span></button>'
  }).join('')
  a.picks.forEach((i,j)=>el('picks').children[j].onclick=()=>{stop();draw(i)})
  features(a);playing=run;draw(0)
 }
 buttons('tabs',names,k=>{auto=false;select(k,!reduced)})
 el('seek').oninput=e=>{stop();draw(+e.target.value)}
 el('play').onclick=()=>{if(playing)stop();else{playing=true;draw(idx===images.length-1?0:idx)}}
 const obs=new IntersectionObserver(([e])=>{
  visible=e.isIntersecting
  if(visible&&active===undefined){select(0,auto);auto=false}
  else if(visible&&playing)draw(idx)
  else if(!visible)clearTimeout(timer)
 },{rootMargin:'0px 0px 0px 0px',threshold:.18})
 obs.observe(el('viewer'))
})()
