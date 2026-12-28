import {createHash,randomUUID} from 'node:crypto'
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

function segment(name) {
  const value = name.trim().normalize().toLowerCase()
  const slug = value.replace(/[^\p{L}\p{N}-]+/gu,'_').slice(0,48)
  return slug+'-'+createHash('sha256').update(value).digest('hex').slice(0,16)
}

export function covers(root) {
  return async (req,res,next)=>{
    if (!req.url.startsWith('/api/cover?')) return next()
    const finish = (code,data)=>{res.statusCode=code;res.end(data)}
    const host = req.headers.host
    if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host)) return finish(403)
    const params = new URL(req.url,'http://localhost').searchParams
    const artist = params.get('artist')
    const album = params.get('album')
    if (!artist?.trim() || !album?.trim()) return finish(400)
    const dir = join(root,segment(artist))
    const file = join(dir,segment(album)+'.png')
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    try {
      if (req.method==='GET') {
        const data = await readFile(file)
        res.setHeader('Content-Type','image/png')
        return finish(200,data)
      }
      if (req.method!=='PUT') return finish(405)
      if (req.headers.origin!=='http://'+host && req.headers.origin!=='https://'+host) return finish(403)
      if (req.headers['content-type']!=='image/png') return finish(415)
      const chunks = []
      let size = 0
      for await (const part of req) {
        size += part.length
        if (size>20*1024*1024) return finish(413)
        chunks.push(part)
      }
      const data = Buffer.concat(chunks)
      if (data.length<33 || data.subarray(0,16).toString('hex')!=='89504e470d0a1a0a0000000d49484452') return finish(415)
      await mkdir(dir,{recursive:true})
      const temp = join(dir,randomUUID()+'.tmp')
      await writeFile(temp,data,{flag:'wx'})
      await rename(temp,file)
      finish(204)
    } catch (error) {
      finish(error.code==='ENOENT' && req.method==='GET' ? 204 : 500)
    }
  }
}
