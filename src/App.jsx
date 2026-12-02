import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import Scene from './Scene.jsx';
import { OverlayCards } from './OverlayCards.jsx';
import { watch as watchSfx } from './sfx.jsx';
watchSfx(); // sound effects follow the store; see src/sfx.jsx
import { useStore, live } from './store.js';
import { Stepper, Explainer, Chat, StalePrompt, Phone, ServerView, Minimap, CommandBar, NavCard, Result, Intro, Anchors, Profile, BuildPanel, BuildToolbar, PovBadge, PovTransition, RobotHUD, GraspScene, PhonePointers, Welcome, NavControls } from './UI.jsx';

const FP = ['enter', 'command', 'result'];
const ARROWS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
live.keys = new Set();

function useDragLook() {
  const drag = useRef(null);
  const st = () => useStore.getState(); const navCam = () => st().stage === 'nav' && st().navView !== 'orbit';
  const can = () => (FP.includes(st().stage) || (st().stage === 'scan' && st().scanPhase !== 'record') || navCam()) && !st().build;
  return {
    onPointerDown: e => { if (!can() || e.target.tagName !== 'CANVAS') return; drag.current = [e.clientX, e.clientY]; },
    onPointerMove: e => { if (!drag.current) return; const [x, y] = drag.current; const dx = (e.clientX - x), dy = (e.clientY - y); drag.current = [e.clientX, e.clientY];
      if (navCam()) { const L = live.navLook || (live.navLook = { yaw: 0, pitch: 0, fov: 0 }); L.yaw = Math.max(-1.6, Math.min(1.6, L.yaw + dx * 0.005)); L.pitch = Math.max(-0.7, Math.min(0.9, L.pitch + dy * 0.004)); return; }
      live.yaw += dx * 0.006; live.pitch = Math.max(-1.1, Math.min(0.5, live.pitch + dy * 0.004)); },
    onWheel: e => { if (!navCam() || e.target.tagName !== 'CANVAS') return; const L = live.navLook || (live.navLook = { yaw: 0, pitch: 0, fov: 0 }); L.fov = Math.max(-10, Math.min(45, L.fov - e.deltaY * 0.03)); },
    onPointerUp: () => (drag.current = null), onPointerLeave: () => (drag.current = null),
    onClick: e => { if (useStore.getState().build && e.target.tagName === 'CANVAS') live.buildClick?.(); },
  };
}

export default function App() {
  const s = useStore();
  useEffect(() => { if (window.innerWidth < 1024) useStore.setState({ sidebarOpen: false, sheet: 'peek' }); }, []);
  useEffect(() => {
    const onKey = e => {
      if (e.target.tagName === 'INPUT') return;
      const st = useStore.getState();
      if (st.build && (e.key === 'r' || e.key === 'R')) { st.rotate(); return; }
      if (st.build && e.key === 'Escape') { st.setBuild({ placing: null, selected: null }); return; }
      if (st.build && (e.key === 'Delete' || e.key === 'Backspace')) { st.deleteSelected(); return; }
      if (ARROWS.includes(e.key)) { live.keys.add(e.key); e.preventDefault(); }
    };
    const onUp = e => live.keys.delete(e.key);
    const clear = () => live.keys.clear();
    window.addEventListener('keydown', onKey); window.addEventListener('keyup', onUp); window.addEventListener('blur', clear);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onUp); window.removeEventListener('blur', clear); };
  }, []);
  const look = useDragLook();
  const prof = s.roomId && !['overview', 'server'].includes(s.stage) && !s.build;
  return (
    <div className={`app ${prof ? 'has-profile' : ''} ${s.build ? 'building' : ''} stage-${s.stage} ${s.sidebarOpen ? 'side-open' : 'side-closed'} sheet-${s.sheet}`}>
      <div className="stagearea" {...look}>
        <Canvas shadows dpr={[1, 1.75]} gl={{ antialias: true }}>
          <Scene />
        </Canvas>
        <RobotHUD />
        <Anchors />
        <Stepper />
        <PovBadge />
        <Intro />
        <Minimap />
        <Phone />
        <PhonePointers />
        <Profile />
        <div className="bottom"><NavCard /><NavControls /><Chat /><CommandBar /><Result /></div>
        <GraspScene />
        <BuildToolbar />
        <BuildPanel />
        <ServerView />
        <OverlayCards mode="stage" />
        <StalePrompt />
        <PovTransition />
      </div>
      <Explainer />
      <Welcome />
    </div>
  );
}
