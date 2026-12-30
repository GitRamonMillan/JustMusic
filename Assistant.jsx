import {cloudKey,restoreCloud,saveCloud,clearCloud} from './library.js'
import {localAI,openSession} from './assistant-client.js'
import {Orbit} from './Orbit.jsx'
import {demoResults,prompts} from './demo.js'
import {createPortal} from 'react-dom'
import React,{useState,useEffect,useRef} from 'react'
import {Settings,Send,X,Sparkles,Eye,ArrowUp,ArrowDown} from 'lucide-react'
import {apiKey,storageKey,seal,endpoint,resultLimit,resultOptions,estimateTokens,sourceTypes,validSourceOrder} from './assistant.js'
import {trackTitle} from './catalog.js'

const priorityKey='JustMusic.sourcePriority'
function readPriority() {
  try {
    const saved=JSON.parse(localStorage.getItem(priorityKey))
    if (validSourceOrder(saved?.order)) return {enabled:saved.enabled===true,order:saved.order}
  } catch {}
  return {enabled:false,order:Object.keys(sourceTypes)}
}

function SourcePriority({value,onChange,active}) {
  const {enabled,order}=value
  function move(index,step) {
    const next=order.slice()
    next.splice(index+step,0,next.splice(index,1)[0])
    onChange({enabled,order:next})
  }
  return <div className="source-priority">
    <label className="demo-choice"><input type="checkbox" checked={enabled}
      onChange={e=>onChange({enabled:e.target.checked,order})}/>Priorizar fuentes</label>
    {!active && <small>Puedes guardar el orden ahora. Para aplicarlo, desactiva la demo, desbloquea OpenAI y elige Búsqueda web de OpenAI o Híbrido en Modo de consulta.</small>}
    {enabled && <>
      <ol>{order.map((key,i)=><li key={key}>
        <span>{i+1}. {sourceTypes[key]}</span>
        <button type="button" aria-label={'Subir '+sourceTypes[key]} disabled={!i} onClick={()=>move(i,-1)}><ArrowUp size={15}/></button>
        <button type="button" aria-label={'Bajar '+sourceTypes[key]} disabled={i===order.length-1} onClick={()=>move(i,1)}><ArrowDown size={15}/></button>
      </li>)}</ol>
      <small>El orden orienta la selección de fuentes. OpenAI no permite elegir OAI-SearchBot ni otros motores. Las fuentes directas son páginas originales de la obra o sus creadores.</small>
      <button type="button" onClick={()=>onChange({enabled,order:Object.keys(sourceTypes)})}>Restablecer orden</button>
    </>}
  </div>
}

function TokenEstimate({mode,limit,openai}) {
  const modes=openai ? [['normal','Normal'],['web','Web'],['hybrid','Híbrido']] : [['normal','Normal']]
  return <section className="token-estimate" aria-label="Consumo estimado" aria-live="polite">
    <strong>Tokens estimados por consulta</strong>
    {modes.map(([key,label])=>
      <div key={key} aria-current={mode===key}>
        <span>{label}{mode===key?' · seleccionado':''}</span>
        <span>{estimateTokens(key,limit).map(n=>n.toLocaleString('es-CL')).join(' – ')}</span>
      </div>)}
    <small>Entrada y salida para una pregunta breve y de 1 a 4 niveles por resultado.
      {openai?' Web e Híbrido suman los tokens de las búsquedas.':''} El razonamiento del modelo también puede aumentar el total.</small>
  </section>
}

function Tokens({usage}) {
  if (!usage) return null
  const {input,output,total}=usage
  const sum=total ?? (input!=null && output!=null ? input+output : null)
  return <small className="tokens">{sum==null && input==null && output==null ? 'El proveedor no informó el consumo.' :
    'Tokens · Entrada '+(input??'—')+' · Salida '+(output??'—')+' · Total '+(sum??'—')}</small>
}

function release(session) {
  if (session) localAI('lock',{session}).catch(()=>{})
}

