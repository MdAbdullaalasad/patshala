import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';

export default function LayerPeelingPage() {
  const navigate = useNavigate();
  const mountRef = useRef(null);
  const partsRef = useRef([]);

  const [selectedModel, setSelectedModel] = useState('/models/heart_normal.glb');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [outerOpacity, setOuterOpacity] = useState(1);
  const [partCount, setPartCount] = useState(0);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 460;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 4.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const ambient = new THREE.AmbientLight(0xffffff, 1.6);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
    rimLight.position.set(-4, -3, -4);
    scene.add(ambient, keyLight, rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    partsRef.current = [];

    const loader = new GLTFLoader();
    loader.load(selectedModel, (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;

      model.position.sub(center);
      model.scale.setScalar(2.3 / maxDim);
      rootGroup.add(model);

      const meshes = [];
      model.traverse((child) => {
        if (child.isMesh) {
          child.material = child.material.clone();
          child.material.transparent = true;

          const meshBox = new THREE.Box3().setFromObject(child);
          const meshCenter = meshBox.getCenter(new THREE.Vector3());
          const dir = meshCenter.clone().normalize();
          if (dir.length() < 0.05) dir.set(0, 1, 0);

          meshes.push({
            mesh: child,
            origPos: child.position.clone(),
            dir
          });
        }
      });

      partsRef.current = meshes;
      setPartCount(meshes.length);
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [selectedModel]);

  useEffect(() => {
    partsRef.current.forEach((item, idx) => {
      item.mesh.position.copy(item.origPos).addScaledVector(item.dir, explodeFactor * 1.4);
      if (idx === 0 || partsRef.current.length === 1) {
        item.mesh.material.opacity = outerOpacity;
        item.mesh.visible = outerOpacity > 0.05;
      }
    });
  }, [explodeFactor, outerOpacity]);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top, #131c31 0%, #090d16 60%, #05070c 100%)',
      color: '#f8fafc',
      padding: '26px 5%'
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px', marginBottom: '22px',
        paddingBottom: '16px', borderBottom: '1px solid rgba(255,255,255,0.08)'
      }}>
        <div>
          <button
            onClick={() => navigate('/home')}
            style={{
              background: 'rgba(255,255,255,0.06)', color: '#e2e8f0',
              border: '1px solid rgba(255,255,255,0.16)', padding: '7px 14px',
              borderRadius: '8px', cursor: 'pointer', marginBottom: '10px'
            }}
          >
            ← Back to Home
          </button>
          <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 800 }}>
            Layer Peeling &amp; <span style={{ color: '#38bdf8' }}>Exploded View</span>
          </h1>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.92rem' }}>
            স্তর স্বচ্ছ করে বা ছড়িয়ে দিয়ে ভেতরের অ্যানাটমিক্যাল গঠন পর্যবেক্ষণ করুন
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { label: 'Heart', url: '/models/heart_normal.glb' },
            { label: 'Skull', url: '/models/skull.glb' },
            { label: 'Skeleton', url: '/models/skeleton.glb' },
            { label: 'Hand', url: '/models/hand.glb' }
          ].map((m) => (
            <button
              key={m.url}
              onClick={() => {
                setSelectedModel(m.url);
                setExplodeFactor(0);
                setOuterOpacity(1);
              }}
              style={{
                padding: '9px 15px',
                borderRadius: '10px',
                border: selectedModel === m.url ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.16)',
                background: selectedModel === m.url ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255,255,255,0.04)',
                color: selectedModel === m.url ? '#7dd3fc' : '#cbd5e1',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(260px, 320px) 1fr',
        gap: '22px',
        alignItems: 'start'
      }}>
        <div style={{
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 700, marginBottom: '8px' }}>
              <span>Exploded View</span>
              <span style={{ color: '#38bdf8' }}>{Math.round(explodeFactor * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 700, marginBottom: '8px' }}>
              <span>Outer Layer Peel (Opacity)</span>
              <span style={{ color: '#4ade80' }}>{Math.round(outerOpacity * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={outerOpacity}
              onChange={(e) => setOuterOpacity(parseFloat(e.target.value))}
              style={{ width: '100%' }}
            />
          </div>

          <button
            onClick={() => { setExplodeFactor(0); setOuterOpacity(1); }}
            style={{
              padding: '10px',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.06)',
              color: '#f8fafc',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Reset View
          </button>

          <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
            Detected Model Meshes: <strong style={{ color: '#38bdf8' }}>{partCount}</strong>
          </div>
        </div>

        <div style={{
          borderRadius: '18px',
          overflow: 'hidden',
          border: '1px solid rgba(56, 189, 248, 0.25)',
          height: '480px',
          background: '#090d16'
        }}>
          <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        </div>
      </div>
    </div>
  );
}