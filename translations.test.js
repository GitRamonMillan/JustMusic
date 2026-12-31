import test from 'node:test'
import assert from 'node:assert/strict'
import {translator,demoText,qualityText} from './translations.js'
import {demoResults,prompts} from './demo.js'
import {askModel,connections,sourceTypes} from './assistant.js'
import {modes} from './versions.js'

const en=translator('en'),es=translator('es')
test('localiza mensajes y opciones sin reinterpretar nombres de carpetas',()=>{
  for(const label of [...prompts,...Object.values(connections),...Object.values(sourceTypes),...Object.values(modes)]){
    assert.equal(es(label),label)
    assert.notEqual(en(label),label)
  }
  const msg=['{0} · {1} de {2}','Fuentes',3,10]
  assert.equal(es(msg),'Fuentes · 3 de 10')
  assert.equal(en(msg),'Fuentes · 3 of 10')
  assert.equal(en('El proveedor respondió con HTTP 401. Comprueba la configuración del proveedor.'),'The provider returned HTTP 401. Check the provider settings.')
  assert.equal(qualityText('FLAC · Sin pérdida · 44,1 kHz','en'),'FLAC · Lossless · 44.1 kHz')
})

test('las fichas de la demo se traducen desde la copia local',()=>{
  for(const prompt of prompts) for(const item of demoResults(prompt)){
    const text=demoText(item.text,en)
    assert.notEqual(text,item.text)
    assert.equal(demoText(item.text,es),item.text)
  }
})

test('solicita inglés en ambas etapas del modo híbrido sin traducir los metadatos',async()=>{
  const config={key:'test',model:'demo',url:'https://api.openai.com/v1/chat/completions',language:'en',web:true,hybrid:true,sources:new Set()}
  const calls=[]
  await askModel(config,{title:'Fuentes'},prompts[0],null,async(url,req)=>{
    const body=JSON.parse(req.body)
    calls.push(body)
    if (body.messages) return Response.json({choices:[{message:{content:'{"results":[{"title":"Example"}]}'}}]})
    return Response.json({output:[{type:'message',content:[{type:'output_text',text:'{"results":[]}'}]}]})
  })
  assert.equal(calls.length,2)
  for(const prompt of [calls[0].messages[0].content,calls[1].instructions]) {
    assert.match(prompt,/in English/)
    assert.doesNotMatch(prompt,/en español/)
  }
  assert.equal(JSON.parse(calls[0].messages[1].content).tema.title,'Fuentes')
})
