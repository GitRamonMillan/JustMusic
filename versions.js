import {trackTitle} from './catalog.js'

export const modes={quality:'Mejor calidad estimada',priority:'Prioridad de carpetas',last:'Última versión reproducida',manual:'Elegir manualmente'}
export const origin=t=>t.path.split('/')[0]
// Display only. Keep the exact folder name in file handles, playlists and cloud keys.
export const displayPath=path=>path?.replace(/(^|\/)media\.locali?zed(?=(?: \(\d+\))?(?:\/|$))/gi,'$1Media')
export const sourceBadge=t=>displayPath(origin(t))===origin(t) ? origin(t) : ''
const normalize=s=>s?.trim().normalize().toLowerCase().replace(/\s+/g,' ') || ''

function identity(t) {
  const title=normalize(trackTitle(t))
  const artist=normalize(t.artist)
  if (!artist || artist==='artista desconocido' || !title || !(t.seconds>0)) return t.path
  // Tags may omit edition information that is present in the file name.
  const editions=normalize(t.name).match(/\b(?:live|en vivo|directo|remaster\w*|ac[uú]stic[ao]|acoustic|remix|demo|instrumental|unplugged|edit|mono|stereo|extended)\b/g)
  return JSON.stringify([artist,title,normalize(t.album),t.disc,t.number,editions])
}

export function groupVersions(groups) {
  const byIndex=new Map()
  const unique=groups.map(artist=>({...artist,albums:artist.albums.map(album=>{
    const keys=new Map()
    const tracks=[]
    for (const t of album.tracks) {
      const key=identity(t)
      const candidates=keys.get(key)||[]
      let group=candidates.find(g=>Math.abs(g.seconds-t.seconds)<=2)
      if (!group) {
        group={...t,versions:[]}
        candidates.push(group)
        keys.set(key,candidates)
        tracks.push(group)
      }
      group.versions.push(t)
      if (t.path<group.path) group.path=t.path
      byIndex.set(t.i,group)
    }
    return {...album,tracks}
  })}))
  return {groups:unique,byIndex}
}

export function selectVersion(group,mode,sources,last) {
  const priority=new Map(sources.map((s,i)=>[s.id,i]))
  const ready=new Set(sources.filter(s=>s.ready).map(s=>s.id))
  const rank=t=>priority.get(origin(t))??Infinity
  const quality=t=>{
    const lossless=t.encoding?.lossless ?? /\.(flac|wav)$/i.test(t.name)
    return lossless ? 1e9+(t.encoding?.bitsPerSample||0)*(t.encoding?.sampleRate||0)
      : t.encoding?.bitrate || (t.seconds ? t.size*8/t.seconds : 0)
  }
  return group.versions.slice().sort((a,b)=>
    Number(ready.has(origin(b)))-Number(ready.has(origin(a))) ||
    (mode==='last' && Number(b.path===last)-Number(a.path===last)) ||
    (mode==='priority' && rank(a)-rank(b)) ||
    quality(b)-quality(a) || rank(a)-rank(b))[0]
}

export async function sameBytes(a,b,signal) {
  if (a.size!==b.size) return false
  const chunk=512*1024
  for(let i=0;i<a.size;i+=chunk) {
    signal?.throwIfAborted()
    const [x,y]=await Promise.all([a,b].map(file=>file.slice(i,i+chunk).arrayBuffer()))
    const left=new Uint8Array(x),right=new Uint8Array(y)
    for(let j=0;j<left.length;j++) if(left[j]!==right[j]) return false
  }
  return true
}

export async function compareCopies(items,open,signal) {
  const checked=[]
  const result=new Map()
  for (const item of items) {
    signal.throwIfAborted()
    if (!items.some(t=>t!==item && t.size===item.size)) continue
    try {
      const file=await open(item)
      if (!file || file.size!==item.size || file.lastModified!==item.lastModified) throw Error()
      for (const prev of checked) {
        if (await sameBytes(file,prev.file,signal)) {
          result.set(item.path,prev.index)
          result.set(prev.path,prev.index)
          break
        }
      }
      if (!result.has(item.path)) checked.push({file,index:checked.length+1,path:item.path})
    } catch {
      signal.throwIfAborted()
      result.set(item.path,null)
    }
  }
  return result
}
