import test from 'node:test'
import assert from 'node:assert/strict'
import {bandCount, bandEdges, visibleBands, updateLevels} from './spectrumBands.js'

test('las barras compactas conservan bandas de escritorio de graves a agudos',()=>{
  for (let count=6; count<=40; count++) {
    const bands = visibleBands(count)
    assert.equal(new Set(bands).size,count)
    assert.equal(bands[0],0)
    assert.equal(bands.at(-1),39)
  }
})

test('un impulso sube de inmediato y decae igual en 100 ms a 30, 60 y 120 fps',()=>{
  const edges = bandEdges(48000,2048)
  for (const frames of [3,6,12]) {
    const levels = new Float32Array(bandCount)
    const bins = new Uint8Array(1024)
    bins[edges[0]] = 255
    updateLevels(levels,bins,edges,0)
    assert.equal(levels[0],1)
    bins.fill(0)
    for (let i=0;i<frames;i++) updateLevels(levels,bins,edges,100/frames)
    assert.ok(Math.abs(levels[0]-Math.exp(-100/65)) < 1e-6)
  }
})
