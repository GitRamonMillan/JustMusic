import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {saveLibrary,restoreLibrary,resolveFile} from './library.js'

const track = {title:'Uno',artist:'Ana',name:'uno.wav',path:'A/uno.wav',file:new File(['abc'],'uno.wav')}

test('migra la versión anterior sin conservar el audio', async ()=>{
  await new Promise((resolve,reject)=>{
    const request = indexedDB.open('JustMusic',1)
    request.onupgradeneeded = ()=>request.result.createObjectStore('library').put({tracks:[track],audio:true},'active')
    request.onsuccess = ()=>{request.result.close();resolve()}
    request.onerror = ()=>reject(request.error)
  })
  const saved = await restoreLibrary()
  assert.equal(saved.tracks[0].artist,'Ana')
  assert.equal(saved.tracks[0].path,track.path)
  assert.ok(!('file' in saved.tracks[0]))
  assert.ok(!('audio' in saved))
})

test('guarda solo datos del catálogo y la referencia de carpeta', async ()=>{
  await saveLibrary([{...track,handle:{},cover:new Blob()}],{kind:'directory'})
  await saveLibrary([],null,()=>false)
  const saved = await restoreLibrary()
  assert.equal(saved.directory.kind,'directory')
  assert.equal(saved.tracks[0].title,'Uno')
  for (const key of ['file','cover','handle']) assert.ok(!(key in saved.tracks[0]))
})

test('resuelve cada ruta al solicitar el tema', async ()=>{
  const root = {getDirectoryHandle:dir=>({getFileHandle:name=>({getFile:()=>dir+'/'+name})})}
  for (const path of ['A/uno.wav','B/uno.wav']) assert.equal(await resolveFile(root,path),path)
})

import {reconcile} from './library.js'

test('sincroniza altas, bajas y cambios sin analizar de nuevo los archivos idénticos',async()=>{
  const previous = ['a','b','c','d'].map(path=>({path,title:path,size:10,lastModified:1}))
  await saveLibrary(previous,{kind:'directory'})
  const saved = await restoreLibrary()
  const entries = ['a','b','c','e'].map(path=>({path}))
  const parsed = []
  const result = await reconcile(entries,saved.tracks,
    ({path})=>({size:path==='b'?11:10,lastModified:path==='c'?2:1}),
    ({path},file)=>{parsed.push(path);return {path,file}})
  assert.deepEqual(parsed,['b','c','e'])
  assert.deepEqual(result.tracks.map(t=>t.path),['a','b','c','e'])
  assert.equal(result.tracks[0].title,'a')
  assert.deepEqual([result.added,result.updated,result.removed],[1,2,1])
  assert.ok(result.tracks.every(t=>!('file' in t)))
})

test('un error de acceso no modifica la biblioteca anterior',async()=>{
  const previous = [{path:'a',size:10,lastModified:1}]
  await assert.rejects(reconcile(previous,previous,()=>{throw Error('sin acceso')}),/sin acceso/)
  assert.equal(previous.length,1)
  const empty = await reconcile([],previous)
  assert.equal(empty.removed,1)
})
