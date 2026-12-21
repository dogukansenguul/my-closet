import { useEffect, useMemo, useRef, useState } from 'react';
import { createTryOnEngine, type TryOnEngine } from '@tryonit/web';

type TryOnItem = { id:string; name:string; category:string; image:string; cutout?:boolean };
type Props = { items:TryOnItem[] };
const DEFAULT_MODEL = 'https://images.pexels.com/photos/5012101/pexels-photo-5012101.jpeg?auto=compress&cs=tinysrgb&w=1000';
const MODEL_KEY = 'my-closet-tryon-model-v1';
const EMPTY_PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=';

function imageData(file:File):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(reader.error);
  reader.onload=()=>{
   const img=new Image();
   img.onerror=()=>reject(new Error('Fotoğraf açılamadı.'));
   img.onload=()=>{
    const scale=Math.min(1,1000/Math.max(img.naturalWidth,img.naturalHeight));
    const canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');
    if(!ctx)return reject(new Error('Fotoğraf işlenemedi.'));
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    resolve(canvas.toDataURL('image/jpeg',0.86));
   };
   img.src=String(reader.result);
  };
  reader.readAsDataURL(file);
 });
}
function makeAnchors(src:string):Promise<{width:number;height:number}>{
 return new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve({width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(new Error('Kıyafet görseli açılamadı.'));img.src=src;
 });
}
export default function VirtualTryOn({items}:Props){
 const stageRef=useRef<HTMLDivElement>(null);
 const engineRef=useRef<TryOnEngine|null>(null);
 const [model,setModel]=useState(()=>localStorage.getItem(MODEL_KEY)||DEFAULT_MODEL);
 const [selectedId,setSelectedId]=useState('');
 const [status,setStatus]=useState('Manken hazırlanıyor');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [fit,setFit]=useState(1.04);
 const tops=useMemo(()=>items.filter(i=>(i.category==='Üst'||i.category==='Dış Giyim'||i.category==='Elbise')&&i.cutout&&i.image),[items]);
 const selected=tops.find(i=>i.id===selectedId)||tops[0]||null;

 useEffect(()=>{
  if(!stageRef.current)return;
  const engine=createTryOnEngine({container:stageRef.current,performance:'balanced',fit:'contain',modelBaseUrl:`${import.meta.env.BASE_URL}models`,wasmBaseUrl:`${import.meta.env.BASE_URL}wasm`});
  engineRef.current=engine;
  const offStatus=engine.on('statusChange',e=>setStatus(e.status==='running'?'Giydirme hazır':e.status==='loading-models'?'Vücut algılama modeli yükleniyor':e.status==='error'?'Bir hata oluştu':e.status==='idle'?'Hazır':'Manken hazırlanıyor'));
  const offError=engine.on('error',e=>setError(e.message||'Giydirme motoru başlatılamadı.'));
  return ()=>{offStatus();offError();engine.destroy();engineRef.current=null;};
 },[]);

 useEffect(()=>{
  const engine=engineRef.current;
  if(!engine||!model)return;
  let cancelled=false;
  setBusy(true);setError('');
  void (async()=>{
   try{
    const garmentImage=selected?.image||EMPTY_PIXEL;
    const size=selected?await makeAnchors(garmentImage):{width:1,height:1};
    const w=size.width,h=size.height;
    const manifest={
     version:1 as const,id:selected?'closet-'+selected.id:'closet-empty-model',type:'clothing.top' as const,name:selected?.name||'Manken',image:garmentImage,
     anchors:{
      leftShoulder:[w*.76,h*.12] as [number,number],rightShoulder:[w*.24,h*.12] as [number,number],
      leftHip:[w*.82,h*.94] as [number,number],rightHip:[w*.18,h*.94] as [number,number],
      neck:[w*.5,h*.10] as [number,number],
      leftArmpit:[w*.78,h*.43] as [number,number],rightArmpit:[w*.22,h*.43] as [number,number],
      leftWaist:[w*.80,h*.70] as [number,number],rightWaist:[w*.20,h*.70] as [number,number],
      leftSleeve:[w*.96,h*.34] as [number,number],rightSleeve:[w*.04,h*.34] as [number,number]
     },
     fit,shading:0.42
    };
    await engine.setAsset(manifest);
    if(cancelled)return;
    await engine.startFromImage(model);
   }catch(e){if(!cancelled)setError(e instanceof Error?e.message:'Giydirme başlatılamadı.');}
   finally{if(!cancelled)setBusy(false);}
  })();
  return ()=>{cancelled=true;};
 },[selected?.id,selected?.image,model,fit]);

 const chooseModel=async(file?:File)=>{
  if(!file)return;
  try{setBusy(true);const data=await imageData(file);localStorage.setItem(MODEL_KEY,data);setModel(data);}
  catch(e){setError(e instanceof Error?e.message:'Model fotoğrafı okunamadı.');}
  finally{setBusy(false);}
 };
 const saveResult=async()=>{
  const engine=engineRef.current;if(!engine)return;
  try{const blob=await engine.capture({type:'image/png'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='my-closet-deneme.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
  catch(e){setError(e instanceof Error?e.message:'Görüntü kaydedilemedi.');}
 };
 return <div className="vton-workspace">
  <div className="vton-stage-wrap">
   <div className="vton-stage-top"><span>FOTOĞRAF ÜZERİNDE SANAL DENEME</span><label className="vton-model-change">Manken fotoğrafını değiştir<input type="file" accept="image/*" onChange={e=>chooseModel(e.target.files?.[0])}/></label></div>
   <div className="vton-stage" ref={stageRef}/>
   <div className="vton-status">{busy?'Hazırlanıyor…':status}</div>
  </div>
  <div className="vton-controls">
   <label className="vton-field">Üst / dış giyim / elbise / elbise
    <select value={selected?.id||''} onChange={e=>setSelectedId(e.target.value)}>
     {tops.length===0&&<option value="">Arka planı temizlenmiş ürün yok</option>}
     {tops.map(i=><option value={i.id} key={i.id}>{i.name}</option>)}
    </select>
   </label>
   <label className="vton-fit">Kıyafet ölçeği <input type="range" min="0.85" max="1.25" step="0.01" value={fit} onChange={e=>setFit(Number(e.target.value))}/><b>{Math.round(fit*100)}%</b></label>
   <div className="vton-actions"><button type="button" disabled={!selected||busy} onClick={saveResult}>Giydirilmiş görüntüyü kaydet</button></div>
  </div>
  {!selected&&<div className="vton-empty"><b>Henüz denemeye hazır üst ürün yok.</b><p>Gardırobuna bir üst veya dış giyim ürünü ekle ve arka planını kaldır. Fotoğrafın şeffaf PNG olması gerekir.</p></div>}
  <div className="vton-privacy">Kıyafet fotoğrafların cihazında işlenir ve hiçbir sunucuya gönderilmez. Vücut algılama dosyaları GitHub Pages üzerinden indirilir. Varsayılan manken fotoğrafı Pexels'ten gelir; kendi manken fotoğrafını seçersen yalnızca cihazında saklanır. En iyi sonuç için önden çekilmiş, tam boy ve kolları gövdeden hafif ayrık bir fotoğraf kullan.</div>
  {error&&<div className="vton-error">{error}</div>}
  <div className="vton-credit">Varsayılan manken fotoğrafı: Anna Shvets / Pexels · <a href="https://www.pexels.com/photo/sporty-tanned-woman-in-beige-activewear-standing-in-studio-5012101/" target="_blank" rel="noreferrer">Fotoğraf kaynağı</a></div>
  <div className="vton-disclaimer">Açık kaynak TryOnIt motorunun deneysel 2D kumaş yerleştirmesi kullanılır. Üst, dış giyim ve elbiseler desteklenir; pantolon, etek, ayakkabı, çanta, doğal kumaş katlanması ve gerçek beden uyumu henüz desteklenmez. Bu bir ölçü/kalıp simülasyonu değildir.</div>
 </div>;
}