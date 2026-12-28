import React, {useEffect, useRef} from 'react'

export function useSpectrum(audio) {
  const context = useRef(null)
  const analyser = useRef(null)
  useEffect(()=>()=>{ context.current?.close() }, [])

  function start() {
    if (!window.AudioContext) return
    const player = audio.current
    try {
      const ctx = context.current ??= new AudioContext()
      // Keep native playback until the browser allows Web Audio.
      function connect() {
        if (analyser.current || ctx.state !== 'running') return
        const meter = ctx.createAnalyser()
        meter.fftSize = 4096
        meter.smoothingTimeConstant = 0.74
        meter.maxDecibels = -18
        const source = ctx.createMediaElementSource(player)
        source.connect(ctx.destination)
        source.connect(meter)
        analyser.current = meter
      }
      if (ctx.state === 'running') connect()
      else ctx.resume().then(connect).catch(console.warn)
    } catch (error) {
      console.warn('Visualizador no disponible', error)
    }
  }
  return {analyser, start}
}

export function Spectrum({analyser}) {
  const canvas = useRef(null)
  useEffect(()=>{
    const pen = canvas.current.getContext('2d')
    if (!pen) return
    let frame, bins, edges
    const mobile = window.matchMedia('(max-width: 720px)')
    let count, step, compact
    function resize() {
      const width = canvas.current.clientWidth
      const next = mobile.matches ? Math.max(6, Math.min(40, Math.round(width / 8))) : 40
      if (next === count && compact === mobile.matches) return
      compact = mobile.matches
      count = next
      step = 720 / count
      pen.lineWidth = step * 10 / 18
      bins = null
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.current)
    mobile.addEventListener('change', resize)
    pen.lineCap = 'round'
    pen.strokeStyle = '#fff'
    function draw() {
      frame = requestAnimationFrame(draw)
      const meter = analyser.current
      if (!meter) return
      if (!bins) {
        meter.fftSize = compact ? 2048 : 4096
        meter.smoothingTimeConstant = compact ? 0.25 : 0.74
        bins = new Uint8Array(meter.frequencyBinCount)
        const hz = meter.context.sampleRate / meter.fftSize
        edges = [Math.max(1, Math.floor(35/hz))]
        for (let i=1; i<=count; i++) {
          const bin = Math.round(35 * (16000/35)**(i/count) / hz)
          edges.push(Math.min(bins.length, Math.max(edges[i-1]+1, bin)))
        }
      }
      meter.getByteFrequencyData(bins)
      pen.clearRect(0,0,800,320)
      for (let i=0; i<count; i++) {
        let peak = 0, sum = 0
        for (let j=edges[i]; j<edges[i+1]; j++) {
          peak = Math.max(peak,bins[j])
          sum += bins[j]
        }
        // Wide mobile bands can hide changes behind a sustained peak.
        const mean = sum / Math.max(1, edges[i+1] - edges[i])
        const level = compact ? 0.4 * peak + 0.6 * mean : peak
        const x = 40 + (i + 0.5) * step
        pen.beginPath()
        pen.moveTo(x,270)
        pen.lineTo(x,269 - 250*(level/255)**2)
        pen.stroke()
      }
    }
    draw()
    return ()=>{
      observer.disconnect()
      mobile.removeEventListener('change', resize)
      cancelAnimationFrame(frame)
    }
  },[analyser])
  return <canvas className="spectrum" ref={canvas} width="800" height="320"/>
}
