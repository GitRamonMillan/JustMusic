// Keep the same frequency bands at every display width.
export const bandCount = 40

export function bandEdges(sampleRate, fftSize) {
  const hz = sampleRate / fftSize
  const edges = [Math.max(1, Math.floor(35/hz))]
  for (let i=1; i<=bandCount; i++) {
    const bin = Math.round(35 * (16000/35)**(i/bandCount) / hz)
    edges.push(Math.min(fftSize/2, Math.max(edges[i-1]+1, bin)))
  }
  return edges
}

export function visibleBands(count) {
  return Array.from({length:count}, (_,i)=>Math.round(i*(bandCount-1)/(count-1)))
}

export function updateLevels(levels, bins, edges, elapsedMs) {
  const decay = Math.exp(-elapsedMs / 65)
  for (let i=0; i<bandCount; i++) {
    let peak = 0
    for (let j=edges[i]; j<edges[i+1]; j++) peak = Math.max(peak,bins[j])
    const height = (peak/255)**2
    levels[i] = height >= levels[i] ? height : height + (levels[i]-height)*decay
  }
}
