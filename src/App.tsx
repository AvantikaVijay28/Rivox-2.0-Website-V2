import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { MotionConfig } from 'motion/react';
import { ParticleTwinEngine } from './scene/ParticleTwinEngine';
import { OptionalExternalSceneSlot } from './components/kinetic/OptionalExternalSceneSlot';
import { TacticalCursor } from './components/kinetic/TacticalCursor';
import { Navbar } from './components/Navbar';
import { ScrollProgressRail } from './components/ScrollProgressRail';
import { OperatorLoginModal } from './components/OperatorLoginModal';
import { ConsoleHandoffView } from './components/ConsoleHandoffView';
import { HeroAct } from './sections/HeroAct';
import { IngestionAct } from './sections/IngestionAct';
import { TwinSensorsAct } from './sections/TwinSensorsAct';
import { CascadeAIAct } from './sections/CascadeAIAct';
import { EvacuationAct } from './sections/EvacuationAct';
import { SearchComputeAct } from './sections/SearchComputeAct';
import { LaunchCTAAct } from './sections/LaunchCTAAct';
import {
  ACTS,
  type AuthenticatedSession,
  type ComputeMode,
  type HazardRoomId,
  type ThreatSimMode,
} from './types/rivox';

export default function App() {
  const [sceneReady, setSceneReady] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeActIndex, setActiveActIndex] = useState(0);

  const [threatSimMode, setThreatSimMode] = useState<ThreatSimMode>('normal');
  const [activeHazardRoom, setActiveHazardRoom] = useState<HazardRoomId>('KITCHEN');
  const [computeMode, setComputeMode] = useState<ComputeMode>('distributed');
  const [scanTriggerCount, setScanTriggerCount] = useState(0);
  const [scanStatus, setScanStatus] = useState<'idle' | 'scanning' | 'complete'>('idle');

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [motionPaused, setMotionPaused] = useState(false);

  const [loginOpen, setLoginOpen] = useState(false);
  const [session, setSession] = useState<AuthenticatedSession | null>(null);
  const [showConsole, setShowConsole] = useState(false);
  const savedScrollYRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);
  const velocityRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.title = showConsole && session
      ? 'Operations Console | RIVOX 2.0'
      : 'RIVOX 2.0 — Spatial Surveillance & Particle-Physics Evacuation Engine';
  }, [showConsole, session]);

  // Lenis inertia smooth scroll synced cleanly with rAF + fallback native tracking
  useEffect(() => {
    if (showConsole) {
      velocityRef.current = 0;
      return;
    }

    const measureActiveAct = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(p);

      const midY = window.innerHeight * 0.45;
      let bestIdx = 0;
      let bestDist = Infinity;
      for (const act of ACTS) {
        const el = document.getElementById(act.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const centerDist = Math.abs(rect.top + rect.height / 2 - midY);
        if (centerDist < bestDist) {
          bestDist = centerDist;
          bestIdx = act.index;
        }
      }
      setActiveActIndex(bestIdx);
    };

    if (reducedMotion || motionPaused) {
      lenisRef.current = null;
      measureActiveAct();
      window.addEventListener('scroll', measureActiveAct, { passive: true });
      window.addEventListener('resize', measureActiveAct, { passive: true });
      return () => {
        window.removeEventListener('scroll', measureActiveAct);
        window.removeEventListener('resize', measureActiveAct);
      };
    }

    const lenis = new Lenis({
      duration: 1.18,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (instance) => {
      velocityRef.current = instance.velocity || 0;
      measureActiveAct();
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      velocityRef.current *= 0.92;
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    measureActiveAct();

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [showConsole, reducedMotion, motionPaused]);

  const handleSceneReady = useCallback(() => setSceneReady(true), []);
  const handleScanComplete = useCallback(() => setScanStatus('complete'), []);

  const handleInitiateScan = () => {
    setScanStatus('scanning');
    setScanTriggerCount((c) => c + 1);
    const target = document.getElementById('act-ingestion');
    if (target) {
      if (lenisRef.current && !reducedMotion && !motionPaused) {
        lenisRef.current.scrollTo(target, { duration: 1.25 });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    }
  };

  const handleRetriggerScan = () => {
    setScanStatus('scanning');
    setScanTriggerCount((c) => c + 1);
  };

  const handleAuthenticated = (nextSession: AuthenticatedSession) => {
    savedScrollYRef.current = window.scrollY;
    setSession(nextSession);
    setLoginOpen(false);
    setShowConsole(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLogout = () => {
    setShowConsole(false);
    setSession(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  };

  const handleBackToShowcase = () => {
    setShowConsole(false);
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollYRef.current, behavior: 'auto' });
    });
  };

  const motionDisabled = reducedMotion || motionPaused;

  if (showConsole && session) {
    return (
      <MotionConfig reducedMotion="user">
        <TacticalCursor enabled={!motionDisabled} />
        <ConsoleHandoffView
          session={session}
          initialHazardRoom={activeHazardRoom}
          onHazardRoomChange={setActiveHazardRoom}
          onLogout={handleLogout}
          onBackToShowcase={handleBackToShowcase}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-[100svh] bg-[#05070c] text-[#f4f6fb]">
        {/* Skip link */}
        <a href="#hero-heading" className="skip-link visually-hidden">
          Skip to main content
        </a>

        {/* Procedural subtle film grain */}
        <div className="film-grain" aria-hidden="true" />

        {/* Spring-damped desktop crosshair coordinate cursor */}
        <TacticalCursor enabled={!motionDisabled} />

        {/* Initial 3D hydration hairline bar */}
        <div
          className={`fixed top-[68px] inset-x-0 z-50 h-px pointer-events-none transition-opacity duration-500 ${
            sceneReady ? 'opacity-0' : 'opacity-100'
          }`}
          aria-hidden={sceneReady}
        >
          <div className="h-full bg-[#38bdf8] w-full motion-safe:animate-pulse" />
        </div>

        {/* 60,000-Particle Custom GLSL WebGL Engine (with optional local Spline/Rive seam) */}
        <OptionalExternalSceneSlot>
          <ParticleTwinEngine
            scrollProgress={scrollProgress}
            activeHazardRoom={activeHazardRoom}
            threatSimMode={threatSimMode}
            computeMode={computeMode}
            scanTriggerCount={scanTriggerCount}
            reducedMotion={reducedMotion}
            motionPaused={motionPaused}
            onReady={handleSceneReady}
            onScanComplete={handleScanComplete}
          />
        </OptionalExternalSceneSlot>

        {/* Minimal Swiss Editorial Header */}
        <Navbar
          activeActIndex={activeActIndex}
          motionPaused={motionPaused}
          onToggleMotion={() => setMotionPaused((p) => !p)}
          onOpenLogin={() => setLoginOpen(true)}
          session={session}
          onOpenConsole={() => {
            savedScrollYRef.current = window.scrollY;
            setShowConsole(true);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />

        {/* Subtle Left-Rail Act Progress */}
        <ScrollProgressRail activeActIndex={activeActIndex} scrollProgress={scrollProgress} />

        {/* 7-Act Borderless Swiss Scroll Narrative */}
        <main className="relative z-10">
          <HeroAct
            onInitiateScan={handleInitiateScan}
            onOpenLogin={() => setLoginOpen(true)}
            scanStatus={scanStatus}
          />

          <IngestionAct scanStatus={scanStatus} onRetriggerScan={handleRetriggerScan} />

          <TwinSensorsAct />

          <CascadeAIAct
            mode={threatSimMode}
            onModeChange={setThreatSimMode}
            reducedMotion={motionDisabled}
          />

          <EvacuationAct
            activeHazardRoom={activeHazardRoom}
            onSelectHazardRoom={setActiveHazardRoom}
          />

          <SearchComputeAct computeMode={computeMode} onComputeModeChange={setComputeMode} />

          <LaunchCTAAct
            onOpenLogin={() => setLoginOpen(true)}
            session={session}
            onOpenConsole={() => {
              savedScrollYRef.current = window.scrollY;
              setShowConsole(true);
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            velocityRef={velocityRef}
            reducedMotion={motionDisabled}
          />
        </main>

        {/* Role-Gated Native <dialog> Operator Login */}
        <OperatorLoginModal
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          onAuthenticated={handleAuthenticated}
        />
      </div>
    </MotionConfig>
  );
}
