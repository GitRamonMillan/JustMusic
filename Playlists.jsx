import React,{useState,useRef,useEffect} from 'react'
import {Plus,ArrowUp,ArrowDown,X,Trash2,Pencil,Play,Pause,ListMusic} from 'lucide-react'
import {trackTitle} from './catalog.js'
import {rename,editPaths,saveLists} from './playlists.js'

export function ListDialog({request,close,lists,update,selectList}) {
  const dialog = useRef()
  const [error,setError] = useState('')
  const {list,path,remove} = request
  useEffect(()=>{dialog.current.showModal()},[])
  function submit(event,id) {
    event.preventDefault()
    try {
      let next = lists
      if (remove) next = lists.filter(l=>l!==list)
      else {
        if (!id) {
          id = list?.id || crypto.randomUUID()
          next = rename(lists,id,event.currentTarget.elements.title.value)
        }
        if (path) next = next.map(l=>l.id===id ? {...l,paths:editPaths(l.paths,path,'add')} : l)
      }
      saveLists(next)
      update(next)
      selectList(id)
      close()
    } catch (e) {
      setError(e instanceof DOMException ? 'No se pudo guardar en este navegador.' : e.message)
    }
  }
  return <dialog ref={dialog} aria-labelledby="dialogTitle" onCancel={close}>
    <h3 id="dialogTitle">{remove?'Eliminar lista':list?'Renombrar lista':path?'Añadir a una lista':'Nueva lista'}</h3>
    {path && <p>{path.split('/').pop()}</p>}
    {path && <div className="choices">{lists.map(l=>{
      const added = l.paths.includes(path)
      return <button key={l.id} disabled={added} onClick={e=>submit(e,l.id)}>
        <ListMusic size={18}/>{l.name}{added && ' · Añadida'}
      </button>
    })}</div>}
    <form onSubmit={e=>submit(e)}>
      {remove ? <p>¿Eliminar «{list.name}»? Los archivos de música se conservarán.</p> :
        <input autoFocus required name="title" maxLength={80} aria-label="Nombre de la lista"
          defaultValue={list?.name} placeholder="Nombre de la nueva lista"/>}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button type="button" onClick={close}>Cancelar</button>
        <button className="folder">{remove?'Eliminar':list?'Guardar':path?'Crear y añadir':'Crear'}</button>
      </div>
    </form>
  </dialog>
}

export const Playlists = React.memo(function Playlists({lists,list,selectList,ask,indices,tracks,index,playing,active,onSong,update}) {
  const [error,setError] = useState('')
  function edit(path,action) {
    const next = lists.map(l=>l===list ? {...l,paths:editPaths(l.paths,path,action)} : l)
    try {
      saveLists(next)
      update(next)
      setError('')
    } catch { setError('No se pudo guardar el cambio en este navegador.') }
  }
  return <>
    <div className="actions">
      {list && <>
        <select aria-label="Lista de reproducción" value={list.id} onChange={e=>selectList(e.target.value)}>
          {lists.map(l=><option key={l.id} value={l.id}>{l.name} ({l.paths.length})</option>)}
        </select>
        <button title="Renombrar lista" onClick={()=>ask({list})}><Pencil size={17}/></button>
        <button title="Eliminar lista" onClick={()=>ask({list,remove:true})}><Trash2 size={17}/></button>
      </>}
      <button onClick={()=>ask({})}><Plus size={17}/>Nueva lista</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!list?.paths.length ? <div className="empty">
      <div><ListMusic size={32}/></div>
      <h3>{list?'Lista vacía':'Crea tu primera lista'}</h3>
      <p>Usa el botón + junto a cada tema de la biblioteca.</p>
    </div> : <div className="list" key={list.id}>
      {list.paths.map((path,n)=>{
        const i = indices.get(path)
        const t = tracks[i]
        const current = active===list && index===i
        const title = t ? trackTitle(t) : path
        return <div className="song" key={path}>
          <button disabled={!t} aria-current={current} onClick={()=>onSong(i,list.id)}>
            {current && playing?<Pause/>:<Play/>}
            <span title={path}>{title}<small>{t ? [t.artist,t.album].filter(Boolean).join(' · ') : 'No disponible en esta carpeta'}</small></span>
          </button>
          <button title={'Subir '+title} disabled={!n} onClick={()=>edit(path,-1)}><ArrowUp/></button>
          <button title={'Bajar '+title} disabled={n===list.paths.length-1} onClick={()=>edit(path,1)}><ArrowDown/></button>
          <button title={'Quitar '+title} onClick={()=>edit(path,'remove')}><X/></button>
        </div>
      })}
    </div>}
  </>
})
