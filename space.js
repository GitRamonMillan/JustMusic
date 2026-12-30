// Unit vectors rotate in camera space. Preserve the current orientation between drags.
export function turn([x,y,z],yaw,pitch) {
  const a = x*Math.cos(yaw)+z*Math.sin(yaw)
  const b = z*Math.cos(yaw)-x*Math.sin(yaw)
  return [a,y*Math.cos(pitch)-b*Math.sin(pitch),y*Math.sin(pitch)+b*Math.cos(pitch)]
}

export function constellation(items,branch,compact) {
  const root = items.find(item=>item.id===branch)
  const chains = (root?[root]:items).map(item=>{
    const chain = [item]
    while (chain.length<4 && chain.at(-1).children.length && (root || !compact))
      chain.push(chain.at(-1).children[0])
    return chain
  })
  const nodes = []
  for(let level=0;level<4;level++) {
    chains.forEach((chain,i)=>{
      if (!chain[level]) return
      const angle = Math.PI+.34+2*Math.PI*(i/chains.length+level*.618034)
      const z = Math.sin((nodes.length+1)*2.43)*.84
      const r = Math.sqrt(1-z*z)
      const affinity = chain[level].affinity
      const radius = affinity==null ? 1 : 1-.45*affinity/100
      nodes.push({item:chain[level],radius,level,parent:chain[level-1]?.id,
        vector:[r*Math.cos(angle),r*Math.sin(angle),z]})
    })
  }
  return nodes
}

// Reserve layers 4–39 for the four levels, leaving highlights above the cloud.
export function layer(level,z) {
  return 4+(3-level)*9+Math.round((z+1)*4)
}

export function ease(t) {
  return t*t*(3-2*t)
}

export function project(nodes,width,height,compact,branch) {
  const points = nodes.map(node=>{
    const [x,y,z] = node.vector
    const scale = .94/(1-.26*z)
    const major = !node.level || branch
    const w = (compact?118:major?220:166)*scale
    const h = (compact?82:major?76:56)*scale
    return {...node,w,h,z,scale,x:x*scale*Math.sqrt(node.radius??1)*(width-w)/2,y:y*scale*(node.radius??1)*(height-h)/2}
  })
  // A continuous nudge between peers avoids snapping when labels swap sides.
  // Different levels can cross freely, including at the center of the album.
  for (let pass=0;pass<3;pass++) {
    points.forEach((a,i)=>{
      for (let j=0;j<i;j++) {
        const b=points[j]
        if (a.level!==b.level) continue
        const dx=a.x-b.x,dy=a.y-b.y
        const distance=(dx/((a.w+b.w)/2+10))**2+(dy/((a.h+b.h)/2+10))**2
        if (distance>=1.5) continue
        const push=.32*(1-distance/1.5)**2
        a.x+=dx*push
        a.y+=dy*push
        b.x-=dx*push
        b.y-=dy*push
      }
    })
  }
  for (const p of points) {
    const maxX=Math.max(0,(width-p.w)/2-6)
    const maxY=Math.max(0,(height-p.h)/2-8)
    p.x=Math.max(-maxX,Math.min(maxX,p.x))
    p.y=Math.max(-maxY,Math.min(maxY,p.y))
  }
  return points
}
