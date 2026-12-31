import {useLanguage} from './Language.jsx'
import React,{useEffect,useRef,useState} from 'react'
import {ImagePlus} from 'lucide-react'

export function coverURL(artist,album) {
  if (artist && album) return '/api/cover?'+new URLSearchParams({artist,album})
}

export function useImage(url,version) {
  const [image,setImage] = useState()
  useEffect(()=>{
    if (!url) return
    const controller = new AbortController()
    let src
    fetch(url,{signal:controller.signal}).then(async response=>{
      if (response.headers.get('Content-Type')!=='image/png') return
      const blob = await response.blob()
      if (controller.signal.aborted) return
      src = URL.createObjectURL(blob)
      setImage({url,src})
    }).catch(()=>{})
    return ()=>{
      controller.abort()
      if (src) URL.revokeObjectURL(src)
    }
  },[url,version])
  return image && image.url===url ? image.src : null
}

async function convert(file) {
  if (!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)) throw Error()
  const image = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(1,2048/Math.max(image.width,image.height))
  canvas.width = Math.max(1,Math.round(image.width*scale))
  canvas.height = Math.max(1,Math.round(image.height*scale))
  canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
  image.close()
  return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
}

export function AlbumImage({artist,album,url,src,onSaved}) {
  const {tr}=useLanguage()
  const picker = useRef()
  const [message,status] = useState('')
  const [busy,setBusy] = useState(false)
  async function upload(event) {
    const file = event.target.files[0]
    event.target.value=''
    if (!file) return
    setBusy(true)
    try {
      const body = await convert(file)
      if (!body) throw Error()
      const result = await fetch(url,{method:'PUT',body})
      if (result.status!==204) return status('No se pudo guardar. Comprueba el servidor local.')
      onSaved()
      status('Carátula guardada')
    } catch { status('No se pudo cargar la imagen. Prueba con un JPG o PNG.') }
    finally { setBusy(false) }
  }
  return <div className="album-edit">
    {src && <img src={src} alt={tr('Carátula personalizada')}/>}
    <div><b>{album}</b><small>{artist}</small>{message && <p role="status">{tr(message)}</p>}</div>
    <input ref={picker} hidden type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={upload}/>
    <button disabled={busy} onClick={()=>picker.current.click()}><ImagePlus size={17}/>{busy?tr('Guardando…'):src?tr('Cambiar carátula'):tr('Subir carátula')}</button>
  </div>
}
