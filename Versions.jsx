import {qualityText} from './translations.js'
import {useLanguage} from './Language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {X,Play,Plus,Check} from 'lucide-react'
import {compareCopies,displayPath,origin} from './versions.js'
import {locate,resolveFile} from './library.js'
import {trackTitle} from './catalog.js'
import {sourceQuality} from './metadata.js'

export function Versions({group,sources,selected,preferred,close,play,add}) {
  const {tr,language}=useLanguage()
  const dialog=useRef()
  const [copies,setCopies]=useState()
  useEffect(()=>{
    if (!dialog.current.open) dialog.current.showModal()
    const controller=new AbortController()
    compareCopies(group.versions,item=>{
      const {source,relative}=locate(sources,item.path)
      return source.directory?resolveFile(source.directory,relative):source.files?.get(relative)
    },controller.signal).then(setCopies).catch(()=>{})
    return ()=>controller.abort()
  },[group,sources])
  return <dialog className="versions" ref={dialog} onCancel={close} aria-label={tr('Versiones y ubicación')}>
    <div className="heading"><h2>{trackTitle(group)}</h2><button onClick={close} aria-label={tr('Cerrar versiones')}><X size={18}/></button></div>
    <p>{group.artist} · {group.versions.length===1?tr('Ubicación'):group.versions.length+tr(' versiones')}</p>
    {group.versions.map(t=>{
      const copy=copies?.get(t.path)
      const ready=sources.find(s=>s.id===origin(t))?.ready
      return <div className="version-row" key={t.path}>
        <div>
          <b>{displayPath(origin(t))}</b>
          {selected===t.i && <small><Check size={12}/> {tr('Seleccionada')}</small>}
          {preferred===t.i && <small>{tr('Preferida')}</small>}
          <p>{displayPath(t.path)}</p>
          <p>{qualityText(sourceQuality(t.encoding||{}),language) || t.name.split('.').pop().toUpperCase()} · {(t.size/1048576).toFixed(1)} MB</p>
          {!ready && <small>{tr('Reconectar en Fuentes')}</small>}
          {group.versions.length>1 && <small>{!copies?tr('Comparando…'):copy===null?tr('Sin verificar'):copy?tr('Copia exacta · ')+copy:tr('Archivo distinto')}</small>}
        </div>
        <button title={tr('Reproducir ')+displayPath(t.path)} onClick={()=>play(t.i)}><Play size={18}/></button>
        <button title={tr('Añadir a lista · ')+displayPath(t.path)} onClick={()=>{close();add(t.path)}}><Plus size={18}/></button>
      </div>
    })}
  </dialog>
}
