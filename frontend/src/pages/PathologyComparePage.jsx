import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';

const PATHOLOGY_CASES = {
  cardiomegaly: {
    id: 'cardiomegaly',
    label: 'Cardiomegaly (হৃৎপিণ্ড বড় হওয়া)',
    tag: 'Chamber Dilation & Enlargement',
    summary: 'দীর্ঘমেয়াদী উচ্চ রক্তচাপ বা ভালভের সমস্যার কারণে হৃৎপিণ্ডের চেম্বার প্রসারিত হয়ে স্বাভাবিকের চেয়ে বড় হয়ে যায়।',
    metrics: [
      { label: 'Heart Weight', normal: '250 – 350 g', pathology: '450 – 650+ g (Increased)' },
      { label: 'Cardiothoracic Ratio', normal: '< 0.50 (Normal)', pathology: '> 0.55 (Enlarged on X-Ray)' },
      { label: 'Pumping Efficiency (EF)', normal: '55% – 70%', pathology: '35% – 45% (Reduced)' }
    ],
    differences: [
      {
        aspect: 'Overall Size & Chamber Volume',
        normal: 'হৃৎপিণ্ডের আকার ও চারটি চেম্বারের আয়তন সুষম থাকে।',
        pathology: 'ভেন্ট্রিকল ও অ্যাট্রিয়াম প্রসারিত হয়ে হৃৎপিণ্ডের সামগ্রিক আকার বৃদ্ধি পায়।'
      },
      {
        aspect: 'Myocardial Wall Tension',
        normal: 'পেশির দেয়ালে স্বাভাবিক টান বজায় থাকে এবং রক্ত সহজে পাম্প হয়।',
        pathology: 'দেয়াল প্রসারিত ও দুর্বল হয়ে পড়ায় পাম্পিং শক্তি কমে যায়।'
      },
      {
        aspect: 'Clinical Symptoms',
        normal: 'স্বাভাবিক শ্বাস-প্রশ্বাস ও কর্মক্ষমতা বজায় থাকে।',
        pathology: 'শ্বাসকষ্ট (Dyspnea), পায়ে পানি আসা (Edema) ও দ্রুত ক্লান্তি দেখা দেয়।'
      }
    ]
  },
  lvh: {
    id: 'lvh',
    label: 'Ventricular Hypertrophy (দেয়াল পুরু হওয়া)',
    tag: 'Myocardial Wall Thickening',
    summary: 'অতিরিক্ত রক্তচাপ বা Aortic Stenosis-এর বিরুদ্ধে রক্ত পাম্প করতে গিয়ে বাম নিলয়ের (Left Ventricle) পেশির দেয়াল পুরু হয়ে যায়।',
    metrics: [
      { label: 'LV Wall Thickness', normal: '6 – 10 mm', pathology: '14 – 20+ mm (Hypertrophied)' },
      { label: 'Chamber Cavity', normal: 'Normal Volume', pathology: 'Narrowed / Stiff Cavity' },
      { label: 'Diastolic Filling', normal: 'Smooth & Compliant', pathology: 'Impaired Relaxation' }
    ],
    differences: [
      {
        aspect: 'Left Ventricular Wall',
        normal: 'বাম নিলয়ের দেয়াল স্বাভাবিক পুরুত্বে নমনীয় থাকে।',
        pathology: 'পেশিকোষ বড় হয়ে দেয়াল অত্যন্ত পুরু ও শক্ত হয়ে যায়।'
      },
      {
        aspect: 'Blood Filling Capacity',
        normal: 'ডায়াস্টোলের সময় পর্যাপ্ত রক্ত চেম্বারে প্রবেশ করে।',
        pathology: 'দেয়াল শক্ত হয়ে যাওয়ায় চেম্বারে পর্যাপ্ত রক্ত জমতে পারে না।'
      },
      {
        aspect: 'Clinical Risk',
        normal: 'করোনারি রক্ত প্রবাহ স্বাভাবিক থাকে।',
        pathology: 'অ্যারিথমিয়া (Arrhythmia) ও মায়োকার্ডিয়াল ইস্কেমিয়ার ঝুঁকি বাড়ে।'
      }
    ]
  },
  infarction: {
    id: 'infarction',
    label: 'Myocardial Infarction (হার্ট অ্যাটাক / ইস্কেমিয়া)',
    tag: 'Coronary Blockage & Tissue Necrosis',
    summary: 'করোনারি ধমনীতে রক্ত প্রবাহ বন্ধ হয়ে গেলে হৃৎপিণ্ডের নির্দিষ্ট অংশের পেশি অক্সিজেনের অভাবে ক্ষতিগ্রস্ত বা নেক্রোসিস হয়ে যায়।',
    metrics: [
      { label: 'Coronary Perfusion', normal: 'Unobstructed Flow', pathology: 'Blocked / Severely Stenosed' },
      { label: 'Myocardial Tissue', normal: 'Healthy Contractile Muscle', pathology: 'Ischemic / Scarred Necrosis' },
      { label: 'Troponin & ECG', normal: 'Normal Baseline', pathology: 'Elevated Troponin, ST-Elevation' }
    ],
    differences: [
      {
        aspect: 'Tissue Viability & Color',
        normal: 'সারা হৃৎপিণ্ডে সমানভাবে অক্সিজেনযুক্ত রক্ত প্রবাহিত হয়।',
        pathology: 'আক্রান্ত অংশে রক্ত চলাচল বন্ধ হয়ে টিস্যু বিবর্ণ ও অকার্যকর হয়ে পড়ে।'
      },
      {
        aspect: 'Wall Motion',
        normal: 'সব অংশ ছন্দময়ভাবে সংকুচিত ও প্রসারিত হয়।',
        pathology: 'ক্ষতিগ্রস্ত দেয়াল সংকোচন ক্ষমতা হারিয়ে ফেলে (Akinesia)।'
      },
      {
        aspect: 'Emergency Significance',
        normal: 'স্থিতিশীল কার্ডিয়াক আউটপুট।',
        pathology: 'তাৎক্ষণিক চিকিৎসা না নিলে কার্ডিওজেনিক শক বা হার্ট ফেইলিউর হতে পারে।'
      }
    ]
  }
};

