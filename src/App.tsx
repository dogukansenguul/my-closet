import { useMemo, useRef, useState } from 'react';
import { Heart, Plus, Search, Shirt, Sparkles, UserRound, X, Layers3, SlidersHorizontal } from 'lucide-react';

type Category = 'Üst' | 'Alt' | 'Elbise' | 'Ayakkabı' | 'Çanta' | 'Aksesuar';
type Item = { id: string; name: string; category: Category; color: string; image: string; favorite: boolean };

const categories: Category[] = ['Üst', 'Alt', 'Elbise', 'Ayakkabı', 'Çanta', 'Aksesuar'];
const starter: Item[] = [];

export default function App() {
  const [items, setItems] = useState<Item[]>(() => {
    try { return JSON.parse(localStorage.getItem('my-closet-items') || '[]'); } catch { return starter; }
  });
  const [tab, setTab] = useState<'home'|'wardrobe'|'looks'|'profile'>('home');
  const [filter, setFilter] = useState('Tümü');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Üst');
  const [color, setColor] = useState('Siyah');
  const [photo, setPhoto] = useState('');
  const [look, setLook] = useState<Item[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = (next: Item[]) => { setItems(next); localStorage.setItem('my-closet-items', JSON.stringify(next)); };
  const visible = useMemo(() => items.filter(i => (filter === 'Tümü' || i.category === filter) && (i.name + i.color).toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))), [items, filter, search]);

  const addItem = () => {
    if (!name.trim() || !photo) return;
    save([{ id: crypto.randomUUID(), name: name.trim(), category, color, image: photo, favorite: false }, ...items]);
    setName(''); setPhoto(''); setShowAdd(false); setTab('wardrobe');
  };
  const toggleFavorite = (id: string) => save(items.map(i => i.id === id ? { ...i, favorite: !i.favorite } : i));
  const makeLook = () => {
    const pool = [...items].sort(() => Math.random() - .5);
    const chosen: Item[] = [];
    for (const c of ['Üst','Alt','Ayakkabı']) {
      const found = pool.find(i => i.category === c);
      if (found) chosen.push(found);
    }
    const dress = pool.find(i => i.category === 'Elbise');
    setLook(chosen.length >= 2 ? chosen : dress ? [dress, ...pool.filter(i => i.category === 'Ayakkabı').slice(0,1)] : chosen);
    setTab('looks');
  };

  return <main className="app-shell">
    <header className="topbar">
      <div><span className="eyebrow">KİŞİSEL DİJİTAL GARDIROP</span><h1>MY CLOSET<span>.</span></h1></div>
      <button className="round-btn" onClick={() => setShowAdd(true)} aria-label="Ürün ekle"><Plus size={20}/></button>
    </header>

    {tab === 'home' && <section className="page">
      <div className="hero"><span className="eyebrow light">STİLİNİ KEŞFET</span><h2>Bugün ne<br/>giymek istersin?</h2><p>Gardırobundaki parçalarla kendi stilini yarat.</p><button className="light-button" onClick={makeLook}>Kombin oluştur <Sparkles size={16}/></button></div>
      <div className="section-heading"><div><span className="eyebrow">BAŞLANGIÇ</span><h2>Gardırobun, senin hikâyen.</h2></div></div>
      <div className="quick-grid">
        <button className="quick-card" onClick={() => setTab('wardrobe')}><Shirt/><b>Gardırobum</b><span>{items.length} parça</span></button>
        <button className="quick-card" onClick={makeLook}><Sparkles/><b>Kombin stüdyosu</b><span>Yeni bir görünüm yarat</span></button>
      </div>
      <div className="section-heading"><div><span className="eyebrow">SON EKLENENLER</span><h2>Yeni parçaların</h2></div><button className="text-button" onClick={() => setTab('wardrobe')}>Tümünü gör</button></div>
      <div className="mini-row">{items.slice(0,4).map(i => <img key={i.id} src={i.image} alt={i.name}/>)}
      {items.length === 0 && <p className="muted">İlk parçanı ekleyerek başlayabilirsin.</p>}</div>
    </section>}

    {tab === 'wardrobe' && <section className="page">
      <div className="page-title"><span className="eyebrow">KOLEKSİYONUN</span><h2>Gardırobun</h2><p>{items.length} özel parça</p></div>
      <div className="searchbar"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Parçalarında ara..."/><SlidersHorizontal size={17}/></div>
      <div className="chips"><button className={filter==='Tümü'?'active':''} onClick={()=>setFilter('Tümü')}>Tümü</button>{categories.map(c=><button key={c} className={filter===c?'active':''} onClick={()=>setFilter(c)}>{c}</button>)}</div>
      <div className="item-grid">{visible.map(i=><article className="item-card" key={i.id}><div className="item-photo"><img src={i.image} alt={i.name}/><button className="heart" onClick={()=>toggleFavorite(i.id)}><Heart size={17} fill={i.favorite?'currentColor':'none'}/></button></div><div className="item-info"><b>{i.name}</b><span>{i.category} · {i.color}</span></div></article>)}</div>
      {visible.length===0 && <div className="empty"><Layers3 size={30}/><b>Henüz burada bir parça yok</b><span>Yeni ürün ekleyerek koleksiyonunu oluştur.</span><button onClick={()=>setShowAdd(true)}>İlk parçanı ekle <Plus size={15}/></button></div>}
    </section>}

    {tab === 'looks' && <section className="page"><div className="page-title"><span className="eyebrow">STİL LABORATUVARI</span><h2>Kombin stüdyosu</h2><p>Gardırobundan ilham al.</p></div><div className="look-stage">{look.length ? look.map(i=><div className="look-piece" key={i.id}><img src={i.image}/><span>{i.name}</span></div>) : <div className="empty"><Sparkles size={32}/><b>Bir kombin oluşturalım</b><span>En az bir üst ve alt veya bir elbise ekle.</span></div>}</div><button className="primary wide" onClick={makeLook}>Yeni kombin oluştur <Sparkles size={16}/></button></section>}

    {tab === 'profile' && <section className="page"><div className="page-title"><span className="eyebrow">SENİN ALANIN</span><h2>Profil</h2></div><div className="profile-card"><UserRound size={30}/><b>MY CLOSET</b><span>Verilerin bu cihazda saklanır.</span><small>Bu ilk sürümde fotoğraflar ve ürün bilgileri tarayıcı depolamasında tutulur.</small></div></section>}

    <nav className="bottom-nav">
      <button className={tab==='home'?'selected':''} onClick={()=>setTab('home')}><Sparkles/><span>Keşfet</span></button>
      <button className={tab==='wardrobe'?'selected':''} onClick={()=>setTab('wardrobe')}><Shirt/><span>Gardırop</span></button>
      <button className={tab==='looks'?'selected':''} onClick={()=>setTab('looks')}><Layers3/><span>Kombin</span></button>
      <button className={tab==='profile'?'selected':''} onClick={()=>setTab('profile')}><UserRound/><span>Profil</span></button>
    </nav>

    {showAdd && <div className="modal-backdrop" onClick={()=>setShowAdd(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">KOLEKSİYONUNA EKLE</span><h2>Yeni parça</h2></div><button className="round-btn" onClick={()=>setShowAdd(false)}><X/></button></div>
      <button className="upload" onClick={()=>fileRef.current?.click()}>{photo ? <img src={photo}/> : <><Plus/><b>Fotoğraf ekle</b><span>Önden çekilmiş ürün fotoğrafı</span></>}</button><input ref={fileRef} hidden type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0]; if(f){const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result));reader.readAsDataURL(f);}}}/>
      <label>Ürün adı<input value={name} onChange={e=>setName(e.target.value)} placeholder="Örn. Beyaz oversize gömlek"/></label>
      <label>Kategori<select value={category} onChange={e=>setCategory(e.target.value as Category)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <label>Renk<input value={color} onChange={e=>setColor(e.target.value)} placeholder="Örn. Krem"/></label>
      <button className="primary wide" disabled={!name.trim()||!photo} onClick={addItem}>Gardıroba ekle <Plus size={16}/></button>
    </section></div>}
  </main>;
}