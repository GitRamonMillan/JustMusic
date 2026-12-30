import {parseBlob} from 'music-metadata'

export function describe(file) {
  const parts = file.name.replace(/\.[^.]+$/, '').split(' - ')
  const path = file.webkitRelativePath?.split('/') || []
  const album = path.length >= 4 ? path.at(-2) : undefined
  if (parts.length > 1 && /^\d+$/.test(parts[0])) parts.shift()
  const artist = parts.length > 1 ? parts.shift() : path.at(album ? -3 : -2)
  return {file, album, title:parts.join(' - '), artist:artist || 'Artista desconocido'}
}

export async function readTrack(track) {
  try {
    const {common, format} = await parseBlob(track.file, {skipCovers:true})
    return {
      ...track,
      title:common.title?.trim() || track.title,
      artist:common.artist?.trim() || common.albumartist?.trim() || track.artist,
      album:common.album?.trim() || track.album,
      albumArtist:common.albumartist?.trim(),
      number:common.track?.no,
      disc:common.disk?.no,
      genre:common.genre?.join(', '),
      year:common.year,
      composers:common.composers,
      encoding:audioInfo(format),
      seconds:Number.isFinite(format.duration) ? format.duration : null
    }
  } catch {
    return track
  }
}

export function audioInfo({codec,container,lossless,bitsPerSample,sampleRate,bitrate}) {
  return {codec,container,lossless,bitsPerSample,sampleRate,bitrate}
}

export function sourceQuality(format) {
  const {codec,container,lossless,bitsPerSample,sampleRate,bitrate} = format
  return [
    codec || container,
    lossless === true && 'Sin pérdida',
    lossless !== false && bitsPerSample > 0 && bitsPerSample+' bits',
    sampleRate > 0 && (sampleRate/1000).toLocaleString('es-CL')+' kHz',
    Number.isFinite(bitrate) && bitrate > 0 && Math.round(bitrate/1000)+' kbps'
  ].filter(Boolean).join(' · ')
}

export async function readSource(file) {
  const {common,format} = await parseBlob(file)
  const picture = common.picture?.find(p=>p.type==='Cover (front)') || common.picture?.[0]
  const blob = picture && new Blob([picture.data], {type:picture.format})
  return {blob,quality:sourceQuality(format),composers:common.composers}
}
