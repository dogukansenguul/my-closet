import { useState } from 'react';

type Look = { id:string; title:string; mood:string; image:string; creator:string; source:string; pieces:{name:string; tone:string; detail:string}[] };
const looks:Look[] = [
 {id:'city-neutral',title:'Şehir şıklığı',mood:'Günlük · Zamansız',image:'https://images.pexels.com/photos/19456446/pexels-photo-19456446.jpeg?auto=compress&cs=tinysrgb&w=1000',creator:'Jonathan Borba',source:'https://www.pexels.com/photo/studio-shot-of-a-woman-in-a-trendy-casual-outfit-19456438/',pieces:[{name:'Siyah gömlek',tone:'#252321',detail:'Uzun kollu, rahat kesim'},{name:'Krem pantolon',tone:'#e9e1d2',detail:'Yüksek bel, düz paça'},{name:'Beyaz sneaker',tone:'#f6f4ef',detail:'Minimal, günlük'}]},
 {id:'black-tailored',title:'Modern siyah',mood:'Minimal · Güçlü',image:'https://images.pexels.com/photos/5878800/pexels-photo-5878800.jpeg?auto=compress&cs=tinysrgb&w=1000',creator:'Nadezhda Diskant',source:'https://www.pexels.com/photo/emotionless-barefoot-woman-in-loose-black-suit-in-light-studio-5878800/',pieces:[{name:'Oversize siyah ceket',tone:'#171717',detail:'Yapılı, rahat kalıp'},{name:'Siyah pantolon',tone:'#292929',detail:'Düz kesim'},{name:'Siyah basic üst',tone:'#080808',detail:'Sade, tamamlayıcı'}]},
 {id:'cream-layer',title:'Krem tonları',mood:'Sonbahar · Katmanlı',image:'https://images.pexels.com/photos/7143497/pexels-photo-7143497.jpeg?auto=compress&cs=tinysrgb&w=1000',creator:'Anna Bondarenko',source:'https://www.pexels.com/photo/woman-in-beige-coat-and-pants-standing-on-gray-background-7143497/',pieces:[{name:'Krem ceket',tone:'#e8dfd1',detail:'Yumuşak dokulu dış giyim'},{name:'Açık ton üst',tone:'#f5eee2',detail:'Nötr renk'},{name:'Krem pantolon',tone:'#d9cfbd',detail:'Rahat kesim'},{name:'Beyaz sneaker',tone:'#f8f7f2',detail:'Günlük'}]}
];
type Props = { pieces?: {id:string;name:string;category:string;image:string}[] };
export default function Mannequin3D(_:Props) {
 const [active,setActive]=useState(0);
 const look=looks[active];
 return <div className="lookbook-tryon">
  <div className="lookbook-stage">
   <img className="lookbook-model" src={look.image} alt={look.title+' kombinini giyen kadın model'} />
   <div className="lookbook-topline"><span>MODEL ÜZERİNDE</span><span>LOOK {String(active+1).padStart(2,'0')} / 03</span></div>
   <div className="lookbook-bottomline"><b>{look.title}</b><span>{look.mood}</span></div>
  </div>
  <div className="lookbook-heading"><div><span className="eyebrow">HAZIR STİL ÖNERİLERİ</span><h3>Modelin kombinleri</h3></div><span className="lookbook-count">0{active+1} / 03</span></div>
  <div className="lookbook-options">
   {looks.map((entry,index)=><button key={entry.id} type="button" className={active===index?'active':''} onClick={()=>setActive(index)}>
    <img src={entry.image} alt="" loading="lazy"/><span><b>{entry.title}</b><small>{entry.mood}</small></span>
   </button>)}
  </div>
  <div className="lookbook-products">
   <div className="lookbook-products-head"><b>Bu kombindeki parçalar</b><span>{look.pieces.length} ürün</span></div>
   <div className="lookbook-product-list">
    {look.pieces.map((piece,index)=><div className="lookbook-product" key={piece.name}>
     <span className="lookbook-swatch" style={{background:piece.tone}}>{String(index+1).padStart(2,'0')}</span>
     <span className="lookbook-product-copy"><b>{piece.name}</b><small>{piece.detail}</small></span>
    </div>)}
   </div>
  </div>
  <p className="lookbook-note">Bunlar uygulamaya eklenmiş örnek kombin fotoğraflarıdır; model fotoğrafı seçilen kombini baştan sona gösterir. Gardırobundaki ürünleri bu fotoğraflara otomatik giydirmez. Kendi parçaların cihazında saklanmaya devam eder.</p>
  <p className="lookbook-credit">Model fotoğrafları: <a href="https://www.pexels.com" target="_blank" rel="noreferrer">Pexels</a> · {look.creator}</p>
 </div>;
}