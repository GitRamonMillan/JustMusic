import {demoDetail} from './demo.js'
import {ListDialog,Playlists} from './Playlists.jsx'
import {readLists,queue} from './playlists.js'
import {Assistant} from './Assistant.jsx'
import {Plus,Settings,Sparkles,HeartHandshake,Maximize2,Minimize2} from 'lucide-react'
import {Spectrum,useSpectrum} from './Spectrum.jsx'
import {AlbumImage,coverURL,useImage} from './AlbumImage.jsx'
import {readSession,saveSession,folderCover,isCover} from './session.js'
import {catalog, trackTitle} from './catalog.js'
import {reconcile, collect, resolveFile, supported, saveLibrary, restoreLibrary} from './library.js'
import {describe, readTrack, readSource} from './metadata.js'
import React, {useMemo, useRef, useState, useEffect, useLayoutEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Disc3, Users, ChevronRight, AudioLines, FolderOpen, Search, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat1, Volume2, VolumeX, Music2, ListMusic} from 'lucide-react'
import './style.css'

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
  index,playing,browseTo,onSong,add
}) {
  const renderSong = t=><div className="song" key={t.path}><button aria-current={index===t.i}
                onClick={()=>onSong(t.i)}>
                {index===t.i && playing ? <AudioLines/> : <Music2/>}
                <span title={t.path}>{trackTitle(t)}</span>
                <small>{t.seconds ? time(t.seconds) : '—'}</small>
                {index===t.i && playing?<Pause/>:<Play/>}
              </button>
              <button title={'Añadir a lista · '+trackTitle(t)} onClick={()=>add(t.path)}><Plus/></button>
            </div>
  return wide && !searching ? <div className="columns list">
          <section>
            <h3><Users/>Artistas <small>{groups.length}</small></h3>
            <div>{groups.map(g=><button key={g.name} aria-pressed={artist===g}
              onClick={()=>browseTo({artist:g.name,album:g.albums[0].name})}>
              <span>{g.name}</span><ChevronRight/>
            </button>)}</div>
          </section>
          <section>
            <h3><Disc3/>Discos <small>{artist.albums.length}</small></h3>
            <div key={artist.name}>{artist.albums.map(a=><button key={a.name} aria-pressed={album===a}
              onClick={()=>browseTo({artist:artist.name,album:a.name})}>
              <span>{a.name}</span><ChevronRight/>
            </button>)}</div>
          </section>
          <section>
            <h3><ListMusic/>Temas <small>{album.tracks.length}</small></h3>
            <div key={artist.name+'/'+album.name}>{album.tracks.map(renderSong)}</div>
          </section>
        </div> : <div className="list">
          {!visible.length && <p>No hay coincidencias.</p>}
          {visible.map(artist=><LibraryGroup key={artist.name+':'+query} open={searching || artist.name===selectedArtist}>
            <summary onClick={()=>{if (!searching) browseTo({artist:artist.name,album:artist.albums[0].name})}}><ChevronRight/><Users/><span>{artist.name}</span>
              <small>{artist.albums.length} {artist.albums.length===1?'disco':'discos'}</small>
            </summary>
            {()=>artist.albums.map(album=><LibraryGroup key={album.name} open={searching || (artist.name===selectedArtist && album.name===selectedAlbum)}>
              <summary onClick={()=>{if (!searching) browseTo({artist:artist.name,album:album.name})}}><ChevronRight/><Disc3/><span>{album.name}</span>
                <small>{album.tracks.length} {album.tracks.length===1?'tema':'temas'}</small>
              </summary>
              {()=>album.tracks.map(renderSong)}
            </LibraryGroup>)}
          </LibraryGroup>)}
        </div>
})

