import {demoText,qualityText} from './translations.js'
import {LanguageProvider,useLanguage} from './Language.jsx'
import {demoDetail} from './demo.js'
import {ListDialog,Playlists} from './Playlists.jsx'
import {readLists,queue} from './playlists.js'
import {Versions} from './Versions.jsx'
import {groupVersions,modes,displayPath,sourceBadge,selectVersion} from './versions.js'
import {Sources} from './Sources.jsx'
import {Assistant} from './Assistant.jsx'
import {Plus,Settings,Sparkles,HeartHandshake,Maximize2,Minimize2} from 'lucide-react'
import {Spectrum,useSpectrum} from './Spectrum.jsx'
import {AlbumImage,coverURL,useImage} from './AlbumImage.jsx'
import {readSession,saveSession,folderCover,isCover} from './session.js'
import {catalog, trackTitle} from './catalog.js'
import {scanSource, sourceId, locate, resolveFile, supported, saveSources, unpackLibrary, restoreLibrary} from './library.js'
import {describe, readTrack, readSource, sourceQuality} from './metadata.js'
import React, {useMemo, useRef, useState, useEffect, useLayoutEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Disc3, Users, ChevronRight, ChevronDown, AudioLines, Search, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat1, Volume2, VolumeX, Music2, ListMusic} from 'lucide-react'
import './style.css'

