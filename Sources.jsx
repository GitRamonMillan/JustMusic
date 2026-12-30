import React,{useState,useRef} from 'react'
import {FolderPlus,ExternalLink,X,FolderOpen,RefreshCw,Trash2} from 'lucide-react'
import {modes} from './versions.js'
import {providers,externalLink,providerSearch,readLinks} from './providers.js'

const storageKey='JustMusic.externalLinks'
export function Sources({sources,tracks,busy,choose,reconnect,remove,track,query,mode,changeMode,moveSource}) {
  const dialog=useRef()
  const [provider,setProvider]=useState(providers[0])
  const [links,setLinks]=useState(()=>{try{return readLinks(localStorage.getItem(storageKey))}catch{return []}})
  const [message,notice]=useState('')
  const [term,search]=useState('')
  function save(next) {
    try {
      localStorage.setItem(storageKey,JSON.stringify(next))
      setLinks(next)
      notice('')
      return true
    } catch { notice('No se pudieron guardar los enlaces en el navegador.') }
  }
  function submit(event) {
    event.preventDefault()
    const form=event.currentTarget
    const fields=new FormData(form)
    const name=fields.get('name').trim()
    const url=externalLink(provider,fields.get('url'))
    if (!name || !url) return notice('Usa un nombre y un enlace de música de https://'+provider.host)
    if (save([...links.filter(item=>item.url!==url),{name,url,provider:provider.id}])) form.reset()
  }
  function pick(id) {
    dialog.current.close()
    choose(id)
  }
  function refresh(source) {
    if (!source.directory && !source.files) return pick(source.id)
    dialog.current.close()
    reconnect(source)
  }
  return <>
    <button className="folder" disabled={busy} onClick={()=>{
      search(query.trim() || [track?.artist,track?.title].filter(Boolean).join(' '))
      dialog.current.showModal()
    }}><FolderPlus size={18}/>Fuentes</button>
    <dialog className="sources" ref={dialog} aria-label="Fuentes de música">
      <div className="heading"><h2>Fuentes de música</h2><button aria-label="Cerrar fuentes" onClick={()=>dialog.current.close()}><X size={19}/></button></div>
      <h3>Carpetas locales</h3>
      <label>Versión al reproducir
        <select value={mode} onChange={e=>changeMode(e.target.value)}>
          {Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      {mode==='priority' && <p>Se prefiere la primera carpeta disponible.</p>}
      {sources.map((s,i)=><div className="source-row" key={s.id}>
        <FolderOpen size={18}/><div>{s.id}<small>{tracks.filter(t=>t.path.startsWith(s.id+'/')).length} pistas · {s.ready?'Disponible':'Reconectar'}</small></div>
        {mode==='priority' && <>
          <button disabled={busy || !i} title={'Subir '+s.id} onClick={()=>moveSource(i,-1)}>↑</button>
          <button disabled={busy || i===sources.length-1} title={'Bajar '+s.id} onClick={()=>moveSource(i,1)}>↓</button>
        </>}
        <button title={'Sincronizar o reconectar '+s.id} disabled={busy} onClick={()=>refresh(s)}><RefreshCw size={16}/></button>
        <button title={'Quitar '+s.id} disabled={busy} onClick={()=>{
          if (confirm('¿Quitar '+s.id+' de la biblioteca? Tus archivos se conservarán.')) {dialog.current.close();remove(s)}
        }}><Trash2 size={16}/></button>
      </div>)}
      <button className="folder" disabled={busy} onClick={()=>pick()}><FolderPlus size={16}/>Añadir carpeta</button>
      <h3>Servicios de música</h3>
      <p>Guarda enlaces y busca música. La reproducción se abre en el servicio elegido.</p>
      <div className="source-row">{providers.map(p=><button key={p.id} aria-pressed={provider===p} onClick={()=>{setProvider(p);notice('')}}>{p.name}</button>)}</div>
      <div className="source-row">
        <input type="search" aria-label="Buscar en el servicio" placeholder="Artista o canción" value={term} onChange={e=>search(e.target.value)}/>
        <a href={providerSearch(provider,term)} target="_blank" rel="noopener noreferrer">{term.trim()?'Buscar':'Abrir'} <ExternalLink size={14}/></a>
      </div>
      <form key={provider.id} onSubmit={submit}>
        <input name="name" aria-label="Nombre del enlace" placeholder="Nombre del enlace" maxLength={100} required/>
        <input name="url" aria-label="Enlace del servicio" type="url" placeholder={'https://'+provider.host+'/…'} required/>
        <button className="folder">Guardar enlace</button>
      </form>
      {message && <p role="alert">{message}</p>}
      {links.filter(item=>item.provider===provider.id).map(item=><div className="source-row" key={item.url}>
        <a target="_blank" rel="noopener noreferrer" href={item.url}>{item.name} <ExternalLink size={14}/></a>
        <button title={'Quitar enlace '+item.name} onClick={()=>save(links.filter(l=>l!==item))}><Trash2 size={16}/></button>
      </div>)}
    </dialog>
  </>
}
