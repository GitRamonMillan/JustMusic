const key = 'JustMusic.playlists.v1'

export function readLists() {
  const lists = JSON.parse(localStorage.getItem(key) ?? '[]')
  if (!Array.isArray(lists) || !lists.every(list=>list && typeof list.id==='string' &&
    typeof list.name==='string' && Array.isArray(list.paths) && list.paths.every(p=>typeof p==='string')))
    throw new Error('Formato inválido')
  return lists
}

export function saveLists(lists) {
  localStorage.setItem(key,JSON.stringify(lists))
}

export function rename(lists,id,input) {
  const name = input.trim().normalize()
  if (!name) throw new Error('Escribe un nombre para la lista.')
  if (lists.some(l=>l.id!==id && l.name.toLowerCase()===name.toLowerCase()))
    throw new Error('Ya existe una lista con ese nombre.')
  return lists.some(l=>l.id===id) ? lists.map(l=>l.id===id ? {...l,name} : l)
    : [...lists,{id,name,paths:[]}]
}

export function editPaths(paths,path,action) {
  const i = paths.indexOf(path)
  if (action==='add') return i<0 ? [...paths,path] : paths
  if (i<0) return paths
  if (action==='remove') return paths.filter(p=>p!==path)
  const j = i+action
  if (j<0 || j>=paths.length) return paths
  const copy = paths.slice()
  copy.splice(j,0, ...copy.splice(i,1))
  return copy
}

export function queue(paths,indices) {
  return paths.map(p=>indices.get(p)).filter(i=>i!==undefined)
}
