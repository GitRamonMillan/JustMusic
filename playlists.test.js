import test from 'node:test'
import assert from 'node:assert/strict'
import {rename,editPaths,queue,readLists,saveLists} from './playlists.js'

test('crea y renombra sin perder canciones ni aceptar nombres repetidos',()=>{
  const lists = rename([], '1','  Café ')
  assert.equal(lists[0].name,'Café')
  assert.throws(()=>rename(lists,'2','café'))
  assert.throws(()=>rename(lists,'2','  '))
  const original = [{...lists[0],paths:['a']}]
  assert.deepEqual(rename(original,'1','Viajes'),[{name:'Viajes',id:'1',paths:['a']}])
})

test('añade sin duplicados, ordena dentro de los límites y quita referencias',()=>{
  const paths = editPaths(['a'],'b','add')
  assert.deepEqual(editPaths(paths,'b','add'),['a','b'])
  assert.deepEqual(editPaths(paths,'a',1),['b','a'])
  assert.deepEqual(editPaths(paths,'b',-1),['b','a'])
  assert.deepEqual(editPaths(paths,'a',-1),['a','b'])
  assert.deepEqual(editPaths(paths,'a','remove'),['b'])
  assert.deepEqual(paths,['a','b'])
})

test('la cola respeta el orden al cambiar índices y omite ausentes sin borrarlos',()=>{
  const paths = ['rock/b','rock/c','rock/a']
  const indices = new Map([['rock/a',0],['rock/b',2],['jazz/c',1]])
  assert.deepEqual(queue(paths,indices),[2,0])
  indices.set('rock/c',3)
  assert.deepEqual(queue(paths,indices),[2,3,0])
})

test('recupera las listas guardadas y detecta datos inválidos',()=>{
  const data = new Map()
  globalThis.localStorage = {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  try {
    assert.deepEqual(readLists(),[])
    const lists = rename([], '1','Viajes')
    saveLists(lists)
    assert.deepEqual(readLists(),lists)
    saveLists([{}])
    assert.throws(readLists)
  } finally { delete globalThis.localStorage }
})
