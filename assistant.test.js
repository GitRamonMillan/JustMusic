import test from 'node:test'
import assert from 'node:assert/strict'
import {estimateTokens,parseResults,seal,unlock,askModel,endpoint} from './assistant.js'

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

test('el prompt conserva las prioridades originales y permite nodos sin video',async()=>{
  const credits=['Autora de prueba']
  const track={title:'Tema',artist:'Grupo',composers:credits,path:'privado',lyrics:'privado'}
  await askModel({...config,limit:4},track,'Contenidos relacionados',null,async(url,options)=>{
    const {messages}=JSON.parse(options.body)
    const prompt=messages[0].content
    assert.deepEqual(JSON.parse(messages[1].content).tema,{title:'Tema',artist:'Grupo',composers:credits})
    assert.match(prompt,/una de cada categoría antes de repetir/)
    assert.match(prompt,/usa null y conserva el nodo/)
    assert.match(prompt,/hasta 4 resultados/)
    assert.match(prompt,/50 afinidad temática/)
    return Response.json({choices:[{message:{content:'{"results":[]}'}}]})
  })
})

test('las demás sugerencias usan relevancia y video opcional en ambos modos',async()=>{
  for(const question of ['Películas relacionadas','Historia del tema','Canciones similares']){
    for(const web of [false,true]){
      const options={...config,url:'https://api.openai.com/v1/chat/completions',web,sources:web?new Set():undefined}
      await askModel(options,{title:'Tema'},question,null,async(url,req)=>{
        const body=JSON.parse(req.body)
        const prompt=web?body.instructions:body.messages[0].content
        assert.match(prompt,/Ordena por relevancia para la pregunta/)
        assert.match(prompt,/"youtubeUrl":null/)
        assert.equal(prompt.includes('solo videos de las fuentes consultadas'),web)
        const text='{"results":[]}'
        return Response.json(web ? {output:[{type:'message',content:[{type:'output_text',text}]}]} :
          {choices:[{message:{content:text}}]})
      })
    }
  }
})

test('conserva la fuente y el video de cada nivel y coteja los videos por identificador',()=>{
  const url='https://example.org/obra'
  const youtubeUrl='https://www.youtube.com/watch?v=abcdef123_-'
  const data=JSON.stringify({results:[{title:'Obra',url,youtubeUrl:'https://youtu.be/abcdef123_-?si=extra',
    children:[{title:'Otra obra',youtubeUrl:'https://youtube.com/shorts/987654321ab'}]}]})
  const [root]=parseResults(data)
  assert.equal(root.url,url)
  assert.equal(root.youtubeUrl,youtubeUrl)
  assert.equal(root.children[0].youtubeUrl,'https://www.youtube.com/watch?v=987654321ab')
  const [web]=parseResults(data,2,new Set([url,youtubeUrl]))
  assert.equal(web.youtubeUrl,youtubeUrl)
  assert.equal(web.children[0].youtubeUrl,'')
})
test('omite videos ausentes, inseguros o ambiguos sin perder el nodo',()=>{
  for (const youtubeUrl of [null,undefined,'http://youtu.be/abcdef123_-','https://youtu.be.evil.org/abcdef123_-',
    'https://user@youtu.be/abcdef123_-','https://youtube.com/watch?v=corto','https://youtube.com/results?v=abcdef123_-']) {
    const [item]=parseResults(JSON.stringify({results:[{title:'Obra',youtubeUrl}]}))
    assert.equal(item.youtubeUrl,'')
  }
})

test('solicita hasta 20 resultados principales y mantiene el límite al procesarlos',async()=>{
  const results=Array.from({length:21},(_,i)=>({title:'Obra '+i,id:String(i)}))
  const content=JSON.stringify({results})
  const items=await askModel({...config,limit:20},{title:'Tema'},'Historia',null,async(url,req)=>{
    assert.match(JSON.parse(req.body).messages[0].content,/hasta 20 resultados principales/)
    return Response.json({choices:[{message:{content}}]})
  })
  assert.equal(items.length,20)
  assert.equal(parseResults(content,15).length,15)
  assert.equal(parseResults(content,21).length,2)
})

