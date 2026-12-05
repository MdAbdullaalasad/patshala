import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';

const MODEL_INFO = {
  '/models/heart_normal.glb': {
    name: 'Human Heart (হৃৎপিণ্ড)',
    layers: [
      { title: 'Outer Layer — Epicardium & Myocardium', desc: 'হৃৎপিণ্ডের বাইরের আবরণ ও পুরু পেশিস্তর যা পাম্পিং শক্তি জোগায়।' },
      { title: 'Inner Core — Chambers & Valves', desc: 'ভেতরের ৪টি প্রকোষ্ঠ (Atria & Ventricles) এবং রক্ত প্রবাহ নিয়ন্ত্রণকারী ভালভ।' }
    ]
  },
  '/models/skull.glb': {
    name: 'Human Skull (মাথার খুলি)',
    layers: [
      { title: 'Outer Layer — Cranial Vault & Facial Bones', desc: 'মাথার বাইরের শক্ত হাড় যা মস্তিষ্ক ও চোখকে সুরক্ষা দেয়।' },
      { title: 'Inner Core — Cranial Cavity & Base', desc: 'ভেতরের মস্তিষ্ক ধারণকারী গহ্বর ও স্নায়ু পথের গঠন।' }
    ]
  },
  '/models/skeleton.glb': {
    name: 'Full Skeleton (কঙ্কালতন্ত্র)',
    layers: [
      { title: 'Outer Layer — Appendicular & Rib Cage', desc: 'হাত-পা, কাঁধ ও পাঁজরের বাইরের অস্থিকাঠামো।' },
      { title: 'Inner Core — Axial Spine & Central Axis', desc: 'কেন্দ্রীয় মেরুদণ্ড (Vertebral Column) ও দেহের মূল ভারসাম্য অক্ষ।' }
    ]
  },
  '/models/hand.glb': {
    name: 'Human Hand (হাতের অস্থি)',
    layers: [
      { title: 'Outer Layer — Cortical Bone Surface', desc: 'হাতের হাড়ের বাইরের শক্ত আবরণ (Periosteum & Cortex)।' },
      { title: 'Inner Core — Joint Articulation & Medulla', desc: 'আঙুলের জয়েন্ট ও ভেতরের অস্থিমজ্জা কাঠামো।' }
    ]
  }
};

