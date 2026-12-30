import test from 'node:test'
import assert from 'node:assert/strict'
import {parseResults,seal,unlock,askModel,endpoint} from './assistant.js'

const config = {key:'fake-secret',url:'https://example.org/chat',model:'demo'}
test('cifra la configuración con sal y nonce nuevos y verifica la contraseña',async()=>{
  const password = 'prueba solamente'
  const data = await seal(config,password)
  assert.notEqual(data,await seal(config,password))
  assert.ok(!data.includes(config.key))
  assert.deepEqual(await unlock(data,password),config)
  await assert.rejects(unlock(data,'incorrecta'))
  const changed = JSON.parse(data)
  changed.data[0] ^= 1
  await assert.rejects(unlock(JSON.stringify(changed),password))
})
test('rechaza HTTP y credenciales en la URL',()=>{
  for(const url of ['http://example.org','https://key@example.org','https://example.org/?key=1']) assert.throws(()=>endpoint(url))
})
test('consulta con metadatos permitidos y sin ruta ni archivo',async()=>{
  const result = await askModel(config,{title:'A',artist:'B',path:'privada',file:'audio'},'Historia',null,async(url,options)=>{
    assert.equal(url,config.url)
    assert.equal(options.redirect,'error')
    assert.equal(options.headers.Authorization,'Bearer '+config.key)
    const body = JSON.parse(options.body)
    assert.deepEqual(JSON.parse(body.messages[1].content),{tema:{title:'A',artist:'B'},pregunta:'Historia'})
    return Response.json({choices:[{message:{content:JSON.stringify({results:[{text:'Respuesta',url:'https://example.org'}]})}}]})
  })
  assert.equal(result[0].text,'Respuesta')
})
test('valida JSON, limita en orden y descarta enlaces inseguros',()=>{
  const item = {url:'https://example.org',image:'javascript:bad'}
  const data = JSON.stringify({results:[{url:'javascript:bad'},...['A','B','C'].map(text=>({...item,text,id:text}))]})
  assert.deepEqual(parseResults(data).map(r=>r.text),['A','B'])
  assert.equal(parseResults(data,1)[0].image,'')
  assert.equal(parseResults(data,3).length,3)
  assert.throws(()=>parseResults('texto'))
  assert.deepEqual(parseResults('{"results":[]}'),[])
})

test('limita la profundidad, valida enlaces hijos y mantiene relaciones explícitas',()=>{
  const node = id=>({id,text:id,url:'https://example.org/'+id})
  const a = {...node('a'),related:['b']}
  let cursor = a
  for(const id of 'cdef') {
    const child = node(id)
    cursor.children = [{url:'javascript:bad'},child]
    cursor = child
  }
  const results = parseResults(JSON.stringify({results:[a,node('b')]}))
  assert.deepEqual(results[0].related,['b'])
  assert.equal(results[0].children[0].children[0].children[0].children.length,0)
})
test('solicita las prioridades solo para contenidos relacionados',async()=>{
  for(const prompt of ['Contenidos relacionados','Canciones similares']){
    await askModel(config,{},prompt,null,async(url,options)=>{
      const system = JSON.parse(options.body).messages[0].content
      assert.equal(system.includes('1 películas, 2 series, 3 libros, 4 otros'),prompt==='Contenidos relacionados')
      return Response.json({choices:[{message:{content:JSON.stringify({results:[{text:'A',url:'https://example.org'}]})}}]})
    })
  }
})

test('prioriza afinidad antes del límite y selecciona el hijo más cercano al padre',()=>{
  const item=(id,affinity,parentAffinity)=>({id,text:id,url:'https://example.org/'+id,affinity,parentAffinity})
  const top={...item('top',94),children:[item('a',87,32),item('b',69,97)]}
  const results=parseResults(JSON.stringify({results:[item('missing',110),item('low',35),item('mid',74),top]}),2)
  assert.deepEqual(results.map(r=>r.id),['top','mid'])
  assert.equal(results[0].children[0].id,'b')
  assert.equal(parseResults(JSON.stringify({results:[item('missing',-1)]}))[0].affinity,null)
})

test('cancelar en el procesamiento evita publicar una respuesta',async()=>{
  const controller = new AbortController()
  await assert.rejects(askModel(config,{},'Pregunta',controller.signal,async()=>Response.json({}),()=>controller.abort()),{name:'AbortError'})
})

test('conserva el título y la bajada en campos separados',()=>{
  const [item]=parseResults(JSON.stringify({results:[{title:'La película',text:'Una historia de música.',url:'https://example.org'}]}))
  assert.equal(item.title,'La película')
  assert.equal(item.text,'Una historia de música.')
})

test('normaliza Bearer y distingue un rechazo de credenciales sin revelar la clave',async()=>{
  const saved={...config,key:' Bearer '+config.key+' '}
  await assert.rejects(askModel(saved,{},'Pregunta',null,async(url,options)=>{
    assert.equal(options.headers.Authorization,'Bearer '+config.key)
    return Response.json({error:{code:'invalid_api_key',message:config.key}},{status:401})
  }),error=>error.message.includes('Clave API inválida') && !error.message.includes(config.key))
})
test('distingue restricciones de IP y límites de uso',async()=>{
  for(const [status,message,expected] of [[401,'IP not authorized',/IP de este equipo/],[429,'',/saldo/]]) {
    await assert.rejects(askModel(config,{},'Pregunta',null,async()=>Response.json({error:{message}},{status})),expected)
  }
})

test('conserva títulos y bajadas sin URL y genera búsquedas HTTPS por categoría',()=>{
  const results=parseResults(JSON.stringify({results:[
    {title:'Cine & mar',type:'Película',url:'javascript:bad',text:'Drama'},
    {type:'Libro',title:'Novela'},
    {type:'Canción',description:'Canción de prueba'},
    {type:'Serie',title:'Ejemplo',url:'http://example.org'}
  ]}),4)
  assert.deepEqual(results.map(r=>r.search),['IMDb','Google Books','MusicBrainz','IMDb'])
  assert.equal(new URL(results[0].url).searchParams.get('q'),'Cine & mar')
  assert.ok(results.every(r=>r.url.startsWith('https://')))
})
test('una lista vacía ofrece búsquedas explícitas sin atribuir afinidad',async()=>{
  const items=await askModel(config,{title:'Ejemplo',artist:'Artista'},'Contenidos relacionados',null,
    async()=>Response.json({choices:[{message:{content:'{"results":[]}'}}]}))
  assert.equal(items.length,2)
  assert.ok(items.every(i=>i.fallback && i.affinity===null && i.url.includes('Ejemplo')))
})