function Player() {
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
  const [connected,setConnected] = useState(false)
  const [durable,setDurable] = useState(null)
  const resume = useRef(0)
  const selectedPath = useRef(null)
  const [storage, setStorage] = useState('Recuperando biblioteca…')
  const folder = useRef()
  const files = useRef(new Map())
  const selection = useRef(0)
  const [quality, setQuality] = useState('')
  const [composers,setComposers] = useState()
  const [activeFile, setActiveFile] = useState(null)
  const catalogOnly = 'Solo se guardó el catálogo. Vuelve a abrir la carpeta para reproducir los archivos.'
  async function persist() {
    try {
      if (navigator.storage?.persist) {
        setDurable(await navigator.storage.persisted() || await navigator.storage.persist())
      }
    } catch { setDurable(false) }
  }
  useEffect(()=>{
    let active = true
    async function restore() {
      try {
        const saved = await restoreLibrary()
        if (!active) return
        setStorage('')
        if (!saved) return
        setTracks(saved.tracks)
        folder.current = saved.directory
        const session = readSession(saved.tracks)
        select(session.index)
        browseTo(session.browse)
        resume.current = session.seconds
        seek(session.seconds)
        setDuration(saved.tracks[session.index]?.seconds || 0)
        selectedPath.current = saved.tracks[session.index]?.path
        persist()
        if (!saved.directory) return setStorage(catalogOnly)
        const granted = await saved.directory.queryPermission({mode:'read'})
        if (!active) return
        if (granted==='granted') await sync(saved.directory,saved.tracks)
        else setStorage('Reconecta la carpeta para escuchar música.')
      } catch {
        setStorage('No se pudo recuperar el acceso local. Puedes volver a abrir la carpeta.')
      } finally {
        if (active) setBusy(false)
      }
    }
    restore()
    return ()=>{active=false}
  },[])

  async function sync(directory,previous,localFiles=new Map(),switching=false) {
    setBusy(true)
    warn('')
    setStorage('Comprobando archivos…')
    try {
      const entries = directory ? await collect(directory) :
        Array.from(localFiles,([path,file])=>({path,name:file.name})).filter(entry=>supported(entry.name))
      if (switching && !entries.length) {
        setStorage('')
        return warn('No encontré archivos de audio compatibles en esa carpeta.')
      }
      entries.sort((a,b)=>a.path.localeCompare(b.path,'es',{numeric:true}))
      const {tracks:list,added,updated,removed} = await reconcile(entries,previous,
        entry=>directory ? entry.handle.getFile() : localFiles.get(entry.path),
        ({name,path},file)=>{
          const {title,artist,album} = describe({name,webkitRelativePath:directory ? directory.name+'/'+path : path})
          return readTrack({name,path,title,artist,album,file})
        },
        count=>setStorage('Comprobando archivos… '+count+' de '+entries.length))
      const i = switching ? -1 : list.findIndex(t=>t.path===selectedPath.current)
      const old = previous.find(t=>t.path===selectedPath.current)
      if (switching || i<0 || old?.lastModified!==list[i].lastModified || old?.size!==list[i].size) {
        resume.current = 0
        resetAudio(Math.max(i,0))
      } else select(i)
      selectedPath.current = list[Math.max(i,0)]?.path
      if (switching) { setActive(null); search(''); browseTo(null) }
      folder.current = directory
      files.current = localFiles
      setConnected(!!directory)
      setTracks(list)
      if (list.length && !loaded.current) load(list,Math.max(i,0),false)
      let message = added+updated+removed ?
        'Nuevos: '+added+' · Modificados: '+updated+' · Eliminados: '+removed : 'Biblioteca al día.'
      if (switching || added+updated+removed) {
        try {
          const saved = await saveLibrary(list,directory)
          if (!saved?.directory) message = 'Catálogo guardado. Al recargar tendrás que abrir la carpeta.'
        } catch { message = 'No se pudo guardar el catálogo en el navegador.' }
      }
      setStorage(message)
    } catch (error) {
      if (error.name==='NotAllowedError') setConnected(false)
      setStorage('No se pudo completar la sincronización. Se conservó el catálogo anterior.')
    } finally { setBusy(false) }
  }
  async function reconnect() {
    const directory = folder.current
    if (!directory) return choose()
    setBusy(true)
    try {
      if (await directory.requestPermission({mode:'read'})==='granted') {
        setConnected(true)
        return await sync(directory,tracks)
      }
      setConnected(false)
      setStorage('Acceso denegado. Permite la lectura o vuelve a abrir la carpeta.')
    } catch {
      setConnected(false)
      setStorage('Vuelve a seleccionar la carpeta para recuperar el acceso.')
    } finally { setBusy(false) }
  }
  useEffect(()=>{
    const file = activeFile
    if (!file) return
    let cancelled = false
    let url
    const path = selectedPath.current
    readSource(file).catch(()=>({quality:''})).then(async ({blob,quality,composers})=>{
      if (!cancelled) setComposers(composers)
      if (!blob && !cancelled) blob = await folderCover(folder.current,files.current,path).catch(()=>null)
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
    const directory = folder.current
    const {path} = list[i]
    selectedPath.current = path
    try {
      if (start && directory && await directory.requestPermission({mode:'read'}) !== 'granted') {
        setConnected(false)
        throw new DOMException('','NotAllowedError')
      }
      const file = directory ? await resolveFile(directory,path) : files.current.get(path)
      if (id !== selection.current) return
      if (!file) return warn(catalogOnly)
      if (directory) setConnected(true)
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
  async function choose() {
    if (!window.showDirectoryPicker) return picker.current.click()
    setBusy(true)
    try {
      const directory = await window.showDirectoryPicker({mode:'read'})
      persist()
      const same = folder.current && await directory.isSameEntry(folder.current)
      await sync(directory,same ? tracks : [],new Map(),!same)
    } catch (error) {
      if (error.name!=='AbortError') warn('No se pudo acceder a la carpeta.')
    } finally { setBusy(false) }
  }
  function open(event) {
    const localFiles = new Map()
    for (const file of event.target.files) {
      if (supported(file.name) || isCover(file.name)) localFiles.set(file.webkitRelativePath || file.name,file)
    }
    event.target.value=''
    persist()
    sync(null,folder.current ? [] : tracks,localFiles,!!folder.current || !localFiles.has(selectedPath.current))
  }
  function toggle() {
    if (!loaded.current) load(tracks,index)
    else if (audio.current.paused) play()
    else audio.current.pause()
  }
  const includesRoot = !folder.current
  const groups = useMemo(()=>catalog(tracks,'',includesRoot),[tracks,includesRoot])
  const root = folder.current ? folder.current.name+'/' : ''
  const add = React.useCallback(path=>ask({path:root+path}),[root])
  const indices = useMemo(()=>new Map(tracks.map((t,i)=>[root+t.path,i])),[tracks,root])
  const list = lists?.find(l=>l.id===selected) || lists?.[0]
  const active = lists?.find(l=>l.id===activeId)
  const playlistOrder = useMemo(()=>active ? queue(active.paths,indices) : [],[active,indices])
  const libraryOrder = useMemo(()=>groups.flatMap(g=>g.albums.flatMap(a=>a.tracks.map(t=>t.i))),[groups])
  const order = playlistOrder.length ? playlistOrder : libraryOrder
  const positionInList = order.indexOf(index)
  function next() {
    const step = random ? 1+Math.floor(Math.random()*(order.length-1)) : 1
    load(tracks,order[(positionInList+step)%order.length])
  }
  const searching = !!query.trim()
  const visible = useMemo(()=>query.trim() ? catalog(tracks,query,includesRoot) : groups,[tracks,query,groups,includesRoot])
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
      setActive(id)
      if (index!==i) load(tracks,i)
      else if (playing && active?.id!==id) return
      else toggle()
    }
  })
  const onSong = React.useCallback((i,id)=>songAction.current(i,id), [])
  return <>
    <audio ref={audio} loop={repeat} muted={muted}
      onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}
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
          title="Donar a JustMusic con PayPal" aria-label="Donar a JustMusic con PayPal en una pestaña nueva">
          <HeartHandshake size={21} aria-hidden="true"/>
        </a>
        <IconButton label="Preguntar sobre el tema" icon={Sparkles} disabled={!track} onClick={()=>setView('ask')}/>
        <IconButton label="Preferencias" icon={Settings} onClick={()=>setView('preferences')}/>
      </div>
      <button className="folder" disabled={busy} onClick={choose}><FolderOpen size={18}/>{track?'Cambiar carpeta':'Abrir carpeta'}</button>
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
        <h2 title={track?.path}>{track ? trackTitle(track) : 'Sin reproducción'}</h2>
        <p>{track?.artist || 'Elige una carpeta para comenzar'}</p>
        {track && <p className="details">{[track.album,track.year,track.genre].filter(Boolean).join(' · ')}</p>}
        {quality && <p className="details quality">Archivo original · {quality}</p>}
        <input aria-label="Posición" type="range" min="0" max={duration} disabled={!duration || !activeFile} step=".1" value={position}
          onChange={e=>{audio.current.currentTime=+e.target.value;seek(+e.target.value)}}/>
        <div className="times"><span>{time(position)}</span>{time(duration)}</div>
        <fieldset disabled={!track}>
          <IconButton label="Aleatorio" icon={Shuffle} aria-pressed={random} onClick={()=>shuffle(!random)}/>
          <IconButton label="Anterior" icon={SkipBack} onClick={()=>load(tracks,order[(Math.max(0,positionInList)+order.length-1)%order.length])}/>
          <IconButton className="play" label={playing?'Pausar':'Reproducir'} icon={playing?Pause:Play} onClick={toggle}/>
          <IconButton label="Siguiente" icon={SkipForward} onClick={next}/>
          <IconButton label="Repetir pista" icon={Repeat1} aria-pressed={repeat} onClick={()=>loop(!repeat)}/>
        </fieldset>
        <div className="volume">
          <IconButton label={muted?'Activar sonido':'Silenciar'} icon={muted || !volume?VolumeX:Volume2} onClick={()=>mute(!muted)}/>
          <input type="range" aria-label="Volumen" min="0" max="1" step=".01" value={muted?0:volume}
            onChange={e=>{adjust(+e.target.value);audio.current.volume=+e.target.value;mute(false)}}/>
          <IconButton label={focused?'Salir del modo de reproducción':'Activar modo de reproducción'}
            icon={focused?Minimize2:Maximize2} aria-pressed={focused} disabled={!track && !focused}
            onClick={()=>setView(focused?null:'focus')}/>
        </div>
      </section>
      <section className="library">
        <div className="actions views">
          <button aria-pressed={!showLists} onClick={()=>show(false)}>Biblioteca</button>
          <button aria-pressed={showLists} onClick={()=>show(true)}><ListMusic size={18}/>Mis listas</button>
          {!!playlistOrder.length && <button className="now" onClick={()=>{selectList(active.id);show(true)}}>Cola · {active.name}</button>}
        </div>
        {!showLists && <div className="toolbar"><div className="heading"><h1>Biblioteca</h1><small>{tracks.length} {tracks.length===1?'canción':'canciones'}</small></div>
        <label><Search size={19}/><input type="search" placeholder="Buscar por tema, artista o álbum" aria-label="Buscar por tema, artista o álbum" value={query} onChange={e=>search(e.target.value)} disabled={!track}/></label></div>}
        {storage && <p role="status">{storage}</p>}
        {(folder.current || track) && <div className="sync">
          <small>{durable===true ? 'Almacenamiento persistente' : 'Almacenamiento local'}</small>
          <button disabled={busy} onClick={reconnect}>{connected?'Sincronizar':'Reconectar carpeta'}</button>
        </div>}
        {!showLists && selectedURL && !searching && <AlbumImage key={selectedURL} artist={selectedArtist} album={selectedAlbum}
          url={selectedURL} src={selectedURL===currentURL ? custom : otherImage} onSaved={()=>refreshCover(v=>v+1)}/>}
        {error && <p role="alert">{error}</p>}
        {!lists && <p role="alert">No se pudieron leer las listas guardadas. Comprueba el almacenamiento del navegador.</p>}
        {showLists ? lists && <Playlists {...{lists,list,selectList,ask,indices,tracks,index,playing,active,onSong,update}}/> :
        !track ? <div className="empty">
          <div><ListMusic size={34}/></div>
          <h3>Tu biblioteca está vacía</h3>
          <p>Abre una carpeta de tu equipo para escuchar tu música aquí.</p>
          <small>El audio permanece en tu carpeta.</small>
          <button disabled={busy} onClick={choose}>Seleccionar carpeta</button>
        </div> : <LibraryList {...{wide,searching,groups,artist,album,visible,query,selectedArtist,selectedAlbum,
            index,playing,browseTo,add}} onSong={onSong}/>}
      </section>
    </main>
    <Assistant {...{view,setView,cloud,root}} track={track && composers ? {...track,composers} : track}/>
    {request && lists && <ListDialog {...{request,lists,update,selectList}} close={()=>ask(null)}/>}
  </>
}
const detail = demoDetail(new URLSearchParams(location.search).get('demo'))
createRoot(document.getElementById('root')).render(detail ?
  <article className="demo-detail">
    <img src={detail.image} alt="" width="112" height="112"/>
    <small>JustMusic · Demo local · Contenido ficticio</small>
    <h1>{detail.prompt}</h1>
    <p>{detail.text}</p>
  </article> : <Player/>)
