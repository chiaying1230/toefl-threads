/* Tool and clip IDs only. Store a baseline per account to merge independent edits. */
(function(root){
  const keys=['fav','saved','recent']
  function clean(x={}){
    const out={pin:Number.isInteger(x?.pin)&&x.pin>=0&&x.pin<8?x.pin:null}
    for(const k of keys)out[k]=[...new Set((Array.isArray(x?.[k])?x[k]:[]).filter(i=>Number.isInteger(i)&&i>=0&&i<(k==='saved'?3:8)))]
    return out
  }
  function merge(base,local,remote){
    const b=clean(base),l=clean(local),r=clean(remote)
    const out={pin:l.pin!==b.pin?l.pin:r.pin}
    for(const k of ['fav','saved']){
      const add=l[k].filter(i=>!b[k].includes(i))
      const keep=r[k].filter(i=>!b[k].includes(i)||l[k].includes(i))
      out[k]=[...new Set([...keep,...add])]
    }
    // A fresh device may contribute local favorites without displacing newer remote history.
    const changed=l.recent.join()!==b.recent.join()
    const newer=base&&changed?l.recent.slice(0,1):[]
    out.recent=[...new Set([...newer,...r.recent,...l.recent])]
    return out
  }
  async function exchange({db,uid,base,local,valid,stamp}){
    if(!valid())throw Error('changed')
    const ref=db.collection('hubUsers').doc(uid).collection('preferences').doc('islands')
    return db.runTransaction(async tx=>{
      const snap=await tx.get(ref)
      if(!valid())throw Error('changed')
      const remote=snap.exists?snap.data():null
      const out=merge(base,local,remote)
      if(!remote||JSON.stringify(clean(remote))!==JSON.stringify(clean(out)))
        tx.set(ref,{...out,revision:(remote?.revision||0)+1,updatedAt:stamp()})
      return clean(out)
    })
  }
  root.HubPrefs={merge,clean,exchange}
})(typeof window==='undefined'?module.exports:window)
