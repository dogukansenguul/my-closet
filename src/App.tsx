import { useEffect, useMemo, useRef, useState } from 'react';
import Mannequin3D from './Mannequin3D';
import PhotoCutoutEditor from './PhotoCutoutEditor';
import { Heart, Plus, Search, Shirt, Sparkles, UserRound, X, Layers3, SlidersHorizontal, Trash2, Pencil, Bookmark, RefreshCw, ArrowLeftRight, Check, Camera, ShoppingBag, Download, PersonStanding } from 'lucide-react';

type Category = 'Üst' | 'Alt' | 'Elbise' | 'Dış Giyim' | 'Ayakkabı' | 'Çanta' | 'Aksesuar';
type Season = 'Yazlık' | 'Kışlık' | 'İlkbahar / Sonbahar' | 'Dört mevsim';
const seasons: Season[] = ['Yazlık', 'Kışlık', 'İlkbahar / Sonbahar', 'Dört mevsim'];
type Item = { id: string; name: string; category: Category; season?: Season; color: string; image: string; backImage?: string; cutout?: boolean; favorite: boolean; brand?: string; note?: string; demo?: boolean; source?: string; size?: string; fabric?: string; price?: string; wearCount?: number; lastWorn?: number };
type SavedLook = { id: string; name: string; itemIds: string[]; createdAt: number };
type PlannedLook = { id: string; date: string; occasion: string; itemIds: string[] };
type Tab = 'home'|'wardrobe'|'looks'|'favorites'|'planner'|'profile'|'mannequin';
const categories: Category[] = ['Üst', 'Alt', 'Elbise', 'Dış Giyim', 'Ayakkabı', 'Çanta', 'Aksesuar'];
const demoItems: Item[] = [
  { id:'demo-shirt', name:'Linen Shirt · Sandy Beige', brand:'SHAPING NEW TOMORROW', category:'Üst', color:'Bej', image:'https://shapingnewtomorrow.com/cdn/shop/files/WomensLinenLongSleeveShirt_SandyBeige_3.jpg?v=1746613342', favorite:true, source:'https://shapingnewtomorrow.com/collections/women-shirts/products/women-linen-shirt-sandy-beige', note:'Gerçek ürün · Ürün görseli ve ürün sayfası mağazadan.' },
  { id:'demo-pants', name:'Linen Shorts · Sandy Beige', brand:'SHAPING NEW TOMORROW', category:'Alt', color:'Bej', image:'https://shapingnewtomorrow.com/cdn/shop/files/LinenShortsRelaxed_SandyBeige_3.jpg?v=1746613334&width=800', favorite:false, source:'https://shapingnewtomorrow.com/products/women-linen-shorts-relaxed-sandy-beige', note:'Gerçek ürün · %50 keten, viskoz ve elastan karışımı.' },
  { id:'demo-dress', name:'Siyah midi elbise', brand:'Örnek ürün', category:'Elbise', color:'Siyah', image:'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800&auto=format&fit=crop&q=85', favorite:false, demo:true },
  { id:'demo-shoes', name:'Minimal deri loafer', brand:'Örnek ürün', category:'Ayakkabı', color:'Siyah', image:'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&auto=format&fit=crop&q=85', favorite:false, demo:true },
  { id:'demo-bag', name:'Deri omuz çantası', brand:'Örnek ürün', category:'Çanta', color:'Kahverengi', image:'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800&auto=format&fit=crop&q=85', favorite:false, demo:true },
  { id:'demo-knit', name:'Structured Knit Top · Navy', brand:'SHAPING NEW TOMORROW', category:'Üst', color:'Lacivert', image:'https://shapingnewtomorrow.com/cdn/shop/files/WomansStructuredKnitTop_Navy_2.jpg?v=1746613343&width=800', favorite:false, source:'https://shapingnewtomorrow.com/products/women-structured-knit-top-navy', note:'Gerçek ürün · Modal ve pamuk karışımı dokulu triko.' }
];
const DB_NAME = 'my-closet-db';
const STORE = 'items';
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: 'id' }); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function readItems(): Promise<Item[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result as Item[]);
    req.onerror = () => reject(req.error);
  });
}
async function writeItems(items: Item[]) {
  const db = await openDB();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE); store.clear(); items.forEach(item => store.put(item));
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
  });
}
function imageToData(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas'); canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d'); if (!ctx) return reject(new Error('Fotoğraf işlenemedi.'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height); resolve(canvas.toDataURL('image/webp', .82));
      };
      img.onerror = () => reject(new Error('Fotoğraf açılamadı.'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
const readLooks = (): SavedLook[] => { try { return JSON.parse(localStorage.getItem('my-closet-looks') || '[]'); } catch { return []; } };
const readPlanned = (): PlannedLook[] => { try { return JSON.parse(localStorage.getItem('my-closet-plans') || '[]'); } catch { return []; } };
const readPacking = (): string[] => { try { return JSON.parse(localStorage.getItem('my-closet-packing') || '[]'); } catch { return []; } };

export default function App() {
  const [items, setItems] = useState<Item[]>([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>('home');
  const [filter, setFilter] = useState('Tümü');
  const [wardrobeSeason, setWardrobeSeason] = useState('Tüm mevsimler');
  const [itemSeason, setItemSeason] = useState<Season>('Dört mevsim');
  const [colorFilter, setColorFilter] = useState('Tüm renkler');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<Category>('Üst');
  const [color, setColor] = useState('Siyah');
  const [note, setNote] = useState('');
  const [size, setSize] = useState('');
  const [fabric, setFabric] = useState('');
  const [price, setPrice] = useState('');
  const [styleOccasion, setStyleOccasion] = useState('Günlük');
  const [season, setSeason] = useState('Mevsim fark etmez');
  const [photo, setPhoto] = useState('');
  const [bgBusy, setBgBusy] = useState(false);
  const [bgStatus, setBgStatus] = useState('');
  const [pngReady, setPngReady] = useState(false);
  const [photoCutout, setPhotoCutout] = useState(false);
  const [showManualCutout, setShowManualCutout] = useState(false);
  const [mannequinSelection, setMannequinSelection] = useState<Record<string,string>>({});
  const [backPhoto, setBackPhoto] = useState('');
  const [look, setLook] = useState<Item[]>([]);
  const [looks, setLooks] = useState<SavedLook[]>(readLooks);
  const [planned, setPlanned] = useState<PlannedLook[]>(readPlanned);
  const [planDate, setPlanDate] = useState(new Date().toISOString().slice(0,10));
  const [occasion, setOccasion] = useState('Günlük');
  const [packing, setPacking] = useState<string[]>(readPacking);
  const [packingInput, setPackingInput] = useState('');
  const [packed, setPacked] = useState<string[]>([]);
  const [lookName, setLookName] = useState('Yeni kombin');
  const [showLookSave, setShowLookSave] = useState(false);
  const [showBack, setShowBack] = useState(false);
  const [toast, setToast] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);
  const segmenterRef = useRef<any>(null);

  useEffect(() => {
    (async () => {
      let saved: Item[] = [];
      try { saved = await readItems(); } catch { /* IndexedDB may be unavailable in private browsing. */ }
      if (!saved.length) {
        try { saved = JSON.parse(localStorage.getItem('my-closet-items') || '[]') as Item[]; } catch { saved = []; }
      }
      // Recovery: an old install may have the seed flag but an empty/cleared IndexedDB.
      // Restore the starter wardrobe whenever the actual inventory is empty.
      if (!saved.length) saved = demoItems;
      try { await writeItems(saved); } catch { try { localStorage.setItem('my-closet-items', JSON.stringify(saved)); } catch { /* storage is full */ } }
      try { localStorage.setItem('my-closet-demo-seeded', 'yes'); } catch { /* optional flag */ }
      setItems(saved);
      setReady(true);
    })();
  }, []);
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2400); };
  const save = async (next: Item[]) => {
    setItems(next);
    try { await writeItems(next); } catch { localStorage.setItem('my-closet-items', JSON.stringify(next)); notify('Tarayıcı depolaması kullanılıyor.'); }
  };
  const visible = useMemo(() => items.filter(i => (filter === 'Tümü' || i.category === filter) && (wardrobeSeason === 'Tüm mevsimler' || (i.season || 'Dört mevsim') === wardrobeSeason) && (colorFilter === 'Tüm renkler' || i.color === colorFilter) && (i.name + i.color + (i.brand || '')).toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr'))), [items, filter, wardrobeSeason, colorFilter, search]);
  const colors = useMemo(() => ['Tüm renkler', ...Array.from(new Set(items.map(i => i.color))).sort()], [items]);
  const openNew = () => { setEditing(null); setName(''); setBrand(''); setCategory('Üst'); setColor('Siyah'); setNote(''); setSize(''); setFabric(''); setPrice(''); setItemSeason('Dört mevsim'); setPhoto(''); setPhotoCutout(false); setPngReady(false); setBackPhoto(''); setShowAdd(true); };
  const openEdit = (item: Item) => { setEditing(item); setName(item.name); setBrand(item.brand || ''); setCategory(item.category); setColor(item.color); setNote(item.note || ''); setSize(item.size || ''); setFabric(item.fabric || ''); setPrice(item.price || ''); setItemSeason(item.season || 'Dört mevsim'); setPhoto(item.image); setPhotoCutout(!!item.cutout); setPngReady(!!item.cutout); setBackPhoto(item.backImage || ''); setShowAdd(true); };
  const addItem = async () => {
    if (!name.trim() || !photo) return;
    const nextItem: Item = { id: editing?.id || crypto.randomUUID(), name: name.trim(), brand: brand.trim(), category, season: itemSeason, color, note: note.trim(), size: size.trim(), fabric: fabric.trim(), price: price.trim(), wearCount: editing?.wearCount || 0, lastWorn: editing?.lastWorn, image: photo, cutout: photoCutout, backImage: backPhoto || undefined, favorite: editing?.favorite || false };
    const next = editing ? items.map(i => i.id === editing.id ? nextItem : i) : [nextItem, ...items];
    await save(next); setShowAdd(false); setTab('wardrobe'); notify(editing ? 'Parça güncellendi.' : 'Gardırobuna eklendi.');
  };
  const toggleFavorite = (id: string) => save(items.map(i => i.id === id ? { ...i, favorite: !i.favorite } : i));
  const removeItem = (id: string) => { if (confirm('Bu parçayı gardırobundan silmek istiyor musun?')) { save(items.filter(i => i.id !== id)); notify('Parça silindi.'); } };
  const makeLook = () => {
    const palette: Record<string,string[]> = {Siyah:['Beyaz','Gri','Bej','Kırmızı','Lacivert','Pembe'],Beyaz:['Siyah','Lacivert','Mavi','Bej','Gri','Kahverengi'],Bej:['Beyaz','Siyah','Kahverengi','Lacivert','Yeşil','Krem'],Lacivert:['Beyaz','Bej','Gri','Mavi','Kahverengi'],Gri:['Siyah','Beyaz','Pembe','Lacivert','Bordo'],Kahverengi:['Bej','Krem','Beyaz','Yeşil','Lacivert'],Mavi:['Beyaz','Bej','Lacivert','Gri'],Yeşil:['Bej','Krem','Beyaz','Kahverengi'],Kırmızı:['Siyah','Beyaz','Lacivert','Gri']};
    const score = (a: Item,b: Item) => {
      let n = a.color===b.color ? 2 : (palette[a.color]||[]).includes(b.color) ? 5 : 0;
      if (styleOccasion==='Ofis' && ['Siyah','Lacivert','Gri','Bej','Beyaz'].includes(a.color)) n+=2;
      if (styleOccasion==='Davet' && ['Siyah','Bordo','Lacivert','Kırmızı'].includes(a.color)) n+=2;
      if (season==='Yaz' && ['keten','pamuk','viskon'].some(x=>(a.fabric||'').toLocaleLowerCase('tr').includes(x))) n+=3;
      if (season==='Kış' && ['yün','kaşmir','triko','kazak'].some(x=>(a.fabric||'').toLocaleLowerCase('tr').includes(x))) n+=3;
      return n;
    };
    const allowedSeasons = season === 'Yaz' ? ['Yazlık', 'Dört mevsim'] : season === 'Kış' ? ['Kışlık', 'Dört mevsim'] : season === 'İlkbahar' || season === 'Sonbahar' ? ['İlkbahar / Sonbahar', 'Dört mevsim'] : seasons;
    const pick = (cat: Category, ref?: Item) => items.filter(i=>i.category===cat && (season==='Mevsim fark etmez' || allowedSeasons.includes(i.season || 'Dört mevsim'))).sort((a,b)=>(ref?score(b,ref)-score(a,ref):0)+Math.random()-.5)[0];
    const dress=pick('Elbise'), top=pick('Üst'), bottom=pick('Alt',top);
    const base=dress||top;
    const chosen: Item[] = dress ? [dress] : [top,bottom].filter((x):x is Item=>!!x);
    if(base){const outerwear = ['Kış','İlkbahar','Sonbahar'].includes(season) ? pick('Dış Giyim',base) : undefined; const shoes=pick('Ayakkabı',base),bag=pick('Çanta',base);if(outerwear)chosen.push(outerwear);if(shoes)chosen.push(shoes);if(bag)chosen.push(bag);}
    setLook(chosen); setTab('looks');
    if(chosen.length<2) notify('Akıllı öneriler için en az iki farklı kategoride ürün ekle.');
    else notify('Renk uyumu ve kullanım amacına göre kombin hazırlandı.');
  };
  const markWorn = (id:string) => save(items.map(i=>i.id===id?{...i,wearCount:(i.wearCount||0)+1,lastWorn:Date.now()}:i));
  const savePlan = () => {
    if (!look.length) { notify('Önce bir kombin oluştur.'); return; }
    const next = [{ id: crypto.randomUUID(), date: planDate, occasion, itemIds: look.map(i => i.id) }, ...planned].sort((a,b) => a.date.localeCompare(b.date));
    setPlanned(next); localStorage.setItem('my-closet-plans', JSON.stringify(next)); notify('Kombin takvime eklendi.');
  };
  const loadPlan = (entry: PlannedLook) => { setLook(entry.itemIds.map(id => items.find(i => i.id === id)).filter(Boolean) as Item[]); setTab('looks'); };
  const addPackingItem = () => { if (!packingInput.trim()) return; const next = [...packing, packingInput.trim()]; setPacking(next); localStorage.setItem('my-closet-packing', JSON.stringify(next)); setPackingInput(''); };
  const togglePacked = (item: string) => setPacked(current => current.includes(item) ? current.filter(x => x !== item) : [...current, item]);
  const removePackingItem = (item: string) => { const next = packing.filter(x => x !== item); setPacking(next); localStorage.setItem('my-closet-packing', JSON.stringify(next)); setPacked(current => current.filter(x => x !== item)); };
  const saveLook = () => {
    if (!look.length) return;
    const next = [{ id: crypto.randomUUID(), name: lookName.trim() || 'Kombinim', itemIds: look.map(i => i.id), createdAt: Date.now() }, ...looks];
    setLooks(next); localStorage.setItem('my-closet-looks', JSON.stringify(next)); setShowLookSave(false); notify('Kombin kaydedildi.');
  };
  const loadLook = (saved: SavedLook) => { setLook(saved.itemIds.map(id => items.find(i => i.id === id)).filter(Boolean) as Item[]); setTab('looks'); };
  const pickPhoto = async (file?: File, back = false) => { if (!file) return; try { const data = await imageToData(file); back ? setBackPhoto(data) : (setPhoto(data), setPngReady(false), setPhotoCutout(false)); } catch { notify('Fotoğraf yüklenemedi.'); } };
  const removeBackground = async () => {
    if (!photo || bgBusy) return;
    setBgBusy(true);
    setBgStatus('iPhone için hafif yerel model hazırlanıyor…');
    let objectUrl = '';
    try {
      if (!segmenterRef.current) {
        const { pipeline, env } = await import('@huggingface/transformers');
        env.allowLocalModels = false;
        env.useBrowserCache = true;
        // Safari/iOS: compact uint8 WASM model, single thread, no WebGPU dependency.
        if (env.backends.onnx.wasm) env.backends.onnx.wasm.numThreads = 1;
        segmenterRef.current = await pipeline('background-removal', 'Orangebot/ormbg-ONNX', {
          device: 'wasm',
          dtype: 'uint8',
          progress_callback: (info: any) => {
            if (info?.status === 'progress' && info?.file) setBgStatus('Model indiriliyor: ' + Math.round(info.progress || 0) + '%');
            else if (info?.status === 'done') setBgStatus('Model hazır, fotoğraf cihazında işleniyor…');
          }
        });
      }
      const response = await fetch(photo);
      const sourceBlob = await response.blob();
      objectUrl = URL.createObjectURL(sourceBlob);
      setBgStatus('Arka plan cihazında ayrıştırılıyor. Fotoğrafın boyutuna göre biraz sürebilir…');
      const output = await segmenterRef.current(objectUrl);
      const result = Array.isArray(output) ? output[0] : output;
      if (!result || typeof result.toCanvas !== 'function') throw new Error('Model şeffaf görsel üretemedi.');
      const canvas = result.toCanvas();
      if (!canvas || !canvas.width || !canvas.height) throw new Error('İşlenmiş görsel boş döndü.');
      const png = canvas.toDataURL('image/png');
      if (!png.startsWith('data:image/png')) throw new Error('PNG oluşturulamadı.');
      setPhoto(png); setPngReady(true); setPhotoCutout(true);
      setBgStatus('İşlem tamamlandı. Şeffaf PNG önizlemesini kontrol et.');
      notify('Arka plan temizleme tamamlandı.');
    } catch (error) {
      console.error('Background removal failed:', error);
      const detail = error instanceof Error ? error.message : String(error);
      setBgStatus('İşlem başarısız: ' + detail.slice(0, 180) + ' — İnternet bağlantısını kontrol edip tekrar dene.');
      notify('Arka plan temizlenemedi. Ayrıntı aşağıda.');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      setBgBusy(false);
    }
  };
  const downloadProductPng = () => {
    if (!photo || !pngReady) return;
    const link = document.createElement('a'); link.href = photo;
    link.download = (name.trim() || 'my-closet-urun').replace(/[^a-z0-9-_ğüşöçıİĞÜŞÖÇ ]/gi,'').trim().replace(/\s+/g,'-') + '.png';
    document.body.appendChild(link); link.click(); link.remove();
  };
  const mannequinCategories: Category[] = ['Üst','Alt','Elbise','Dış Giyim','Ayakkabı','Çanta'];
  const chooseMannequinItem = (cat: Category, id: string) => setMannequinSelection(current => {
    const next = {...current}; if (id) next[cat] = id; else delete next[cat]; return next;
  });
  const mannequinLayers = mannequinCategories.map(cat => ({cat, item: items.find(item => item.id === mannequinSelection[cat])})).filter(x => x.item);


  return <main className="app-shell">
    <header className="topbar">
      <button className="brandmark" onClick={() => setTab('home')}><span className="eyebrow">KİŞİSEL DİJİTAL GARDIROP</span><h1>MY CLOSET<span>.</span></h1></button>
      <button className="round-btn" onClick={openNew} aria-label="Ürün ekle"><Plus size={20}/></button>
    </header>
    {!ready ? <div className="loading"><span className="loader"/>Gardırobun hazırlanıyor…</div> : <>
    {tab === 'home' && <section className="page">
      <div className="hero"><span className="eyebrow light">DAHA AZ KARAR, DAHA ÇOK STİL</span><h2>Bugün<br/>ne giyiyoruz?</h2><p>Kendi parçalarınla zahmetsiz kombinler yarat.</p><button className="light-button" onClick={makeLook}>Bana kombin öner <Sparkles size={16}/></button></div>
      <div className="stats-row"><div><b>{items.length}</b><span>parça</span></div><div><b>{items.filter(i=>i.favorite).length}</b><span>favori</span></div><div><b>{looks.length}</b><span>kayıtlı kombin</span></div></div>
      <div className="section-heading"><div><span className="eyebrow">HIZLI ERİŞİM</span><h2>Gardırobun elinin altında.</h2></div></div>
      <div className="quick-grid"><button className="quick-card" onClick={() => setTab('wardrobe')}><Shirt/><b>Tüm parçalar</b><span>Gardırobunu düzenle</span></button><button className="quick-card" onClick={() => setTab('favorites')}><Heart/><b>Favorilerin</b><span>En sevdiklerin bir arada</span></button></div>
      <div className="section-heading"><div><span className="eyebrow">SON EKLENENLER</span><h2>Gardırobundan</h2></div><button className="text-button" onClick={() => setTab('wardrobe')}>Tümünü gör</button></div>
      <div className="mini-row">{items.slice(0,5).map(i => <button key={i.id} onClick={() => openEdit(i)}><img src={i.image} alt={i.name}/></button>)}</div>
      <p className="subtle-note">İlk deneme için örnek parçalar eklendi. İstediğin zaman düzenleyebilir veya silebilirsin.</p>
    </section>}
    {tab === 'wardrobe' && <section className="page">
      <div className="page-title"><span className="eyebrow">KOLEKSİYONUN</span><h2>Gardırobun</h2><p>{items.length} parça · Hepsi tek yerde</p></div>
      <div className="searchbar"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Ürün, marka veya renk ara…"/><button onClick={()=>{setFilter('Tümü');setColorFilter('Tüm renkler');setSearch('');}} aria-label="Filtreleri temizle"><SlidersHorizontal size={17}/></button></div>
      <div className="chips">{['Tümü',...categories].map(c=><button key={c} className={filter===c?'active':''} onClick={()=>setFilter(c)}>{c}</button>)}</div>
      <div className="chips season-chips">{['Tüm mevsimler',...seasons].map(s=><button key={s} className={wardrobeSeason===s?'active':''} onClick={()=>setWardrobeSeason(s)}>{s}</button>)}</div>
      <div className="color-filter"><span>RENK</span><select value={colorFilter} onChange={e=>setColorFilter(e.target.value)}>{colors.map(c=><option key={c}>{c}</option>)}</select></div>
      <div className="item-grid">{visible.map(i=><article className="item-card" key={i.id}><div className="item-photo"><img src={i.image} alt={i.name}/>{i.demo && <span className="demo-tag">ÖRNEK</span>}<button className="heart" onClick={()=>toggleFavorite(i.id)} aria-label="Favori"><Heart size={17} fill={i.favorite?'currentColor':'none'}/></button><button className="edit-item" onClick={()=>openEdit(i)} aria-label="Düzenle"><Pencil size={14}/></button></div><div className="item-info"><b>{i.name}</b><span>{i.brand ? i.brand+' · ' : ''}{i.category} · {i.color} · {i.season || 'Dört mevsim'}</span><small className="wear-count">{i.wearCount||0} kez giyildi</small><button className="worn-btn" onClick={()=>markWorn(i.id)}>Bugün giydim <Check size={12}/></button>{i.source && <a href={i.source} target="_blank" rel="noreferrer">Ürün sayfası <ShoppingBag size={11}/></a>}</div></article>)}</div>
      {visible.length===0 && <div className="empty"><Layers3 size={30}/><b>Aradığın parça bulunamadı</b><span>Filtreleri temizle veya yeni ürün ekle.</span><button onClick={openNew}>Ürün ekle <Plus size={15}/></button></div>}
    </section>}
    {tab === 'favorites' && <section className="page"><div className="page-title"><span className="eyebrow">SEÇTİKLERİN</span><h2>Favoriler</h2><p>{items.filter(i=>i.favorite).length} favori parça</p></div><div className="item-grid">{items.filter(i=>i.favorite).map(i=><article className="item-card" key={i.id}><div className="item-photo"><img src={i.image} alt={i.name}/><button className="heart" onClick={()=>toggleFavorite(i.id)}><Heart fill="currentColor" size={17}/></button><button className="edit-item" onClick={()=>openEdit(i)}><Pencil size={14}/></button></div><div className="item-info"><b>{i.name}</b><span>{i.category} · {i.color}</span></div></article>)}</div>{!items.some(i=>i.favorite)&&<div className="empty"><Heart/><b>Henüz favorin yok</b><span>Beğendiğin parçaların kalbine dokun.</span></div>}</section>}
    {tab === 'looks' && <section className="page"><div className="page-title"><span className="eyebrow">STİL LABORATUVARI</span><h2>Kombin stüdyosu</h2><p>Gardırobundaki parçalardan yeni fikirler.</p></div><div className="smart-controls"><div><span className="eyebrow">AKILLI STİL FİLTRESİ</span><b>Kombin hangi ana uygun?</b></div><div className="form-row"><label>Kullanım<select value={styleOccasion} onChange={e=>setStyleOccasion(e.target.value)}><option>Günlük</option><option>Ofis</option><option>Davet</option><option>Hafta sonu</option></select></label><label>Mevsim<select value={season} onChange={e=>setSeason(e.target.value)}><option>Mevsim fark etmez</option><option>İlkbahar</option><option>Yaz</option><option>Sonbahar</option><option>Kış</option></select></label></div><p>Renk uyumu ve ürün kumaş bilgileri önerilerde dikkate alınır.</p></div><div className="look-stage">{look.length ? look.map(i=><div className="look-piece" key={i.id}><img src={i.image} alt={i.name}/><span>{i.name}</span></div>) : <div className="empty"><Sparkles size={32}/><b>İlk kombinini oluşturalım</b><span>Gardırobuna birkaç farklı kategori ekle.</span></div>}</div><div className="look-actions"><button className="primary" onClick={makeLook}><RefreshCw size={15}/> Yeni öneri</button><button className="outline-btn" disabled={!look.length} onClick={()=>setShowLookSave(true)}><Bookmark size={15}/> Kombini kaydet</button><button className="outline-btn" disabled={!look.length} onClick={()=>setTab('planner')}>Takvime planla</button></div><div className="section-heading"><div><span className="eyebrow">KOLEKSİYON</span><h2>Kayıtlı kombinlerin</h2></div></div>{looks.map(l=><button className="saved-look" key={l.id} onClick={()=>loadLook(l)}><span><b>{l.name}</b><small>{l.itemIds.length} parça · {new Date(l.createdAt).toLocaleDateString('tr-TR')}</small></span><ArrowLeftRight size={17}/></button>)}</section>}
    {tab === 'mannequin' && <section className="page"><div className="page-title"><span className="eyebrow">DİJİTAL DENEME ALANI</span><h2>Sanal manken</h2><p>Gardırobundaki parçaları manken üzerinde bir araya getir.</p></div><Mannequin3D pieces={mannequinLayers.map(({item})=>item).filter((item): item is Item=>!!item).map(item=>({id:item.id,name:item.name,category:item.category,color:item.color,image:item.image,backImage:item.backImage,cutout:!!item.cutout}))}/><div className="mannequin-picker">{mannequinCategories.map(cat=><label key={cat}>{cat}<select value={mannequinSelection[cat]||''} onChange={e=>chooseMannequinItem(cat,e.target.value)}><option value="">Seçim yap</option>{items.filter(i=>i.category===cat).map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></label>)}</div><p className="planner-hint">Kıyafet fotoğraflarının manken üzerinde gösterilebilmesi için önce arka planlarını kaldır. Önizleme fotoğrafları cihazında tutar; gerçek beden ve kumaş uyumu simülasyonu değildir.</p></section>}
    {tab === 'planner' && <section className="page">
      <div className="page-title"><span className="eyebrow">STİLİNİ ÖNCEDEN PLANLA</span><h2>Stil takvimi</h2><p>Özel günler ve günlük kombinlerin tek yerde.</p></div>
      <div className="planner-card"><label>Tarih<input type="date" value={planDate} onChange={e=>setPlanDate(e.target.value)}/></label><label>Planın<input value={occasion} onChange={e=>setOccasion(e.target.value)} placeholder="Örn. Ofis, davet, hafta sonu"/></label><p className="planner-hint">{look.length ? look.length+' parçalık mevcut kombin takvime eklenecek.' : 'Önce Kombin sekmesinden bir kombin oluştur.'}</p><button className="primary wide" disabled={!look.length} onClick={savePlan}>Kombini takvime ekle <Check size={15}/></button></div>
      <div className="section-heading"><div><span className="eyebrow">YAKLAŞAN PLANLAR</span><h2>Takvimim</h2></div></div>
      {planned.length ? planned.map(p=><div className="plan-row" key={p.id}><button onClick={()=>loadPlan(p)}><b>{new Date(p.date+'T12:00:00').toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})}</b><span>{p.occasion} · {p.itemIds.length} parça</span></button><button aria-label="Planı sil" onClick={()=>{const next=planned.filter(x=>x.id!==p.id);setPlanned(next);localStorage.setItem('my-closet-plans',JSON.stringify(next));}}>×</button></div>) : <div className="empty"><Layers3/><b>Henüz planın yok</b><span>Bir kombin oluşturup buraya kaydet.</span></div>}
      <div className="section-heading"><div><span className="eyebrow">SEYAHAT HAZIRLIĞI</span><h2>Valiz kontrol listesi</h2></div></div>
      <div className="packing-card"><div className="packing-add"><input value={packingInput} onChange={e=>setPackingInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addPackingItem()} placeholder="Valize eklenecek parça…"/><button onClick={addPackingItem}><Plus size={16}/></button></div>{packing.length ? packing.map(item=><div className="packing-row" key={item}><label><input type="checkbox" checked={packed.includes(item)} onChange={()=>togglePacked(item)}/><span className={packed.includes(item)?'packed':''}>{item}</span></label><button onClick={()=>removePackingItem(item)} aria-label="Listeden kaldır">×</button></div>) : <p className="planner-hint">Seyahate götüreceğin parçaları ekle; hazırladıkça işaretle.</p>}<small>{packed.length} / {packing.length} hazırlandı · Liste bu cihazda saklanır.</small></div>
    </section>}
    {tab === 'profile' && <section className="page"><div className="page-title"><span className="eyebrow">SENİN ALANIN</span><h2>Profil & ayarlar</h2></div><div className="profile-card"><UserRound size={28}/><b>MY CLOSET</b><span>Gardırobun bu cihazda saklanır.</span><small>Fotoğraflar küçültülerek cihazındaki IndexedDB alanında tutulur. Uygulama hesabına veya herkese açık bir sunucuya yüklenmez.</small></div><div className="settings-list"><div><span>Toplam parça</span><b>{items.length}</b></div><div><span>Kayıtlı kombin</span><b>{looks.length}</b></div><div><span>Toplam giyilme</span><b>{items.reduce((n,i)=>n+(i.wearCount||0),0)}</b></div><div><span>En çok giyilen</span><b>{[...items].sort((a,b)=>(b.wearCount||0)-(a.wearCount||0))[0]?.name || '—'}</b></div><button onClick={()=>{if(confirm('Örnek ürünleri tekrar eklemek ister misin? Mevcut ürünlerin korunur.')){const existing=new Set(items.map(i=>i.id));save([...items,...demoItems.filter(i=>!existing.has(i.id))]);notify('Örnek ürünler eklendi.');}}}><RefreshCw size={15}/> Örnek ürünleri yeniden ekle</button></div><p className="subtle-note">Ürün fotoğrafları bu cihazdaki IndexedDB alanında saklanır. 3D manken önizlemesi seçilen parçaların renk ve katmanlarını gösterir; gerçek kalıp, beden ve kumaş fiziği simülasyonu henüz içermez.</p></section>}
    <nav className="bottom-nav">
      <button className={tab==='home'?'selected':''} onClick={()=>setTab('home')}><Sparkles/><span>Keşfet</span></button>
      <button className={tab==='wardrobe'?'selected':''} onClick={()=>setTab('wardrobe')}><Shirt/><span>Gardırop</span></button>
      <button className={tab==='looks'?'selected':''} onClick={()=>setTab('looks')}><Layers3/><span>Kombin</span></button>
      <button className={tab==='favorites'?'selected':''} onClick={()=>setTab('favorites')}><Heart/><span>Favori</span></button>
      <button className={tab==='mannequin'?'selected':''} onClick={()=>setTab('mannequin')}><PersonStanding/><span>Manken</span></button>
      <button className={tab==='profile'?'selected':''} onClick={()=>setTab('profile')}><UserRound/><span>Profil</span></button>
    </nav>
    </>}
    {showAdd && <div className="modal-backdrop" onClick={()=>setShowAdd(false)}><section className="modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{editing?'PARÇANI DÜZENLE':'KOLEKSİYONUNA EKLE'}</span><h2>{editing?'Ürünü düzenle':'Yeni parça'}</h2></div><button className="round-btn" onClick={()=>setShowAdd(false)}><X/></button></div>
      <div className="photo-pair"><button className="upload" onClick={()=>fileRef.current?.click()}>{photo?<img src={photo}/>:<><Camera/><b>Ön fotoğraf</b><span>Zorunlu</span></>}</button><button className="upload" onClick={()=>backRef.current?.click()}>{backPhoto?<img src={backPhoto}/>:<><Plus/><b>Arka fotoğraf</b><span>İsteğe bağlı</span></>}</button></div>
      {photo && <div className="bg-editor"><div><span className="eyebrow">AI FOTOĞRAF STÜDYOSU</span><b>Ürünü arka plandan ayır</b><p>Yatak, koltuk veya oda gibi karmaşık arka planları AI modeliyle temizler. Fotoğraf cihazında işlenir; ilk kullanımda model dosyaları indirilir. Arka planı kaldırınca ürünün gerçek fotoğrafı Manken ekranında katman olarak görünür.</p></div><div className="bg-preview-wrap"><img className="bg-preview" src={photo} alt="Ürün fotoğrafı önizlemesi"/></div><button className="primary wide" disabled={bgBusy} onClick={removeBackground}>{bgBusy?'AI ile temizleniyor…':'AI ile arka planı kaldır'} <Sparkles size={14}/></button>{bgStatus && <p className="bg-status">{bgStatus}</p>}<button type="button" className="outline-btn" onClick={()=>setShowManualCutout(v=>!v)}>{showManualCutout?'Elle düzenlemeyi kapat':'Elle arka plan temizle'}</button>{showManualCutout && <PhotoCutoutEditor image={photo} onClose={()=>setShowManualCutout(false)} onSave={png=>{setPhoto(png);setPngReady(true);setPhotoCutout(true);setShowManualCutout(false);setBgStatus('Elle temizleme kaydedildi. Şeffaf PNG hazır.');notify('Şeffaf görsel kaydedildi.');}}/>}{pngReady && <button className="outline-btn" onClick={downloadProductPng}><Download size={15}/> Şeffaf PNG indir</button>}</div>}
      <input ref={fileRef} hidden type="file" accept="image/*" onChange={e=>pickPhoto(e.target.files?.[0])}/><input ref={backRef} hidden type="file" accept="image/*" onChange={e=>pickPhoto(e.target.files?.[0],true)}/>
      <label>Ürün adı<input value={name} onChange={e=>setName(e.target.value)} placeholder="Örn. Beyaz oversize gömlek"/></label>
      <label>Marka (isteğe bağlı)<input value={brand} onChange={e=>setBrand(e.target.value)} placeholder="Örn. Zara"/></label>
      <div className="form-row"><label>Kategori<select value={category} onChange={e=>setCategory(e.target.value as Category)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Renk<input value={color} onChange={e=>setColor(e.target.value)} placeholder="Örn. Krem"/></label></div>
      <label>Mevsim<select value={itemSeason} onChange={e=>setItemSeason(e.target.value as Season)}>{seasons.map(s=><option key={s}>{s}</option>)}</select><small className="field-hint">Kot pantolon gibi ürünleri Dört mevsim olarak işaretleyebilirsin.</small></label>
      <div className="form-row"><label>Beden<input value={size} onChange={e=>setSize(e.target.value)} placeholder="Örn. M / 38"/></label><label>Kumaş<input value={fabric} onChange={e=>setFabric(e.target.value)} placeholder="Örn. Keten"/></label></div><label>Fiyat (isteğe bağlı)<input value={price} onChange={e=>setPrice(e.target.value)} placeholder="Örn. 1.250 TL"/></label><label>Notlar<input value={note} onChange={e=>setNote(e.target.value)} placeholder="Bakım, kombin veya kullanım notu"/></label>
      <button className="primary wide" disabled={!name.trim()||!photo} onClick={addItem}>{editing?'Değişiklikleri kaydet':'Gardıroba ekle'} <Check size={16}/></button>
      {editing && <button className="danger-button" onClick={()=>removeItem(editing.id)}><Trash2 size={15}/> Bu parçayı sil</button>}
    </section></div>}
    {showLookSave && <div className="modal-backdrop" onClick={()=>setShowLookSave(false)}><section className="modal compact-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><h2>Kombini kaydet</h2><button className="round-btn" onClick={()=>setShowLookSave(false)}><X/></button></div><label>Kombin adı<input value={lookName} onChange={e=>setLookName(e.target.value)} placeholder="Örn. Ofis günü"/></label><button className="primary wide" onClick={saveLook}>Kaydet <Bookmark size={15}/></button></section></div>}
    {toast && <div className="toast">{toast}</div>}
  </main>;
}
