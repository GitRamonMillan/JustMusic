import test from 'node:test'
import assert from 'node:assert/strict'
import {sourceQuality} from './metadata.js'

test('muestra la resolución original de un FLAC',()=>{
  assert.equal(sourceQuality({codec:'FLAC',lossless:true,bitsPerSample:24,sampleRate:96000}),
    'FLAC · Sin pérdida · 24 bits · 96 kHz')
})

test('no atribuye resolución PCM a un archivo comprimido con pérdida',()=>{
  assert.equal(sourceQuality({codec:'MP3',lossless:false,bitsPerSample:16,bitrate:319980}),
    'MP3 · 320 kbps')
  assert.equal(sourceQuality({}),'')
})
