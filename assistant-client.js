export async function localAI(action,params={},signal) {
  const response=await fetch('/api/assistant',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,...params}),signal,redirect:'error',cache:'no-store',
    keepalive:action==='lock'
  })
  const data=await response.json()
  if (!response.ok) throw Object.assign(new Error(data.error || 'Error del servidor local.'),{diagnostic:data.diagnostic,usage:data.usage,status:response.status})
  return data
}

export async function openSession(record,password,model) {
  const {publicKey}=await localAI('init')
  const key=await crypto.subtle.importKey('jwk',publicKey,{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt'])
  const value=new TextEncoder().encode(password)
  if (value.length>190) throw new Error('La contraseña supera los 190 bytes admitidos.')
  const wrapped=await crypto.subtle.encrypt('RSA-OAEP',key,value)
  return localAI('unlock',{record,model,wrapped:[...new Uint8Array(wrapped)]})
}
