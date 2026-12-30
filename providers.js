// External providers only expose HTTPS links. No media or credentials pass through the app.
export const providers=[
  {id:'spotify',name:'Spotify',host:'open.spotify.com',
    search:q=>'/search/'+encodeURIComponent(q),
    resource:url=>{
      const path=url.pathname.replace(/^\/intl-[a-z-]+\//,'/')
      if (/^\/(track|album|playlist|artist|show|episode)\/[a-zA-Z0-9]+$/.test(path)) return path
    }},
  {id:'ytmusic',name:'YouTube Music',host:'music.youtube.com',
    search:q=>'/search?q='+encodeURIComponent(q),
    resource:url=>{
      const key=url.pathname==='/watch'?'v':url.pathname==='/playlist'?'list':null
      if (key && /^[a-zA-Z0-9_-]+$/.test(url.searchParams.get(key)||'')) return url.pathname+'?'+key+'='+url.searchParams.get(key)
      if (/^\/(channel|browse)\/[a-zA-Z0-9_-]+$/.test(url.pathname)) return url.pathname
    }}
]

export function externalLink(provider,value) {
  try {
    const url=new URL(value)
    if (url.protocol!=='https:' || url.host!==provider.host || url.username || url.password) return
    const path=provider.resource(url)
    if (path) return url.origin+path
  } catch {}
}

export function providerSearch(provider,query) {
  return 'https://'+provider.host+(query.trim()?provider.search(query.trim()):'/')
}

export function readLinks(raw) {
  const items=JSON.parse(raw||'[]')
  return items.filter(item=>typeof item?.name==='string' && item.url &&
    externalLink(providers.find(p=>p.id===item.provider),item.url)===item.url)
}
