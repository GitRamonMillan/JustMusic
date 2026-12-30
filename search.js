export function category(type='') {
  const name=String(type).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  if (/pelicula|cine|film|movie|serie|tv/.test(name)) return 'film'
  if (/libro|book|novela|literatura/.test(name)) return 'book'
  if (/cancion|musica|song|album|disco|artista|banda/.test(name)) return 'music'
  if (/podcast/.test(name)) return 'podcast'
  return 'other'
}

export function searchLink(type,query) {
  const providers={
    film:['IMDb','https://www.imdb.com/find/?q='],
    book:['Google Books','https://books.google.com/books?q='],
    music:['MusicBrainz','https://musicbrainz.org/search?type=recording&query='],
    podcast:['Apple Podcasts','https://podcasts.apple.com/us/search?term='],
    other:['Google','https://www.google.com/search?q=']
  }
  const [search,base]=providers[category(type)]
  return {search,url:base+encodeURIComponent(query)}
}

export function suggestions(track,question,limit) {
  const topic=[track.title,track.artist].filter(Boolean).join(' · ')
  const types=question==='Contenidos relacionados' ? ['Película','Serie','Libro','Canción'] :
    question==='Historia del tema' ? ['Historia'] : [question==='Canciones similares'?'Canción':question]
  return types.slice(0,limit).map((type,i)=>{
    const query=category(type)==='other' ? topic+' '+question : topic
    const dest=searchLink(type,query)
    return {...dest,id:'search-'+i,type,title:'Buscar en '+dest.search,text:topic,
      affinity:null,related:[],children:[],fallback:true}
  })
}
