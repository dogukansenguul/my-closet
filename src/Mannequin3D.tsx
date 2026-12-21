import { useState } from 'react';
export type PreviewPiece = { id:string; name:string; category:string; color:string; image:string; backImage?:string; cutout?:boolean };
type Props = { pieces:PreviewPiece[] };
const pos:Record<string,{left:string;top:string;width:string;height:string;zIndex:number}> = {
  'Üst':{left:'30%',top:'20%',width:'40%',height:'29%',zIndex:3},
  'Dış Giyim':{left:'27%',top:'18%',width:'46%',height:'35%',zIndex:5},
  'Alt':{left:'31%',top:'43%',width:'38%',height:'39%',zIndex:2},
  'Elbise':{left:'27%',top:'18%',width:'46%',height:'64%',zIndex:4},
  'Ayakkabı':{left:'33%',top:'82%',width:'34%',height:'11%',zIndex:6},
  'Çanta':{left:'68%',top:'38%',width:'24%',height:'28%',zIndex:7}
};
export default function Mannequin3D({pieces}:Props) {
  const [back,setBack]=useState(false);
  const [active,setActive]=useState<string|null>(null);
  const dress=pieces.some(p=>p.category==='Elbise');
  const visible=pieces.filter(p=>!(dress&&(p.category==='Üst'||p.category==='Alt')));
  const uncut=visible.filter(p=>!p.cutout&&p.category!=='Çanta');
  return <div className="tryon-wrap">
    <div className="tryon-toolbar"><span>{back?'ARKA GÖRÜNÜM':'ÖN GÖRÜNÜM'}</span><button type="button" onClick={()=>setBack(v=>!v)}>{back?'Önü göster':'Arkayı göster'}</button></div>
    <div className="tryon-stage">
      <svg className="tryon-body" viewBox="0 0 360 760" role="img" aria-label="İnsan manken silüeti">
        <defs>
          <linearGradient id="skin-front" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#f0d7c1"/><stop offset=".48" stopColor="#d6b69b"/><stop offset="1" stopColor="#b99478"/></linearGradient>
          <linearGradient id="body-shade" x1="0" x2="1"><stop offset="0" stopColor="#b48f75"/><stop offset=".45" stopColor="#ead0b8"/><stop offset="1" stopColor="#bd987e"/></linearGradient>
          <linearGradient id="hair-front" x1="0" x2="1"><stop offset="0" stopColor="#493b34"/><stop offset="1" stopColor="#241f1c"/></linearGradient>
        </defs>
        <ellipse cx="180" cy="735" rx="86" ry="12" fill="#766b5d" opacity=".13"/>
        <path d="M145 130 Q112 142 91 175 L63 255 Q58 273 72 281 Q84 287 92 269 L121 208 L132 285 L118 405 Q113 427 128 438 L132 590 Q132 607 148 607 Q163 606 163 589 L171 448 L189 448 L197 590 Q198 607 213 607 Q228 607 228 590 L232 438 Q247 426 242 405 L228 285 L239 208 L268 269 Q276 287 289 281 Q302 274 296 255 L269 175 Q248 142 215 130 Z" fill="url(#skin-front)"/>
        <path d="M143 137 Q180 120 217 137 L235 252 Q230 300 224 347 Q180 369 136 347 Q130 300 125 252 Z" fill="url(#body-shade)" opacity=".3"/>
        <path d="M132 588 Q148 596 164 588 L163 679 Q162 697 143 697 Q128 697 129 680 Z M197 588 Q213 596 229 588 L231 679 Q232 697 214 697 Q198 697 197 680 Z" fill="url(#skin-front)"/>
        <path d="M129 678 Q146 689 163 678 L164 714 Q165 728 144 730 L111 728 Q102 724 111 710 Z M197 678 Q214 689 231 678 L249 710 Q258 724 247 728 L216 730 Q195 728 196 714 Z" fill="url(#skin-front)"/>
        <path d="M142 76 Q180 54 218 76 L224 117 Q219 151 180 156 Q141 151 136 117 Z" fill="url(#skin-front)"/>
        <path d="M136 103 Q130 52 180 45 Q230 52 224 103 Q204 85 180 86 Q156 85 136 103 Z" fill="url(#hair-front)"/>
        {back&&<path d="M136 75 Q180 38 224 75 L231 135 Q220 166 180 167 Q140 166 129 135 Z" fill="url(#hair-front)"/>}
      </svg>
      {visible.map(p=>{const q=pos[p.category];if(!q||!p.cutout||!p.image)return null;return <img key={p.id} className={`tryon-garment ${active===p.id?'active':''}`} src={back&&p.backImage?p.backImage:p.image} alt={p.name} onClick={()=>setActive(active===p.id?null:p.id)} style={q}/>;})}
      <div className="tryon-caption">{back?'Arka görünüm':'Ön görünüm'} · Şeffaf kıyafet fotoğrafları manken üzerinde gösterilir.</div>
    </div>
    {uncut.length>0&&<div className="tryon-warning"><b>Önizlemeye hazır olmayan parçalar</b><span>{uncut.map(p=>p.name).join(' · ')} — Önce arka planını kaldır.</span></div>}
    <div className="tryon-items">{pieces.map(p=><button key={p.id} type="button" className={active===p.id?'selected':''} onClick={()=>setActive(active===p.id?null:p.id)}><img src={p.image} alt=""/><span><b>{p.name}</b><small>{p.category} · {p.cutout?'Şeffaf fotoğraf':'Arka plan duruyor'}</small></span></button>)}</div>
    <p className="tryon-disclaimer">Gerçek ürün fotoğrafları yaklaşık konumlandırılır. Bu bir beden, kumaş dökümü veya gerçek 3D kalıp simülasyonu değildir. Fotoğraflar cihazında kalır.</p>
  </div>;
}