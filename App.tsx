import React, { useState, useRef, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import Orb from './components/Orb';
import RevealCard from './components/RevealCard';
import Collection from './components/Collection';
import { generatePrismWord, generatePrismImage } from './services/gemini';
import { AppState, PrismWord } from './types';

const LONG_PRESS_DURATION = 1500;

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.ONBOARDING);
  const [hue, setHue] = useState(0.6);
  const [turbulence, setTurbulence] = useState(0.2);
  const [loadingText, setLoadingText] = useState("");
  const [generatedData, setGeneratedData] = useState<PrismWord | null>(null);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  
  // Interaction State
  const [cursor, setCursor] = useState<{ x: number, y: number, active: boolean }>({ x: 0, y: 0, active: false });
  const [progress, setProgress] = useState(0);
  
  const longPressStartTime = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Dynamic Labels based on state
  const hueLabel = useMemo(() => {
      const h = hue * 360;
      if (h < 20) return "Vermilion";
      if (h < 45) return "Amber";
      if (h < 70) return "Gold";
      if (h < 150) return "Veridian";
      if (h < 200) return "Cyan";
      if (h < 260) return "Sapphire";
      if (h < 300) return "Indigo";
      return "Magenta";
  }, [hue]);

  const turbulenceLabel = useMemo(() => {
      if (turbulence < 0.2) return "Stillness";
      if (turbulence < 0.5) return "Ripple";
      if (turbulence < 0.8) return "Current";
      return "Tempest";
  }, [turbulence]);

  // Handle Long Press Animation Loop
  const updateProgress = () => {
    if (longPressStartTime.current) {
      const elapsed = Date.now() - longPressStartTime.current;
      const newProgress = Math.min(elapsed / LONG_PRESS_DURATION, 1);
      setProgress(newProgress);

      if (newProgress < 1) {
        animationFrameRef.current = requestAnimationFrame(updateProgress);
      } else {
        triggerGeneration();
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    if (appState !== AppState.TUNER) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    setCursor({ x: clientX, y: clientY, active: true });
    updateValues(clientX, clientY);

    // Start Long Press
    longPressStartTime.current = Date.now();
    animationFrameRef.current = requestAnimationFrame(updateProgress);
  };

  const handleTouchMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (appState !== AppState.TUNER || !cursor.active) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;

    setCursor(prev => ({ ...prev, x: clientX, y: clientY }));
    updateValues(clientX, clientY);
  };

  const handleTouchEnd = () => {
    setCursor(prev => ({ ...prev, active: false }));
    
    // Reset Long Press
    longPressStartTime.current = null;
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setProgress(0);
  };

  const updateValues = (x: number, y: number) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    setHue(Math.max(0, Math.min(1, x / width)));
    setTurbulence(Math.max(0, Math.min(1, 1 - (y / height))));
  };

  const triggerGeneration = async () => {
    handleTouchEnd();
    setAppState(AppState.GENERATING);
    setLoadingText("Navigating the void...");
    
    try {
      const wordData = await generatePrismWord(hue, turbulence);
      setGeneratedData(wordData);
      setLoadingText("Manifesting form...");
      
      const imageUrl = await generatePrismImage(wordData.visualPrompt);
      setGeneratedImage(imageUrl);
      
      setTimeout(() => setAppState(AppState.REVEAL), 500);

    } catch (error: any) {
      console.error(error);
      setAppState(AppState.TUNER);
      alert("The signal was lost. Please try again.");
    }
  };

  const reset = () => {
    setGeneratedData(null);
    setGeneratedImage(null);
    setAppState(AppState.TUNER);
  };

  return (
    <div 
      className="relative w-full h-[100dvh] bg-[#050505] text-white overflow-hidden select-none font-sans"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleTouchStart}
      onMouseMove={handleTouchMove}
      onMouseUp={handleTouchEnd}
    >
      {/* 3D Background */}
      <div className={`absolute inset-0 transition-all duration-1000 ease-in-out ${appState === AppState.REVEAL ? 'opacity-0 scale-110 blur-xl' : 'opacity-100 scale-100 blur-0'}`}>
        <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 2]}>
          <ambientLight intensity={0.4} />
          <pointLight position={[10, 10, 10]} intensity={1.5} color="#fff0ff" />
          <pointLight position={[-10, -10, -5]} intensity={0.5} color="#4040ff" />
          <Orb hue={hue} turbulence={turbulence} />
        </Canvas>
      </div>

      {/* Intro Screen */}
      {appState === AppState.ONBOARDING && (
        <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 animate-fade-in-up">
           <h1 className="font-cinzel text-5xl mb-2 text-white tracking-widest">PRISM</h1>
           <p className="font-serif-display text-white/50 mb-12 italic text-lg tracking-wide">The Emotional Tuner</p>
           
           <button 
             onClick={(e) => { e.stopPropagation(); setAppState(AppState.TUNER); }}
             className="px-8 py-3 bg-white/10 border border-white/20 rounded-full hover:bg-white/20 transition-all tracking-[0.2em] text-xs font-mono"
           >
             ENTER
           </button>
        </div>
      )}

      {/* Tuner Interface */}
      {appState === AppState.TUNER && (
        <>
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 p-6 pt-[max(20px,env(safe-area-inset-top))] flex justify-between items-center pointer-events-none">
             <div className="flex flex-col opacity-80">
                <span className="font-cinzel text-xs text-white/50 tracking-widest">Aura</span>
                <span className="font-serif-display text-2xl transition-all duration-300">{hueLabel}</span>
             </div>
             
             <button 
               onClick={(e) => { e.stopPropagation(); setAppState(AppState.COLLECTION); }}
               className="pointer-events-auto w-10 h-10 rounded-full glass flex items-center justify-center hover:bg-white/20 transition-colors"
             >
               <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                 <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                 <line x1="3" y1="9" x2="21" y2="9"></line>
                 <line x1="9" y1="21" x2="9" y2="9"></line>
               </svg>
             </button>
          </div>

          {/* Footer */}
          <div className="absolute bottom-0 left-0 right-0 p-8 pb-[max(40px,env(safe-area-inset-bottom))] flex justify-between items-end pointer-events-none">
             <div className="flex flex-col opacity-80">
               <span className="font-cinzel text-xs text-white/50 tracking-widest">Flux</span>
               <span className="font-serif-display text-2xl transition-all duration-300">{turbulenceLabel}</span>
             </div>
             
             {!cursor.active && (
                <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 text-center animate-pulse">
                  <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/40">Touch & Hold to Crystallize</p>
                </div>
             )}
          </div>

          {/* Cursor UI */}
          {cursor.active && (
            <div 
              className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-1/2 z-30 mix-blend-screen"
              style={{ left: cursor.x, top: cursor.y }}
            >
              <div className="relative flex items-center justify-center">
                 {/* Progress Ring */}
                 <svg className="w-32 h-32 -rotate-90">
                   <circle
                     cx="64" cy="64" r="60"
                     stroke="white" strokeWidth="1" fill="none" opacity="0.2"
                   />
                   <circle
                     cx="64" cy="64" r="60"
                     stroke="white" strokeWidth="2" fill="none"
                     strokeDasharray="377"
                     strokeDashoffset={377 - (377 * progress)}
                     className="transition-all duration-75 ease-linear"
                   />
                 </svg>
                 <div className="absolute w-2 h-2 bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.8)]" />
              </div>
            </div>
          )}
        </>
      )}

      {/* Loading */}
      {appState === AppState.GENERATING && (
        <div className="absolute inset-0 z-40 bg-black/90 flex flex-col items-center justify-center">
           <div className="font-cinzel text-xl text-white tracking-[0.2em] animate-pulse mb-4">{loadingText}</div>
           <div className="w-48 h-[1px] bg-white/20 overflow-hidden">
             <div className="w-full h-full bg-white animate-progress-indeterminate origin-left" />
           </div>
        </div>
      )}

      {/* Results */}
      {appState === AppState.REVEAL && generatedData && generatedImage && (
        <RevealCard 
          data={generatedData}
          imageUrl={generatedImage}
          hue={hue}
          turbulence={turbulence}
          onClose={reset}
          onSave={reset}
        />
      )}

      {/* Collection */}
      {appState === AppState.COLLECTION && (
        <Collection onBack={() => setAppState(AppState.TUNER)} />
      )}

      <style>{`
        @keyframes progress-indeterminate {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(0); }
          100% { transform: translateX(100%); }
        }
        .animate-progress-indeterminate {
          animation: progress-indeterminate 1.5s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default App;
