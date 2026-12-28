const compare = new Intl.Collator('es',{numeric:true,sensitivity:'accent'}).compare
const key = text=>text.trim().normalize().toLowerCase()

export function filename(t) {
  return t.name || t.path?.split('/').pop() || t.title
}

export function trackTitle(track) {
  const raw = track.title?.trim() || filename(track)?.trim() || 'Sin título'
  const title = raw.replace(/\.(mp3|m4a|aac|wav|ogg|opus|flac|weba)$/i, '').trim()
  // A leading number can also belong to the title, as in "7 Years".
  const prefix = /^(\d{1,3})(?:\s*[-–—_.)]+\s*|\s+)/.exec(title)
  if (!prefix) return title
  const numbered = /^0|[-–—_.)]/.test(prefix[0]) || Number(prefix[1]) === track.number
  return numbered ? title.slice(prefix[0].length).trim() || title : title
}

function location(t,includesRoot) {
  const folders = (t.path || '').split('/').slice(includesRoot ? 1 : 0,-1)
  const disc = folders.at(-1)?.match(/^(?:cd|disc|disco|disk)[ ._-]*(\d+)$/i)
  if (disc && folders.length>1) folders.pop()
  return {folders,disc:disc ? Number(disc[1]) : t.disc}
}

export function catalog(tracks,query='',includesRoot=false) {
  const locations = tracks.map(t=>location(t,includesRoot))
  // A single subfolder may be an album inside a selected artist directory.
  const albumFolders = new Map()
  tracks.forEach((t,i)=>{
    const {folders} = locations[i]
    if (folders.length!==1) return
    const folder = folders[0]
    const artist = t.albumArtist || t.artist
    if (!artist || key(artist)===key(folder)) return
    if (t.album && key(t.album)!==key(folder)) return
    const previous = albumFolders.get(folder)
    const priority = t.albumArtist ? 2 : t.album ? 1 : 0
    if (!previous || priority>previous.priority) {
      albumFolders.set(folder,{artist,priority})
    } else if (priority===previous.priority && key(previous.artist)!==key(artist)) {
      previous.artist = 'Varios artistas'
    }
  })
  const artists = new Map()
  const term = key(query)
  tracks.forEach((t,i)=>{
    const {folders,disc} = locations[i]
    const parent = folders.at(-1)
    const owner = folders.length===1 && albumFolders.get(parent)
    const artist = folders.at(-2) || owner?.artist || parent ||
      t.albumArtist || t.artist || 'Artista desconocido'
    const album = folders.length>=2 || owner ? parent : t.album || 'Sin álbum'
    if (term && !key([artist,album,t.albumArtist,t.album,t.artist,t.title,t.genre,t.year,filename(t)].join(' ')).includes(term)) return
    const id = key(artist)
    if (!artists.has(id)) artists.set(id,{name:artist,albums:new Map()})
    const albums = artists.get(id).albums
    if (!albums.has(key(album))) albums.set(key(album),{name:album,tracks:[]})
    albums.get(key(album)).tracks.push({...t,disc,i})
  })
  const byName = (a,b)=>compare(a.name,b.name)
  const groups = Array.from(artists.values()).sort(byName)
  for (const artist of groups) {
    artist.albums = Array.from(artist.albums.values()).sort(byName)
    for (const album of artist.albums) {
      album.tracks.sort((a,b)=>(a.disc || 1)-(b.disc || 1) ||
        (a.number || Infinity)-(b.number || Infinity) || compare(filename(a),filename(b)))
    }
  }
  return groups
}
