function connect() {
  return new Promise((resolve,reject)=>{
    const request = indexedDB.open('JustMusic',2)
    request.onupgradeneeded = event=>{
      if (!event.oldVersion) return request.result.createObjectStore('library')
      const store = request.transaction.objectStore('library')
      const old = store.get('active')
      old.onsuccess = ()=>{
        if (old.result) store.put({tracks:old.result.tracks.map(metadata)},'active')
      }
    }
    request.onsuccess = ()=>resolve(request.result)
    request.onerror = ()=>reject(request.error)
  })
}

async function record(key,value,current=()=>true) {
  const db = await connect()
  try {
    if (!current()) return
    return await new Promise((resolve,reject)=>{
      const tx = db.transaction('library',value===undefined ? 'readonly' : 'readwrite')
      const store = tx.objectStore('library')
      const request = value===undefined ? store.get(key) : value===null ? store.delete(key) : store.put(value,key)
      tx.oncomplete = ()=>resolve(request.result)
      tx.onabort = ()=>reject(tx.error)
    })
  } finally {
    db.close()
  }
}

export function cloudKey(root,track,demo) {
  return JSON.stringify(['cloud-v1',demo,root+track.path,track.size])
}

export function restoreCloud(key) {
  return record(key)
}

export async function saveCloud(key,{results,sources}) {
  if (!results?.length || results[0].fallback) return
  return record(key,{results,sources})
}

export function clearCloud(key) {
  return record(key,null)
}

export async function restoreLibrary() {
  return (await record('multi-v1')) ?? record('active')
}

function metadata({title,artist,album,albumArtist,number,disc,genre,year,composers,encoding,seconds,name,path,size,lastModified}) {
  return {title,artist,album,albumArtist,number,disc,genre,year,composers,encoding,seconds,name,path,size,lastModified}
}

export async function saveLibrary(tracks,directory,current=()=>true) {
  const entries = tracks.map(metadata)
  try {
    await record('active',{tracks:entries,directory},current)
  } catch (error) {
    if (!directory) throw error
    await record('active',{tracks:entries},current)
  }
  if (current()) return restoreLibrary()
}

export const supported = name=>/\.(mp3|m4a|aac|wav|ogg|opus|flac|weba)$/i.test(name)

export async function collect(directory,list=[],prefix='') {
  for await (const handle of directory.values()) {
    const path = prefix+handle.name
    if (handle.kind==='directory') await collect(handle,list,path+'/')
    else if (supported(handle.name)) list.push({name:handle.name,path,handle})
  }
  return list
}

export async function resolveFile(directory,path) {
  const parts = path.split('/')
  const name = parts.pop()
  for (const part of parts) directory = await directory.getDirectoryHandle(part)
  const handle = await directory.getFileHandle(name)
  return handle.getFile()
}

export async function reconcile(entries,previous,getFile,parse,progress,refresh) {
  const cached = new Map(previous.map(t=>[t.path,t]))
  const tracks = []
  let added = 0, updated = 0
  for (let i=0;i<entries.length;i+=8) {
    const batch = await Promise.all(entries.slice(i,i+8).map(async entry=>{
      const old = cached.get(entry.path)
      cached.delete(entry.path)
      const file = await getFile(entry)
      const {size,lastModified} = file
      if (old && old.size===size && old.lastModified===lastModified) {
        if (refresh && old.encoding===undefined) {
          const {encoding}=await parse(entry,file)
          return {...old,encoding:encoding??null}
        }
        return old
      }
      if (old) updated++
      else added++
      const {file:source,...info} = await parse(entry,file)
      return {...info,size,lastModified}
    }))
    tracks.push(...batch)
    progress?.(tracks.length)
  }
  return {tracks,added,updated,removed:cached.size}
}

// A stable prefix keeps existing playlist and cloud keys for the first folder.
export function unpackLibrary(saved) {
  if (saved.sources) return saved
  if (saved.directory) {
    const name=saved.directory.name
    return {sources:[{id:name,name,directory:saved.directory}],
      tracks:saved.tracks.map(t=>({...t,path:name+'/'+t.path}))}
  }
  const names=new Set(saved.tracks.map(t=>t.path.split('/')[0]))
  return {sources:Array.from(names,name=>({id:name,name})),tracks:saved.tracks}
}

export async function saveSources(tracks,sources) {
  const data={tracks:tracks.map(metadata),sources:sources.map(({id,name,directory})=>directory ? {id,name,directory} : {id,name})}
  try { await record('multi-v1',data) }
  catch (error) {
    if (error.name!=='DataCloneError') throw error
    await record('multi-v1',{...data,sources:data.sources.map(({id,name})=>({id,name}))})
    return false
  }
  return true
}

export function sourceId(sources,name) {
  let id=name
  for(let i=2;sources.some(s=>s.id===id);i++) id=name+' ('+i+')'
  return id
}

export function locate(sources,path) {
  const split=path.indexOf('/')
  const source=sources.find(s=>s.id===path.slice(0,split))
  return {source,relative:path.slice(split+1)}
}

export async function scanSource(source,previous,parse,progress) {
  const {id,directory,files}=source
  const entries=directory ? await collect(directory) :
    Array.from(files,([path,file])=>({path,name:file.name})).filter(entry=>supported(entry.name))
  entries.sort((a,b)=>a.path.localeCompare(b.path,'es',{numeric:true}))
  const prefix=id+'/'
  const result=await reconcile(entries.map(e=>({...e,path:prefix+e.path})),
    previous.filter(t=>t.path.startsWith(prefix)),
    e=>directory ? e.handle.getFile() : files.get(e.path.slice(prefix.length)),
    parse,n=>progress(n,entries.length),true)
  return {...result,tracks:[...previous.filter(t=>!t.path.startsWith(prefix)),...result.tracks]}
}
