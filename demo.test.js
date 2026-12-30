import test from 'node:test'
import assert from 'node:assert/strict'
import {demoResults,demoDetail,prompts} from './demo.js'

test('las sugerencias tienen dieciséis fichas distintas con imágenes locales',()=>{
  const results = prompts.flatMap(demoResults)
  assert.equal(new Set(results.map(r=>r.url)).size,16)
  for (const r of results) {
    assert.match(r.image,/^data:image\/svg/)
    assert.match(r.url,/^\?demo=/)
    assert.equal(demoDetail(r.url.slice(6)).text,r.text)
  }
  assert.throws(()=>demoResults('consulta libre'))
  assert.equal(demoDetail('9-0'),null)
})

test('el primer prompt ordena los contenidos y cada ficha permite recorrer cuatro niveles',()=>{
  assert.equal(prompts[0],'Contenidos relacionados')
  const roots = demoResults(prompts[0])
  assert.deepEqual(roots.map(r=>r.type),['Película','Serie','Libro','Podcast'])
  assert.ok(roots[0].related.includes(roots[1].id))
  for (let node of prompts.flatMap(demoResults)) {
    const ids = new Set()
    while(node) {
      ids.add(node.id)
      node = node.children[0]
    }
    assert.equal(ids.size,4)
  }
})
