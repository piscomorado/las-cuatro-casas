import React, { useEffect, useState } from 'react';
import savageGodsLogo from '../assets/savage_gods_logo.png';
import '../assets/flame_animations.css';
import { startVfxPreloading } from '../utils/vfxSpriteCache';

interface LoadingScreenProps {
  onLoaded?: () => void;
  minDurationMs?: number;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onLoaded,
  minDurationMs = 2800,
}) => {
  // Phase 1: Full "Savage Gods" Logo (0 - 1.4s)
  // Phase 2: Transición a la 'V' con fuego incandescente parpadeante (1.4s - fin)
  const [stage, setStage] = useState<'logo' | 'v_flame'>('logo');
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    // Begin preloading all 6x5 mobile-safe combat & fatality spritesheets immediately
    startVfxPreloading();

    // Switch from full logo to V with flame after 1.3 seconds
    const switchTimer = setTimeout(() => {
      setStage('v_flame');
    }, 1300);

    // Fade out and finish loading after minDurationMs
    const finishTimer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        if (onLoaded) onLoaded();
      }, 500);
    }, minDurationMs);

    return () => {
      clearTimeout(switchTimer);
      clearTimeout(finishTimer);
    };
  }, [minDurationMs, onLoaded]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-black select-none transition-opacity duration-700 overflow-hidden ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Background Volcanic Vignette */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(180,83,9,0.18)_0%,transparent_70%)] pointer-events-none" />

      {/* Main Logo Showcase Container */}
      <div className="relative flex items-center justify-center w-72 h-56 sm:w-96 sm:h-72">
        {/* STAGE 1: Full Savage Gods Logo */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            stage === 'logo'
              ? 'opacity-100 scale-100 filter drop-shadow-[0_0_25px_rgba(245,158,11,0.5)]'
              : 'opacity-0 scale-95 pointer-events-none'
          }`}
        >
          <img
            src={savageGodsLogo}
            alt="Savage Gods"
            className="w-full h-full object-contain"
          />
        </div>

        {/* STAGE 2: La 'V' con el Fuego Incandescente */}
        <div
          className={`absolute inset-0 flex items-center justify-center transition-all duration-700 ${
            stage === 'v_flame'
              ? 'opacity-100 scale-100'
              : 'opacity-0 scale-110 pointer-events-none'
          }`}
        >
          {/* Flame Glow Aura */}
          <div className="absolute w-44 h-44 rounded-full bg-amber-500/20 blur-3xl pointer-events-none animate-pulse" />

          {/* V-Flame Graphic with breathing and flickering incandescent flame animation */}
          <img
            src="/assets/savage_gods_v_flame.png"
            alt="V de Savage Gods en Llamas"
            className="w-48 sm:w-60 h-48 sm:h-60 object-contain animate-flame-breathing"
          />
        </div>
      </div>

      {/* Caption text requested by user */}
      <div className="relative mt-8 text-center px-4 z-10">
        <p className="font-bold text-sm sm:text-base md:text-lg tracking-wider text-amber-400 uppercase animate-text-glow">
          "Espera un momento, estamos cargando toda nuestra furia"
        </p>

        {/* Subtle loading bar indicator */}
        <div className="w-56 sm:w-72 h-1.5 bg-slate-900 border border-amber-500/30 rounded-full mx-auto mt-4 overflow-hidden shadow-inner">
          <div className="h-full bg-gradient-to-r from-amber-600 via-amber-400 to-orange-500 rounded-full animate-[pulse_1.2s_ease-in-out_infinite]" style={{ width: '100%' }} />
        </div>
      </div>
    </div>
  );
};
