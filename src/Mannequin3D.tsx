import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type MannequinPiece = { id: string; name: string; category: string; color: string; image?: string; cutout?: boolean };
type Props = { pieces: MannequinPiece[] };

const palette: Record<string, string> = {
  Siyah: '#242321', Beyaz: '#f1eee7', Gri: '#858585', Bej: '#c8b69a',
  Krem: '#e8ddc7', Kahverengi: '#76513b', Lacivert: '#26334c', Mavi: '#547a9e',
  Bordo: '#6b2938', Kırmızı: '#b43b38', Pembe: '#d9a6b1', Yeşil: '#536c51',
  Sarı: '#d8bd55', Turuncu: '#c8793e', Mor: '#766080'
};
const colorFor = (name: string) => palette[name] || '#8b8275';

function segment(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(.02, direction.length() - radius * 2), 6, 16), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  return mesh;
}

export default function Mannequin3D({ pieces }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const rotationRef = useRef({ active: false, x: 0, rotation: 0 });

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'low-power' });
    } catch {
      element.dataset.error = 'webgl';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(element.clientWidth, element.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    element.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#f0eee8');
    const camera = new THREE.PerspectiveCamera(30, element.clientWidth / element.clientHeight, .1, 100);
    camera.position.set(0, 2.65, 10.7);
    camera.lookAt(0, 2.42, 0);
    scene.add(new THREE.HemisphereLight('#fffaf1', '#9a8d7d', 2.25));
    const key = new THREE.DirectionalLight('#fff4e5', 2.4);
    key.position.set(-3, 7, 6); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight('#dce7f4', 1.15);
    fill.position.set(4, 4, -4); scene.add(fill);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(3.1, 48), new THREE.MeshStandardMaterial({ color: '#e4e0d7', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = .015; floor.receiveShadow = true; scene.add(floor);

    const avatar = new THREE.Group();
    scene.add(avatar); avatarRef.current = avatar;
    const skin = new THREE.MeshStandardMaterial({ color: '#d8bda5', roughness: .72 });
    const hair = new THREE.MeshStandardMaterial({ color: '#514137', roughness: .9 });
    const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0, sx=1, sy=1, sz=1) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.castShadow = true; mesh.receiveShadow = true; avatar.add(mesh); return mesh;
    };

    // A continuous, softly tapered torso replaces the separated geometric body pieces.
    const torso = [[.31,2.22],[.37,2.34],[.43,2.52],[.40,2.72],[.36,2.95],[.39,3.18],[.47,3.42],[.55,3.62],[.49,3.79],[.28,3.94],[.145,4.02]]
      .map(([r,y]) => new THREE.Vector2(r,y));
    add(new THREE.LatheGeometry(torso, 64), skin);
    add(new THREE.CylinderGeometry(.135,.15,.31,32), skin, 0, 4.12, 0);
    add(new THREE.SphereGeometry(.285, 40, 32), skin, 0, 4.48, 0, .94, 1.08, .9);
    // Natural hair cap with a curved hairline.
    add(new THREE.SphereGeometry(.294, 40, 24, 0, Math.PI*2, 0, Math.PI*.48), hair, 0, 4.56, -.012, 1.02, 1.02, 1.02);

    for (const side of [-1, 1]) {
      const shoulder = new THREE.Vector3(side*.49,3.67,0);
      const elbow = new THREE.Vector3(side*.70,3.02,.025);
      const wrist = new THREE.Vector3(side*.79,2.28,.045);
      avatar.add(segment(shoulder, elbow, .105, skin));
      avatar.add(segment(elbow, wrist, .073, skin));
      add(new THREE.SphereGeometry(.082,20,16), skin, side*.80,2.25,.045,1,1.08,.95);
      const hip = new THREE.Vector3(side*.205,2.34,0);
      const knee = new THREE.Vector3(side*.225,1.30,.01);
      const ankle = new THREE.Vector3(side*.225,.34,.025);
      avatar.add(segment(hip,knee,.155,skin));
      avatar.add(segment(knee,ankle,.105,skin));
      add(new THREE.SphereGeometry(.145,24,18), skin, side*.225,.22,.16,1.18,.55,1.75);
    }

    const animate = () => {
      if (!rendererRef.current) return;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };
    let frame = requestAnimationFrame(animate);
    const resize = () => {
      if (!rendererRef.current) return;
      const w = element.clientWidth, h = element.clientHeight;
      camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w,h);
    };
    const observer = new ResizeObserver(resize); observer.observe(element);
    const down = (event: PointerEvent) => { rotationRef.current.active = true; rotationRef.current.x = event.clientX; element.setPointerCapture(event.pointerId); };
    const move = (event: PointerEvent) => {
      if (!rotationRef.current.active || !avatarRef.current) return;
      const delta = event.clientX - rotationRef.current.x;
      rotationRef.current.x = event.clientX;
      rotationRef.current.rotation += delta * .01;
      avatarRef.current.rotation.y = rotationRef.current.rotation;
    };
    const up = () => { rotationRef.current.active = false; };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect();
      element.removeEventListener('pointerdown', down); element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up); element.removeEventListener('pointercancel', up);
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(m => { const map = (m as THREE.MeshBasicMaterial).map; if (map) map.dispose(); m.dispose(); });
        }
      });
      renderer.dispose(); renderer.domElement.remove(); rendererRef.current = null; avatarRef.current = null;
    };
  }, []);

  useEffect(() => {
    const avatar = avatarRef.current;
    if (!avatar) return;
    const old = avatar.getObjectByName('wardrobe-layer');
    if (old) {
      avatar.remove(old);
      old.traverse(o => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const mats=Array.isArray(o.material)?o.material:[o.material]; mats.forEach(m=>{const map=(m as THREE.MeshBasicMaterial).map;if(map)map.dispose();m.dispose();}); } });
    }
    const group = new THREE.Group(); group.name = 'wardrobe-layer'; avatar.add(group);
    const make = (geometry: THREE.BufferGeometry, color: string, x=0,y=0,z=0) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .86 }));
      mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    };
    const top = pieces.find(p=>p.category==='Üst');
    const dress = pieces.find(p=>p.category==='Elbise');
    const pants = pieces.find(p=>p.category==='Alt');
    const coat = pieces.find(p=>p.category==='Dış Giyim');
    const shoes = pieces.find(p=>p.category==='Ayakkabı');
    const bag = pieces.find(p=>p.category==='Çanta');
    const shirt = dress || top;
    if (shirt && !shirt.cutout) {
      const pts = (dress ? [[.39,2.32],[.48,2.58],[.50,2.94],[.55,3.30],[.55,3.55],[.47,3.76],[.25,3.92]] : [[.34,2.68],[.42,2.82],[.46,3.08],[.53,3.35],[.55,3.58],[.47,3.76],[.25,3.92]])
        .map(([r,y])=>new THREE.Vector2(r,y));
      make(new THREE.LatheGeometry(pts,48), colorFor(shirt.color),0,0,.018);
      for (const side of [-1,1]) make(new THREE.CapsuleGeometry(.09,.63,6,16),colorFor(shirt.color),side*.59,3.30,.018);
    }
    if (coat && !coat.cutout) {
      const pts = [[.38,2.48],[.48,2.70],[.52,3.05],[.60,3.38],[.62,3.63],[.52,3.83],[.27,3.98]].map(([r,y])=>new THREE.Vector2(r,y));
      make(new THREE.LatheGeometry(pts,48),colorFor(coat.color),0,0,.04);
      for (const side of [-1,1]) make(new THREE.CapsuleGeometry(.12,.68,6,16),colorFor(coat.color),side*.65,3.31,.025);
    }
    if (!dress && pants && !pants.cutout) {
      for (const side of [-1,1]) make(new THREE.CapsuleGeometry(.145,1.48,6,18),colorFor(pants.color),side*.225,1.55,.025);
    }
    if (shoes && !shoes.cutout) for (const side of [-1,1]) make(new THREE.BoxGeometry(.25,.15,.46),colorFor(shoes.color),side*.225,.2,.19);
    if (bag && !bag.cutout) make(new THREE.BoxGeometry(.40,.48,.17),colorFor(bag.color),-.78,2.38,.17);

    // Transparent product PNGs remain local and are layered as photo cut-outs.
    const layers: Array<{item:MannequinPiece;y:number;maxHeight:number;maxWidth:number;x?:number}> = [
      ...(shirt?.cutout ? [{item:shirt,y:dress?2.95:3.32,maxHeight:dress?2.5:1.5,maxWidth:1.25}] : []),
      ...(!dress && pants?.cutout ? [{item:pants,y:1.48,maxHeight:1.9,maxWidth:.95}] : []),
      ...(coat?.cutout ? [{item:coat,y:3.25,maxHeight:1.85,maxWidth:1.38}] : []),
      ...(shoes?.cutout ? [{item:shoes,y:.22,maxHeight:.45,maxWidth:.85}] : []),
      ...(bag?.cutout ? [{item:bag,y:2.4,maxHeight:.72,maxWidth:.68,x:-.76}] : [])
    ];
    const loader = new THREE.TextureLoader();
    for (const layer of layers) {
      if (!layer.item.image) continue;
      loader.load(layer.item.image, texture => {
        const image = texture.image as {width?:number;height?:number};
        const aspect = (image.width||1)/(image.height||1);
        let h=layer.maxHeight, w=h*aspect;
        if(w>layer.maxWidth){w=layer.maxWidth;h=w/aspect;}
        texture.colorSpace = THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.015,side:THREE.DoubleSide,depthWrite:false});
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);
        mesh.position.set(layer.x||0,layer.y,.25); mesh.renderOrder=5; mesh.name='cutout-photo-layer'; group.add(mesh);
      },undefined,()=>{});
    }
  }, [pieces]);

  return <div className="mannequin-3d-wrap">
    <div ref={host} className="mannequin-3d-canvas" role="img" aria-label="Döndürülebilir 3D manken ve seçilen kıyafet önizlemesi"/>
    <div className="mannequin-3d-hint">Mankeni döndürmek için parmağınla sürükle</div>
    <div className="mannequin-3d-note">3D manken · Şeffaf ürün fotoğrafları yerel görsel katman olarak gösterilir</div>
    <div className="mannequin-3d-error">Bu tarayıcıda 3D görüntüleme açılamadı. Safari ayarlarında WebGL desteğini kontrol et.</div>
  </div>;
}
