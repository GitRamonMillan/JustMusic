import {demoText} from './translations.js'
import {useLanguage} from './Language.jsx'
import {connections} from './assistant.js'
import {Clapperboard,Lightbulb,Guitar,Tags,Heart,Globe,History,AudioLines,Link2,Search} from 'lucide-react'
import {category} from './search.js'
import React,{useRef,useState,useLayoutEffect,useMemo} from 'react'
import {Film,BookOpen,Music2,Podcast,Compass,RotateCcw,RotateCw,Network,ArrowLeft,Pause,Play,EyeOff,Trash2,Shuffle} from 'lucide-react'
import {turn,constellation,project,layer,ease} from './space.js'

const connectionIcons={soundtrack:Clapperboard,inspiration:Lightbulb,influence:Guitar,theme:Tags,
  emotion:Heart,culture:Globe,history:History,sound:AudioLines}

function Card({item,level,expand}) {
  const {tr}=useLanguage()
  const [broken,fail] = useState(false)
  const Connection=item.fallback?Search:connectionIcons[item.connection] || Link2
  const connection=item.fallback?tr('Búsqueda'):tr(connections[item.connection]) || tr('Conexión sin clasificar')
  const kind=category(item.type)
  const Icon={film:Film,book:BookOpen,music:Music2,podcast:Podcast,other:Compass}[kind]
  const destination=item.search?tr('Buscar en ')+item.search:item.cited?tr('Fuente · ')+new URL(item.url).host:new URL(item.url,location.href).host
  const affinity = item.affinity==null ? '' : item.affinity+tr('% de afinidad estimada con el tema · ')
  const parent = item.parentAffinity==null ? '' : item.parentAffinity+tr('% con el nodo anterior · ')
  const text=item.url.startsWith('?demo=') ? demoText(item.text,tr) : item.text==='Ver más información'?tr(item.text):item.text
  const type=tr(item.type)
  const divider = item.title ? -1 : text.lastIndexOf(' · ')
  const label = item.fallback?tr('Buscar en ')+item.search:item.title || (divider>0 ? text.slice(0,divider) : type || tr('Resultado'))
  const description = divider>0 ? text.slice(divider+3) : text
  return <>
    <a className="result-node" href={item.url} target="_blank" rel="noopener noreferrer" draggable={false}
      title={connection+' · '+affinity+parent+label+' · '+description+' · '+destination+tr(' (nueva pestaña)')}>
      {item.image && !broken ? <img alt="" draggable={false} src={item.image} referrerPolicy="no-referrer" onError={()=>fail(true)}/> : <Icon className={'art-'+kind} aria-hidden="true"/>}
      <span className="node-copy">
        <span className="sr-only">{connection} · </span>
        <b>{level?tr('Nivel ')+level+' · ':''}{item.search?tr('Buscar · ')+item.search:item.cited?tr('Fuente · ')+type:label===type?'':type}</b>
        <span className="node-title">{label}</span>
        <span className="node-description">{description}</span>
      </span>
    </a>
    <span className="connection-kind" title={connection} aria-hidden="true">
      <Connection/><span>{connection}</span>
    </span>
    {item.youtubeUrl && <a className="node-video" href={item.youtubeUrl} target="_blank" rel="noopener noreferrer"
      draggable={false} aria-label={tr('Ver video de ')+label+tr(' en YouTube en otra pestaña')} title={tr('Ver ')+label+tr(' en YouTube')}>
      <Play fill="currentColor" aria-hidden="true"/><span>YouTube</span>
    </a>}
    {item.affinity!=null && <small className="score" title={affinity.slice(0,-3)}>{item.affinity}%</small>}
    {expand && <button title={tr('Explorar conexiones de ')+text} onClick={expand}><Network size={15}/></button>}
  </>
}