function displayName(name,tr) {
  return ['Sin álbum','Artista desconocido','Varios artistas'].includes(name)?tr(name):name
}
function time(seconds) {
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
function IconButton({label, icon:Icon, ...props}) {
  return <button title={label} aria-label={label} {...props}><Icon size={21}/></button>
}
function LibraryGroup({open,children}) {
  const [expanded,setExpanded] = useState(open)
  return <details open={open} onToggle={event=>setExpanded(event.currentTarget.open)}>
    {children[0]}
    {expanded && children[1]()}
  </details>
}

const LibraryList = React.memo(function LibraryList({
  wide,searching,groups,artist,album,visible,query,selectedArtist,selectedAlbum,
  index,playing,browseTo,onSong,add,inspect
}) {
  const {tr}=useLanguage()
  const renderSong = t=><div className="song" key={t.path}><button aria-current={index===t.i}
                onClick={()=>onSong(t.i)}>
                {index===t.i && playing ? <AudioLines/> : <Music2/>}
                <span title={displayPath(t.path)}>{trackTitle(t)}{sourceBadge(t) && <small className="source-tag">{sourceBadge(t)}</small>}</span>
                <small>{t.seconds ? time(t.seconds) : '—'}</small>
                {index===t.i && playing?<Pause/>:<Play/>}
              </button>
              {t.versions.length>1 && <button className="version-count" title={tr('Ver versiones de ')+trackTitle(t)} onClick={()=>inspect(t.i)}>{t.versions.length}×</button>}
              <button title={tr('Añadir a lista · ')+trackTitle(t)} onClick={()=>add(t.path)}><Plus/></button>
            </div>
  return wide && !searching ? <div className="columns list">
          <section>
            <h3><Users/>{tr('Artistas')} <small>{groups.length}</small></h3>
            <div>{groups.map(g=><button key={displayName(g.name,tr)} aria-pressed={artist===g}
              onClick={()=>browseTo({artist:g.name,album:g.albums[0].name})}>
              <span>{displayName(g.name,tr)}</span><ChevronRight/>
            </button>)}</div>
          </section>
          <section>
            <h3><Disc3/>{tr('Discos')} <small>{artist.albums.length}</small></h3>
            <div key={displayName(artist.name,tr)}>{artist.albums.map(a=><button key={displayName(a.name,tr)} aria-pressed={album===a}
              onClick={()=>browseTo({artist:artist.name,album:a.name})}>
              <span>{displayName(a.name,tr)}</span><ChevronRight/>
            </button>)}</div>
          </section>
          <section>
            <h3><ListMusic/>{tr('Temas')} <small>{album.tracks.length}</small></h3>
            <div key={artist.name+'/'+album.name}>{album.tracks.map(renderSong)}</div>
          </section>
        </div> : <div className="list">
          {!visible.length && <p>{tr('No hay coincidencias.')}</p>}
          {visible.map(artist=><LibraryGroup key={artist.name+':'+query} open={searching || artist.name===selectedArtist}>
            <summary onClick={()=>{if (!searching) browseTo({artist:artist.name,album:artist.albums[0].name})}}><ChevronRight/><Users/><span>{displayName(artist.name,tr)}</span>
              <small>{artist.albums.length} {artist.albums.length===1?tr('disco'):tr('discos')}</small>
            </summary>
            {()=>artist.albums.map(album=><LibraryGroup key={displayName(album.name,tr)} open={searching || (artist.name===selectedArtist && album.name===selectedAlbum)}>
              <summary onClick={()=>{if (!searching) browseTo({artist:artist.name,album:album.name})}}><ChevronRight/><Disc3/><span>{displayName(album.name,tr)}</span>
                <small>{album.tracks.length} {album.tracks.length===1?tr('tema'):tr('temas')}</small>
              </summary>
              {()=>album.tracks.map(renderSong)}
            </LibraryGroup>)}
          </LibraryGroup>)}
        </div>
})

function Player() {
  const {tr,language}=useLanguage()
  const picker = useRef()
  const audio = useRef()
  const spectrum = useSpectrum(audio)
  const [tracks, setTracks] = useState([])
  const [index, select] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [lists,update] = useState(()=>{try { return readLists() } catch { return null }})
  const [selected,selectList] = useState()
  const [activeId,setActive] = useState()
  const [showLists,show] = useState(false)
  const [request,ask] = useState(null)
  const [view,setView] = useState(null)
  const cloud = useRef(null)
  const focused = view==='focus' || view==='ask' || view==='player-settings'
  const panel = useRef(null)
  const previousMode = useRef(focused)
  useLayoutEffect(()=>{
    if (previousMode.current === focused) return
    previousMode.current = focused
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animation = panel.current.animate([
      {opacity:0, transform:'translateY(12px) scale(.98)'},
      {opacity:1, transform:'none'}
    ], {duration:focused ? 500 : 320, easing:'ease-out'})
    return ()=>animation.cancel()
  }, [focused])
  const [position, seek] = useState(0)
  const [duration, setDuration] = useState(0)
  const [query, search] = useState('')
  const [error, warn] = useState('')
  const [random, shuffle] = useState(false)
  const [repeat, loop] = useState(false)
  const [volume, adjust] = useState(1)
  const [muted, mute] = useState(false)
  const track = tracks[index]
  const [cover, setCover] = useState(null)
  const [busy,setBusy] = useState(true)
  const [durable,setDurable] = useState(null)
  const resume = useRef(0)
  const selectedPath = useRef(null)
  const [storage, setStorage] = useState('Recuperando biblioteca…')
  const sourcesRef=useRef([])
  const [sources,setSources]=useState([])
  const [inspected,inspect]=useState(null)
  const [mode,setMode]=useState(()=>{
    try {
      const saved=localStorage.getItem('JustMusic.versionMode')
      if (Object.hasOwn(modes,saved)) return saved
    } catch {}
    return 'quality'
  })
  const [recent,rememberVersion]=useState(()=>{
    try { return new Map(JSON.parse(localStorage.getItem('JustMusic.recentVersions'))) } catch {return new Map()}
  })
  function changeMode(value) {
    setMode(value)
    try {localStorage.setItem('JustMusic.versionMode',value)} catch {warn('No se pudo guardar la preferencia.')}
  }
  async function moveSource(index,step) {
    const next=sources.slice()
    next.splice(index+step,0,next.splice(index,1)[0])
    setBusy(true)
    publish(next,tracks)
    await store(next,tracks,'Prioridad de carpetas actualizada.')
    setBusy(false)
  }
  const pendingFolder=useRef()
  const selection = useRef(0)
  const [quality, setQuality] = useState('')
  const [composers,setComposers] = useState()
  const [activeFile, setActiveFile] = useState(null)
  const catalogOnly = 'Reconecta la carpeta en Fuentes para reproducir sus archivos.'
  async function persist() {
    try {
      if (navigator.storage?.persist) {
        setDurable(await navigator.storage.persisted() || await navigator.storage.persist())
      }
    } catch {}
  }
  function publish(next,list) {
    sourcesRef.current=next
    setSources(next)
    setTracks(list)
  }
  async function scan(source,list) {
    return scanSource(source,list,({name,path},file)=>{
      const {title,artist,album}=describe({name,webkitRelativePath:path})
      return readTrack({name,path,title,artist,album,file})
    },(n,total)=>setStorage(['{0} · {1} de {2}',displayPath(source.id),n,total]))
  }
  async function store(next,list,message) {
    try {
      if (!await saveSources(list,next)) message='Catálogo guardado. Reconecta las carpetas al volver.'
    } catch {message='No se pudo guardar el catálogo local.'}
    setStorage(message)
  }
  useEffect(()=>{
    let active=true
    async function restore() {
      try {
        const saved=await restoreLibrary()
        if (!active) return
        setStorage('')
        if (!saved) return
        const {sources:next,tracks:previous}=unpackLibrary(saved)
        let list=previous
        for (const source of next) {
          if (!active) return
          try {
            if (await source.directory?.queryPermission({mode:'read'})!=='granted') continue
            const result=await scan(source,list)
            list=result.tracks
            source.ready=true
          } catch {source.ready=false}
        }
        if (!active) return
        const session=readSession(saved.directory ? saved.tracks : previous)
        const last=previous[session.index]
        const i=list.findIndex(t=>t.path===last?.path && t.lastModified===last.lastModified && t.size===last.size)
        const index=i<0?0:i
        resume.current=i<0?0:session.seconds
        browseTo(session.browse)
        select(index)
        seek(resume.current)
        selectedPath.current=list[index]?.path
        publish(next,list)
        if (list.length && locate(next,list[index].path).source?.ready) load(list,index,false)
        persist()
        await store(next,list,next.some(s=>!s.ready)?catalogOnly:'')
      } catch {if(active) setStorage('No se pudo recuperar la biblioteca.')}
      finally {if(active) setBusy(false)}
    }
    restore()
    return ()=>{active=false}
  },[])

  async function apply(next,list,message) {
    const i=list.findIndex(t=>t.path===selectedPath.current)
    const old=tracks.find(t=>t.path===selectedPath.current)
    const index=Math.max(0,i)
    publish(next,list)
    if (i<0 || old?.lastModified!==list[i].lastModified || old?.size!==list[i].size) {
      resume.current=0
      resetAudio(index)
      selectedPath.current=list[index]?.path
      browseTo(null)
    } else select(index)
    if (list.length && !loaded.current && locate(next,list[index].path).source?.ready) load(list,index,false)
    await store(next,list,message)
  }
  async function sync(source) {
    setBusy(true)
    warn('')
    try {
      const result=await scan(source,tracks)
      const existing=sources.some(s=>s.id===source.id)
      if (!existing && !result.added) return setStorage('No encontré archivos de audio compatibles en esa carpeta.')
      const ready={...source,ready:true}
      const next=existing?sources.map(s=>s.id===source.id?ready:s):[...sources,ready]
      const {added,updated,removed}=result
      await apply(next,result.tracks,['{0} · Nuevos: {1} · Modificados: {2} · Eliminados: {3}',displayPath(source.id),added,updated,removed])
    } catch {
      setStorage(['No se pudo sincronizar {0}. Se conservó el catálogo anterior.',displayPath(source.id)])
    } finally {setBusy(false)}
  }
  async function reconnect(source) {
    setBusy(true)
    try {
      if (source.directory && await source.directory.requestPermission({mode:'read'})!=='granted')
        return setStorage(['Permite la lectura de {0} para sincronizar.',displayPath(source.id)])
      await sync(source)
    } catch {setStorage(['No se pudo reconectar {0}.',displayPath(source.id)])}
    finally {setBusy(false)}
  }
  async function remove(source) {
    setBusy(true)
    const list=tracks.filter(t=>!t.path.startsWith(source.id+'/'))
    await apply(sources.filter(s=>s.id!==source.id),list,'Carpeta retirada. Los archivos se conservan.')
    setBusy(false)
  }
  useEffect(()=>{
    const file = activeFile
    if (!file) return
    let cancelled = false
    let url
    const {source,relative}=locate(sourcesRef.current,selectedPath.current)
    readSource(file).catch(()=>({quality:''})).then(async ({blob,quality,composers})=>{
      if (!cancelled) setComposers(composers)
      if (!blob && !cancelled) blob = await folderCover(source.directory,source.files,relative).catch(()=>null)
      if (!cancelled) setQuality(quality)
      if (!cancelled && blob) {
        url = URL.createObjectURL(blob)
        setCover({file,url})
      }
    }).catch(()=>{}) // Keep the vinyl when artwork is unavailable.
    return ()=>{
      cancelled = true
      if (url) URL.revokeObjectURL(url)
      setCover(null)
    }
  },[activeFile])
  const loaded = useRef()
  useEffect(()=>()=>{if(loaded.current) URL.revokeObjectURL(loaded.current)},[])
  function play() {
    warn('')
    spectrum.start()
    audio.current.play().catch(e=>{
      if(e.name !== 'AbortError') warn('No se pudo reproducir esta pista. Prueba con otra.')
    })
  }
  function resetAudio(i) {
    ++selection.current
    const player = audio.current
    player.pause()
    player.removeAttribute('src')
    player.load()
    if (loaded.current) URL.revokeObjectURL(loaded.current)
    loaded.current = null
    setQuality('')
    setComposers(undefined)
    setActiveFile(null)
    select(i)
    seek(0)
    setDuration(0)
    warn('')
  }
  async function load(list,i,start=true) {
    if (start) browseTo(null)
    if (list[i].path!==selectedPath.current) resume.current = 0
    resetAudio(i)
    seek(resume.current)
    const id = selection.current
    const {path} = list[i]
    const {source,relative}=locate(sourcesRef.current,path)
    const directory=source?.directory
    selectedPath.current = path
    try {
      if (start && directory && await directory.requestPermission({mode:'read'}) !== 'granted') {
        throw new DOMException('','NotAllowedError')
      }
      const file = directory ? await resolveFile(directory,relative) : source?.files?.get(relative)
      if (id !== selection.current) return
      if (!file) return warn(catalogOnly)
      setActiveFile(file)
      loaded.current = URL.createObjectURL(file)
      // Feed the original file directly to the native decoder at normal speed.
      audio.current.defaultPlaybackRate = 1
      audio.current.src = loaded.current
      audio.current.playbackRate = 1
      if (start) play()
    } catch (error) {
      if (id === selection.current) warn(error.name==='NotFoundError'
        ? 'No se encontró la pista. Vuelve a abrir la carpeta para actualizar el catálogo.'
        : 'No hay acceso al archivo. Vuelve a abrir la carpeta y permite la lectura.')
    }
  }
  async function choose(id) {
    pendingFolder.current=id
    if (!window.showDirectoryPicker) return picker.current.click()
    setBusy(true)
    try {
      const directory=await window.showDirectoryPicker({mode:'read'})
      const name=directory.name
      const target=sources.find(s=>s.id===id)
      if (target && target.name!==name) return warn(['Selecciona la carpeta {0}.',displayPath(target.name)])
      for (const source of sources) {
        if (source.directory && await directory.isSameEntry(source.directory)) {
          if (target && source.id!==id) return warn('Esa carpeta ya está conectada.')
          return await sync({...source,directory})
        }
      }
      persist()
      await sync({directory,name,id:id||sourceId(sources,name)})
    } catch (error) {
      if (error.name!=='AbortError') warn('No se pudo acceder a la carpeta.')
    } finally {setBusy(false)}
  }
  function open(event) {
    const selected=Array.from(event.target.files)
    event.target.value=''
    if (!selected.length) return
    const name=selected[0].webkitRelativePath.split('/')[0]
    const id=pendingFolder.current
    if (id && sources.find(s=>s.id===id)?.name!==name) return warn('Selecciona la carpeta original para reconectar.')
    const files=new Map()
    for (const file of selected) {
      if (supported(file.name) || isCover(file.name)) files.set(file.webkitRelativePath.slice(name.length+1),file)
    }
    persist()
    sync({name,id:id||sourceId(sources,name),files})
  }
  function toggle() {
    if (!playing && !playlistOrder.length && current?.versions.length>1 &&
        (!position || (mode==='manual' && !loaded.current))) return startGroup(index)
    if (!loaded.current) load(tracks,index)
    else if (audio.current.paused) play()
    else audio.current.pause()
  }
  const {groups:allGroups,byIndex}=useMemo(()=>groupVersions(catalog(tracks,'',true)),[tracks])
  const current=byIndex.get(index)
  const inspecting=byIndex.get(inspected)
  const preferred=React.useCallback(group=>selectVersion(group,mode,sources,recent.get(group.path)),[mode,sources,recent])
  const groups=useMemo(()=>allGroups.map(g=>({...g,albums:g.albums.map(a=>({...a,tracks:a.tracks.map(group=>{
    const choice=group===current?group.versions.find(t=>t.i===index):preferred(group)
    return {...choice,versions:group.versions}
  })}))})),[allGroups,current,index,preferred])
  function started() {
    setPlaying(true)
    if (!current || current.versions.length<2 || recent.get(current.path)===track.path) return
    const next=new Map(recent)
    next.set(current.path,track.path)
    rememberVersion(next)
    try {localStorage.setItem('JustMusic.recentVersions',JSON.stringify([...next]))} catch {}
  }
  function startVersion(i) {
    inspect(null)
    setActive(null)
    if (i===index && loaded.current && !audio.current.ended) play()
    else load(tracks,i)
  }
  function startGroup(i) {
    const group=byIndex.get(i)
    if (mode==='manual' && group.versions.length>1) return inspect(i)
    startVersion(preferred(group).i)
  }
  const add = React.useCallback(path=>ask({path}),[])
  const indices = useMemo(()=>new Map(tracks.map((t,i)=>[t.path,i])),[tracks])
  const list = lists?.find(l=>l.id===selected) || lists?.[0]
  const active = lists?.find(l=>l.id===activeId)
  const playlistOrder = useMemo(()=>active ? queue(active.paths,indices) : [],[active,indices])
  const libraryOrder = useMemo(()=>groups.flatMap(g=>g.albums.flatMap(a=>a.tracks.map(t=>t.i))),[groups])
  const order = playlistOrder.length ? playlistOrder : libraryOrder
  const positionInList = order.indexOf(index)
  function next() {
    const step = random ? 1+Math.floor(Math.random()*(order.length-1)) : 1
    advance((positionInList+step)%order.length)
  }
  function advance(position) {
    if (playlistOrder.length) load(tracks,order[position])
    else startGroup(order[position])
  }
  const searching = !!query.trim()
  const visible=useMemo(()=>{
    if (!query.trim()) return groups
    const matches=new Set(catalog(tracks,query,true).flatMap(g=>g.albums.flatMap(a=>a.tracks.map(t=>byIndex.get(t.i)))))
    return groups.map(g=>({...g,albums:g.albums.map(a=>({...a,
      tracks:a.tracks.filter(t=>matches.has(byIndex.get(t.i)))
    })).filter(a=>a.tracks.length)})).filter(g=>g.albums.length)
  },[tracks,query,groups,byIndex])
  const [wide,setWide] = useState(()=>window.matchMedia('(min-width: 1200px)').matches)
  const [browse,browseTo] = useState(null)
  useEffect(()=>{
    const media = window.matchMedia('(min-width: 1200px)')
    const resize = ()=>setWide(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const currentArtist = useMemo(()=>groups.find(g=>g.albums.some(a=>a.tracks.some(t=>t.i===index))),[groups,index])
  const currentAlbum = currentArtist?.albums.find(a=>a.tracks.some(t=>t.i===index))
  const artist = groups.find(g=>g.name===browse?.artist) || currentArtist || groups[0]
  const album = artist?.albums.find(a=>a.name===browse?.album) ||
    artist?.albums.find(a=>a.tracks.some(t=>t.i===index)) || artist?.albums[0]
  useEffect(()=>{
    if (!track) return
    function remember() {
      const player = audio.current
      const seconds = player?.readyState>=1 ? player.currentTime : resume.current
      saveSession(track,browse,seconds)
    }
    remember()
    window.addEventListener('pagehide',remember)
    return ()=>window.removeEventListener('pagehide',remember)
  },[track,browse,Math.floor(position),playing])
  useEffect(()=>{
    if (!wide || searching) return
    for (const item of document.querySelectorAll('.columns [aria-pressed=true],.columns [aria-current=true]')) {
      item.scrollIntoView({block:'nearest'})
    }
  },[artist,album,index,wide,searching])
  const selectedArtist = artist?.name
  const selectedAlbum = album?.name
  const [coverVersion,refreshCover] = useState(0)
  const currentURL = coverURL(currentArtist?.name,currentAlbum?.name)
  const selectedURL = coverURL(selectedArtist,selectedAlbum)
  const custom = useImage(currentURL,coverVersion)
  const otherImage = useImage(selectedURL!==currentURL ? selectedURL : null,coverVersion)
  const playerImage = custom || (cover && cover.file===activeFile ? cover.url : null)
  // Keep the latest playback handlers without invalidating the list on timeupdate.
  const songAction = useRef(null)
  useLayoutEffect(()=>{
    songAction.current = (i,id)=>{
      if (!id && (index!==i || (!playing && (!position || mode==='manual')))) return startGroup(i)
      setActive(id)
      if (index!==i) load(tracks,i)
      else if (playing && active?.id!==id) return
      else if (id && !playing) { if (loaded.current) play(); else load(tracks,i) }
      else toggle()
    }
  })
  const onSong = React.useCallback((i,id)=>songAction.current(i,id), [])
  return <>
    <audio ref={audio} loop={repeat} muted={muted}
      onPlaying={started} onPause={()=>setPlaying(false)}
      preload="metadata"
      onLoadedMetadata={e=>{
        const player = e.currentTarget
        if (resume.current>0 && resume.current<player.duration) player.currentTime = resume.current
        resume.current = 0
        seek(player.currentTime)
      }}
      onTimeUpdate={e=>{if (e.target.readyState>=1) seek(e.target.currentTime)}}
      onDurationChange={e=>setDuration(Number.isFinite(e.target.duration)?e.target.duration:0)}
      onError={()=>warn('El navegador no puede leer esta pista. Prueba con otra.')}
      onEnded={()=>{setPlaying(false); if(random || positionInList<order.length-1) next()}}/>
    <header className={focused ? 'idle' : undefined}><strong><AudioLines/>JustMusic</strong>
      <input hidden type="file" multiple webkitdirectory="" ref={picker} onChange={open}/>
      <div className="assistant-tools">
        <a className="donate" href="https://paypal.me/ramonmillanh" target="_blank" rel="noopener noreferrer"
          title={tr('Donar a JustMusic con PayPal')} aria-label={tr('Donar a JustMusic con PayPal en una pestaña nueva')}>
          <HeartHandshake size={21} aria-hidden="true"/>
        </a>
        <IconButton label={tr('Preguntar sobre el tema')} icon={Sparkles} disabled={!track} onClick={()=>setView('ask')}/>
        <IconButton label={tr('Preferencias')} icon={Settings} onClick={()=>setView('preferences')}/>
      </div>
      <Sources {...{sources,tracks,busy,choose,reconnect,remove,track,query,mode,changeMode,moveSource}}/>
    </header>
    <main data-assist={focused} className={focused ? 'idle' : undefined}>
      <div className="backdrop" aria-hidden="true">
        {playerImage && <img src={playerImage} alt=""/>}
      </div>
      <section className="player" ref={panel}>
        <div className="cover" aria-hidden="true">
          {playerImage ? <img src={playerImage} alt="" onError={()=>setCover(null)}/> : <div className={'disc '+(playing?'spin':'')}><div className="label"/></div>}
          {playing && <Spectrum analyser={spectrum.analyser}/>}
        </div>
        <div ref={cloud} className="cloud"/>
        <h2 title={displayPath(track?.path)}>{track ? trackTitle(track) : tr('Sin reproducción')}</h2>
        <p>{displayName(track?.artist,tr) || tr('Elige una carpeta para comenzar')}</p>
        {track && <p className="details">{[track.album,track.year,track.genre].filter(Boolean).join(' · ')}</p>}
        {track && <button className="quality version-picker" aria-haspopup="dialog"
          title={tr('Elegir versión y ver ruta')} onClick={()=>inspect(index)}>
          <span>{tr('Archivo original ·')} {qualityText(quality || sourceQuality(track.encoding||{}),language) || track.name?.split('.').pop().toUpperCase() || tr('Ver ruta')}</span>
          {current.versions.length>1 && <b>{current.versions.length}×</b>}
          <ChevronDown size={16} aria-hidden="true"/>
        </button>}
        <input aria-label={tr('Posición')} type="range" min="0" max={duration} disabled={!duration || !activeFile} step=".1" value={position}
          onChange={e=>{audio.current.currentTime=+e.target.value;seek(+e.target.value)}}/>
        <div className="times"><span>{time(position)}</span>{time(duration)}</div>
        <fieldset disabled={!track}>
          <IconButton label={tr('Aleatorio')} icon={Shuffle} aria-pressed={random} onClick={()=>shuffle(!random)}/>
          <IconButton label={tr('Anterior')} icon={SkipBack} onClick={()=>advance((Math.max(0,positionInList)+order.length-1)%order.length)}/>
          <IconButton className="play" label={playing?tr('Pausar'):tr('Reproducir')} icon={playing?Pause:Play} onClick={toggle}/>
          <IconButton label={tr('Siguiente')} icon={SkipForward} onClick={next}/>
          <IconButton label={tr('Repetir pista')} icon={Repeat1} aria-pressed={repeat} onClick={()=>loop(!repeat)}/>
        </fieldset>
        <div className="volume">
          <IconButton label={muted?tr('Activar sonido'):tr('Silenciar')} icon={muted || !volume?VolumeX:Volume2} onClick={()=>mute(!muted)}/>
          <input type="range" aria-label={tr('Volumen')} min="0" max="1" step=".01" value={muted?0:volume}
            onChange={e=>{adjust(+e.target.value);audio.current.volume=+e.target.value;mute(false)}}/>
          <IconButton label={focused?tr('Salir del modo de reproducción'):tr('Activar modo de reproducción')}
            icon={focused?Minimize2:Maximize2} aria-pressed={focused} disabled={!track && !focused}
            onClick={()=>setView(focused?null:'focus')}/>
        </div>
      </section>
      <section className="library">
        <div className="actions views">
          <button aria-pressed={!showLists} onClick={()=>show(false)}>{tr('Biblioteca')}</button>
          <button aria-pressed={showLists} onClick={()=>show(true)}><ListMusic size={18}/>{tr('Mis listas')}</button>
          {!!playlistOrder.length && <button className="now" onClick={()=>{selectList(active.id);show(true)}}>{tr('Cola ·')} {active.name}</button>}
        </div>
        {!showLists && <div className="toolbar"><div className="heading"><h1>{tr('Biblioteca')}</h1><small>{libraryOrder.length} {libraryOrder.length===1?tr('canción'):tr('canciones')}{tracks.length>libraryOrder.length && ' · '+tracks.length+tr(' archivos')}</small></div>
        <label><Search size={19}/><input type="search" placeholder={tr('Buscar por tema, artista o álbum')} aria-label={tr('Buscar por tema, artista o álbum')} value={query} onChange={e=>search(e.target.value)} disabled={!track}/></label></div>}
        {storage && <p role="status">{tr(storage)}</p>}
        {sources.length>0 && <div className="sync">
          <small>{durable===true ? tr('Almacenamiento persistente') : tr('Almacenamiento local')}</small>
          <small>{sources.length} {sources.length===1?tr('carpeta'):tr('carpetas')}</small>
        </div>}
        {!showLists && selectedURL && !searching && <AlbumImage key={selectedURL} artist={selectedArtist} album={selectedAlbum}
          url={selectedURL} src={selectedURL===currentURL ? custom : otherImage} onSaved={()=>refreshCover(v=>v+1)}/>}
        {error && <p role="alert">{tr(error)}</p>}
        {!lists && <p role="alert">{tr('No se pudieron leer las listas guardadas. Comprueba el almacenamiento del navegador.')}</p>}
        {showLists ? lists && <Playlists {...{lists,list,selectList,ask,indices,tracks,index,playing,active,onSong,update}}/> :
        !track ? <div className="empty">
          <div><ListMusic size={34}/></div>
          <h3>{tr('Tu biblioteca está vacía')}</h3>
          <p>{tr('Abre una carpeta de tu equipo para escuchar tu música aquí.')}</p>
          <small>{tr('El audio permanece en tu carpeta.')}</small>
          <button disabled={busy} onClick={()=>choose()}>{tr('Abrir carpeta')}</button>
        </div> : <LibraryList {...{wide,searching,groups,artist,album,visible,query,selectedArtist,selectedAlbum,
            index,playing,browseTo,add,inspect}} onSong={onSong}/>}
      </section>
    </main>
    {inspecting && <Versions group={inspecting} sources={sources} selected={index} preferred={mode==='manual'?null:preferred(inspecting).i}
      close={()=>inspect(null)} play={startVersion} add={add}/>}
    <Assistant root="" {...{view,setView,cloud}} track={track && composers ? {...track,composers} : track}/>
    {request && lists && <ListDialog {...{request,lists,update,selectList}} close={()=>ask(null)}/>}
  </>
}
const detail = demoDetail(new URLSearchParams(location.search).get('demo'))
function DemoPage() {
  const {tr}=useLanguage()
  return (
  <article className="demo-detail">
    <img src={detail.image} alt="" width="112" height="112"/>
    <small>{tr('JustMusic · Demo local · Contenido ficticio')}</small>
    <h1>{tr(detail.prompt)}</h1>
    <p>{demoText(detail.text,tr)}</p>
  </article>)
}
createRoot(document.getElementById('root')).render(
  <LanguageProvider>{detail ? <DemoPage/> : <Player/>}</LanguageProvider>
)
