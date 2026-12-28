const key = 'JustMusic.session'

export function readSession(tracks) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    const index = tracks.findIndex(t=>t.path===saved?.path)
    if (index>=0 && saved.size===tracks[index].size && saved.modified===tracks[index].lastModified) {
      return {index,browse:saved.browse,seconds:Number.isFinite(saved.seconds) ? Math.max(0,saved.seconds) : 0}
    }
  } catch { /* Storage may be disabled. */ }
  return {index:0,browse:null,seconds:0}
}

export function saveSession(track,browse,seconds) {
  try {
    localStorage.setItem(key,JSON.stringify({
      path:track.path,size:track.size,modified:track.lastModified,browse,seconds
    }))
  } catch { /* Keep playback available without storage. */ }
}

export const isCover = name=>/^(cover|folder|front|portada|albumart|album|carátula|caratula)\.(jpe?g|png|webp|avif)$/i.test(name)

export async function folderCover(directory,files,path) {
  const parts = path.split('/').slice(0,-1)
  const prefix = parts.length ? parts.join('/')+'/' : ''
  if (!directory) {
    for (const [key,file] of files) {
      if (key.startsWith(prefix) && isCover(key.slice(prefix.length))) return file
    }
    return
  }
  for (const part of parts) directory = await directory.getDirectoryHandle(part)
  for await (const entry of directory.values()) {
    if (entry.kind==='file' && isCover(entry.name)) return entry.getFile()
  }
}
