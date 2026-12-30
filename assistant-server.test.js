import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {EventEmitter} from 'node:events'
import {assistantServer} from './assistant-server.js'
import {seal} from './assistant.js'
import {webcrypto} from 'node:crypto'

const url='https://api.openai.com/v1/chat/completions'
const config={url,model:'gpt-5-mini',key:'only-for-testing'}
const password='test password only'
async function request(server,body,origin='http://localhost:5174') {
  const req=Readable.from([Buffer.from(JSON.stringify(body))])
  Object.assign(req,{url:'/api/assistant',method:'POST',socket:{remoteAddress:'::1'},
    headers:{host:'localhost:5174',origin,'content-type':'application/json'}})
  const res=new EventEmitter()
  res.writeHead=status=>{res.status=status}
  res.end=value=>{
    assert.ok(!value.includes(config.key))
    res.data=JSON.parse(value)
  }
  await server(req,res)
  return res
}

async function register(server,details) {
  const {data}=await request(server,{action:'init'})
  const key=await webcrypto.subtle.importKey('jwk',data.publicKey,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])
  const wrapped=await webcrypto.subtle.encrypt('RSA-OAEP',key,new TextEncoder().encode(password))
  return request(server,{action:'unlock',record:await seal(details,password),wrapped:[...new Uint8Array(wrapped)]})
}

test('sesión local, prueba sin metadatos, tokens y bloqueo',async()=>{
  const calls=[]
  const server=assistantServer({send:async(target,options)=>{
    assert.equal(target,url)
    assert.equal(options.headers.Authorization,'Bearer '+config.key)
    const body=JSON.parse(options.body)
    calls.push(body)
    return Response.json({usage:{prompt_tokens:20,completion_tokens:5,total_tokens:25},
      choices:[{message:{content:body.messages.length===1?'OK':JSON.stringify({results:[{text:'Example',url}]})}}]})
  }})
  assert.equal((await request(server,{action:'init'},'https://example.org')).status,403)
  const {data:{session}}=await register(server,config)
  assert.ok(session)
  const probe=await request(server,{action:'test',session})
  assert.deepEqual(probe.data.usage,{input:20,output:5,total:25})
  assert.deepEqual(calls[0].messages,[{role:'user',content:'Responde solo OK.'}])
  const answer=await request(server,{action:'ask',session,question:'Cine',track:{title:'Demo',path:'private.wav'},url:'https://example.org'})
  assert.equal(answer.data.results[0].text,'Example')
  assert.equal(answer.data.usage.total,25)
  assert.ok(!JSON.stringify(calls).includes('private.wav'))
  await request(server,{action:'lock',session})
  assert.equal((await request(server,{action:'test',session})).status,401)
  assert.equal(calls.length,2)
})
test('rechaza proveedores sin autorización local',async()=>{
  const server=assistantServer({extra:''})
  assert.equal((await register(server,{...config,url:'https://example.org/chat'})).status,403)
})

test('comprueba el catálogo de OpenAI y distingue el modelo de la ruta en un 404',async()=>{
  let code='model_not_found'
  const server=assistantServer({send:async(target,options)=>{
    if(options.method==='GET'){
      assert.equal(target,'https://api.openai.com/v1/models')
      assert.equal(options.body,undefined)
      assert.equal(options.headers.Authorization,'Bearer '+config.key)
      return Response.json({data:[{id:'gpt-5-nano'},{id:'otro-modelo'}]})
    }
    return Response.json({error:{code,message:code==='model_not_found'?config.key:'Invalid URL'}},{status:404})
  }})
  const {data:{session}}=await register(server,config)
  assert.deepEqual((await request(server,{action:'models',session})).data,{available:false,alternatives:['gpt-5-nano','otro-modelo']})
  assert.match((await request(server,{action:'test',session})).data.error,/Modelo inexistente/)
  code='invalid_request'
  assert.match((await request(server,{action:'test',session})).data.error,/Ruta no reconocida/)
})

test('búsqueda web opcional con fuentes, consumo y diagnóstico bajo demanda',async()=>{
  const source='https://example.org/source'
  const server=assistantServer({send:async(target,options)=>{
    const body=JSON.parse(options.body)
    if (target===url) return Response.json({choices:[{message:{content:'{"results":[]}'}}]})
    assert.equal(target,'https://api.openai.com/v1/responses')
    assert.equal(body.tools[0].type,'web_search')
    assert.equal(body.store,false)
    return Response.json({output:[
      {type:'web_search_call',action:{sources:[{url:source}]}},
      {type:'message',content:[{type:'output_text',text:JSON.stringify({results:[
        {title:'Uno',url:source},{title:'Dos',url:'https://not-a-source.example'}
      ]})}]}
    ],usage:{input_tokens:10,output_tokens:20,total_tokens:30}})
  }})
  const {data:{session}}=await register(server,config)
  const params={action:'ask',session,question:'Historia del tema',track:{title:'A'}}
  const plain=await request(server,params)
  assert.equal(plain.data.diagnostic,undefined)
  assert.equal(plain.data.results[0].fallback,true)
  const {data}=await request(server,{...params,web:true,debug:true})
  assert.equal(data.results[0].cited,true)
  assert.equal(data.results[1].search,'Google')
  assert.deepEqual(data.sources,[source])
  assert.equal(data.usage.total,30)
  assert.equal(JSON.parse(data.diagnostic).results.length,2)
})

test('híbrido conserva la nube, coteja fuentes por nodo y suma el consumo',async()=>{
  const source='https://example.org/obra'
  const video='https://youtu.be/abcdef123_-'
  let fail=false
  const server=assistantServer({send:async(target,options)=>{
    const body=JSON.parse(options.body)
    if (target===url) return Response.json({choices:[{message:{content:JSON.stringify({results:[
      {title:'Raíz',connection:'emotion',children:[{title:'Hijo',connection:'culture'}]},
      {title:'Otra',connection:'constructor',url:'https://uncited.example'}
    ]})}}],usage:{prompt_tokens:6,completion_tokens:4,total_tokens:10}})
    assert.deepEqual(JSON.parse(body.input).candidates.map(c=>c.parent),[null,0,null])
    if (fail) return new Response('',{status:403})
    return Response.json({output:[
      {type:'web_search_call',action:{sources:[{url:source},{url:video}]}},
      {type:'message',content:[{type:'output_text',text:JSON.stringify({results:[
        {index:1,url:source,connection:'inspiration',text:'Detalle'},
        {index:0,youtubeUrl:video,url:'https://uncited.example',connection:'soundtrack'},
        {index:99,url:source}
      ]})}]}
    ],usage:{input_tokens:10,output_tokens:20,total_tokens:30}})
  }})
  const {data:{session}}=await register(server,config)
  const params={action:'ask',session,question:'Contenidos relacionados',track:{title:'A'},web:true,hybrid:true}
  const {data}=await request(server,params)
  assert.deepEqual(data.usage,{input:16,output:24,total:40})
  const [root,other]=data.results
  assert.equal(root.connection,'emotion')
  assert.equal(root.youtubeUrl,'https://www.youtube.com/watch?v=abcdef123_-')
  assert.equal(root.children[0].url,source)
  assert.equal(root.children[0].connection,'inspiration')
  assert.equal(other.connection,null)
  assert.equal(other.search,'Google')
  fail=true
  const fallback=await request(server,params)
  assert.match(fallback.data.warning,/sugerencias iniciales/)
  assert.equal(fallback.data.results[0].children[0].connection,'culture')
  assert.equal(fallback.data.usage.total,10)
})
