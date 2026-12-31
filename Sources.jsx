import {useLanguage} from './Language.jsx'
import React,{useState,useRef} from 'react'
import {FolderPlus,ExternalLink,X,FolderOpen,RefreshCw,Trash2} from 'lucide-react'
import {modes,displayPath} from './versions.js'
import {providers,externalLink,providerSearch,readLinks} from './providers.js'

const showStreaming=false
const storageKey='JustMusic.externalLinks'
export function Sources({sources,tracks,busy,choose,reconnect,remove,track,query,mode,changeMode,moveSource}) {
  const {tr}=useLanguage()
  const dialog=useRef()
  const [provider,setProvider]=useState(providers[0])
  const [links,setLinks]=useState(()=>{try{return showStreaming ? readLinks(localStorage.getItem(storageKey)) : []}catch{return []}})
  const [message,notice]=useState('')
  const [term,search]=useState('')
  function save(next) {
    try {
      localStorage.setItem(storageKey,JSON.stringify(next))
      setLinks(next)
      notice('')
      return true
    } catch { notice(tr('No se pudieron guardar los enlaces en el navegador.')) }
  }
  function submit(event) {
    event.preventDefault()
    const form=event.currentTarget
    const fields=new FormData(form)
    const name=fields.get('name').trim()
    const url=externalLink(provider,fields.get('url'))
    if (!name || !url) return notice(tr('Usa un nombre y un enlace de música de https://')+provider.host)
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
      if (showStreaming) search(query.trim() || [track?.artist,track?.title].filter(Boolean).join(' '))
      dialog.current.showModal()
    }}><FolderPlus size={18}/>{tr('Fuentes')}</button>
    <dialog className="sources" ref={dialog} aria-label={tr('Fuentes de música')}>
      <div className="heading"><h2>{tr('Fuentes de música')}</h2><button aria-label={tr('Cerrar fuentes')} onClick={()=>dialog.current.close()}><X size={19}/></button></div>
      <h3>{tr('Carpetas locales')}</h3>
      <label>{tr('Versión al reproducir')}
        <select value={mode} onChange={e=>changeMode(e.target.value)}>
          {Object.entries(modes).map(([key,label])=><option key={key} value={key}>{tr(label)}</option>)}
        </select>
      </label>
      {mode==='priority' && <p>{tr('Se prefiere la primera carpeta disponible.')}</p>}
      {sources.map((s,i)=><div className="source-row" key={s.id}>
        <FolderOpen size={18}/><div>{displayPath(s.id)}<small>{tracks.filter(t=>t.path.startsWith(s.id+'/')).length} {tr('pistas ·')} {s.ready?tr('Disponible'):tr('Reconectar')}</small></div>
        {mode==='priority' && <>
          <button disabled={busy || !i} title={tr('Subir ')+displayPath(s.id)} onClick={()=>moveSource(i,-1)}>↑</button>
          <button disabled={busy || i===sources.length-1} title={tr('Bajar ')+displayPath(s.id)} onClick={()=>moveSource(i,1)}>↓</button>
        </>}
        <button title={tr('Sincronizar o reconectar ')+displayPath(s.id)} disabled={busy} onClick={()=>refresh(s)}><RefreshCw size={16}/></button>
        <button title={tr('Quitar ')+displayPath(s.id)} disabled={busy} onClick={()=>{
          if (confirm(tr('¿Quitar ')+displayPath(s.id)+tr(' de la biblioteca? Tus archivos se conservarán.'))) {dialog.current.close();remove(s)}
        }}><Trash2 size={16}/></button>
      </div>)}
      <button className="folder" disabled={busy} onClick={()=>pick()}><FolderPlus size={16}/>{tr('Añadir carpeta')}</button>
      {showStreaming && <>
        <h3>{tr('Servicios de música')}</h3>
        <p>{tr('Guarda enlaces y busca música. La reproducción se abre en el servicio elegido.')}</p>
        <div className="source-row">{providers.map(p=><button key={p.id} aria-pressed={provider===p} onClick={()=>{setProvider(p);notice('')}}>{p.name}</button>)}</div>
        <div className="source-row">
          <input type="search" aria-label={tr('Buscar en el servicio')} placeholder={tr('Artista o canción')} value={term} onChange={e=>search(e.target.value)}/>
          <a href={providerSearch(provider,term)} target="_blank" rel="noopener noreferrer">{term.trim()?tr('Buscar'):tr('Abrir')} <ExternalLink size={14}/></a>
        </div>
        <form key={provider.id} onSubmit={submit}>
          <input name="name" aria-label={tr('Nombre del enlace')} placeholder={tr('Nombre del enlace')} maxLength={100} required/>
          <input name="url" aria-label={tr('Enlace del servicio')} type="url" placeholder={'https://'+provider.host+'/…'} required/>
          <button className="folder">{tr('Guardar enlace')}</button>
        </form>
        {message && <p role="alert">{message}</p>}
        {links.filter(item=>item.provider===provider.id).map(item=><div className="source-row" key={item.url}>
          <a target="_blank" rel="noopener noreferrer" href={item.url}>{item.name} <ExternalLink size={14}/></a>
          <button title={tr('Quitar enlace ')+item.name} onClick={()=>save(links.filter(l=>l!==item))}><Trash2 size={16}/></button>
        </div>)}
      </>}
    </dialog>
  </>
}
