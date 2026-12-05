import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { useNavigate } from 'react-router-dom';

function HeartViewport({ modelUrl, title, badge, accentColor, subtitle }) {
  const mountRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let animId;
    const width = container.clientWidth || 480;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d16');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 3.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;

    const ambient = new THREE.AmbientLight(0xffffff, 1.6);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(3, 5, 4);
    const rimLight = new THREE.DirectionalLight(accentColor, 1.3);
    rimLight.position.set(-4, -2, -3);
    scene.add(ambient, keyLight, rimLight);

    const group = new THREE.Group();
    scene.add(group);

    const loader = new GLTFLoader();
    loader.load(
      modelUrl,
      (gltf) => {
        const raw = gltf.scene;
        const box = new THREE.Box3().setFromObject(raw);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;

        raw.position.sub(center);
        raw.scale.setScalar(2.1 / maxDim);
        group.add(raw);
        setStatus('loaded');
      },
      undefined,
      () => {
        const fallback = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.75, 0.25, 100, 16),
          new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35 })
        );
        group.add(fallback);
        setStatus('fallback');
      }
    );

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 480;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      group.rotation.y += 0.005;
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
  }, [modelUrl, accentColor]);

  return (
    <div style={{
      background: 'rgba(15, 23, 42, 0.88)',
      border: `1px solid ${accentColor}55`,
      borderRadius: '18px',
      overflow: 'hidden',
      boxShadow: '0 14px 35px rgba(0,0,0,0.45)'
    }}>
      <div style={{
        padding: '14px 18px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        background: 'rgba(2, 6, 23, 0.7)'
      }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#f8fafc' }}>{title}</h3>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{subtitle}</span>
        </div>
        <span style={{
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '0.76rem',
          fontWeight: 700,
          background: `${accentColor}22`,
          color: accentColor,
          border: `1px solid ${accentColor}66`
        }}>
          {badge}
        </span>
      </div>

      <div style={{ position: 'relative', width: '100%', height: '340px' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
        {status === 'loading' && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
            justifyContent: 'center', background: 'rgba(9,13,22,0.75)', color: '#38bdf8'
          }}>
            Loading 3D Heart...
          </div>
        )}
      </div>
    </div>
  );
}

export default function PathologyComparePage() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState('both');

  const differences = [
    {
      topic: 'Heart Size & Chamber Volume',
      normal: 'স্বাভাবিক আকার ও চারটি চেম্বারের মাপ সুষম থাকে।',
      pathology: 'রোগাক্রান্ত অবস্থায় হৃৎপিণ্ড বড় (Cardiomegaly) বা চেম্বার প্রসারিত হতে পারে।'
    },
    {
      topic: 'Myocardial Wall Thickness',
      normal: 'পেশির দেয়াল স্বাভাবিক পুরুত্বে থাকে এবং রক্ত প্রবাহ স্বাভাবিক থাকে।',
      pathology: 'উচ্চ চাপ বা রোগের কারণে দেয়াল অস্বাভাবিক পুরু (Hypertrophy) বা ক্ষতিগ্রস্ত হতে পারে।'
    },
    {
      topic: 'Clinical Function',
      normal: 'সঠিক ছন্দে পাম্প করে সারা শরীরে অক্সিজেনযুক্ত রক্ত পৌঁছে দেয়।',
      pathology: 'পাম্পিং ক্ষমতা কমে গিয়ে শ্বাসকষ্ট, ক্লান্তি বা হার্ট ফেইলিউরের ঝুঁকি তৈরি করে।'
    }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(circle at top, #131c31 0%, #090d16 60%, #05070c 100%)',
      color: '#f8fafc',
      padding: '26px 5%'
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        flexWrap: 'wrap', gap: '16px', marginBottom: '26px',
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
            Normal Heart vs. <span style={{ color: '#f87171' }}>Pathology Heart</span>
          </h1>
          <p style={{ margin: '5px 0 0 0', color: '#94a3b8', fontSize: '0.92rem' }}>
            মাউস দিয়ে ঘুরিয়ে স্বাভাবিক ও রোগাক্রান্ত হৃৎপিণ্ডের গঠন তুলনা করুন
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'both', label: 'Side-by-Side (দুটো একসাথে)' },
            { id: 'normal', label: 'Normal Heart' },
            { id: 'pathology', label: 'Pathology Heart' }
          ].map((btn) => (
            <button
              key={btn.id}
              onClick={() => setViewMode(btn.id)}
              style={{
                padding: '9px 16px',
                borderRadius: '10px',
                border: viewMode === btn.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.16)',
                background: viewMode === btn.id ? 'rgba(56, 189, 248, 0.18)' : 'rgba(255,255,255,0.04)',
                color: viewMode === btn.id ? '#7dd3fc' : '#cbd5e1',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: viewMode === 'both' ? 'repeat(auto-fit, minmax(330px, 1fr))' : 'minmax(320px, 760px)',
        justifyContent: viewMode === 'both' ? 'stretch' : 'center',
        gap: '22px',
        marginBottom: '30px'
      }}>
        {(viewMode === 'both' || viewMode === 'normal') && (
          <HeartViewport
            modelUrl="/models/heart_normal.glb"
            title="Normal Heart (স্বাভাবিক হৃৎপিণ্ড)"
            badge="NORMAL"
            accentColor="#4ade80"
            subtitle="Healthy anatomical structure"
          />
        )}
        {(viewMode === 'both' || viewMode === 'pathology') && (
          <HeartViewport
            modelUrl="/models/heart_pathology.glb"
            title="Pathology Heart (রোগাক্রান্ত হৃৎপিণ্ড)"
            badge="PATHOLOGY"
            accentColor="#f87171"
            subtitle="Diseased / altered cardiac structure"
          />
        )}
      </div>

      <div style={{
        background: 'rgba(15, 23, 42, 0.72)',
        border: '1px solid rgba(255,255,255,0.09)',
        borderRadius: '18px',
        padding: '20px'
      }}>
        <h2 style={{ margin: '0 0 14px 0', fontSize: '1.2rem' }}>মূল পার্থক্যসমূহ (Key Differences)</h2>
        <div style={{ display: 'grid', gap: '12px' }}>
          {differences.map((item, i) => (
            <div key={i} style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
              padding: '14px',
              borderRadius: '12px',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)'
            }}>
              <div style={{ fontWeight: 700, color: '#38bdf8' }}>{item.topic}</div>
              <div style={{ borderLeft: '3px solid #4ade80', paddingLeft: '10px', color: '#cbd5e1', fontSize: '0.9rem' }}>
                <strong style={{ color: '#4ade80', display: 'block', fontSize: '0.78rem' }}>Normal</strong>
                {item.normal}
              </div>
              <div style={{ borderLeft: '3px solid #f87171', paddingLeft: '10px', color: '#cbd5e1', fontSize: '0.9rem' }}>
                <strong style={{ color: '#f87171', display: 'block', fontSize: '0.78rem' }}>Pathology</strong>
                {item.pathology}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}