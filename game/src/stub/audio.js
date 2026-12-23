export class Sfx{constructor(){return new Proxy(this,{get:(t,k)=>k==='then'?undefined:k==='loop'||k==='engine'?()=>({set(){},stop(){}}):k in t?t[k]:()=>null})}}
