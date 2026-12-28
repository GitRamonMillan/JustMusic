import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog, trackTitle} from './catalog.js'
import {describe} from './metadata.js'

test('agrupa invitados y ordena por disco y pista sin perder el índice original',()=>{
  const base = {albumArtist:'Grupo',album:'En vivo',name:'tema.mp3'}
  const tracks = [{...base,disc:2,number:1},{...base,number:10},{...base,artist:'Invitado',number:2},{artist:'Ana'}]
  const groups = catalog(tracks)
  assert.deepEqual(groups.map(g=>g.name),['Ana','Grupo'])
  assert.equal(groups[0].albums[0].name,'Sin álbum')
  assert.deepEqual(groups[1].albums[0].tracks.map(t=>t.i),[2,1,0])
  assert.equal(catalog(tracks,'invitado')[0].albums[0].tracks[0].i,2)
})

test('deduce artista y álbum desde subcarpetas',()=>{
  const t = describe({name:'01 - Tema.flac',webkitRelativePath:'Música/Grupo/Disco/01 - Tema.flac'})
  assert.deepEqual([t.artist,t.album,t.title],['Grupo','Disco','Tema'])
})

import {filename} from './catalog.js'

test('respeta carpetas y nombres aunque las etiquetas separen artistas o discos',()=>{
  const tracks = ['CD 2/02 - Otra.FLAC','CD 1/01 - A - B.mp3'].map((path,i)=>({
    path:'Grupo/En vivo/'+path,artist:'Invitado'+i,album:'Otro'+i,title:'Etiqueta'
  }))
  const groups = catalog(tracks)
  assert.equal(groups.length,1)
  assert.equal(groups[0].name,'Grupo')
  assert.equal(groups[0].albums.length,1)
  assert.equal(groups[0].albums[0].name,'En vivo')
  assert.deepEqual(groups[0].albums[0].tracks.map(filename),['01 - A - B.mp3','02 - Otra.FLAC'])
  assert.equal(catalog(tracks,'Invitado1')[0].name,'Grupo')
})

test('un solo nivel de álbum conserva al artista del álbum al buscar invitados',()=>{
  const tracks = [{path:'Raíz/Disco/a.mp3',albumArtist:'Grupo',album:'Disco'},
    {path:'Raíz/Disco/b.mp3',artist:'Invitado'}]
  assert.equal(catalog(tracks,'Invitado',true)[0].name,'Grupo')
})

test('no atribuye una recopilación al primer intérprete',()=>{
  const tracks = ['Ana','Luis'].map(artist=>({artist,path:'Fiesta/'+artist+'.mp3'}))
  const groups = catalog(tracks)
  assert.equal(groups[0].name,'Varios artistas')
  assert.equal(groups[0].albums[0].tracks.length,2)
})

test('muestra títulos sin prefijo de pista ni extensión y conserva los números del título',()=>{
  assert.equal(trackTitle({name:'01 - Tema.FLAC'}),'Tema')
  assert.equal(trackTitle({path:'Disco/02. Otra.mp3'}),'Otra')
  assert.equal(trackTitle({name:'03 Tema.m4a'}),'Tema')
  assert.equal(trackTitle({name:'04 - Grupo - Tema.mp3',title:'Tema'}),'Tema')
  assert.equal(trackTitle({title:'7 Years'}),'7 Years')
  assert.equal(trackTitle({name:'01 - 1999.flac'}),'1999')
  assert.equal(trackTitle({name:'1984.mp3'}),'1984')
})
