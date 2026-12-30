import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {sourceId,scanSource,locate,saveSources,restoreLibrary,unpackLibrary} from './library.js'
import {providers,providerSearch,externalLink,readLinks} from './providers.js'

test('preserva las claves de listas y nubes de catálogos anteriores',()=>{
  const directory={name:'Music'}
  const {sources,tracks}=unpackLibrary({directory,tracks:[{path:'Artist/song.wav'}]})
  assert.equal(tracks[0].path,'Music/Artist/song.wav')
  assert.deepEqual(locate(sources,tracks[0].path),{source:sources[0],relative:'Artist/song.wav'})
  assert.equal(unpackLibrary({tracks}).sources[0].name,'Music')
})

test('dos carpetas homónimas se actualizan independientemente sin persistir archivos',async()=>{
  const file=new File(['abc'],'song.wav')
  const a={name:'Music',id:'Music',files:new Map([['song.wav',file]])}
  const b={...a,id:sourceId([a],'Music'),files:new Map(a.files)}
  const scan=(source,list)=>scanSource(source,list,entry=>entry,()=>{})
  const first=await scan(a,[])
  const second=await scan(b,first.tracks)
  assert.deepEqual(second.tracks.map(t=>t.path),['Music/song.wav','Music (2)/song.wav'])
  assert.equal(locate([a,b],second.tracks[1].path).source,b)
  await saveSources(second.tracks,[a,b])
  const saved=await restoreLibrary()
  assert.deepEqual(saved.sources,[{name:'Music',id:'Music'},{name:'Music',id:'Music (2)'}])
  a.files.clear()
  assert.deepEqual((await scan(a,second.tracks)).tracks,[second.tracks[1]])
})

test('cada servicio acepta enlaces propios y descarta consultas de rastreo y hosts falsos',()=>{
  const [spotify,youtube]=providers
  const url='https://open.spotify.com/playlist/abc'
  assert.equal(externalLink(spotify,url+'?si=test'),url)
  assert.equal(externalLink(youtube,'https://music.youtube.com/watch?v=123&si=test'),'https://music.youtube.com/watch?v=123')
  assert.equal(externalLink(spotify,'https://open.spotify.com.example/track/abc'),undefined)
  assert.equal(externalLink(youtube,'javascript:bad'),undefined)
  assert.equal(externalLink(youtube,url),undefined)
  assert.equal(providerSearch(spotify,'A & B'),'https://open.spotify.com/search/A%20%26%20B')
  const item={name:'Mix',provider:'spotify',url}
  assert.deepEqual(readLinks(JSON.stringify([item,{...item,url:'javascript:bad'}])),[item])
})
