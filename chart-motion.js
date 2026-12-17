// The two paper plots remain the final frame and the full-resolution zoom source.
;(() => {
  const charts = $('#charts')
  const [bars, ring] = charts.querySelectorAll('img')
  const colors = ['#24786c', '#b2633d', '#6c6097']
  const order = [1, 0, 2] // Paper order: LitePT-S, SPVCNN, PTv3.
  const counts = scores.map(d => d[0].length - 1)
  const widths = [17.5, 22, 17.5].map(n => 343.2 * n / 57)
  const starts = [8.4, 8.4 + widths[0], 351.6 - widths[2]]
  const rad = deg => (deg - 90) * Math.PI / 180
  const radius = gain => 30 + 46.5 * Math.asinh(gain / .104) / Math.asinh(20 / .104)
  // The original SVG offsets closely spaced markers within each class wedge.
  const angles = [11.693, 17.132, 24.864, 31.449, 37.748, 44.62, 51.206, 57.791, 62.945, 70.962, 77.548, 83.847, 91.006, 97.305, 104.177, 110.476, 11.979, 19.424, 24.864, 32.022, 38.894, 44.62, 51.206, 57.791, 65.809, 69.53, 77.834, 84.134, 90.719, 97.591, 103.89, 110.476, 11.693, 17.705, 24.864, 31.163, 38.035, 44.62, 51.206, 57.791, 64.091, 72.395, 77.548, 84.134, 90.719, 97.018, 103.604, 110.476, 116.517, 122.8, 126.464, 134.842, 141.387, 146.622, 153.167, 159.188, 164.947, 170.968, 176.989, 184.582, 188.77, 195.053, 201.074, 207.095, 212.068, 219.137, 227.253, 231.703, 237.2, 242.435, 116.779, 122.8, 130.393, 134.842, 139.292, 146.622, 152.905, 158.926, 166.257, 170.968, 175.418, 183.011, 189.555, 193.481, 201.336, 207.357, 214.425, 219.137, 225.158, 231.179, 237.2, 243.221, 116.779, 122.8, 129.083, 135.104, 141.387, 147.146, 152.905, 158.664, 163.9, 170.968, 178.299, 181.439, 188.77, 196.362, 200.55, 207.095, 212.592, 219.399, 222.801, 231.179, 237.2, 243.221, 249.004, 254.068, 260.096, 267.089, 271.187, 277.939, 282.279, 286.859, 293.129, 298.916, 304.461, 311.213, 314.105, 321.581, 326.644, 330.743, 338.459, 343.281, 349.551, 249.004, 252.138, 258.166, 264.918, 271.428, 277.457, 282.52, 287.824, 293.37, 297.468, 305.426, 308.801, 317.0, 319.651, 324.473, 333.637, 338.942, 343.281, 346.656, 249.487, 255.756, 262.267, 265.642, 271.187, 274.803, 282.037, 288.066, 293.37, 300.122, 303.255, 310.007, 315.794, 322.305, 328.815, 331.708, 336.047, 343.04, 348.827]
  const markers = []
  scores.forEach((d, n) => order.forEach((m, j) => {
    for (let k = 1; k <= counts[n]; ++k) {
      const angle = angles[markers.length], r = radius(d[2*m+1][k] - d[2*m][k])
      markers.push({angle, x: r * Math.cos(rad(angle)), y: r * Math.sin(rad(angle)), color: colors[j]})
    }
  }))
  const repeat = document.createElement('button')
  repeat.id = 'chart-repeat'
  repeat.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/></svg>' + T('重播动画', 'Replay')
  let running = false, pending = true, cancel = () => {}
  function overlay(img) {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('aria-hidden','true')
    img.parentElement.append(canvas)
    return canvas.getContext('2d')
  }
  const left = overlay(bars), right = overlay(ring)
  if (!left || !right) return
  function fit(ctx, w, h) {
    const c = ctx.canvas, scale = Math.max(2, Math.min(3, devicePixelRatio))
    c.width = Math.round(c.clientWidth * scale)
    c.height = Math.round(c.clientHeight * scale)
    ctx.setTransform(c.width/w, 0, 0, c.height/h, 0, 0)
  }
  const clamp = x => Math.max(0, Math.min(1,x))
  const ease = x => (x=clamp(x), x*x*(3-2*x))
  function drawBars(time) {
    const c = left
    c.clearRect(0,0,102.5,132)
    c.textAlign = 'center'
    scores.forEach((d,n) => order.forEach((m,j) => {
      const x = 23.8 + n * 31.6 + (j-1)*9.25
      const base = d[2*m][0], end = d[2*m+1][0], gain = Number(gains[m][n])
      const progress = ease((time - .34 - .97*n - .09*j)/.84)
      if (progress === 1) return
      const value = base + (end - base) * progress
      const y0 = 87 - (base-60)*3.28, top = 87 - (value-60)*3.28
      // Mask only the paper's dark cap and labels. Baseline bars stay visible.
      c.fillStyle = '#fff'
      c.fillRect(x-4.615, .1, 9.23, y0-.1)
      c.fillRect(x-4.615, 90, 9.23, 7.4)
      c.fillStyle = colors[j]
      c.fillRect(x-4.07, top, 8.14, y0-top)
      c.font = 'bold 4.24px Arial, sans-serif'
      c.fillStyle = progress ? '#1f3039' : '#617584'
      c.fillText(value.toFixed(1), x, top-2.554)
      c.fillStyle = colors[j]
      c.font = 'bold 4px Arial, sans-serif'
      if (gain*progress>=.05) c.fillText('+' + (gain*progress).toFixed(1), x, 94.934)
    }))
  }
  function sector(c,a,b,inner,outer) {
    c.beginPath()
    c.arc(0,0,outer,rad(a),rad(b))
    c.arc(0,0,inner,rad(b),rad(a),true)
    c.closePath()
  }
  function drawRing(time) {
    const c = right
    c.clearRect(0,0,131.5,132)
    c.save()
    c.translate(65.225,63.134199)
    c.scale(132.15/234,132.15/234)
    const p = clamp((time-.28)/3.05)
    const angle = 8.4 + 343.2*p
    // Reconstruct the bare annular grid ahead of a moving LiDAR sweep.
    if (p < 1) {
      c.save()
      sector(c, angle,351.6,28.9,78.6)
      c.clip()
      c.fillStyle = 'white'
      c.fillRect(-80,-80,160,160)
      c.lineWidth = .5
      counts.forEach((count,d) => {
        for (let k=0; k<count; k++) {
          const a = rad(starts[d]+k*widths[d]/count)
          c.strokeStyle = k ? '#ecf0f5' : '#abbbcd'
          c.beginPath()
          c.moveTo(30*Math.cos(a),30*Math.sin(a))
          c.lineTo(78.6*Math.cos(a),78.6*Math.sin(a))
          c.stroke()
        }
      })
      c.strokeStyle='#a6b6c7'
      c.beginPath()
      c.arc(0,0,30,0,2*Math.PI)
      c.stroke()
      c.setLineDash([1,1.2])
      c.lineWidth=.67
      for (const tick of [.2,1,5,20]) {
        c.strokeStyle = tick===1 || tick===5 ? '#d2dfe9' : '#e2eaf1'
        c.beginPath()
        c.arc(0,0,radius(tick),rad(8.4),rad(351.6))
        c.stroke()
      }
      c.restore()
    }
    if (p>0 && p<1) {
      const alpha = Math.min(1,p*24,(1-p)*24)
      c.fillStyle = '#007e76'
      for (let i=0; i<12; i++) {
        if (angle-i <= 8.4) break
        c.globalAlpha = .126*alpha*(1-i/12)
        sector(c,Math.max(8.4,angle-i-1),angle-i,30,107)
        c.fill()
      }
      c.save()
      c.rotate(rad(angle))
      c.globalAlpha=.88*alpha
      c.fillRect(30,-.32,48.6,.64)
      c.beginPath()
      c.arc(78.6,0,1.4,0,Math.PI*2)
      c.fill()
      c.restore()
    }
    for (const point of markers) {
      const age = (time-.28-3.05*(point.angle-8.4)/343.2)/.29
      if (age<0 || age>=1) continue
      c.beginPath()
      c.arc(point.x,point.y,1.65+2.6*age,0,Math.PI*2)
      c.globalAlpha = .38*(1-age)**2
      c.fillStyle = point.color
      c.fill()
    }
    c.restore()
  }
  const tooltip = document.createElement('div')
  tooltip.className = 'readout'
  tooltip.hidden = true
  ring.parentElement.append(tooltip)
  ring.addEventListener('pointermove', e => {
    tooltip.hidden = true
    if (running || pending || e.pointerType === 'touch' || ring.width<310) return
    const box=ring.getBoundingClientRect()
    const x=(e.clientX-box.left)/box.width, y=(e.clientY-box.top)/box.height
    const dx=x*131.5-65.225, dy=y*132-63.134199
    const r=Math.hypot(dx,dy)*234/132.15
    const a=(Math.atan2(dx,-dy)*180/Math.PI+360)%360
    const d=starts.findIndex((start,i)=>a>=start && a<start+widths[i])
    if (r<29 || r>107.2 || d<0) return
    const k=Math.floor((a-starts[d])*counts[d]/widths[d])
    tooltip.innerHTML='<strong>'+ds[d]+' · '+names[d].split('|')[k]+'</strong>'+order.map((m,j)=>{
      const b=scores[d][2*m][k+1], v=scores[d][2*m+1][k+1]
      return '<span><b style="color:'+colors[j]+'">'+models[m]+'</b>'+b.toFixed(1)+' → '+v.toFixed(1)+' &nbsp;+'+(v-b).toFixed(1)+'</span>'
    }).join('')
    tooltip.hidden=false
    tooltip.style.left=Math.min(box.width-tooltip.offsetWidth,Math.max(0,x*box.width-tooltip.offsetWidth/2))+'px'
    tooltip.style.top=(y*box.height+(y>.52?-tooltip.offsetHeight-12:14))+'px'
  })
  ring.parentElement.onpointerleave=()=>tooltip.hidden=true
  function finish(){
    cancel()
    pending=running=false
    for(const c of [left,right]) c.clearRect(0,0,140,140)
    charts.dataset.motion='done'
  }
  function play(){
    cancel()
    pending=false
    tooltip.hidden=true
    if(reduce.matches) return finish()
    running=true
    charts.dataset.motion='playing'
    cancel=tween(3650,p=>{
      if (p===1) return finish()
      drawBars(p*3.65)
      drawRing(p*3.65)
    })
  }
  repeat.onclick=play
  function setup(){
    fit(left,102.5,132)
    fit(right,131.5,132)
    if (pending && !reduce.matches) {drawBars(0);drawRing(0)}
  }
  reduce.addEventListener('change',()=>{repeat.hidden=reduce.matches;if(reduce.matches)finish()})
  new ResizeObserver(setup).observe(charts)
  setup()
  Promise.all([bars.decode(),ring.decode()]).then(()=>{
    $('.feature figcaption').append(repeat)
    repeat.hidden=reduce.matches
    if(reduce.matches) return finish()
    const observer=new IntersectionObserver(entries=>{
      if (entries.some(e=>e.intersectionRatio>=.52 || e.intersectionRect.height>=innerHeight*.55)) {
        observer.disconnect()
        if (pending) play()
      }
    },{threshold:[.18,.28,.38,.52]})
    observer.observe(charts)
  }).catch(finish)
})()
