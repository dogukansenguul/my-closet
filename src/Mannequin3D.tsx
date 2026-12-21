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

function cylinderBetween(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const direction = new THREE.Vector3().subVectors(b, a);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 20), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  return mesh;
}

export default function Mannequin3D({ pieces }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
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
    scene.background = new THREE.Color('#efede7');
    sceneRef.current = scene;
    const camera = new THREE.PerspectiveCamera(32, element.clientWidth / element.clientHeight, .1, 100);
    camera.position.set(0, 2.8, 10.5);
    camera.lookAt(0, 2.45, 0);

    scene.add(new THREE.HemisphereLight('#fffaf0', '#8b8175', 2.1));
    const key = new THREE.DirectionalLight('#fff4e4', 2.5);
    key.position.set(-3, 7, 6); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight('#d9e3f0', 1.1);
    fill.position.set(4, 4, -4); scene.add(fill);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), new THREE.MeshStandardMaterial({ color: '#e3dfd6', roughness: 1 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = .02; floor.receiveShadow = true; scene.add(floor);

    const avatar = new THREE.Group();
    scene.add(avatar); avatarRef.current = avatar;
    const skin = new THREE.MeshStandardMaterial({ color: '#d7c1ad', roughness: .78 });
    const hair = new THREE.MeshStandardMaterial({ color: '#514238', roughness: .92 });
    const body = (geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; avatar.add(mesh); return mesh;
    };
    body(new THREE.SphereGeometry(.29, 32, 24), skin, 0, 4.68, 0);
    body(new THREE.SphereGeometry(.305, 32, 24, 0, Math.PI*2, 0, Math.PI*.52), hair, 0, 4.75, -.015);
    body(new THREE.CylinderGeometry(.13,.15,.32,24), skin, 0, 4.34, 0);
    const torsoPoints = [[.32,2.45],[.43,2.65],[.48,2.95],[.55,3.3],[.59,3.58],[.48,3.9],[.22,4.08]].map(([r,y])=>new THREE.Vector2(r,y));
    body(new THREE.LatheGeometry(torsoPoints, 40), skin);
    body(new THREE.SphereGeometry(.48, 28, 20), skin, 0, 3.45, 0).scale.set(1.08,.72,.8);
    body(new THREE.SphereGeometry(.46, 28, 20), skin, 0, 2.62, 0).scale.set(1.05,.65,.82);
    for (const side of [-1,1]) {
      const shoulder = new THREE.Vector3(side*.48,3.86,0);
      const elbow = new THREE.Vector3(side*.77,3.05,.02);
      const wrist = new THREE.Vector3(side*.88,2.18,.04);
      avatar.add(cylinderBetween(shoulder, elbow, .105, skin));
      avatar.add(cylinderBetween(elbow, wrist, .075, skin));
      body(new THREE.SphereGeometry(.09,16,12), skin, side*.89,2.12,.04);
      const hip = new THREE.Vector3(side*.23,2.55,0);
      const knee = new THREE.Vector3(side*.25,1.38,.015);
      const ankle = new THREE.Vector3(side*.25,.36,.03);
      avatar.add(cylinderBetween(hip,knee,.17,skin));
      avatar.add(cylinderBetween(knee,ankle,.105,skin));
      body(new THREE.SphereGeometry(.16,20,14), skin, side*.25,.22,.16).scale.set(1.25,.55,1.9);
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
      rotationRef.current.rotation += delta * .012;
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
        if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach(m=>{ const map=(m as THREE.MeshBasicMaterial).map; if(map) map.dispose(); m.dispose(); }); }
      });
      renderer.dispose(); renderer.domElement.remove(); rendererRef.current = null; sceneRef.current = null; avatarRef.current = null;
    };
  }, []);

  useEffect(() => {
    const avatar = avatarRef.current;
    if (!avatar) return;
    const old = avatar.getObjectByName('wardrobe-layer');
    if (old) { avatar.remove(old); old.traverse(o=>{ if(o instanceof THREE.Mesh){o.geometry.dispose(); const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{const map=(m as THREE.MeshBasicMaterial).map;if(map)map.dispose();m.dispose();});}}); }
    const group = new THREE.Group(); group.name = 'wardrobe-layer'; avatar.add(group);
    const make = (geometry: THREE.BufferGeometry, color: string, x=0,y=0,z=0) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: .88, metalness: 0 }));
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
      const points = (dress ? [[.43,2.35],[.53,2.65],[.55,3.05],[.59,3.42],[.58,3.68],[.48,3.92],[.22,4.08]] : [[.34,2.62],[.45,2.78],[.49,3.08],[.57,3.38],[.59,3.63],[.48,3.91],[.22,4.08]]).map(([r,y])=>new THREE.Vector2(r,y));
      make(new THREE.LatheGeometry(points,40), colorFor(shirt.color),0,0,.012);
      for (const side of [-1,1]) make(new THREE.CylinderGeometry(.105,.085,.85,20),colorFor(shirt.color),side*.62,3.46,.015);
    }
    if (coat && !coat.cutout) {
      const points = [[.37,2.55],[.49,2.76],[.54,3.08],[.63,3.42],[.65,3.68],[.54,3.96],[.24,4.12]].map(([r,y])=>new THREE.Vector2(r,y));
      make(new THREE.LatheGeometry(points,40),colorFor(coat.color),0,0,.035);
      for (const side of [-1,1]) make(new THREE.CylinderGeometry(.13,.105,.92,20),colorFor(coat.color),side*.66,3.45,.025);
    }
    if (!dress && pants && !pants.cutout) {
      for (const side of [-1,1]) make(new THREE.CylinderGeometry(.205,.125,2.05,24),colorFor(pants.color),side*.245,1.48,.02);
    }
    if (shoes && !shoes.cutout) for (const side of [-1,1]) make(new THREE.BoxGeometry(.24,.16,.48),colorFor(shoes.color),side*.25,.2,.2);
    if (bag && !bag.cutout) make(new THREE.BoxGeometry(.42,.5,.18),colorFor(bag.color),-.82,2.35,.18);

    // Background-removed wardrobe photos are kept as local data URLs and displayed
    // as front-facing image layers. They are intentionally not presented as cloth simulation.
    const photoLayers: Array<{ item: MannequinPiece; y: number; maxHeight: number; maxWidth: number; x?: number }> = [
      ...(shirt?.cutout ? [{ item: shirt, y: dress ? 2.95 : 3.34, maxHeight: dress ? 2.55 : 1.55, maxWidth: dress ? 1.48 : 1.32 }] : []),
      ...(!dress && pants?.cutout ? [{ item: pants, y: 1.42, maxHeight: 1.95, maxWidth: 1.08 }] : []),
      ...(coat?.cutout ? [{ item: coat, y: 3.28, maxHeight: 1.9, maxWidth: 1.48 }] : []),
      ...(shoes?.cutout ? [{ item: shoes, y: .22, maxHeight: .48, maxWidth: .92 }] : []),
      ...(bag?.cutout ? [{ item: bag, y: 2.42, maxHeight: .76, maxWidth: .72, x: -.78 }] : [])
    ];
    const loader = new THREE.TextureLoader();
    for (const layer of photoLayers) {
      if (!layer.item.image) continue;
      loader.load(layer.item.image, texture => {
        const image = texture.image as { width?: number; height?: number };
        const width = image.width || 1;
        const height = image.height || 1;
        const aspect = width / height;
        let planeHeight = layer.maxHeight;
        let planeWidth = planeHeight * aspect;
        if (planeWidth > layer.maxWidth) {
          planeWidth = layer.maxWidth;
          planeHeight = planeWidth / aspect;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 2;
        const material = new THREE.MeshBasicMaterial({
          map: texture, transparent: true, alphaTest: .025,
          side: THREE.DoubleSide, depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), material);
        mesh.position.set(layer.x || 0, layer.y, .24);
        mesh.renderOrder = 5;
        mesh.name = 'cutout-photo-layer';
        mesh.userData.wardrobeTexture = texture;
        group.add(mesh);
      }, undefined, () => {
        // A failed or blocked image leaves the color-based 3D garment visible.
      });
    }
  }, [pieces]);

  return <div className="mannequin-3d-wrap">
    <div ref={host} className="mannequin-3d-canvas" role="img" aria-label="Döndürülebilir 3D manken ve seçilen kıyafetlerin renkli önizlemesi"/>
    <div className="mannequin-3d-hint">Mankeni döndürmek için parmağınla sürükle</div>
    <div className="mannequin-3d-note">3D önizleme · Kıyafet biçimi ve kumaş fiziği henüz simüle edilmez</div>
    <div className="mannequin-3d-error">Bu tarayıcıda 3D görüntüleme açılamadı. Safari ayarlarında WebGL desteğini kontrol et.</div>
  </div>;
}
