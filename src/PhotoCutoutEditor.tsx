import { useEffect, useRef, useState } from 'react';
type Props = { image:string; onSave:(png:string)=>void; onClose:()=>void };
export default function PhotoCutoutEditor({image,onSave,onClose}:Props) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const drawing=useRef(false);
  const last=useRef<{x:number;y:number}|null>(null);
  const [brush,setBrush]=useState(34);
  const [undo,setUndo]=useState<string[]>([]);
  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return;
    const img=new Image();
    img.onload=()=>{
      const scale=Math.min(1,900/Math.max(img.naturalWidth,img.naturalHeight));
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');if(ctx)ctx.drawImage(img,0,0,canvas.width,canvas.height);
    };
    img.src=image;
  },[image]);
  const point=(e:React.PointerEvent<HTMLCanvasElement>)=>{
    const canvas=canvasRef.current!;const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};
  };
  const start=(e:React.PointerEvent<HTMLCanvasElement>)=>{
    const canvas=canvasRef.current!;canvas.setPointerCapture(e.pointerId);
    const ctx=canvas.getContext('2d');if(!ctx)return;
    setUndo(s=>[...s.slice(-7),canvas.toDataURL('image/png')]);
    drawing.current=true;last.current=point(e);
    ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=brush;
    ctx.beginPath();ctx.arc(last.current.x,last.current.y,brush/2,0,Math.PI*2);ctx.fill();
  };
  const move=(e:React.PointerEvent<HTMLCanvasElement>)=>{
    if(!drawing.current||!last.current)return;
    const ctx=canvasRef.current?.getContext('2d');if(!ctx)return;
    const p=point(e);ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=brush;
    ctx.beginPath();ctx.moveTo(last.current.x,last.current.y);ctx.lineTo(p.x,p.y);ctx.stroke();last.current=p;
  };
  const stop=()=>{drawing.current=false;last.current=null;};
  const restore=()=>{
    const canvas=canvasRef.current,src=undo[undo.length-1];if(!canvas||!src)return;
    const img=new Image();img.onload=()=>{const ctx=canvas.getContext('2d');if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);}};img.src=src;setUndo(s=>s.slice(0,-1));
  };
  const save=()=>{const canvas=canvasRef.current;if(!canvas)return;onSave(canvas.toDataURL('image/png'));};
  return <div className="manual-cutout">
    <div className="manual-cutout-head"><b>Elle arka plan temizleme</b><span>Silmek istediğin alanların üzerinden parmağınla geç.</span></div>
    <div className="manual-cutout-canvas-wrap"><canvas ref={canvasRef} onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}/></div>
    <label className="manual-brush">Silgi boyutu <input type="range" min="8" max="90" value={brush} onChange={e=>setBrush(Number(e.target.value))}/><b>{brush}px</b></label>
    <div className="manual-cutout-actions"><button type="button" onClick={restore} disabled={!undo.length}>Geri al</button><button type="button" onClick={onClose}>Vazgeç</button><button type="button" className="save" onClick={save}>Şeffaf PNG olarak kaydet</button></div>
  </div>;
}