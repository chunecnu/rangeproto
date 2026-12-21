const $=s=>document.querySelector(s), en=location.search.includes('en'), T=(z,e)=>en?e:z
if(en){document.documentElement.lang='en';document.querySelectorAll('[data-en]').forEach(el=>el.textContent=el.dataset.en)}
$('#lang').onclick=()=>location.href=location.pathname+(en?'':'?en')+location.hash
const ds=['nuScenes','Waymo','SemanticKITTI'],models=['SPVCNN','LitePT-S','PTv3']
function tabs(id,arr,fn,idx=0){
 let box=$(id)
 if(arr)box.innerHTML=arr.map(a=>'<button>'+a+'</button>').join('')
 function pick(k){[...box.children].forEach((b,i)=>{b.classList.toggle('on',i===k);b.setAttribute('aria-pressed',i===k);b.onclick=()=>pick(i)});fn(k)}
 pick(idx)
}
tabs('#scan',null,k=>$('#street').src='assets/'+(k?'street':'input')+'.webp',1)
const video=$('#extras video'), demos=[
 ['walk','PTv3','SemanticKITTI',T('行人','Pedestrians')],
 ['bike','LitePT-S','Waymo',T('自行车','Bicycles')],
 [2394,'PTv3','SemanticKITTI',T('行人','Person'),1056,0,1052,3.1],
 [480,'LitePT-S','Waymo',T('自行车','Bicycle'),388,0,388,6.2],
 [2390,'LitePT-S','Waymo',T('其他车辆','Other vehicle'),5847,0,5826,22.3],
 [3877,'LitePT-S','SemanticKITTI',T('其他车辆','Other vehicle'),775,0,774,24]]
