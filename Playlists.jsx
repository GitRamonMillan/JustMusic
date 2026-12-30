import React,{useState,useRef,useEffect} from 'react'
import {Plus,ArrowUp,ArrowDown,X,Trash2,Pencil,Play,Pause,ListMusic,ChevronDown,Check} from 'lucide-react'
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

function PlaylistPicker({lists,list,selectList}) {
  const [open,setOpen] = useState(false)
  const root = useRef()
  const trigger = useRef()
  const options = useRef()
  useEffect(()=>{
    if (!open) return
    options.current.querySelector('[aria-current=true]')?.focus()
    function outside(e) {
      if (!root.current?.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function close() {
    setOpen(false)
    trigger.current.focus()
  }
  function navigate(e) {
    if (e.key==='Escape' && open) return close()
    if (!['ArrowDown','ArrowUp','Home','End'].includes(e.key)) return
    e.preventDefault()
    if (!open) return setOpen(true)
    const items = Array.from(options.current.children)
    const i = items.indexOf(e.target)
    const next = e.key==='Home' ? 0 : e.key==='End' ? items.length-1 :
      (i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length
    items[next].focus()
  }
  const count = l=>l.paths.length+(l.paths.length===1?' tema':' temas')
  return <div className="playlist-picker" ref={root} onKeyDown={navigate}
    onBlur={e=>{if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)}}>
    <button ref={trigger} className="picker-toggle" aria-expanded={open}
      aria-label={'Lista de reproducción · '+list.name+' · '+count(list)} onClick={()=>setOpen(!open)}>
      <ListMusic size={21}/>
      <span title={list.name}>{list.name}<small>{count(list)}</small></span>
      <ChevronDown size={18}/>
    </button>
    {open && <div className="picker-options" ref={options} role="group" aria-label="Mis listas">
      {lists.map(l=><button key={l.id} aria-current={l===list} onClick={()=>{selectList(l.id);close()}}>
        <span title={l.name}>{l.name}</span><small>{count(l)}</small>
        {l===list && <Check size={17}/>}
      </button>)}
    </div>}
  </div>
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
    <div className="actions playlist-tools">
      {list && <>
        <PlaylistPicker {...{lists,list,selectList}}/>
        <button title="Renombrar lista" onClick={()=>ask({list})}><Pencil size={17}/></button>
        <button title="Eliminar lista" onClick={()=>ask({list,remove:true})}><Trash2 size={17}/></button>
      </>}
      <button className="folder" onClick={()=>ask({})}><Plus size={17}/>Nueva lista</button>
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
            <span title={path}>{title}<small>{t ? [path.split('/')[0],t.artist,t.album].filter(Boolean).join(' · ') : 'No disponible en esta carpeta'}</small></span>
          </button>
          <button title={'Subir '+title} disabled={!n} onClick={()=>edit(path,-1)}><ArrowUp/></button>
          <button title={'Bajar '+title} disabled={n===list.paths.length-1} onClick={()=>edit(path,1)}><ArrowDown/></button>
          <button title={'Quitar '+title} onClick={()=>edit(path,'remove')}><X/></button>
        </div>
      })}
    </div>}
  </>
})