export function Orbit({items,seconds=36,onHide,onClear}) {
  const {tr}=useLanguage()
  const [branch,explore] = useState(null)
  const [auto,setAuto] = useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [compact,setCompact] = useState(()=>innerWidth<960)
  const points = useMemo(()=>constellation(items,branch,compact),[items,branch,compact])
  const stage = useRef()
  const drag = useRef(null)
  const suppress = useRef(false)
  const motion = useRef({vx:0,vy:0,auto})
  const root = items.find(item=>item.id===branch)


  useLayoutEffect(()=>{
    const state = motion.current
    state.auto = auto
    state.rate = 2*Math.PI/(seconds*1000)
    if (!auto) state.vx=state.vy=0
  },[auto,seconds])

  useLayoutEffect(()=>{
    const element = stage.current
    const state = motion.current
    // React owns the cards. Batch connectors by style, including the highlighted edges.
    state.hold=false
    let selected=-1
    let insetX=0,insetY=0
    function measureSelection() {
      if(selected<0) return
      insetX=cards[selected].offsetWidth/2+4
      insetY=cards[selected].offsetHeight/2+8
    }
    const nodes = points.map(p=>({...p}))
    const cards = element.querySelectorAll('.satellite')
    const paths = element.querySelectorAll('.edges path')
    const parents = nodes.map(p=>nodes.findIndex(q=>q.item.id===p.parent))
    const links = []
    nodes.forEach((p,i)=>{
      for(let j=0;j<i;j++) {
        const q = nodes[j]
        if (parents[i]!==j && (q.item.related.includes(p.item.id)||p.item.related.includes(q.item.id)))
          links.push([i,j])
      }
    })
    function paint(coords) {
      const lines = ['','','','','']
      coords.forEach(({x,y,z,scale},i)=>{
        const card = cards[i].style
        if (i===selected) {
          x=Math.max(insetX-width/2,Math.min(width/2-insetX,x))
          y=Math.max(insetY-height/2,Math.min(height/2-insetY,y))
          scale=1
        }
        card.transform='translate(-50%,-50%) translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) scale('+scale.toFixed(4)+')'
        card.opacity=(.66+.34*z).toFixed(3)
        const depth=String(layer(nodes[i].level,z))
        if (card.zIndex!==depth) card.zIndex=depth
        const parent = coords[parents[i]]
        const active=selected>=0 && (selected===i || selected===parents[i])
        lines[active?3:parent?1:0]+='M'+Math.round(parent?.x||0)+' '+Math.round(parent?.y||0)+'L'+Math.round(x)+' '+Math.round(y)
      })
      for (const [i,j] of links) {
        const p=coords[i],q=coords[j]
        lines[selected===i || selected===j?4:2]+='M'+Math.round(q.x)+' '+Math.round(q.y)+'Q'+Math.round((q.x+p.x)/2)+' '+Math.round(Math.min(p.y,q.y)-36)+' '+Math.round(p.x)+' '+Math.round(p.y)
      }
      lines.forEach((line,i)=>{
        if (paths[i].getAttribute('d')!==line) paths[i].setAttribute('d',line)
      })
    }
    let width,height,frame,last=0,target,current,transition
    function draw(yaw=0,pitch=0) {
      nodes.forEach(node=>{node.vector=turn(node.vector,yaw,pitch)})
      target = project(nodes,width,height,compact,!!root)
    }
    state.draw = (yaw,pitch)=>{
      transition=null
      draw(yaw,pitch)
    }
    state.reorient = (yaw,pitch)=>{
      state.vx=state.vy=0
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        state.draw(yaw,pitch)
        current=target
        paint(current)
        return
      }
      transition={yaw,pitch,elapsed:0,duration:Math.abs(yaw)>1?900:430,from:nodes.map(n=>n.vector)}
    }
    state.highlight = index=>{
      selected=index
      state.hold=index>=0
      const connected=new Set()
      if (index>=0) {
        connected.add(index)
        connected.add(parents[index])
        parents.forEach((p,i)=>{if(p===index) connected.add(i)})
        for(const [i,j] of links) {
          if(i===index) connected.add(j)
          if(j===index) connected.add(i)
        }
      }
      element.classList.toggle('highlighting',index>=0)
      cards.forEach((card,i)=>{
        card.classList.toggle('connected',connected.has(i))
        card.classList.toggle('selected-node',i===index)
      })
      measureSelection()
      paint(current)
    }
    element.classList.remove('highlighting')
    cards.forEach(card=>card.classList.remove('connected','selected-node'))
    function resize() {
      setCompact(innerWidth<960)
      measureSelection()
      width=element.clientWidth
      height=element.clientHeight
      draw()
      current=target
      paint(current)
    }
    function animate(now) {
      const dt=Math.min(80,now-last)
      last=now
      if (!drag.current && !state.hold && !document.hidden) {
        if (transition) {
          transition.elapsed+=dt
          const t=Math.min(1,transition.elapsed/transition.duration)
          const amount=ease(t)
          nodes.forEach((node,i)=>{
            node.vector=turn(transition.from[i],transition.yaw*amount,transition.pitch*amount)
          })
          target=project(nodes,width,height,compact,!!root)
          if (t===1) transition=null
        } else {
          const drift=state.auto ? state.rate : 0
          if (drift || Math.abs(state.vx)+Math.abs(state.vy)>.00001)
            draw((state.vx+drift)*dt,(state.vy+drift*.34*Math.sin(now/2700))*dt)
        }
        state.vx*=Math.exp(-dt/330)
        state.vy*=Math.exp(-dt/330)
      }
      // Smooth label separation without delaying rotation of the underlying sphere.
      if (current!==target && !state.hold) {
        const blend = 1-Math.exp(-dt/(drag.current?18:60))
        let moving=false
        const next=target.map((point,i)=>{
          const dx=current[i].x-point.x, dy=current[i].y-point.y
          const dz=current[i].z-point.z
          if (Math.abs(dx)+Math.abs(dy)<.1 && Math.abs(dz)<.001) return point
          moving=true
          return {...point,x:point.x+dx*(1-blend),y:point.y+dy*(1-blend),
            z:point.z+dz*(1-blend),scale:current[i].scale+(point.scale-current[i].scale)*blend}
        })
        current=moving?next:target
        paint(current)
      }
      frame=requestAnimationFrame(animate)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()
    frame=requestAnimationFrame(animate)
    return ()=>{observer.disconnect();cancelAnimationFrame(frame)}
  },[points])

  function start(e) {
    if (e.button!==0 || !e.isPrimary) return
    suppress.current=false
    drag.current={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}
    motion.current.vx=motion.current.vy=0
  }
  function move(e) {
    const d=drag.current
    if (!d || d.id!==e.pointerId) return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if (!suppress.current && Math.hypot(dx,dy)<5) return
    if (!suppress.current) {
      e.currentTarget.setPointerCapture(e.pointerId)
      motion.current.highlight(-1)
    }
    suppress.current=true
    const state=motion.current
    const dt=Math.max(12,e.timeStamp-d.t)
    state.draw(dx*.011,-dy*.011)
    const speed=v=>auto?Math.max(-.005,Math.min(.005,v*.011/dt)):0
    state.vx=speed(dx)
    state.vy=speed(-dy)
    Object.assign(d,{x:e.clientX,y:e.clientY,t:e.timeStamp})
  }
  function end(e) {
    if (drag.current?.id!==e.pointerId) return
    if (e.timeStamp-drag.current.t>90) motion.current.vx=motion.current.vy=0
    drag.current=null
  }
  return <>
    <div className="nodes" ref={stage} aria-label={tr('Resultados relacionados')}
      onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
      onPointerLeave={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId)) end(e)}}
      onClickCapture={e=>{if (suppress.current && e.detail) {e.preventDefault();e.stopPropagation()}}}>
      <svg className="edges" aria-hidden="true"><g><path/><path className="parent"/><path className="related"/><path className="strong"/><path className="strong related"/></g></svg>
      {points.map(({item,level},index)=><div key={item.id}
        className={'satellite'+(!root && level?' minor':'')}
        onPointerEnter={e=>{if (!drag.current && e.pointerType==='mouse') motion.current.highlight(index)}}
        onPointerLeave={()=>{motion.current.highlight(-1)}}
        onFocus={e=>{if(e.target.matches(':focus-visible')) motion.current.highlight(index)}}
        onBlur={()=>{motion.current.highlight(-1)}}>
        <Card item={item} level={root?level+1:null} expand={!root && !level && item.children.length ? ()=>explore(item.id) : null}/>
      </div>)}
    </div>
    <div className="orbit-tools">
      <button title={tr('Girar a la izquierda')} onClick={()=>motion.current.reorient(-Math.PI/6,0)}><RotateCcw size={16}/></button>
      {root && <button onClick={()=>explore(null)}><ArrowLeft size={15}/>{tr('Resultados')}</button>}
      <button title={auto?tr('Pausar giro'):tr('Activar giro')} onClick={()=>setAuto(!auto)}>{auto?<Pause size={15}/>:<Play size={15}/>}</button>
      <button title={tr('Girar a la derecha')} onClick={()=>motion.current.reorient(Math.PI/6,0)}><RotateCw size={16}/></button>
      <button title={tr('Reorganizar nodos')} onClick={()=>motion.current.reorient(2.4,.87)}><Shuffle size={15}/></button>
      <button title={tr('Ocultar nodos')} onClick={onHide}><EyeOff size={15}/></button>
      <button title={tr('Limpiar nodos y borrar la nube guardada de este tema')} onClick={onClear}><Trash2 size={15}/></button>
    </div>
  </>
}