function HeartStageCard({
  modelUrl,
  isPathology,
  wireframeMode,
  autoRotate,
  title,
  subtitle,
  badgeText,
  accentColor
}) {
  const mountRef = useRef(null);
  const groupRef = useRef(null);
  const modelMaterialsRef = useRef([]);
  const autoRotateRef = useRef(autoRotate);

  const [loadState, setLoadState] = useState('loading');

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId;
    let isDisposed = false;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 390;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b14');

    const grid = new THREE.GridHelper(4.5, 18, isPathology ? 0x7f1d1d : 0x14532d, 0x1e293b);
    grid.position.y = -1.35;
    scene.add(grid);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 100);
    camera.position.set(0, 0.15, 4.1);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 2.4;
    controls.maxDistance = 6.8;

    const ambient = new THREE.AmbientLight(0xffffff, 1.9);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(3.5, 5, 4.5);
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.4);
    fillLight.position.set(-4, 2, 3);
    const rimLight = new THREE.DirectionalLight(accentColor, 1.7);
    rimLight.position.set(0, -3, -4);
    scene.add(ambient, keyLight, fillLight, rimLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);
    groupRef.current = rootGroup;

    const loader = new GLTFLoader();

    loader.load(
      modelUrl,
      (gltf) => {
        if (isDisposed) return;

        const rawScene = gltf.scene;
        const modelWrapper = new THREE.Group();
        modelWrapper.add(rawScene);
        rawScene.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(rawScene);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;

        const targetSize = 1.85;
        const normScale = targetSize / maxDim;

        rawScene.scale.setScalar(normScale);
        rawScene.position.set(
          -center.x * normScale,
          -center.y * normScale,
          -center.z * normScale
        );

        const mats = [];
        rawScene.traverse((child) => {
          if (child.isMesh && child.material) {
            const mat = child.material.clone();
            mat.side = THREE.DoubleSide;
            child.material = mat;
            mats.push(mat);
          }
        });

        modelMaterialsRef.current = mats;
        rootGroup.add(modelWrapper);
        setLoadState('ready');
      },
      undefined,
      (err) => {
        console.error('Model load error:', modelUrl, err);
        if (isDisposed) return;
        const fallbackMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.85, 32, 32),
          new THREE.MeshStandardMaterial({ color: isPathology ? '#991b1b' : '#dc2626', roughness: 0.35 })
        );
        fallbackMesh.scale.set(0.9, 1.15, 0.85);
        rootGroup.add(fallbackMesh);
        setLoadState('ready');
      }
    );

    const onResize = () => {
      if (!container || isDisposed) return;
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 390;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    const animate = () => {
      if (isDisposed) return;
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (autoRotateRef.current && groupRef.current) {
        groupRef.current.rotation.y += 0.007;
      }

      if (groupRef.current) {
        const beat = isPathology
          ? 1 + Math.sin(elapsed * 5.2) * 0.015
          : 1 + Math.sin(elapsed * 3.8) * 0.022;
        groupRef.current.scale.setScalar(beat);
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      isDisposed = true;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [modelUrl, isPathology, accentColor]);

  useEffect(() => {
    modelMaterialsRef.current.forEach((mat) => {
      mat.wireframe = wireframeMode;
      mat.needsUpdate = true;
    });
  }, [wireframeMode]);

  return (
    <div style={{
      background: 'linear-gradient(180deg, rgba(15, 23, 42, 0.92) 0%, rgba(9, 13, 22, 0.96) 100%)',
      border: `1px solid ${accentColor}55`,
      borderRadius: '22px',
      overflow: 'hidden',
      boxShadow: `0 18px 45px rgba(0, 0, 0, 0.55), 0 0 25px ${accentColor}15`,
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{
        padding: '16px 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        background: 'rgba(2, 6, 23, 0.72)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              width: '10px',
              height: '10px',
              borderRadius: '50%',
              background: accentColor,
              boxShadow: `0 0 10px ${accentColor}`
            }} />
            <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: '#f8fafc' }}>
              {title}
            </h3>
          </div>
          <p style={{ margin: '4px 0 0 18px', fontSize: '0.8rem', color: '#94a3b8' }}>
            {subtitle}
          </p>
        </div>

        <span style={{
          padding: '5px 13px',
          borderRadius: '999px',
          fontSize: '0.75rem',
          fontWeight: 800,
          letterSpacing: '0.6px',
          background: `${accentColor}20`,
          color: accentColor,
          border: `1px solid ${accentColor}66`
        }}>
          {badgeText}
        </span>
      </div>

      <div style={{ position: 'relative', width: '100%', height: '390px' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />

        {loadState === 'loading' && (
          <div style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(7, 11, 20, 0.85)',
            color: '#38bdf8',
            fontWeight: 600
          }}>
            Loading 3D Cardiac Model...
          </div>
        )}

        {loadState === 'ready' && (
          <div style={{
            position: 'absolute',
            bottom: '12px',
            left: '14px',
            pointerEvents: 'none'
          }}>
            <span style={{
              background: 'rgba(2, 6, 23, 0.82)',
              border: '1px solid rgba(255,255,255,0.1)',
              padding: '4px 10px',
              borderRadius: '8px',
              fontSize: '0.74rem',
              color: '#94a3b8'
            }}>
              {isPathology ? 'File: heart_pathology.glb' : 'File: heart_normal.glb'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PathologyComparePage() {
  const navigate = useNavigate();
  const [selectedCaseKey, setSelectedCaseKey] = useState('cardiomegaly');
  const [viewMode, setViewMode] = useState('both');
  const [wireframeMode, setWireframeMode] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const activeCase = PATHOLOGY_CASES[selectedCaseKey];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at 20% 0%, #16213e 0%, #090d16 55%, #04060b 100%)',
      color: '#f8fafc',
      padding: '26px 5% 50px 5%'
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: '18px',
        marginBottom: '24px',
        paddingBottom: '20px',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
      }}>
        <div>
          <button
            onClick={() => navigate('/home')}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              color: '#e2e8f0',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              padding: '7px 15px',
              borderRadius: '9px',
              cursor: 'pointer',
              marginBottom: '12px',
              fontWeight: 600,
              fontSize: '0.85rem'
            }}
          >
            ← Back to Home
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(1.5rem, 3vw, 2.05rem)', fontWeight: 800 }}>
              Normal Heart vs. <span style={{ color: '#f87171' }}>Pathology Heart</span>
            </h1>
            <span style={{
              background: 'rgba(56, 189, 248, 0.14)',
              color: '#38bdf8',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              padding: '4px 12px',
              borderRadius: '999px',
              fontSize: '0.78rem',
              fontWeight: 700
            }}>
              Interactive Clinical Comparison
            </span>
          </div>

          <p style={{ margin: '6px 0 0 0', color: '#94a3b8', fontSize: '0.94rem' }}>
            স্বাভাবিক হৃৎপিণ্ডের সাথে রোগাক্রান্ত হৃৎপিণ্ডের গঠনগত, শারীরবৃত্তীয় ও ক্লিনিক্যাল পার্থক্য তুলনা করুন
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { id: 'both', label: 'Side-by-Side' },
            { id: 'normal', label: 'Normal Only' },
            { id: 'pathology', label: 'Pathology Only' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setViewMode(tab.id)}
              style={{
                padding: '9px 15px',
                borderRadius: '10px',
                border: viewMode === tab.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.16)',
                background: viewMode === tab.id ? 'rgba(56, 189, 248, 0.2)' : 'rgba(255,255,255,0.04)',
                color: viewMode === tab.id ? '#7dd3fc' : '#cbd5e1',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.84rem'
              }}
            >
              {tab.label}
            </button>
          ))}

          <button
            onClick={() => setWireframeMode(!wireframeMode)}
            style={{
              padding: '9px 14px',
              borderRadius: '10px',
              border: wireframeMode ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.16)',
              background: wireframeMode ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255,255,255,0.04)',
              color: wireframeMode ? '#fcd34d' : '#cbd5e1',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.84rem'
            }}
          >
            {wireframeMode ? '✓ X-Ray Mesh' : 'X-Ray Mesh'}
          </button>

          <button
            onClick={() => setAutoRotate(!autoRotate)}
            style={{
              padding: '9px 14px',
              borderRadius: '10px',
              border: autoRotate ? '1px solid #4ade80' : '1px solid rgba(255,255,255,0.16)',
              background: autoRotate ? 'rgba(74, 222, 128, 0.16)' : 'rgba(255,255,255,0.04)',
              color: autoRotate ? '#86efac' : '#cbd5e1',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: '0.84rem'
            }}
          >
            {autoRotate ? '⏸ Pause' : '↻ Rotate'}
          </button>
        </div>
      </div>

      <div style={{
        background: 'rgba(15, 23, 42, 0.72)',
        border: '1px solid rgba(248, 113, 113, 0.25)',
        borderRadius: '16px',
        padding: '16px 20px',
        marginBottom: '24px'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '10px'
        }}>
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fca5a5', letterSpacing: '0.5px' }}>
            SELECT PATHOLOGY CONDITION (রোগাক্রান্ত অবস্থা নির্বাচন করুন):
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {Object.values(PATHOLOGY_CASES).map((item) => (
              <button
                key={item.id}
                onClick={() => setSelectedCaseKey(item.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: selectedCaseKey === item.id ? '1px solid #f87171' : '1px solid rgba(255,255,255,0.14)',
                  background: selectedCaseKey === item.id ? 'rgba(248, 113, 113, 0.22)' : 'rgba(255,255,255,0.03)',
                  color: selectedCaseKey === item.id ? '#fecaca' : '#cbd5e1',
                  fontWeight: 700,
                  fontSize: '0.83rem',
                  cursor: 'pointer'
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.55 }}>
          <strong style={{ color: '#f87171' }}>{activeCase.tag}:</strong> {activeCase.summary}
        </p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: viewMode === 'both' ? 'repeat(auto-fit, minmax(340px, 1fr))' : 'minmax(320px, 820px)',
        justifyContent: viewMode === 'both' ? 'stretch' : 'center',
        gap: '24px',
        marginBottom: '28px'
      }}>
        {(viewMode === 'both' || viewMode === 'normal') && (
          <HeartStageCard
            modelUrl="/models/heart_normal.glb"
            isPathology={false}
            wireframeMode={wireframeMode}
            autoRotate={autoRotate}
            title="Normal Heart (স্বাভাবিক হৃৎপিণ্ড)"
            subtitle="Healthy 4-chamber anatomy, normal wall thickness & rhythm"
            badgeText="HEALTHY BASELINE"
            accentColor="#4ade80"
          />
        )}

        {(viewMode === 'both' || viewMode === 'pathology') && (
          <HeartStageCard
            modelUrl="/models/heart_pathology.glb"
            isPathology={true}
            wireframeMode={wireframeMode}
            autoRotate={autoRotate}
            title={`Pathology Heart — ${activeCase.label.split('(')[0].trim()}`}
            subtitle={activeCase.tag}
            badgeText="PATHOLOGICAL"
            accentColor="#f87171"
          />
        )}
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
        gap: '16px',
        marginBottom: '28px'
      }}>
        {activeCase.metrics.map((m, idx) => (
          <div key={idx} style={{
            background: 'rgba(15, 23, 42, 0.82)',
            border: '1px solid rgba(255, 255, 255, 0.09)',
            borderRadius: '16px',
            padding: '16px 18px'
          }}>
            <div style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 700, marginBottom: '10px' }}>
              {m.label}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.86rem' }}>
              <span style={{ color: '#94a3b8' }}>Normal:</span>
              <strong style={{ color: '#4ade80' }}>{m.normal}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
              <span style={{ color: '#94a3b8' }}>Pathology:</span>
              <strong style={{ color: '#f87171' }}>{m.pathology}</strong>
            </div>
          </div>
        ))}
      </div>

      <div style={{
        background: 'rgba(15, 23, 42, 0.78)',
        border: '1px solid rgba(255, 255, 255, 0.09)',
        borderRadius: '20px',
        padding: '22px'
      }}>
        <h2 style={{ margin: '0 0 16px 0', fontSize: '1.25rem', fontWeight: 800, color: '#f8fafc' }}>
          Detailed Clinical Comparison (বিস্তারিত পার্থক্য)
        </h2>

        <div style={{ display: 'grid', gap: '14px' }}>
          {activeCase.differences.map((item, idx) => (
            <div
              key={idx}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '14px',
                padding: '16px',
                borderRadius: '14px',
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.06)'
              }}
            >
              <div>
                <span style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 800, letterSpacing: '0.5px' }}>
                  PARAMETER #{idx + 1}
                </span>
                <div style={{ fontSize: '1rem', fontWeight: 700, color: '#f1f5f9', marginTop: '4px' }}>
                  {item.aspect}
                </div>
              </div>

              <div style={{ borderLeft: '3px solid #4ade80', paddingLeft: '12px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#4ade80', marginBottom: '4px' }}>
                  NORMAL HEART
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                  {item.normal}
                </p>
              </div>

              <div style={{ borderLeft: '3px solid #f87171', paddingLeft: '12px' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#f87171', marginBottom: '4px' }}>
                  PATHOLOGY HEART
                </div>
                <p style={{ margin: 0, fontSize: '0.9rem', color: '#cbd5e1', lineHeight: 1.55 }}>
                  {item.pathology}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}