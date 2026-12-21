import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createTryOnEngine, type TryOnEngine } from '@tryonit/web';

type TryOnItem = { id:string; name:string; category:string; image:string; cutout?:boolean };
type Props = { items:TryOnItem[] };
type AnchorKey = 'leftShoulder'|'rightShoulder'|'leftHip'|'rightHip';
type AnchorMap = Record<AnchorKey,[number,number]>;
const DEFAULT_MODEL = 'https://images.pexels.com/photos/5012101/pexels-photo-5012101.jpeg?auto=compress&cs=tinysrgb&w=1000';
const MODEL_KEY = 'my-closet-tryon-model-v1';
const EMPTY_PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=';
const DEFAULT_ANCHORS:AnchorMap = {
 leftShoulder:[.76,.12],rightShoulder:[.24,.12],leftHip:[.82,.94],rightHip:[.18,.94]
};
const ANCHOR_LABELS:Record<AnchorKey,string> = {
 leftShoulder:'Mankenin sol omzu (fotoğrafta sağ)',
 rightShoulder:'Mankenin sağ omzu (fotoğrafta sol)',
 leftHip:'Mankenin sol kalça yanı (fotoğrafta sağ)',
 rightHip:'Mankenin sağ kalça yanı (fotoğrafta sol)'
};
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
function imageSize(src:string):Promise<{width:number;height:number}>{
 return new Promise((resolve,reject)=>{
  const img=new Image();img.onload=()=>resolve({width:img.naturalWidth,height:img.naturalHeight});img.onerror=()=>reject(new Error('Kıyafet görseli açılamadı.'));img.src=src;
 });
}
function loadAnchors(id:string):AnchorMap{
 try{
  const raw=localStorage.getItem('my-closet-vton-anchors-'+id);
  if(raw){const value=JSON.parse(raw) as AnchorMap;if(value.leftShoulder&&value.rightShoulder&&value.leftHip&&value.rightHip)return value;}
 }catch{}
 return DEFAULT_ANCHORS;
}
export default function VirtualTryOn({items}:Props){
 const stageRef=useRef<HTMLDivElement>(null);
 const anchorImageRef=useRef<HTMLDivElement>(null);
 const engineRef=useRef<TryOnEngine|null>(null);
 const [model,setModel]=useState(()=>localStorage.getItem(MODEL_KEY)||DEFAULT_MODEL);
 const [selectedId,setSelectedId]=useState('');
 const [status,setStatus]=useState('Manken hazırlanıyor');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [anchors,setAnchors]=useState<AnchorMap>(DEFAULT_ANCHORS);
 const [draftAnchors,setDraftAnchors]=useState<AnchorMap>(DEFAULT_ANCHORS);
 const [calibrating,setCalibrating]=useState(false);
 const [dragging,setDragging]=useState<AnchorKey|null>(null);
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
  if(!selected){setAnchors(DEFAULT_ANCHORS);setDraftAnchors(DEFAULT_ANCHORS);setCalibrating(false);return;}
  const saved=loadAnchors(selected.id);setAnchors(saved);setDraftAnchors(saved);setCalibrating(false);
 },[selected?.id]);

 useEffect(()=>{
  const engine=engineRef.current;
  if(!engine||!model)return;
  let cancelled=false;
  setBusy(true);setError('');
  void (async()=>{
   try{
    const garmentImage=selected?.image||EMPTY_PIXEL;
    const size=selected?await imageSize(garmentImage):{width:1,height:1};
    const w=size.width,h=size.height;
    const manifest={
     version:1 as const,id:selected?'closet-'+selected.id:'closet-empty-model',type:'clothing.top' as const,name:selected?.name||'Manken',image:garmentImage,
     anchors:{
      leftShoulder:[anchors.leftShoulder[0]*w,anchors.leftShoulder[1]*h] as [number,number],
      rightShoulder:[anchors.rightShoulder[0]*w,anchors.rightShoulder[1]*h] as [number,number],
      leftHip:[anchors.leftHip[0]*w,anchors.leftHip[1]*h] as [number,number],
      rightHip:[anchors.rightHip[0]*w,anchors.rightHip[1]*h] as [number,number]
     },
     fit:1.04,shading:0.42
    };
    await engine.setAsset(manifest);
    if(cancelled)return;
    await engine.startFromImage(model);
   }catch(e){if(!cancelled)setError(e instanceof Error?e.message:'Giydirme başlatılamadı.');}
   finally{if(!cancelled)setBusy(false);}
  })();
  return ()=>{cancelled=true;};
 },[selected?.id,selected?.image,model,anchors]);

 const chooseModel=async(file?:File)=>{
  if(!file)return;
  try{setBusy(true);const data=await imageData(file);localStorage.setItem(MODEL_KEY,data);setModel(data);}
  catch(e){setError(e instanceof Error?e.message:'Model fotoğrafı okunamadı.');}
  finally{setBusy(false);}
 };
 const moveAnchor=(e:ReactPointerEvent<HTMLDivElement>)=>{
  if(!dragging||!anchorImageRef.current)return;
  const rect=anchorImageRef.current.getBoundingClientRect();
  const x=Math.max(.01,Math.min(.99,(e.clientX-rect.left)/rect.width));
  const y=Math.max(.01,Math.min(.99,(e.clientY-rect.top)/rect.height));
  setDraftAnchors(prev=>({...prev,[dragging]:[x,y]}));
 };
 const finishAnchorDrag=()=>{
  if(!dragging||!selected)return;
  setAnchors(draftAnchors);
  localStorage.setItem('my-closet-vton-anchors-'+selected.id,JSON.stringify(draftAnchors));
  setDragging(null);
 };
 const openCalibration=()=>{setDraftAnchors(anchors);setCalibrating(true);};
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
   <label className="vton-field">Ürün seç
    <select value={selected?.id||''} onChange={e=>setSelectedId(e.target.value)}>
     {tops.length===0&&<option value="">Arka planı temizlenmiş ürün yok</option>}
     {tops.map(i=><option value={i.id} key={i.id}>{i.name}</option>)}
    </select>
   </label>
   <div className="vton-actions">
    <button type="button" className="vton-secondary" disabled={!selected||busy} onClick={openCalibration}>Kıyafet noktalarını ayarla</button>
    <button type="button" disabled={!selected||busy} onClick={saveResult}>Görüntüyü kaydet</button>
   </div>
  </div>
  {calibrating&&selected&&<div className="vton-calibration">
   <b>Ürünün dört hizalama noktasını ayarla</b>
   <p>Numaralı noktaları fotoğraf üzerinde sürükle: 1–2 omuz dikişlerinin uçları, 3–4 kalça yan dikişleri. Her ürün için bir kez ayarlaman yeterli.</p>
   <div className="vton-anchor-image" ref={anchorImageRef} onPointerMove={moveAnchor} onPointerUp={finishAnchorDrag} onPointerCancel={finishAnchorDrag}>
    <img src={selected.image} alt={selected.name}/>
    {(['leftShoulder','rightShoulder','leftHip','rightHip'] as AnchorKey[]).map((key,index)=><button type="button" key={key} className="vton-anchor-dot" style={{left:`${draftAnchors[key][0]*100}%`,top:`${draftAnchors[key][1]*100}%`}} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setDragging(key);}} aria-label={ANCHOR_LABELS[key]}><span>{index+1}</span></button>)}
   </div>
   <ul className="vton-anchor-labels">{(['leftShoulder','rightShoulder','leftHip','rightHip'] as AnchorKey[]).map((key,index)=><li key={key}><b>{index+1}.</b> {ANCHOR_LABELS[key]}</li>)}</ul>
   <div className="vton-actions"><button type="button" className="vton-secondary" onClick={()=>{setDraftAnchors(anchors);setCalibrating(false);}}>Vazgeç</button><button type="button" onClick={()=>{setAnchors(draftAnchors);localStorage.setItem('my-closet-vton-anchors-'+selected.id,JSON.stringify(draftAnchors));setCalibrating(false);}}>Noktaları kaydet</button></div>
  </div>}
  {!selected&&<div className="vton-empty"><b>Henüz denemeye hazır ürün yok.</b><p>Gardırobuna bir üst, dış giyim veya elbise ekle ve arka planını kaldır. Fotoğrafın şeffaf PNG olması gerekir.</p></div>}
  <div className="vton-privacy">Kıyafet fotoğrafların cihazında işlenir ve hiçbir sunucuya gönderilmez. Vücut algılama dosyaları GitHub Pages üzerinden indirilir. Varsayılan manken fotoğrafı Pexels'ten gelir; kendi manken fotoğrafını seçersen yalnızca cihazında saklanır. En iyi sonuç için önden çekilmiş, tam boy ve kolları gövdeden hafif ayrık bir fotoğraf kullan.</div>
  {error&&<div className="vton-error">{error}</div>}
  <div className="vton-credit">Varsayılan manken fotoğrafı: Anna Shvets / Pexels · <a href="https://www.pexels.com/photo/sporty-tanned-woman-in-beige-activewear-standing-in-studio-5012101/" target="_blank" rel="noreferrer">Fotoğraf kaynağı</a></div>
  <div className="vton-disclaimer">Açık kaynak TryOnIt motorunun deneysel 2D kumaş yerleştirmesi kullanılır. Üst, dış giyim ve elbiseler desteklenir; pantolon, etek, ayakkabı, çanta, doğal kumaş katlanması ve gerçek beden uyumu henüz desteklenmez. Bu bir ölçü/kalıp simülasyonu değildir.</div>
 </div>;
}