let current=0
function update(){
 const [file,net,source,cl,total,b,r,dist]=demos[current]
 const [no,N,B,R]=current<2?clips[current][Math.min(3,Math.floor(video.currentTime/1.25))]:[file,total,b,r]
 $('.counts').innerHTML=[B,R,N].map((v,i)=>'<b>'+v.toLocaleString('en-US')+(i===2?T(' 个目标点',' target points'):' / '+N.toLocaleString('en-US'))+'</b>').join('')
 $('#frame').textContent=[source,net,cl,current<2?(current?T('片段内索引 ','Local index '):'08 / ')+no:dist+' m · '+T('单帧环绕','Orbit')].join('  ·  ')
}
video.ontimeupdate=video.onseeked=update
function step(n){video.pause();video.currentTime=1.25*(n===0?(current?2:0):Math.max(0,Math.min(3,Math.floor(video.currentTime/1.25)+n)))+.04;update()}
$('#prev').onclick=()=>step(-1);$('#key').onclick=()=>step(0);$('#next').onclick=()=>step(1)
tabs('#cases',[T('行人连续帧','Pedestrian clip'),T('自行车连续帧','Bicycle clip'),'3.1 m · KITTI','6.2 m · Waymo','22.3 m · Waymo','24 m · KITTI'],i=>{
 current=i;video.pause();video.poster='assets/'+demos[i][0]+'.webp';video.src='assets/'+demos[i][0]+'.mp4';video.load()
 $('#steps').hidden=i>=2
 $('#story').textContent=i===0?T('SemanticKITTI 序列 08 的连续四帧中，PTv3 在第 2394 帧漏掉了窗口内的全部行人点。加入 RangeProto 后，1,708 个行人点中有 1,698 个被正确识别。','In scan 2394 of SemanticKITTI sequence 08, PTv3 misses all pedestrian points in the crop. RangeProto recovers 1,698 of 1,708. The replay includes the next three scans.'):i===1?T('Waymo 同一片段的连续四帧。第 17 帧（从 0 计数）中，LitePT-S 对窗口内自行车点的正确分类数从 0 增至 385，真值共 394 点。','Four successive Waymo scans. At index 17, LitePT-S correctly labels 385 of 394 bicycle points in the crop with RangeProto, up from zero.'):T('同一扫描的三维视角回放。计数和距离取自论文原图标注窗口，旋转视角仅用于观察物体轮廓。','A rotating view of one scan. Counts and median distance refer to the fixed crop in the paper, independent of the camera motion.')
 update()
})
const pic=(name,title)=>'<button class="pic" aria-label="'+T('放大 ','Enlarge ')+title+'"><img loading="lazy" src="assets/'+name+'.webp" alt="'+title+'"></button>'
const modal=$('dialog'),zoom=$('dialog img')
document.addEventListener('click',ev=>{if(ev.target.closest('.pic')){zoom.className='';zoom.src=ev.target.src||ev.target.querySelector('img').src;zoom.alt=ev.target.alt||'RangeProto';modal.showModal()}if(ev.target===modal)modal.close()})
zoom.onclick=e=>{const x=e.offsetX/zoom.width,y=e.offsetY/zoom.height;zoom.classList.toggle('big');zoom.parentElement.scrollTo(zoom.width*x-modal.clientWidth/2,zoom.height*y-modal.clientHeight/2)}
const methodFigures = [
 {
  image: 'overview',
  alt: T('RangeProto 分割网络与训练辅助分支','Segmentation network and the RangeProto training branch'),
  heading: T('两种原型共同指导训练，推理时沿用原网络','Two prototypes guide training. Inference uses the original network.'),
  text: T(
   '图中同一辆车在 5.8 米处轮廓清晰，到 34 米处只剩下稀疏的点。我们提取送入分割头的逐点特征，用两套原型分别对同一个点分类。全局原型（蓝色）概括不同距离下的共同特征，距离条件原型（绿色）保留当前距离下的特征差异。训练时，我们按类别和距离对两项分类损失加权。推理时移除图中下方的辅助分支，无需增加任何推理算子。',
   'The same car has a clear outline at 5.8 m but only sparse returns at 34 m. We take point features just before the segmentation head and classify each sampled point using two sets of class prototypes. Global prototypes (blue) capture features shared across ranges. Range-conditioned prototypes (green) retain differences specific to the observed range. We weight the two classification losses by class and range during training. Removing the lower branch at inference leaves the original computation unchanged.'
  )
 },
 {
  image: 'estimate',
  alt: T('点特征记忆和场景统计共同估计距离条件原型','Point memory and scene statistics for range-conditioned prototype estimation'),
  heading: T('类别原型应随距离调整多少？','How far should a prototype shift with range?'),
  text: T(
   '以 25 米处的汽车点为例，我们按高斯权重把它的特征分配给多个距离锚点，其中 20 米和 30 米两个锚点权重最大。短期记忆跟踪各锚点的同类特征均值相对全局类别中心的偏移。长期记忆衡量观测是否充足（ρ），跨场景统计衡量偏移能否稳定复现（η）。我们用这两个权重调节偏移幅度，再按当前点的距离插值，修正全局中心，得到距离条件原型。',
   'Consider a point on a car at 25 m. We use Gaussian weights to distribute its contribution across range anchors, giving the largest weights to the 20 m and 30 m anchors. Short-term memory tracks the shift of each local class mean from the global class mean. Long-term memory tracks how much evidence supports each shift (ρ). Scene statistics capture how consistently it recurs across scenes (η). We scale each shift by both factors, interpolate the shifts at the observed range, and apply the correction to the global mean.'
  )
 },
 {
  image: 'utility',
  alt: T('跨场景比较分类损失与梯度对齐，确定下一轮监督份额','Cross-scene comparisons of loss and gradient alignment for the next epoch'),
  heading: T('什么时候应该给距离条件原型更高的权重？','When should range-conditioned supervision receive more weight?'),
  text: T(
   '我们用其他训练场景构建两组冻结的参考原型，在同一标注点上比较它们的表现。相对全局原型，距离条件原型让分类损失降低了多少（U），让特征梯度与主分割梯度的对齐程度改善了多少（A）？按类别和距离锚点汇总各场景的结果后，两项均为正就提高下一轮距离条件原型的监督份额 q，均为负则降低 q。其余情况采用默认值 2/3。两项辅助损失的总权重保持不变。',
   'We build two sets of frozen reference prototypes from other training scenes and compare them on the same labeled point. Relative to global prototypes, how much does range conditioning reduce classification loss (U) and improve feature gradient alignment with the segmentation gradient (A)? We aggregate both signals across scenes for each class and range anchor. Two positive signals raise the range-conditioned share q above 2/3 for the next epoch. Two negative signals lower it. Otherwise q defaults to 2/3. The total auxiliary loss weight stays fixed.'
  )
 }
]
tabs('#methods',null,i=>{
 const {image,alt,heading,text}=methodFigures[i]
 $('#methodfig').innerHTML=pic(image,alt)
 $('#explainer strong').textContent=heading
 $('#explainer p').textContent=text
})
function table(id,head,rows){
 $(id).innerHTML='<div class="table" tabindex="0"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr class="'+(row[0].includes('+ RangeProto')?'plus':'')+'">'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
const gains=[['1.0','2.4','2.1'],['1.2','1.0','2.7'],['1.1','2.4','1.4']]
table('#overview',[T('主干','Backbone'),...ds],[0,2,1].flatMap(m=>[[models[m],...scores.map(d=>d[2*m][0].toFixed(1))],['+ RangeProto',...scores.map((d,i)=>'<b>'+d[2*m+1][0].toFixed(1)+'</b> <span class="good">(+'+gains[m][i]+')</span>')]]))
$('#charts').innerHTML=pic('bars','Validation mIoU')+pic('ring','Class-wise IoU gains')
$('#charts').querySelectorAll('img').forEach(img=>{img.loading='eager';img.fetchPriority='high'})
$('#charts').insertAdjacentHTML('afterend','<figcaption>'+T('深色柱段表示 mIoU 增益。右侧圆环按类别展示 IoU 变化，非线性刻度放大小幅差异。','Dark segments show mIoU gains. The radial plot shows per-class changes on an inverse hyperbolic sine scale.')+'</figcaption>')
table('#refs',[T('方法','Method'),T('会议','Venue'),...ds.slice(0,2),'Semantic<wbr>KITTI'],[
['2DPASS','ECCV 2022','79.5','—','69.3'],['SphereFormer','CVPR 2023','78.4','69.9','67.8'],['Sonata','CVPR 2025','81.7','72.9','72.6'],['SP²T','ICCV 2025','81.2','71.9','71.7'],['DOS','AAAI 2026','81.5','73.3','73.1'],['D-DITR','3DV 2026','80.9','71.6','—'],['PointINS','CVPR 2026','81.1','—','72.7'],['IPFP','CVPR 2026','81.4','72.4','71.1'],['Utonia','ICML 2026','82.2','71.4','72.0'],['UGSP','ECCV 2026','82.2','72.1','73.8'],['FlexPT','—','81.7','—','71.2'],
...[0,2,1].map(m=>[models[m]+' + RangeProto', T('本文','Ours'), ...scores.map(d=>d[2*m+1][0].toFixed(1))])
])
for (let col=3;col<=5;col++){
 const cells=[...document.querySelectorAll('#refs tbody td:nth-child('+col+')')]
 const best=Math.max(...cells.map(c=>Number(c.textContent)).filter(Number.isFinite))
 for(const cell of cells) if(+cell.textContent===best) cell.innerHTML='<strong>'+cell.textContent+'</strong>'
}
const names=['Barrier|Bicycle|Bus|Car|Construction vehicle|Motorcycle|Pedestrian|Traffic cone|Trailer|Truck|Driveable surface|Other flat|Sidewalk|Terrain|Manmade|Vegetation','Car|Truck|Bus|Other vehicle|Motorcyclist|Bicyclist|Pedestrian|Sign|Traffic light|Pole|Construction cone|Bicycle|Motorcycle|Building|Vegetation|Tree trunk|Curb|Road|Lane marker|Other ground|Walkable|Sidewalk','Car|Bicycle|Motorcycle|Truck|Other vehicle|Person|Bicyclist|Motorcyclist|Road|Parking|Sidewalk|Other ground|Building|Fence|Vegetation|Trunk|Terrain|Pole|Traffic sign']
let sorted=true
for(const [id,opts] of [['dataset',ds],['backbone',models]]){
 const sel=$('#'+id);opts.forEach((o,i)=>sel.add(new Option(o,i)));sel.value=id==='dataset'?1:2;sel.onchange=render}
function render(){
 const d=+$('#dataset').value,m=2*$('#backbone').value
 let a=names[d].split('|').map((c,i)=>[c,scores[d][m][i+1],scores[d][m+1][i+1]]).map(([c,b,r])=>[c,b.toFixed(1),r.toFixed(1),+(r-b).toFixed(1)])
 if(sorted)a.sort((x,y)=>y[3]-x[3])
 const max=Math.max(...a.map(x=>x[3]))
 table('#classes',[T('类别','Class'),'Baseline','RangeProto','Δ (pp)'],a.map(([c,b,r,g])=>[c,b,r,'<i class="bar" style="width:'+Math.max(0,160*g/max)+'px"></i><span class="'+(g>0?'good':'')+'">'+(g>0?'+':'')+g.toFixed(1)+'</span>']))
 $('#sort').textContent=sorted?T('按类别原序','Class order'):T('按增益降序','Largest gains')
}
$('#sort').onclick=()=>{sorted=!sorted;render()};render()
$('#range').innerHTML=pic('range','Near, mid and far mIoU gains')+'<div class="legend rect"><span style="--color:#a9bdd4">0–20 m</span><span style="--color:#4f79a7">20–40 m</span><span style="--color:#e58154">≥40 m</span></div>'
table('#eff',[T('模型','Model'),'Params (M)',T('训练 ms/步','Train ms/iter'),T('训练 GiB','Train GiB'),'FPS',T('推理 MiB','Inference MiB')],[['SPVCNN',21.78,61,'1.30',49.65,235.2],['+ RangeProto',21.78,74,1.42,50.06,235.2],['PTv3',46.16,67,'3.20',30.88,374.1],['+ RangeProto',46.16,81,3.23,30.84,374.1],['LitePT-S',12.71,41,1.54,'49.90','258.0'],['+ RangeProto',12.71,54,1.61,49.88,'258.0']])
tabs('#gals',ds,i=>$('#photos').innerHTML=(i===0?pic('main','nuScenes · truck'):'')+pic(['nuscenes','waymo','kitti'][i],ds[i]))
$('#highlights').innerHTML=[[0,5,'摩托车','Motorcycle'],[1,4,'摩托车骑行者','Motorcyclist'],[2,7,'摩托车骑行者','Motorcyclist']].map(([d,i,z,e])=>'<article><small>'+ds[d]+' · ΔIoU (pp)</small><strong>'+T(z,e)+'</strong>'+models.map((m,j)=>{let g=scores[d][j*2+1][i+1]-scores[d][j*2][i+1];return '<div><label>'+m+'</label><i style="width:'+Math.max(.5,g*2.85)+'%"></i><b>+'+g.toFixed(1)+'</b></div>'}).join('')+'</article>').join('')
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
function onceVisible(el,fn){const ob=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){ob.disconnect();fn()}},{threshold:.25});ob.observe(el)}
function tween(duration,fn){
 let start=performance.now(),raf
 function tick(t){let v=reduce.matches?1:Math.min(1,Math.max(0,(t-start)/duration));fn(v);if(v<1)raf=requestAnimationFrame(tick)}
 tick(start);return ()=>cancelAnimationFrame(raf)
}
onceVisible($('.stats'),()=>{
 const n=document.querySelectorAll('.stats strong')
 tween(1000,p=>{p=1-(1-p)**3;n[0].firstChild.data=Math.round(9*p);n[1].firstChild.data='+'+p.toFixed(1)+'–'+(2.7*p).toFixed(1)+' ';n[2].firstChild.data='+'+(5*p).toFixed(1)+' '})
})
onceVisible($('#highlights'),()=>$('#highlights').classList.add('rise'))
$('#overview').insertAdjacentHTML('beforebegin','<div class="race"><div class="controls"><div class="switch" id="bench"></div><button id="replay">↻ &nbsp;'+T('重播增益','Replay gains')+'</button></div><div class="track cap"><div style="grid-column:span 2;background:none;height:auto">mIoU (%)</div><span>'+T('基线','Base')+'</span><output>+ RP</output><b>Δ pp</b></div><div id="tracks"></div><small>'+T('横轴范围 65–85%。浅蓝为基线，青绿色为提升。','Axis spans 65–85%. Blue shows the baseline, green shows the gain.')+'</small></div>')
let stop=()=>{},chosen=0
function animate(d,still=false){
 chosen=d;stop()
 const vals=models.map((m,j)=>[scores[d][j*2][0],scores[d][j*2+1][0],gains[j][d]])
 $('#tracks').innerHTML=vals.map(([a,v,g],j)=>'<div class="track">'+models[j]+'<div><i style="width:'+((a-65)*5)+'%"></i><em style="left:'+((a-65)*5)+'%"></em></div><span>'+a.toFixed(1)+'</span><output></output><b></b></div>').join('')
 const tracks=document.querySelectorAll('#tracks .track')
 stop=tween(1750,p=>vals.forEach(([a,v,g],j)=>{
  let x=still?1:Math.min(1,Math.max(0,(p-.1*j-.08)/.72));x=x*x*(3-2*x)
  const tr=tracks[j];tr.querySelector('em').style.width=((v-a)*5*x)+'%';tr.querySelector('output').value=(a+(v-a)*x).toFixed(1)
  tr.querySelector('b').textContent='+'+(g*x).toFixed(1)
 }))
}
let init=true;tabs('#bench',ds,j=>animate(j,init));init=false
onceVisible($('.race'),()=>animate(chosen))
$('#replay').onclick=()=>animate(chosen)

