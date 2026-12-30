import test from 'node:test'
import assert from 'node:assert/strict'
import {turn,constellation,project,layer,ease} from './space.js'
import {demoResults,prompts} from './demo.js'

test('giro en ambos ejes conserva distancias y cambia la profundidad',()=>{
  const v=turn([1,0,0],Math.PI/2,Math.PI/4)
  assert.ok(Math.abs(v[0])<1e-10 && v[1]>.7 && v[2]<-.7)
  assert.ok(Math.abs(Math.hypot(...v)-1)<1e-10)
  const p=project([{vector:[0,0,1]},{vector:[0,0,-1]}],1000,380,false,false)
  assert.ok(p[0].scale>p[1].scale)
})
test('nube de escritorio, vista reducida y rama de cuatro niveles',()=>{
  const items=demoResults(prompts[0])
  assert.equal(constellation(items,null,false).length,16)
  assert.equal(constellation(items,null,true).length,4)
  const path=constellation(items,items[1].id,true)
  assert.deepEqual(path.map(n=>n.level),[0,1,2,3])
  assert.equal(path[1].parent,items[1].id)
})

test('la mayor afinidad reduce el radio de la nube',()=>{
  const items=demoResults(prompts[0])
  const points=constellation(items,null,false)
  assert.ok(points[0].radius<points[3].radius)
})

test('las tarjetas pasan por el centro sin empujar otros niveles',()=>{
  const points=project([{level:0,vector:[0,0,-1]},{level:1,vector:[0,0,1]}],1080,380,false,false)
  assert.ok(points.every(p=>p.x===0 && p.y===0))
  for(let level=0;level<3;level++) assert.ok(layer(level,-1)>layer(level+1,1))
  assert.ok(layer(3,-1)>1 && layer(0,1)<42)
  assert.ok(layer(2,1)>layer(2,-1))
})
test('el cambio de orientación acelera y frena gradualmente',()=>{
  assert.equal(ease(0),0)
  assert.equal(ease(.5),.5)
  assert.equal(ease(1),1)
  assert.ok(ease(.1)<.1 && ease(.9)>.9)
})
