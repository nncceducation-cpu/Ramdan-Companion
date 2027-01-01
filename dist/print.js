// Arabic strokes and marks can extend across the neighboring word.
// Resolve overlapping print boxes by proximity to their centers.
function printedWord(page,areas,x,y){
 let found=-1,distance=Infinity
 for(const a of areas){
  if(x<a.x0||x>a.x1||y<a.y0||y>a.y1)continue
  const d=(x-(a.x0+a.x1)/2)**2+(y-(a.y0+a.y1)/2)**2
  if(d<distance){distance=d;found=a.word}
 }
 return found>=0?found:page.hitTestView(x,y,{maxDistance:4})?.word
}
if(typeof module!=='undefined')module.exports=printedWord
// One shared engine and two recent packs, independent of the text reader.
const madinah=typeof window!=='undefined'&&(()=>{
 let setup,cleanup=()=>{}
 const packs=new Map()
 async function bytes(url){
  const response=await fetch(url)
  if(!response.ok)throw Error(url)
  return new Uint8Array(await response.arrayBuffer())
 }
 async function init(){
  const [wasm,base,opening]=await Promise.all(['qvp_ffi.wasm','all.qvo','opening-frames.qvo'].map(bytes))
  const engine=await QVP.QvpEngine.init(wasm)
  const frames=engine.loadOrnaments(base)
  frames.add(opening)
  return {engine,frames}
 }
 async function unpack(group){
  const raw=await bytes('print/'+group+'.bin')
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
 }
 async function pageBytes(p){
  const group=p<=2?0:1+Math.floor((p-3)/24),index=p<=2?p-1:(p-3)%24
  if(!packs.has(group)){
   if(packs.size>=2)packs.delete(packs.keys().next().value)
   packs.set(group,unpack(group).catch(e=>{packs.delete(group);throw e}))
  }
  const data=await packs.get(group),header=new DataView(data.buffer)
  const count=header.getUint32(0,true)
  let start=4*(count+1)
  for(let j=0;j<index;j++)start+=header.getUint32(4*(j+1),true)
  return data.subarray(start,start+header.getUint32(4*(index+1),true))
 }
 const wide=window.matchMedia?.('(min-width: 960px)')
 const supported=!!(window.CanvasRenderingContext2D&&window.QVP&&window.DecompressionStream&&window.ResizeObserver)
 async function show(book,saved,onWord,onTurn,onFail){
  if(!book||!supported)return
  const canvases=[...book.querySelectorAll('canvas')]
  const objects=[]
  const observer=new ResizeObserver(()=>{if(book.isConnected)objects.forEach(x=>x.draw())})
  const release=()=>{
   observer.disconnect()
   objects.splice(0).forEach(x=>x.page.free())
  }
  cleanup=release
  try{
   const [{engine,frames},...buffers]=await Promise.all([
    setup??=init().catch(e=>{setup=null;throw e}),
    ...canvases.map(c=>pageBytes(+c.dataset.p))
   ])
   if(!book.isConnected||cleanup!==release)return
   canvases.forEach((canvas,k)=>{
    const p=+canvas.dataset.p,page=engine.loadPage(buffers[k])
    const renderer=new QVP.CanvasRenderer(canvas)
    const draw=()=>renderer.draw(page,undefined,Math.min(3,Math.max(2,window.devicePixelRatio||1)))
    objects.push({page,draw})
    if(page.page!==p)throw Error('Wrong page')
    page.dress(frames,{style:'hafs-kfgqpc-1441',labels:true})
    for(const item of saved)if(item.p===p&&item.i<page.nWords)page.highlight(QVP.T.word(item.i),{mode:'band',band:'#d6a3264d'})
    canvas.onclick=e=>{
     if(!canvas.isConnected)return
     const {fitScale:scale,fitX:offsetX,fitY:offsetY}=page.currentLayout
     const point=page.viewToLayout({scale,offsetX,offsetY},e.offsetX,e.offsetY)
     const i=printedWord(page,page.hitAreasView(),point.x,point.y)
     if(i>=0&&i<page.nWords)onWord(i,p)
    }
    let start
    canvas.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
    canvas.ontouchend=e=>{
     if(!start||e.touches.length)return
     const last=e.changedTouches[0],dx=last.clientX-start.clientX,dy=last.clientY-start.clientY
     if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(dy)){e.preventDefault();onTurn(Math.sign(dx))}
     start=null
    }
    observer.observe(canvas)
   })
   book.classList.add('ready')
   objects.forEach(x=>x.draw())
  }catch(e){
   release()
   if(book.isConnected){
    book.classList.remove('ready')
    onFail()
    console.warn('Print unavailable. Showing the Hafs text.',e)
   }
  }
 }
 return {show,wide,supported,dispose(){cleanup();cleanup=()=>{}}}
})()
