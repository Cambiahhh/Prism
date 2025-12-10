import React, { useState, useEffect } from 'react';
import { PrismWord } from '../types';
import { saveItem } from '../services/storage';
import { generateSpeech, playRawAudio } from '../services/gemini';

interface RevealCardProps {
  data: PrismWord;
  imageUrl: string;
  hue: number;
  turbulence: number;
  onClose: () => void;
  onSave: () => void;
}

const RevealCard: React.FC<RevealCardProps> = ({ data, imageUrl, hue, turbulence, onClose, onSave }) => {
  const [startY, setStartY] = useState<number | null>(null);
  const [offsetY, setOffsetY] = useState(0);
  const [isSaved, setIsSaved] = useState(false);
  const [visible, setVisible] = useState(false);
  const [definitionRevealed, setDefinitionRevealed] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startY === null) return;
    const currentY = e.touches[0].clientY;
    setOffsetY(currentY - startY);
  };

  const handleTouchEnd = () => {
    if (Math.abs(offsetY) > 80) {
      if (offsetY < -50) {
        handleSave();
      } else {
        onClose();
      }
    } else {
      setOffsetY(0);
    }
    setStartY(null);
  };

  const handleSave = () => {
    if (isSaved) return;
    saveItem({
      ...data,
      id: crypto.randomUUID(),
      imageUrl,
      createdAt: Date.now(),
      hue,
      turbulence
    });
    setIsSaved(true);
    setTimeout(() => {
        onSave();
    }, 1200);
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = imageUrl;
    link.download = `prism-${data.word.toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const playPronunciation = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loadingAudio) return;
    setLoadingAudio('word');
    try {
        const audioBase64 = await generateSpeech(data.word + ".", 'Fenrir');
        await playRawAudio(audioBase64);
    } catch (error) {
        console.error("Audio error", error);
    } finally {
        setLoadingAudio(null);
    }
  };

  const playDefinition = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loadingAudio) return;
    setLoadingAudio('def');
    try {
        const audioBase64 = await generateSpeech(data.definition, 'Kore');
        await playRawAudio(audioBase64);
    } catch (error) {
        console.error("Audio error", error);
    } finally {
        setLoadingAudio(null);
    }
  };

  const revealDefinition = (e: React.MouseEvent) => {
      e.stopPropagation();
      setDefinitionRevealed(true);
  };

  return (
    <div 
      className={`absolute inset-0 z-50 overflow-hidden bg-black transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 ease-out"
        style={{ 
          backgroundImage: `url(${imageUrl})`,
          transform: `scale(${isSaved ? 1.05 : 1.1}) translateY(${offsetY * 0.1}px)`,
          filter: isSaved ? 'grayscale(100%) brightness(0.4)' : 'brightness(0.8)'
        }}
      />
      
      {/* Cinematic Gradient */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent transition-opacity duration-500 ${isSaved ? 'opacity-0' : 'opacity-100'}`} />

      {/* Content */}
      <div 
        className={`absolute inset-0 flex flex-col justify-end pb-[max(40px,env(safe-area-inset-bottom))] px-8 transform transition-transform duration-500`}
        style={{ transform: `translateY(${offsetY * 0.3}px)` }}
      >
        <div className={`transition-all duration-500 ${isSaved ? 'opacity-0 translate-y-10' : 'opacity-100'}`}>
          
          {/* Header Info */}
          <div className="flex items-center space-x-4 mb-6 opacity-80">
             <div className="h-[1px] w-12 bg-white/50"></div>
             <span className="font-cinzel text-xs tracking-[0.2em] uppercase text-white">{data.language}</span>
          </div>

          {/* Word & Pronunciation */}
          <div className="mb-8 relative">
            <h1 
                className="font-serif-display text-6xl md:text-8xl text-transparent bg-clip-text bg-gradient-to-r from-white to-white/70 mb-2 leading-[0.9] tracking-tight cursor-pointer"
                onClick={revealDefinition}
            >
              {data.word}
            </h1>
            
            <div 
                className="inline-flex items-center space-x-2 mt-4 px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm cursor-pointer hover:bg-white/10 transition-colors"
                onClick={playPronunciation}
            >
               <span className="font-mono text-sm text-white/80">{data.pronunciation}</span>
               <svg className={`w-3 h-3 text-white/60 ${loadingAudio === 'word' ? 'animate-pulse' : ''}`} viewBox="0 0 24 24" fill="currentColor">
                 <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
               </svg>
            </div>
          </div>

          {/* Definition */}
          <div 
            className={`relative mb-12 transition-all duration-700 cursor-pointer ${definitionRevealed ? 'opacity-100 blur-0' : 'opacity-60 blur-sm'}`}
            onClick={definitionRevealed ? playDefinition : revealDefinition}
          >
             <p className="font-serif-display italic text-2xl md:text-3xl text-white leading-relaxed">
               "{data.definition}"
             </p>
             {!definitionRevealed && (
                 <div className="absolute top-0 left-0 text-xs font-mono uppercase tracking-widest text-white/40">Tap to Reveal Meaning</div>
             )}
          </div>
          
          {/* Footer Controls */}
          <div className="flex justify-between items-end border-t border-white/10 pt-6">
             <button 
                onClick={handleDownload}
                className="flex items-center space-x-2 text-xs font-mono uppercase tracking-widest text-white/60 hover:text-white transition-colors group"
             >
                 <span className="group-hover:underline">Save Artifact</span>
                 <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
             </button>

             <div className="flex flex-col items-end space-y-1 text-[10px] font-mono uppercase tracking-widest text-white/30">
                 <span>Swipe Up to Keep</span>
                 <span>Swipe Down to Release</span>
             </div>
          </div>
        </div>
      </div>
      
      {/* Saved Animation Overlay */}
      <div className={`absolute inset-0 flex flex-col items-center justify-center pointer-events-none transition-all duration-700 ${isSaved ? 'opacity-100 backdrop-blur-md' : 'opacity-0'}`}>
        <div className="relative">
           <div className="absolute inset-0 bg-white/20 blur-xl rounded-full animate-pulse" />
           <div className="relative w-24 h-24 border border-white/50 rounded-full flex items-center justify-center">
             <span className="font-cinzel text-sm tracking-[0.3em] text-white">KEPT</span>
           </div>
        </div>
      </div>
    </div>
  );
};

export default RevealCard;