const reel=[["行人", "Pedestrians", "SemanticKITTI", "PTv3", 852, 7243, 7509, 4], ["自行车", "Bicycle", "Waymo", "SPVCNN", 20, 379, 388, 1], ["骑行者", "Bicyclist", "SemanticKITTI", "PTv3", 295, 1758, 1865, 12], ["骑行者", "Bicyclist", "Waymo", "LitePT-S", 0, 2689, 2847, 3], ["摩托车", "Motorcycle", "SemanticKITTI", "LitePT-S", 239, 2941, 3065, 16], ["远距摩托车", "Far motorcycle", "Waymo", "LitePT-S", 0, 188, 194, 2]]
$('.chapters').innerHTML=[...reel,[ '汇总','Summary' ]].map(([zh,eng,d],i)=>
 '<button data-time="'+(6*i)+'"><span>00:'+String(6*i).padStart(2,'0')+(d?' · '+(d==='Waymo'?'Waymo':'KITTI'):'')+'</span>'+T(zh,eng)+'</button>'
).join('')
const film=$('#film'), chapters=[...document.querySelectorAll('.chapters button')]
function playFilm(at){
 if(typeof at==='number')film.currentTime=at
 film.play().catch(()=>{})
}
$('.actions [href="#demo"]').addEventListener('click',()=>playFilm(0))
let focused=-1
function updateChapter(){
 const chapter=chapters.filter(b=>Number(b.dataset.time)<=film.currentTime).pop()
 const i=chapters.indexOf(chapter)
 if(i<0||i===focused)return
 focused=i
 const info=$('#sceneResult')
 if(i===reel.length){
  info.innerHTML='<b>'+T('六个场景的目标点召回率对比','Target point recall in six selected scenes')+'</b>'
 }else{
  const [z,e,d,m,b,r,n,count]=reel[i]
  const pct=x=>(100*x/n).toFixed(1)+'%'
  info.innerHTML='<strong>'+pct(b)+' <span>→ '+pct(r)+'</span></strong><div><b>'+d+' · '+m+' · '+T(z,e)+'</b><small>'+
   T(count+' 帧合计 '+n.toLocaleString('en-US')+' 个目标点，正确分类数从 '+b.toLocaleString('en-US')+' 增至 '+r.toLocaleString('en-US')+'。', 'Correctly classified points increased from '+b.toLocaleString('en-US')+' to '+r.toLocaleString('en-US')+' out of '+n.toLocaleString('en-US')+' across '+count+(count===1?' scan.':' scans.'))+'</small></div>'
 }
 chapters.forEach(b=>b.setAttribute('aria-current',b===chapter?'true':'false'))
}
chapters.forEach(b=>b.onclick=()=>playFilm(+b.dataset.time))
film.ontimeupdate=film.onseeked=updateChapter
film.onplay=()=>video.pause()
video.onplay=()=>film.pause()
$('#extras').ontoggle=()=>{if(!$('#extras').open) video.pause()}
updateChapter()
