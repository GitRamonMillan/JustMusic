import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {groupVersions,selectVersion,compareCopies} from './versions.js'
import {saveLibrary,restoreLibrary,saveCloud,restoreCloud,cloudKey,unpackLibrary,saveSources} from './library.js'
import {readSession} from './session.js'
import {readLists,queue} from './playlists.js'

const song={title:'Tema',artist:'Artista',album:'Disco',seconds:210,name:'Tema.mp3',path:'A/Tema.mp3',size:4,lastModified:42}
const copy={...song,path:'B/Tema.flac',name:'Tema.flac',encoding:{lossless:true}}
const groups=items=>groupVersions([{name:'Artista',albums:[{name:'Disco',tracks:items.map((t,i)=>({...t,i}))}]}])

test('separación por edición, duración y artista sin descartar versiones',()=>{
  const {byIndex,groups:artists}=groups([song,copy,{...song,name:'Tema Live.mp3'},{...song,seconds:222},{...song,artist:'Otra'}])
  assert.equal(artists[0].albums[0].tracks.length,4)
  assert.equal(byIndex.get(0),byIndex.get(1))
  assert.equal(byIndex.get(1).versions.length,2)
})

test('calidad, orden de fuentes, última versión y disponibilidad',()=>{
  const group=groups([song,copy]).byIndex.get(0)
  const sources=[{id:'A',ready:true},{id:'B',ready:true}]
  assert.equal(selectVersion(group,'quality',sources).i,1)
  assert.equal(selectVersion(group,'priority',sources).i,0)
  assert.equal(selectVersion(group,'last',sources,song.path).i,0)
  sources[1].ready=false
  assert.equal(selectVersion(group,'quality',sources).i,0)
})

test('distingue archivos idénticos, distintos del mismo tamaño y sin acceso',async()=>{
  const files=['abcd','abcd','abce'].map(text=>new File([text],'sample',{lastModified:42}))
  const copies=await compareCopies([0,1,2,3].map(path=>({...song,path})),t=>files[t.path],new AbortController().signal)
  assert.equal(copies.get(0),1)
  assert.equal(copies.get(1),1)
  assert.equal(copies.has(2),false)
  assert.equal(copies.get(3),null)
})

test('la migración mantiene catálogo original, sesión, listas y nubes por ruta',async()=>{
  const old={...song,path:'Tema.mp3'}
  await saveLibrary([old],{name:'A'})
  const key=cloudKey('A/',old,false)
  await saveCloud(key,{results:[{title:'Nube'}]})
  const saved=await restoreLibrary()
  const {sources,tracks}=unpackLibrary(saved)
  globalThis.localStorage={getItem:k=>JSON.stringify(k==='JustMusic.session'?{...old,modified:42,seconds:25}:[{id:'1',name:'L',paths:[song.path]}])}
  assert.equal(readSession(saved.tracks).seconds,25)
  await saveSources(tracks,sources)
  const migrated=await restoreLibrary()
  assert.equal(migrated.tracks[0].path,song.path)
  assert.deepEqual(queue(readLists()[0].paths,new Map([[song.path,0]])),[0])
  assert.equal((await restoreCloud(cloudKey('',tracks[0],false))).results[0].title,'Nube')
  const original=await new Promise(resolve=>{
    const db=indexedDB.open('JustMusic')
    db.onsuccess=()=>{
      const request=db.result.transaction('library').objectStore('library').get('active')
      request.onsuccess=()=>{db.result.close();resolve(request.result)}
    }
  })
  assert.deepEqual(original,saved)
})

test('oculta la etiqueta técnica de Media sin alterar la ruta guardada',async()=>{
  const {displayPath,sourceBadge}=await import('./versions.js')
  for (const name of ['Media.localized','media.localzed','Media.localized (2)']) {
    const t={path:name+'/Disco/Tema.mp3'}
    assert.equal(sourceBadge(t),'')
    assert.equal(displayPath(t.path),name.endsWith('(2)')?'Media (2)/Disco/Tema.mp3':'Media/Disco/Tema.mp3')
    assert.equal(t.path,name+'/Disco/Tema.mp3')
  }
  assert.equal(sourceBadge(song),'A')
})