function Preferences({config,setConfig,back}) {
  const mounted = useRef(true)
  useEffect(()=>()=>{mounted.current=false},[])
  const [record,setRecord] = useState(()=>{try{return localStorage.getItem(storageKey)}catch{return null}})
  const [choice,choose] = useState('')
  const [models,setModels] = useState(null)
  const [test,setTest] = useState(null)
  const [edit,setEdit] = useState(!record)
  const changing = !!config && !edit && !!choice && choice!==config.model
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  async function submit(e) {
    e.preventDefault()
    if (changing && !test) return
    const form = new FormData(e.currentTarget)
    const password = form.get('password')
    setBusy(true)
    setError('')
    try {
      let encrypted=record
      if (edit) {
        let url
        try {url=endpoint(form.get('url'))} catch {return setError('Usa una URL HTTPS sin credenciales ni parámetros.')}
        const next={url,model:form.get('model').trim(),key:apiKey(form.get('key'))}
        if (!next.key || !next.model) return setError('Completa el modelo y la clave.')
        if (password!==form.get('confirm')) return setError('Las contraseñas no coinciden.')
        encrypted=await seal(next,password)
      }
      const {updated,...saved}=await openSession(encrypted,password,changing?choice:undefined)
      if (!mounted.current) return release(saved.session)
      if (edit || updated) {
        if (updated) encrypted=updated
        try {localStorage.setItem(storageKey,encrypted)} catch {
          release(saved.session)
          return setError('No se pudo guardar en este navegador.')
        }
        setRecord(encrypted)
        setEdit(false)
      }
      setModels(null)
      choose('')
      setConfig(saved)
      setTest(null)
    } catch(e) {
      setError(e.status || e.constructor===Error ? e.message : 'No se pudo desbloquear. Comprueba que el servidor local esté activo.')
    } finally {setBusy(false)}
  }
  async function check(action) {
    setBusy(action)
    if (action==='models') {setModels(null);choose('')}
    setError('')
    setTest(null)
    try {
      const result=await localAI(action,{session:config.session,model:action==='test' && changing?choice:undefined},AbortSignal.timeout(60000))
      if (action==='models') setModels(result)
      else setTest(result)
    } catch(e) {
      if (e.status===401) setConfig(null)
      setError(e.status?e.message:'No se pudo contactar con el servidor local.')
    } finally {setBusy(false)}
  }
  function remove() {
    if (!confirm('¿Borrar la clave y las preferencias de este navegador?')) return
    try {
      localStorage.removeItem(storageKey)
      setConfig(null)
      setRecord(null)
      setEdit(true)
      setError('')
    } catch { setError('No se pudo borrar el registro.') }
  }
  return <form onSubmit={submit} autoComplete="off">
    <fieldset disabled={busy}>
      {edit ? <>
        <p>OpenAI está habilitado. Para otro proveedor compatible con Chat Completions, consulta el README.</p>
        <label>URL completa del proveedor<input type="url" name="url" required defaultValue={config?.url || 'https://api.openai.com/v1/chat/completions'} placeholder="https://proveedor.com/v1/chat/completions"/></label>
        <label>Modelo<input name="model" required defaultValue={config?.model || 'gpt-5-mini'}/></label>
        <label>Clave API<input type="password" autoComplete="new-password" name="key" placeholder="Clave completa sin el prefijo Bearer" required/></label>
      </> : config ? <p>{config.model} · {new URL(config.url).host}</p> : <p>Desbloquea la clave guardada para esta sesión.</p>}
      {(edit || !config) && <>
        <label>Contraseña local<input name="password" type="password" required autoComplete="new-password" minLength={12}/></label>
        {edit && <>
          <label>Repetir contraseña<input name="confirm" type="password" required autoComplete="new-password"/></label>
          <p>Usa 12 caracteres o más. La contraseña no se guarda. Si la olvidas, tendrás que registrar la clave otra vez.</p>
        </>}
        <button className="folder">{busy?'Procesando…':edit?'Guardar y desbloquear':'Desbloquear'}</button>
      </>}
      {config && !edit && <>
        {config.url==='https://api.openai.com/v1/chat/completions' && <>
          <button type="button" onClick={()=>check('models')}>{busy==='models'?'Consultando…':'Comprobar modelo'}</button>
          {models && <p role="status">{models.available
            ? 'El modelo figura en tu proyecto. Usa Probar conexión para verificar Chat Completions.'
            : 'El modelo no figura en tu proyecto. Revisa su nombre y el acceso de la clave.'}
          </p>}
          {models && <label>Modelo para probar
            <select value={choice || config.model} onChange={e=>{choose(e.target.value);setTest(null);setError('')}}>
              <option value={config.model}>{config.model} (actual)</option>
              {models.alternatives.map(id=><option key={id} value={id}>{id}</option>)}
            </select>
          </label>}
          {models && <p>El catálogo incluye modelos de imagen, audio y otros servicios. Elige uno compatible con Chat Completions.</p>}
        </>}
        <p>La prueba envía un mensaje breve sin datos de tu música. Puede tener costo.</p>
        <button type="button" onClick={()=>check('test')}>{busy==='test'?'Probando…':'Probar conexión'}</button>
        {test && <div role="status">Conexión correcta<Tokens usage={test.usage}/></div>}
        {changing && test && <>
          <label>Contraseña local para guardar el modelo<input required type="password" name="password" autoComplete="off"/></label>
          <button className="folder" type="submit">Guardar modelo</button>
        </>}
        <button className="folder" type="button" onClick={back}>{changing?'Salir sin guardar':'Listo'}</button>
        <button type="button" onClick={()=>{choose('');setEdit(true)}}>Cambiar configuración</button>
        <button type="button" onClick={()=>setConfig(null)}>Bloquear clave</button>
      </>}
      {record && <button type="button" onClick={remove}>Borrar configuración</button>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
  </form>
}

function waitForStage(signal,ms) {
  return new Promise((resolve,reject)=>{
    signal.throwIfAborted()
    const timer=setTimeout(()=>{
      signal.removeEventListener('abort',cancel)
      resolve()
    },ms)
    function cancel(){clearTimeout(timer);reject(signal.reason)}
    signal.addEventListener('abort',cancel,{once:true})
  })
}

function ResponseInfo({raw,sources}) {
  const dialog=useRef()
  if (!raw && !sources?.length) return null
  let formatted=raw
  try {formatted=JSON.stringify(JSON.parse(raw),null,2)} catch {}
  return <>
    <button className="response-info" onClick={()=>dialog.current.showModal()}>
      {raw && sources?.length?'Fuentes y JSON':raw?'Ver JSON':'Ver fuentes'}
    </button>
    <dialog ref={dialog} aria-label="Detalles de la respuesta">
      <button autoFocus onClick={()=>dialog.current.close()}>Cerrar</button>
      {sources?.length>0 && <>
        <h3>Fuentes consultadas</h3>
        <ol>{sources.map(url=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a></li>)}</ol>
      </>}
      {raw && <><h3>Respuesta del modelo</h3><pre>{formatted}</pre></>}
    </dialog>
  </>
}

function Question({cacheKey,track,config,settings,close,cloud,preferences,expired}) {
  const [text,setText] = useState('')
  const [answer,setAnswer] = useState('')
  const [info,setInfo] = useState({})
  const [usage,setUsage] = useState(null)
  const [phase,setPhase] = useState('')
  const [hidden,hide] = useState(false)
  const busy = !!phase
  const results = Array.isArray(answer) ? answer : []
  const controller = useRef()
  const [restored,setRestored] = useState(false)
  const [notice,setNotice] = useState('')
  const [loading,setLoading] = useState(!!cacheKey)
  useEffect(()=>{
    if (!cacheKey) return
    let active=true
    restoreCloud(cacheKey).then(saved=>{
      if (!active || !saved?.results?.length) return
      setAnswer(saved.results)
      setInfo({sources:saved.sources})
      setRestored(true)
    }).catch(()=>{
      if (active) setNotice('No se pudo leer la nube local.')
    }).finally(()=>{if (active) setLoading(false)})
    return ()=>{active=false; controller.current?.abort()}
  },[cacheKey])
  async function clear() {
    try {
      await clearCloud(cacheKey)
      setAnswer('')
      setInfo({})
      setUsage(null)
      setRestored(false)
      setNotice('')
    } catch {
      setNotice('No se pudo borrar la nube local. Inténtalo de nuevo.')
    }
  }
  if (!track) return <button onClick={close}>Selecciona un tema · Cerrar</button>
  const title = trackTitle(track)
  const ready = config.demo || !!config.session
  async function send(e) {
    e.preventDefault()
    if (!ready) return settings()
    if (!text.trim() || busy || loading) return
    const request = new AbortController()
    controller.current = request
    const timeout = setTimeout(()=>request.abort(),config.hybrid?155000:60000)
    setNotice('')
    setUsage(null)
    setPhase('Esperando respuesta…')
    hide(false)
    try {
      const processing = ()=>{
        setPhase('Organizando resultados…')
        return waitForStage(request.signal,config.demo ? 300 : 32)
      }
      let data
      if (config.demo) {
        await waitForStage(request.signal,900)
        await processing()
        data={results:demoResults(text.trim()).slice(0,config.limit)}
      } else {
        const {artist,album,year,genre,composers}=track
        data=await localAI('ask',{session:config.session,track:{title,artist,album,year,genre,composers},
          question:text.trim(),limit:config.limit,debug:config.debug,web:config.web,hybrid:config.hybrid,sourceOrder:config.sourceOrder},request.signal)
        await processing()
      }
      request.signal.throwIfAborted()
      setUsage(data.usage)
      if (data.results[0]?.fallback && results.length && !results[0].fallback) {
        setNotice('Sin recomendaciones nuevas. Se conserva la nube anterior.')
        return
      }
      setInfo({raw:data.diagnostic,sources:data.sources,warning:data.warning})
      setRestored(false)
      setAnswer(data.results)
      saveCloud(cacheKey,data).catch(()=>setNotice('No se pudo guardar la nube. Solo estará disponible en esta vista.'))
    } catch (error) {
      if (error.status===401) expired()
      if (!results.length) setInfo({raw:error.diagnostic})
      setUsage(error.usage)
      setNotice(request.signal.aborted?'Consulta cancelada.':error instanceof TypeError || error instanceof SyntaxError ?
        'No se pudo consultar el servicio. Revisa la conexión y el servidor local.' : error.message)
    } finally { clearTimeout(timeout); setPhase('') }
  }
  return <>
    {!busy && results.length>0 && !hidden && !preferences && cloud.current && createPortal(
      <Orbit onHide={()=>hide(true)} onClear={clear} items={results} seconds={config.seconds}/>,cloud.current)}
    {busy ? <div className="query-progress">
      <div role="status">{phase}<progress aria-label={phase}/></div>
      <button onClick={()=>controller.current.abort()}>Cancelar consulta</button>
    </div> : <>
    <div role="status">{Array.isArray(answer) ?
      <span className="sr-only">{answer.length} resultados</span> : answer}</div>
    {notice && <p className="search-notice" role="status">{notice}</p>}
    {info.warning && <p className="search-notice" role="status">{info.warning}</p>}
    {results[0]?.fallback && <p className="search-notice">Sin recomendaciones. Estos nodos abren búsquedas sobre el tema.</p>}
    <div className="response-meta">
      {restored && <small className="tokens">Nube recuperada · 0 tokens al abrir</small>}
      <Tokens usage={usage}/><ResponseInfo raw={config.debug?info.raw:null} sources={info.sources}/></div>
    <div className="suggestions">
      {prompts.map(prompt=>
        <button key={prompt} disabled={busy} onClick={()=>setText(prompt)}>{prompt}</button>)}
    </div>
    <form onSubmit={send} className="prompt">
      <button type="button" aria-label="Preferencias" title="Preferencias" onClick={settings}><Settings size={17}/></button>
      {hidden && results.length>0 && <button type="button" title="Mostrar nodos" onClick={()=>hide(false)}><Eye size={17}/></button>}
      {config.demo ? <small className="demo-badge">Demo</small> : config.web && <small className="demo-badge">{config.hybrid?'Híbrido':'Web'}</small>}
      <input aria-label="Pregunta sobre el tema" placeholder={'Pregunta sobre '+title} value={text}
        onChange={e=>setText(e.target.value)} disabled={busy}/>
        <button key="send" className="folder" aria-label={ready?'Enviar':'Configurar o desbloquear'}
          title={config.demo?'Simular respuesta local':config.session?'Enviar a '+new URL(config.url).host:'Configurar o desbloquear'} disabled={loading || (ready && !text.trim())}>
          {ready?<Send size={16}/>:'Configurar'}</button>
      <button type="button" aria-label="Ocultar consultas de IA" onClick={close}><X size={17}/></button>
    </form>
    </>}
  </>
}

export function Assistant({view,setView,track,cloud,root}) {
  const [config,setConfig] = useState(null)
  useEffect(()=>{
    if (!config) return
    const lock=()=>release(config.session)
    window.addEventListener('pagehide',lock)
    return ()=>{window.removeEventListener('pagehide',lock);lock()}
  },[config])
  const [debug,setDebug] = useState(false)
  const [mode,setMode] = useState('normal')
  const [priority,setPriority]=useState(readPriority)
  function updatePriority(value) {
    setPriority(value)
    try { localStorage.setItem(priorityKey,JSON.stringify(value)) } catch {}
  }
  const hybrid=mode==='hybrid' && config?.url==='https://api.openai.com/v1/chat/completions'
  const web=mode!=='normal' && config?.url==='https://api.openai.com/v1/chat/completions'
  const [demo,setDemo] = useState(()=>{
    try { return localStorage.getItem('JustMusic.demo')==='true' } catch { return false }
  })
  const [seconds,setSeconds] = useState(()=>{
    try {
      const saved = Number(localStorage.getItem('JustMusic.rotationSeconds'))
      if ([72,36,18].includes(saved)) return saved
    } catch {}
    return 36
  })
  const [limit,setLimit] = useState(()=>{
    try { return resultLimit(Number(localStorage.getItem('JustMusic.limit'))) } catch { return 2 }
  })
  const preferences = view==='preferences' || view==='player-settings'
  const collapsed = view==='focus'
  const close = ()=>setView(view==='player-settings'?'ask':null)
  useEffect(()=>{
    if (!view) return
    function escape(e){
      if (e.key==='Escape') setView(view==='player-settings'?'ask':null)
    }
    window.addEventListener('keydown',escape)
    return ()=>window.removeEventListener('keydown',escape)
  },[view,setView])
  if (!view) return null
  const cacheKey=track ? cloudKey(root,track,demo) : null
  return <aside className={preferences?'assistant':'composer'} aria-label="Asistente musical"
    onPointerEnter={e=>{
      if (collapsed && e.pointerType==='mouse') setView('ask')
    }}
    onPointerLeave={e=>{
      if (view==='ask' && e.pointerType==='mouse' && !e.currentTarget.querySelector('.prompt input:focus,.query-progress,dialog[open]')) setView('focus')
    }}>
    {collapsed && <button className="ask-trigger" aria-label="Mostrar consultas de IA" onClick={()=>setView('ask')}>
      <Sparkles size={16}/> Preguntar a la IA
    </button>}
    {preferences && <>
    <div className="heading">
      <h3>{preferences?'Preferencias':'Sobre este tema'}</h3>
      <button title="Volver a preguntas" onClick={()=>setView('ask')}>
        {preferences?<Sparkles size={19}/>:<Settings size={19}/>}
      </button>
      <button title="Cerrar asistente" onClick={close}><X size={19}/></button>
    </div>
    <label className="demo-choice">
      <input type="checkbox" checked={demo} onChange={e=>{
        setDemo(e.target.checked)
        try { localStorage.setItem('JustMusic.demo',String(e.target.checked)) } catch {}
      }}/>
      Modo demo local
    </label>
    <label>Velocidad de giro de la nube
      <select value={seconds} onChange={e=>{
        const value = Number(e.target.value)
        setSeconds(value)
        try { localStorage.setItem('JustMusic.rotationSeconds',String(value)) } catch {}
      }}>
        <option value="72">Lenta · 72 s por vuelta</option>
        <option value="36">Normal · 36 s por vuelta</option>
        <option value="18">Rápida · 18 s por vuelta</option>
      </select>
    </label>
    <label>Resultados por consulta
      <select value={limit} onChange={e=>{
        const n = Number(e.target.value)
        setLimit(n)
        try { localStorage.setItem('JustMusic.limit',String(n)) } catch {}
      }}>{resultOptions.map(n=><option key={n}>{n}</option>)}</select>
    </label>
    <SourcePriority value={priority} onChange={updatePriority} active={web && !demo}/>
    {demo ? <>
      <p>0 tokens · Respuestas ficticias para las cuatro sugerencias. No se envían consultas ni se usa tu clave.</p>
      <button className="folder" onClick={()=>setView(track?'ask':null)}>{track?'Probar sugerencias':'Listo'}</button>
    </> : <>
    <p>El proveedor recibe tu pregunta y los metadatos. Puede tener costo. Las imágenes se cargan desde sitios externos.</p>
    {config?.url==='https://api.openai.com/v1/chat/completions' && <>
      <label>Modo de consulta
        <select value={mode} onChange={e=>setMode(e.target.value)}>
          <option value="normal">Normal</option>
          <option value="web">Búsqueda web de OpenAI</option>
          <option value="hybrid">Híbrido</option>
        </select>
      </label>
      {hybrid && <p>Hace dos consultas. Primero propone conexiones y luego busca fuentes, imágenes y videos. Si faltan obras, intenta completar la lista.</p>}
      {web && <p>Requiere Responses y búsqueda web. Puede generar cargos adicionales y compartir términos con servicios externos.</p>}
    </>}
    <TokenEstimate mode={web?mode:'normal'} limit={limit} openai={config?.url==='https://api.openai.com/v1/chat/completions'}/>
    <label className="demo-choice"><input type="checkbox" checked={debug} onChange={e=>setDebug(e.target.checked)}/>Diagnóstico JSON</label>
    <p>Permite ver la respuesta de la próxima consulta en esta pestaña. Puede incluir información personal.</p>
    <Preferences {...{config,setConfig}} back={()=>setView(track?'ask':null)}/>
    </>}
    </>}
    <div hidden={preferences || collapsed}>
      <Question expired={()=>setConfig(null)} key={cacheKey} cacheKey={cacheKey} {...{track,cloud,preferences}} close={()=>setView('focus')} config={{...config,limit,demo,seconds,debug,web,hybrid,sourceOrder:web && priority.enabled ? priority.order : undefined}} settings={()=>setView('player-settings')}/>
    </div>
  </aside>
}
