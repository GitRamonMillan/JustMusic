import {randomBytes,webcrypto} from 'node:crypto'
import {askModel,completion,endpoint,unlock,seal,resultLimit,apiKey,providerError} from './assistant.js'

const openai = 'https://api.openai.com/v1/chat/completions'
const lifetime = 30*60*1000
const local = new Set(['127.0.0.1','::1','::ffff:127.0.0.1'])

export function assistantServer({send=fetch,extra=process.env.JUSTMUSIC_AI_ENDPOINTS || ''}={}) {
  const allowed = new Set([openai,...extra.split(',').filter(v=>v.trim()).map(endpoint)])
  const sessions = new Map()
  let keys
  function forget(token) {
    clearTimeout(sessions.get(token)?.timer)
    sessions.delete(token)
  }
  function retain(token,config) {
    forget(token)
    const timer=setTimeout(()=>forget(token),lifetime)
    timer.unref()
    sessions.set(token,{config,timer})
  }
  return async (req,res,next)=>{
    if (req.url!=='/api/assistant') return next()
    function finish(status,body) {
      if (res.destroyed) return
      res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(JSON.stringify(body))
    }
    const host=req.headers.host
    const origin=(req.socket.encrypted?'https://':'http://')+host
    if (!local.has(req.socket.remoteAddress) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
        req.headers.origin!==origin || req.method!=='POST' || req.headers['content-type']!=='application/json')
      return finish(403,{error:'Usa JustMusic desde localhost.'})
    const abort=new AbortController()
    res.on('close',()=>abort.abort())

    let usage=null,diagnostic,warning
    try {
      let size=0
      const parts=[]
      for await (const part of req) {
        size+=part.length
        if (size>65536) return finish(413,{error:'La solicitud es demasiado grande.'})
        parts.push(part)
      }
      const {action,record,wrapped,session,track,question,limit,model,web,hybrid,sourceOrder,language,debug}=JSON.parse(Buffer.concat(parts).toString())
      const combined=action==='ask' && hybrid===true && web===true
      const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(combined?150000:60000)])
      if (model!==undefined && (typeof model!=='string' || !model.trim() || model.length>256))
        return finish(400,{error:'Modelo inválido.'})
      if (action==='init') {
        // Wrap the unlock password so local HTTP diagnostics never show it alongside the ciphertext.
        keys ??= webcrypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,
          publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},false,['encrypt','decrypt'])
        return finish(200,{publicKey:await webcrypto.subtle.exportKey('jwk',(await keys).publicKey)})
      }
      if (action==='unlock') {
        let config,updated
        try {
          const password=await webcrypto.subtle.decrypt({name:'RSA-OAEP'},(await keys).privateKey,new Uint8Array(wrapped))
          const passphrase=new TextDecoder().decode(password)
          config=await unlock(record,passphrase)
          if (model && config.url===openai) {
            config.model=model
            updated=await seal(config,passphrase)
          }
        } catch {return finish(401,{error:'Contraseña incorrecta o registro dañado.'})}
        if (!allowed.has(endpoint(config.url))) return finish(403,{error:'Proveedor no habilitado en Node.js. Revisa JUSTMUSIC_AI_ENDPOINTS en el README.'})
        if (!config.key || !config.model || signal.aborted) return finish(400,{error:'Configuración incompleta.'})
        const token=randomBytes(32).toString('hex')
        retain(token,config)
        return finish(200,{session:token,url:config.url,model:config.model,updated})
      }
      if (action==='lock') {
        forget(session)
        return finish(200,{})
      }
      const config=sessions.get(session)?.config
      if (!config) return finish(401,{error:'Sesión vencida. Desbloquea la clave en Preferencias.'})
      retain(session,config)
      const report=value=>{
        if (!usage) usage=value
        else for (const key of ['input','output','total'])
          usage[key]=usage[key]==null || value[key]==null ? null : usage[key]+value[key]
      }
      if (action==='models' && config.url===openai) {
        const response=await send('https://api.openai.com/v1/models',{
          method:'GET',signal,redirect:'error',headers:{Authorization:'Bearer '+apiKey(config.key)}
        })
        if (response.status===403) return finish(502,{error:'La clave no tiene permiso para listar modelos. Prueba la conexión directamente.'})
        if (!response.ok) throw new Error(await providerError(response))
        const {data}=await response.json()
        if (!Array.isArray(data)) return finish(502,{error:'No se pudo leer el catálogo de modelos.'})
        const ids=new Set(data.map(item=>item?.id))
        const alternatives=[...ids].filter(id=>typeof id==='string' && id && id!==config.model).sort()
        return finish(200,{available:ids.has(config.model),alternatives})
      }
      if (action==='test') {
        await completion(model && config.url===openai ? {...config,model} : config,[{role:'user',content:'Responde solo OK.'}],signal,send,undefined,report)
        return finish(200,{usage})
      }
      if (action!=='ask' || !track || typeof question!=='string' || !question.trim())
        return finish(400,{error:'Consulta incompleta.'})
      const sources=web===true && config.url===openai ? new Set() : undefined
      const diagnose=debug===true ? text=>{
        diagnostic=text.replaceAll(apiKey(config.key),'[oculto]').slice(0,64000)
      } : undefined
      const results=await askModel({...config,language:language==='en'?'en':'es',limit:resultLimit(limit),web:!!sources,hybrid:combined,sourceOrder,warn:message=>{warning=message},sources,diagnose},track,question,signal,send,undefined,report)
      return finish(200,{results,usage,diagnostic,warning,sources:sources?[...sources].slice(0,30):undefined})
    } catch (error) {
      const safe=/^(Pega la clave API completa|El proveedor respondió con HTTP|Respuesta incompatible|El modelo no devolvió|No hay resultados con enlaces)/.test(error.message)
      finish(502,{usage,diagnostic,error:safe?error.message:'No se pudo completar la consulta. Revisa la conexión y el proveedor.'})
    }
  }
}
