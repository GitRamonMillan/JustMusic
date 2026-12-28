import {bandCount, bandEdges, visibleBands, updateLevels} from './spectrumBands.js'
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
        meter.fftSize = 2048
        meter.smoothingTimeConstant = 0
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
    let bands, step, lastTime
    const levels = new Float32Array(bandCount)
    function resize() {
      const width = canvas.current.clientWidth
      const count = mobile.matches ? Math.max(6, Math.min(bandCount, Math.round(width / 8))) : bandCount
      const pixels = Math.max(1, Math.min(800, Math.round(width * window.devicePixelRatio)))
      if (pixels !== canvas.current.width) {
        canvas.current.width = pixels
        canvas.current.height = Math.max(1, Math.round(pixels * 0.4))
        pen.setTransform(pixels/800, 0, 0, canvas.current.height/320, 0, 0)
      } else if (count === bands?.length) return
      bands = visibleBands(count)
      step = 720 / count
      pen.lineCap = 'round'
      pen.strokeStyle = '#fff'
      pen.lineWidth = step * 10 / 18
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.current)
    mobile.addEventListener('change', resize)
    function draw(now) {
      frame = requestAnimationFrame(draw)
      const meter = analyser.current
      if (!meter) return
      if (!bins) {
        bins = new Uint8Array(meter.frequencyBinCount)
        edges = bandEdges(meter.context.sampleRate, meter.fftSize)
      }
      meter.getByteFrequencyData(bins)
      updateLevels(levels, bins, edges, now - (lastTime ?? now))
      lastTime = now
      pen.clearRect(0,0,800,320)
      pen.beginPath()
      for (let i=0; i<bands.length; i++) {
        const x = 40 + (i + 0.5) * step
        pen.moveTo(x,270)
        pen.lineTo(x,269 - 250*levels[bands[i]])
      }
      pen.stroke()
    }
    frame = requestAnimationFrame(draw)
    return ()=>{
      observer.disconnect()
      mobile.removeEventListener('change', resize)
      cancelAnimationFrame(frame)
    }
  },[analyser])
  return <canvas className="spectrum" ref={canvas} width="800" height="320"/>
}