export default function LayerPeelingPage() {
  const navigate = useNavigate();
  const mountRef = useRef(null);

  const outerGroupRef = useRef(null);
  const innerGroupRef = useRef(null);
  const multiPartsRef = useRef([]);
  const outerMaterialsRef = useRef([]);
  const clipPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.5));

  const [selectedModel, setSelectedModel] = useState('/models/heart_normal.glb');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [outerOpacity, setOuterOpacity] = useState(1);
  const [sliceDepth, setSliceDepth] = useState(1); // 1 = পুরো মডেল, 0 = অর্ধেক কাটা ক্রস-সেকশন
  const [autoRotate, setAutoRotate] = useState(false);
  const autoRotateRef = useRef(false);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId;
    const width = container.clientWidth || 820;
    const height = container.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 4.3);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.localClippingEnabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    const ambient = new THREE.AmbientLight(0xffffff, 1.5);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(4, 6, 5);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.5);
    rimLight.position.set(-4, -3, -4);
    const coreLight = new THREE.PointLight(0xf87171, 2.0, 6);
    coreLight.position.set(0, 0, 0);
    scene.add(ambient, keyLight, rimLight, coreLight);

    const masterGroup = new THREE.Group();
    const outerGroup = new THREE.Group();
    const innerGroup = new THREE.Group();
    masterGroup.add(innerGroup, outerGroup);
    scene.add(masterGroup);

    outerGroupRef.current = outerGroup;
    innerGroupRef.current = innerGroup;
    multiPartsRef.current = [];
    outerMaterialsRef.current = [];

    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.5);
    clipPlaneRef.current = clipPlane;

    const loader = new GLTFLoader();
    loader.load(selectedModel, (gltf) => {
      const raw = gltf.scene;
      const box = new THREE.Box3().setFromObject(raw);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const normScale = 2.35 / maxDim;

      // ১. Outer Layer (মূল মডেল — যা Peel/Transparent এবং Cross-Section Cut হবে)
      const outerModel = raw.clone();
      outerModel.position.copy(center).multiplyScalar(-normScale);
      outerModel.scale.setScalar(normScale);

      const outerMats = [];
      const parts = [];

      outerModel.traverse((child) => {
        if (child.isMesh) {
          const mat = child.material.clone();
          mat.transparent = true;
          mat.depthWrite = true;
          mat.side = THREE.DoubleSide;
          mat.clippingPlanes = [clipPlane];
          mat.clipShadows = true;
          child.material = mat;
          outerMats.push(mat);

          const mBox = new THREE.Box3().setFromObject(child);
          const mCenter = mBox.getCenter(new THREE.Vector3());
          const dir = mCenter.clone().normalize();
          if (dir.length() < 0.08) dir.set(0, 0.6, 0.8).normalize();

          parts.push({
            mesh: child,
            origPos: child.position.clone(),
            dir
          });
        }
      });

      outerGroup.add(outerModel);
      outerMaterialsRef.current = outerMats;
      multiPartsRef.current = parts;

      // ২. Inner Anatomical Core Layer (বাইরের লেয়ার Peel করলে ভেতরের এই স্তরটি স্পষ্ট দেখাবে)
      const innerModel = raw.clone();
      innerModel.position.copy(center).multiplyScalar(-normScale * 0.78);
      innerModel.scale.setScalar(normScale * 0.78);

      const innerCoreMat = new THREE.MeshPhysicalMaterial({
        color: 0xf87171,
        emissive: 0x991b1b,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.1,
        wireframe: false
      });

      innerModel.traverse((child) => {
        if (child.isMesh) {
          child.material = innerCoreMat;
        }
      });

      // ভেতরের কাঠামোতে সূক্ষ্ম অ্যানাটমিক্যাল গ্রিড/রক্তনালী হাইলাইট রিং
      const wireOverlay = raw.clone();
      wireOverlay.position.copy(center).multiplyScalar(-normScale * 0.8);
      wireOverlay.scale.setScalar(normScale * 0.8);
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.22
      });
      wireOverlay.traverse((c) => {
        if (c.isMesh) c.material = wireMat;
      });

      innerGroup.add(innerModel, wireOverlay);
    });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 820;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (autoRotateRef.current) {
        masterGroup.rotation.y += 0.008;
      }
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

  // Exploded View + Outer Layer Peel + Cross-Section Slice আপডেট
  useEffect(() => {
    // ১. Outer Layer Opacity আপডেট (স্মুথ ট্রান্সপারেন্সি ও depthWrite ম্যানেজমেন্ট)
    outerMaterialsRef.current.forEach((mat) => {
      mat.opacity = outerOpacity;
      mat.depthWrite = outerOpacity > 0.65;
      mat.needsUpdate = true;
    });

    if (outerGroupRef.current) {
      outerGroupRef.current.visible = outerOpacity > 0.03;
    }

    // ২. Exploded View (মাল্টি-পার্ট থাকলে প্রতিটি অংশ ছড়াবে + Outer ও Inner স্তর আলাদা হবে)
    if (multiPartsRef.current.length > 1) {
      multiPartsRef.current.forEach((item) => {
        item.mesh.position.copy(item.origPos).addScaledVector(item.dir, explodeFactor * 1.35);
      });
    } else if (outerGroupRef.current && innerGroupRef.current) {
      // সিঙ্গেল মেশ মডেল হলেও Outer Shell সামনের/উপরের দিকে এবং Inner Core পেছনের/নিচের দিকে আলাদা হবে
      outerGroupRef.current.position.set(explodeFactor * 0.55, explodeFactor * 0.35, explodeFactor * 0.65);
      innerGroupRef.current.position.set(-explodeFactor * 0.45, -explodeFactor * 0.25, -explodeFactor * 0.45);
    }

    // ৩. Cross-Section Slice আপডেট
    if (clipPlaneRef.current) {
      clipPlaneRef.current.constant = -1.2 + sliceDepth * 2.7;
    }
  }, [explodeFactor, outerOpacity, sliceDepth]);

  const handleReset = () => {
    setExplodeFactor(0);
    setOuterOpacity(1);
    setSliceDepth(1);
  };

  const activeInfo = MODEL_INFO[selectedModel] || MODEL_INFO['/models/heart_normal.glb'];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top, #131c31 0%, #090d16 60%, #05070c 100%)',
      color: '#f8fafc',
      padding: '24px 5%'
    }}>
      {/* Top Header */}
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
              borderRadius: '8px', cursor: 'pointer', marginBottom: '10px', fontWeight: 600
            }}
          >
            ← Back to Home
          </button>
          <h1 style={{ margin: 0, fontSize: '1.8rem', fontWeight: 800 }}>
            Layer Peeling &amp; <span style={{ color: '#38bdf8' }}>Exploded View</span>
          </h1>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.92rem' }}>
            বাইরের স্তর স্বচ্ছ করে (Peel), কেটে (Cross-Section) অথবা ছড়িয়ে দিয়ে (Explode) ভেতরের অ্যানাটমি দেখুন
          </p>
        </div>

        {/* Model Selector */}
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
                handleReset();
              }}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: selectedModel === m.url ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.16)',
                background: selectedModel === m.url ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                color: selectedModel === m.url ? '#7dd3fc' : '#cbd5e1',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
        gap: '22px',
        alignItems: 'start'
      }}>
        {/* Left Control Panel */}
        <div style={{
          maxWidth: '380px',
          background: 'rgba(15, 23, 42, 0.88)',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          borderRadius: '18px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          boxShadow: '0 12px 32px rgba(0,0,0,0.4)'
        }}>
          {/* 1. Outer Layer Peel Opacity */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', fontWeight: 700, marginBottom: '6px' }}>
              <span>1. Outer Layer Peel (Opacity)</span>
              <span style={{ color: '#4ade80' }}>{Math.round(outerOpacity * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={outerOpacity}
              onChange={(e) => setOuterOpacity(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#4ade80', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              {[
                { label: 'Full (100%)', val: 1 },
                { label: 'X-Ray Peel (30%)', val: 0.3 },
                { label: 'Inner Core Only (0%)', val: 0 }
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setOuterOpacity(preset.val)}
                  style={{
                    flex: 1,
                    padding: '5px 6px',
                    fontSize: '0.73rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(74, 222, 128, 0.35)',
                    background: Math.abs(outerOpacity - preset.val) < 0.05 ? 'rgba(74, 222, 128, 0.22)' : 'transparent',
                    color: '#bbf7d0',
                    cursor: 'pointer'
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Exploded View */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', fontWeight: 700, marginBottom: '6px' }}>
              <span>2. Exploded View (স্তর আলাদা করা)</span>
              <span style={{ color: '#38bdf8' }}>{Math.round(explodeFactor * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#38bdf8', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
              {[
                { label: 'Assembled (0%)', val: 0 },
                { label: 'Half Explode (50%)', val: 0.5 },
                { label: 'Full Explode (100%)', val: 1 }
              ].map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => setExplodeFactor(preset.val)}
                  style={{
                    flex: 1,
                    padding: '5px 6px',
                    fontSize: '0.73rem',
                    borderRadius: '6px',
                    border: '1px solid rgba(56, 189, 248, 0.35)',
                    background: Math.abs(explodeFactor - preset.val) < 0.05 ? 'rgba(56, 189, 248, 0.22)' : 'transparent',
                    color: '#bae6fd',
                    cursor: 'pointer'
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Cross-Section Slicer */}
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', fontWeight: 700, marginBottom: '6px' }}>
              <span>3. Cross-Section Cut (ভেতর কেটে দেখা)</span>
              <span style={{ color: '#f59e0b' }}>{Math.round((1 - sliceDepth) * 100)}% Cut</span>
            </label>
            <input
              type="range"
              min="0.15"
              max="1"
              step="0.02"
              value={sliceDepth}
              onChange={(e) => setSliceDepth(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#f59e0b', cursor: 'pointer' }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => setAutoRotate(!autoRotate)}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                border: autoRotate ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.18)',
                background: autoRotate ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.05)',
                color: '#f8fafc',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {autoRotate ? '⏸ Stop Rotate' : '↻ Auto Rotate'}
            </button>

            <button
              onClick={handleReset}
              style={{
                flex: 1,
                padding: '10px',
                borderRadius: '10px',
                border: '1px solid rgba(248, 113, 113, 0.4)',
                background: 'rgba(248, 113, 113, 0.12)',
                color: '#fca5a5',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Reset All
            </button>
          </div>

          {/* Layer Notes */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#38bdf8', marginBottom: '8px' }}>
              {activeInfo.name} — Layer Guide
            </div>
            {activeInfo.layers.map((l, idx) => (
              <div key={idx} style={{
                marginBottom: '8px',
                padding: '8px 10px',
                borderRadius: '8px',
                background: 'rgba(255,255,255,0.03)',
                borderLeft: idx === 0 ? '3px solid #4ade80' : '3px solid #f87171'
              }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#f1f5f9' }}>{l.title}</div>
                <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: '2px' }}>{l.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 3D Canvas */}
        <div style={{
          gridColumn: 'span 2',
          minWidth: '320px',
          borderRadius: '18px',
          overflow: 'hidden',
          border: '1px solid rgba(56, 189, 248, 0.28)',
          height: '560px',
          background: '#090d16',
          position: 'relative',
          boxShadow: '0 14px 36px rgba(0,0,0,0.45)'
        }}>
          <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
          <div style={{
            position: 'absolute',
            bottom: '14px',
            right: '16px',
            background: 'rgba(2, 6, 23, 0.78)',
            border: '1px solid rgba(255,255,255,0.12)',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            color: '#94a3b8'
          }}>
            মাউস ড্র্যাগ করে ঘোরান • স্ক্রল করে জুম করুন
          </div>
        </div>
      </div>
    </div>
  );
}