test('la estimación compara los modos, respeta el límite y excluye la demo',()=>{
  assert.deepEqual(estimateTokens('demo',20),[0,0])
  assert.deepEqual(estimateTokens('normal',2),[750,2290])
  for (const limit of [1,2,10,20]) {
    const ranges=['normal','web','hybrid'].map(mode=>estimateTokens(mode,limit))
    for (const [low,high] of ranges) assert.ok(low<high)
    for (const i of [0,1]) assert.ok(ranges[0][i]<ranges[1][i] && ranges[1][i]<ranges[2][i])
  }
  assert.deepEqual(estimateTokens('hybrid',20),[4850,35750])
})

test('Wonderwall en híbrido completa una lista corta con obras nuevas citadas en la misma búsqueda',async()=>{
  const source='https://example.org/obra'
  const options={...config,url:'https://api.openai.com/v1/chat/completions',limit:3,hybrid:true,web:true,sources:new Set()}
  let calls=0
  const results=await askModel(options,{title:'Wonderwall',artist:'Oasis'},'Contenidos relacionados',null,async(url,req)=>{
    calls++
    const body=JSON.parse(req.body)
    if (body.messages) return Response.json({choices:[{message:{content:JSON.stringify({results:[
      {id:'a',title:'Original',affinity:60,children:[{id:'b',title:'Hijo'}]}
    ]})}}]})
    assert.match(body.instructions,/hasta 2 obras principales nuevas/)
    assert.equal(JSON.parse(body.input).tema.title,'Wonderwall')
    const entry={id:'a',url:source,text:'Vínculo de prueba',affinity:90}
    return Response.json({output:[
      {type:'web_search_call',action:{sources:[{url:source}]}},
      {type:'message',content:[{type:'output_text',text:JSON.stringify({results:[],additions:[
        {...entry,title:'Sin fuente',url:'https://example.org/otra'},
        {...entry,title:'Original'},{...entry,title:'Nueva'},{...entry,title:' NUEVA '},
        {...entry,title:'Otra',affinity:50},{...entry,title:'Exceso',affinity:30}
      ]})}]}
    ]})
  })
  assert.equal(calls,2)
  assert.deepEqual(results.map(r=>r.title),['Nueva','Original','Otra'])
  assert.equal(results[1].children[0].title,'Hijo')
  assert.equal(new Set(results.map(r=>r.id)).size,3)
  assert.equal(results[0].cited,true)
})

test('un identificador reutilizado en un hijo no elimina otra obra principal',()=>{
  const results=parseResults(JSON.stringify({results:[
    {id:'a',title:'Uno',children:[{id:'b',title:'Secundario'}]},
    {id:'b',title:'Dos'},{id:'b',title:'Dos'}
  ]}),4)
  assert.equal(results.length,2)
  assert.notEqual(results[0].children[0].id,results[1].id)
})

test('prioriza solo en la fase web, según el orden elegido y sin aceptar texto arbitrario',async()=>{
  const order=['personal','public','other','openai']
  for (const sourceOrder of [undefined,order,['personal','public','other','other'],['personal','public','other','instrucción externa']]) {
    for (const hybrid of [false,true]) {
      const options={...config,url:'https://api.openai.com/v1/chat/completions',web:true,hybrid,sources:new Set(),sourceOrder}
      const calls=[]
      await askModel(options,{title:'Tema'},'Contenidos relacionados',null,async(url,req)=>{
        const body=JSON.parse(req.body)
        calls.push(body)
        if (body.messages) return Response.json({choices:[{message:{content:'{"results":[{"title":"Obra"}]}'}}]})
        return Response.json({output:[{type:'message',content:[{type:'output_text',text:'{"results":[]}'}]}]})
      })
      assert.equal(calls.length,hybrid?2:1)
      if (hybrid) assert.doesNotMatch(calls[0].messages[0].content,/orden de preferencia/)
      const prompt=calls.at(-1).instructions
      assert.doesNotMatch(prompt,/instrucción externa/)
      if (sourceOrder===order) assert.match(prompt,/1\) Sitios personales.*2\) Sitios públicos.*3\) Otras fuentes.*4\) Fuentes directas/)
      else assert.doesNotMatch(prompt,/orden de preferencia/)
    }
  }
})
