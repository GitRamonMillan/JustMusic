import {relatedPrompt} from './assistant.js'
const samples = {
  'Películas relacionadas': [
    ['Última función', 'La última sesión de un cine de barrio termina con un reencuentro en la sala de proyección.'],
    ['Kilómetro azul', 'Dos hermanas cruzan el desierto en busca de la radio donde trabajó su padre.'],
    ['Luces del puerto', 'Una DJ vuelve a su ciudad natal para organizar un concierto en un viejo almacén.'],
    ['El lado B', 'Un disco sin etiqueta lleva a una periodista tras los pasos de una banda desaparecida.']
  ],
  'Historia del tema': [
    ['Primera maqueta', 'La idea nació en un ensayo nocturno y quedó registrada en una grabadora de bolsillo.'],
    ['En el estudio', 'El grupo conservó la primera toma por el sonido de la lluvia que se coló por la ventana.'],
    ['La portada', 'Una fotografía tomada desde el tren inspiró los colores de la edición en vinilo.'],
    ['En directo', 'En el primer concierto, el público acompañó el cierre con palmas durante varios minutos.']
  ],
  'Canciones similares': [
    ['Órbita lenta · Bruma', 'Sintetizadores suaves y una línea de bajo que gana presencia en cada vuelta.'],
    ['Días de cobre · Litoral', 'Guitarras cálidas y una voz cercana sobre una base de percusión ligera.'],
    ['Norte magnético · Senda', 'Un pulso electrónico constante con capas de piano y arreglos de cuerda.'],
    ['Ecos de abril · Lumbre', 'Un comienzo acústico que crece hasta reunir guitarras, coros y batería.']
  ],
  [relatedPrompt]: [
    ['Última función · La secuela', 'Película sobre la reapertura del cine de barrio. Comparte con Radio azul la música de Bruma.'],
    ['Radio azul', 'Serie basada en el libro Frecuencia sur. Dos hermanas reconstruyen la radio de su padre.'],
    ['Frecuencia sur', 'Libro que inspiró Radio azul. Una locutora recopila grabaciones perdidas del puerto.'],
    ['Archivo en vinilo', 'Podcast sobre bandas olvidadas. Su primer episodio explora el origen de El lado B.']
  ]
}
const categories = Object.keys(samples)
export const prompts = [relatedPrompt,...categories.slice(0,3)]

function illustration(group,index) {
  const color = ['#fb734b','#4caca7','#9773ce','#eaa82e'][(group+index)%4]
  const pattern = [
    '<path d="M12 33h56v34H12z M10 18l54-11 3 13-54 11z"/><path fill="#fff" d="M34 41v18l16-9z"/>',
    '<rect x="29" y="9" width="22" height="43" rx="11"/><path fill="none" stroke="#202136" stroke-width="5" d="M20 34a20 22 0 0 0 40 0M40 56v12M27 68h26"/>',
    '<circle cx="40" cy="40" r="31"/><circle fill="#fff" cx="40" cy="40" r="13"/><circle cx="40" cy="40" r="5"/>',
    '<path d="M9 18q15-6 29 3v44Q24 56 9 62zm62 0q-15-6-29 3v44q14-9 29-3z"/>',
    '<rect x="7" y="13" width="66" height="48" rx="7"/><path fill="white" d="M32 24v26l22-13z"/><rect x="22" y="64" width="36" height="5"/>'
  ][group===3 ? [0,4,3,1][index] : group]
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="'+color+'"/><circle cx="10" cy="12" r="38" fill="#ffffff40"/><g fill="#202136">'+pattern+'</g></svg>'
  return 'data:image/svg+xml,'+encodeURIComponent(svg)
}

function sample(group,i) {
  const [title,description] = samples[categories[group]][i]
  const type = ['Película','Historia','Canción',['Película','Serie','Libro','Podcast'][i]][group]
  const id = group+'-'+i
  const related = group===3 ? [['3-1'],['3-0','3-2'],['3-1'],[]][i] : []
  const connection=[['soundtrack','theme','emotion','culture'],['history','influence','inspiration','history'],
    ['sound','emotion','influence','sound'],['theme','culture','inspiration','history']][group][i]
  return {id,type,connection,text:title+' · '+description,image:illustration(group,i),
    url:'?demo='+id,related,children:[]}
}

export function demoResults(prompt) {
  const group = categories.indexOf(prompt)
  if (group<0) throw new Error('En modo demo elige una de las cuatro sugerencias.')
  return samples[prompt].map((_,i)=>{
    const order = [3,0,2,1]
    const start = order.indexOf(group)
    const chain = [...order.slice(start),...order.slice(0,start)].map(g=>sample(g,i))
    chain.forEach((node,level)=>{
      node.affinity = [97,84,71,58][i]-level*12
      node.parentAffinity = level ? 98-i*3-level*4 : null
      if (level<3) node.children.push(chain[level+1])
    })
    return chain[0]
  })
}

export function demoDetail(id) {
  if (!/^[0-3]-[0-3]$/.test(id)) return null
  const [group,index] = id.split('-').map(Number)
  return {...sample(group,index),prompt:categories[group]}
}
