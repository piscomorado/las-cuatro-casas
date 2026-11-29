import React, { useState } from 'react';
import { House } from '@lcch/engine';

import blueImg from '../assets/sovereigns_battle/sovereign_battle_blue.webp';
import amberImg from '../assets/sovereigns_battle/sovereign_battle_amber.webp';
import redImg from '../assets/sovereigns_battle/sovereign_battle_red.webp';
import greenImg from '../assets/sovereigns_battle/sovereign_battle_green.webp';
import savageGodsLogo from '../assets/savage_gods_logo.png';

interface ComicStartScreenProps {
  numHouses: 2 | 3 | 4;
  setNumHouses: (n: 2 | 3 | 4) => void;
  gameMode: 'pvp' | 'bot';
  setGameMode: (m: 'pvp' | 'bot') => void;
  humanHouse: House;
  setHumanHouse: (h: House) => void;
  botDifficulty: 'easy' | 'medium' | 'hard';
  setBotDifficulty: (d: 'easy' | 'medium' | 'hard') => void;
  onStartGame: (startingHouse?: House) => void;
  onOpenOnlineModal?: () => void;
  isInitialScreen?: boolean;
  onClose?: () => void;
}

interface HousePanelData {
  id: House;
  name: string;
  title: string;
  sub: string;
  img: string;
  themeColor: string;
  glowColor: string;
  borderColor: string;
  bgGradient: string;
}

const HOUSE_DATA: HousePanelData[] = [
  {
    id: 'red',
    name: 'Casa Roja',
    title: 'EL HERRERO FORJADOR',
    sub: 'Furia Ígnea & Jabalí de Guerra',
    img: redImg,
    themeColor: '#ef4444',
    glowColor: 'rgba(239, 68, 68, 0.45)',
    borderColor: 'border-red-500',
    bgGradient: 'from-red-950/90 via-slate-950/60 to-black/90',
  },
  {
    id: 'blue',
    name: 'Casa Azul',
    title: 'SEÑOR DE LAS MAREAS',
    sub: 'Tormenta Abisal & Serpientes Eléctricas',
    img: blueImg,
    themeColor: '#06b6d4',
    glowColor: 'rgba(6, 182, 212, 0.45)',
    borderColor: 'border-cyan-400',
    bgGradient: 'from-cyan-950/90 via-slate-950/60 to-black/90',
  },
  {
    id: 'green',
    name: 'Casa Verde',
    title: 'EMPERATRIZ FÚNGICA',
    sub: 'Esporas Tóxicas & Escarabajo Titán',
    img: greenImg,
    themeColor: '#22c55e',
    glowColor: 'rgba(34, 197, 94, 0.45)',
    borderColor: 'border-emerald-500',
    bgGradient: 'from-emerald-950/90 via-slate-950/60 to-black/90',
  },
  {
    id: 'amber',
    name: 'Casa Ámbar',
    title: 'COLOSO DE BASALTO',
    sub: 'Magma Ancestral & Dragón Sísmico',
    img: amberImg,
    themeColor: '#f59e0b',
    glowColor: 'rgba(245, 158, 11, 0.45)',
    borderColor: 'border-amber-500',
    bgGradient: 'from-amber-950/90 via-slate-950/60 to-black/90',
  },
];

export const ComicStartScreen: React.FC<ComicStartScreenProps> = ({
  numHouses,
  setNumHouses,
  gameMode,
  setGameMode,
  humanHouse: _humanHouse,
  setHumanHouse,
  botDifficulty,
  setBotDifficulty,
  onStartGame,
  onOpenOnlineModal,
  isInitialScreen = true,
  onClose,
}) => {
  // Track explicitly chosen sovereign/character to start with
  const [selectedStartingHouse, setSelectedStartingHouse] = useState<House | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Check if a house is active given current numHouses
  const isHouseActive = (houseId: House) => {
    if (numHouses === 2) return houseId === 'red' || houseId === 'blue';
    if (numHouses === 3) return houseId === 'red' || houseId === 'blue' || houseId === 'green';
    return true;
  };

  const handleHouseClick = (houseId: House) => {
    if (!isHouseActive(houseId)) return;
    setSelectedStartingHouse(houseId);
    setHumanHouse(houseId);
  };

  const handleCopyInvite = () => {
    if (onOpenOnlineModal) {
      onOpenOnlineModal();
    } else {
      navigator.clipboard?.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white select-none overflow-hidden font-sans">
      {/* 4 BATTLE PANELS: Responsive Layout */}
      <div className="relative flex-1 w-full grid grid-cols-2 md:grid-cols-4 h-full overflow-hidden">
        {HOUSE_DATA.map((house) => {
          const active = isHouseActive(house.id);
          const isSelected = selectedStartingHouse === house.id && active;

          return (
            <div
              key={house.id}
              onClick={() => handleHouseClick(house.id)}
              className={`relative h-full flex flex-col justify-end overflow-hidden transition-all duration-500 group border-r border-b md:border-b-0 border-slate-900/60 ${
                active ? 'cursor-pointer opacity-100' : 'opacity-30 grayscale contrast-125'
              }`}
            >
              {/* Full Bleed Background Image */}
              <img
                src={house.img}
                alt={house.name}
                className={`absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out ${
                  active ? 'group-hover:scale-105' : 'scale-100'
                }`}
                loading="eager"
              />

              {/* Dynamic Vignette / Comic Tint */}
              <div
                className={`absolute inset-0 bg-gradient-to-t ${house.bgGradient} transition-opacity duration-300 ${
                  active ? 'opacity-75 group-hover:opacity-60' : 'opacity-95'
                }`}
              />

              {/* Lightning / Energy Aura on Hover or Selected */}
              {active && (
                <div
                  className={`absolute inset-0 transition-opacity duration-500 pointer-events-none ${
                    isSelected ? 'opacity-100 ring-4 ring-inset ring-amber-400' : 'opacity-0 group-hover:opacity-100'
                  }`}
                  style={{
                    boxShadow: `inset 0 0 60px ${house.glowColor}, inset 0 -40px 80px ${house.glowColor}`,
                  }}
                />
              )}

              {/* Badge when selected */}
              {isSelected && (
                <div className="absolute top-4 right-4 z-10 pointer-events-none animate-bounce">
                  <span className="text-[11px] tracking-wider uppercase font-black text-slate-950 bg-amber-400 px-3 py-1 rounded-md border border-white shadow-[0_0_15px_rgba(251,191,36,0.8)]">
                    ⭐ SELECCIONADO
                  </span>
                </div>
              )}

              {/* Bottom Character Info */}
              <div className="relative z-10 p-3.5 sm:p-4 md:p-5 pb-5 bg-gradient-to-t from-black via-black/80 to-transparent">
                <h4
                  className="font-black text-sm md:text-base lg:text-lg tracking-wider uppercase drop-shadow-md leading-tight"
                  style={{ color: active ? house.themeColor : '#94a3b8' }}
                >
                  {house.title}
                </h4>
                <p className="text-[10px] md:text-xs text-slate-300 font-medium tracking-wide mt-0.5 line-clamp-1 drop-shadow">
                  {house.sub}
                </p>

                {/* Quick select indicator in bot mode */}
                {gameMode === 'bot' && active && (
                  <div className="mt-1.5 flex items-center gap-1.5">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full transition-transform ${
                        isSelected ? 'scale-125' : 'opacity-40'
                      }`}
                      style={{ backgroundColor: house.themeColor }}
                    />
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {isSelected ? 'Juegas con este Soberano' : 'Clic para jugar'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* FLOATING COMIC CONTROL CONSOLE (Bottom Dock) */}
      <div className="relative z-20 w-full bg-slate-950/95 border-t-2 border-slate-800 backdrop-blur-xl px-4 py-3 md:py-3.5 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Logo Original de Savage Gods & Close Button */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center">
              <img
                src={savageGodsLogo}
                alt="Savage Gods"
                className="h-10 sm:h-12 md:h-14 w-auto object-contain filter drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] drop-shadow-[0_2px_14px_rgba(245,158,11,0.35)]"
              />
            </div>

            {!isInitialScreen && onClose && (
              <button
                onClick={onClose}
                className="text-slate-400 hover:text-white px-2 py-1 text-xs rounded bg-slate-800 border border-slate-700"
              >
                ✕ Volver
              </button>
            )}
          </div>

          {/* Sequential Options Container: 1. Casas -> 2. Modo & Invitar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full md:w-auto">
            {/* 1. Number of Houses */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner">
              <span className="text-[10px] font-bold text-slate-400 uppercase px-2 hidden sm:inline">
                Casas:
              </span>
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  onClick={() => {
                    setNumHouses(count);
                    // If current selection is deactivated by reducing count, reset
                    if (count === 2 && (selectedStartingHouse === 'green' || selectedStartingHouse === 'amber')) {
                      setSelectedStartingHouse(null);
                    } else if (count === 3 && selectedStartingHouse === 'amber') {
                      setSelectedStartingHouse(null);
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    numHouses === count
                      ? 'bg-amber-500 text-slate-950 font-black shadow-lg scale-105'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {count} Casas
                </button>
              ))}
            </div>

            {/* 2. Game Mode & Invitar a tus amigos box */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner">
              <button
                onClick={() => setGameMode('pvp')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  gameMode === 'pvp'
                    ? 'bg-indigo-600 text-white font-black shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>👥</span>
                <span>PVP Local</span>
              </button>

              <button
                onClick={() => setGameMode('bot')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                  gameMode === 'bot'
                    ? 'bg-indigo-600 text-white font-black shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🤖</span>
                <span>Vs Bots</span>
              </button>

              {/* Bot Difficulty Selector (Inline when Bot mode) */}
              {gameMode === 'bot' && (
                <div className="flex items-center ml-1 pl-1 border-l border-slate-800 animate-fade-in">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setBotDifficulty(diff)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold capitalize transition-all ${
                        botDifficulty === diff
                          ? 'bg-emerald-600 text-white font-black shadow-md'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {diff === 'easy' ? 'Fácil' : diff === 'medium' ? 'Media' : 'Calibrada'}
                    </button>
                  ))}
                </div>
              )}

              {/* Integrated "Invita a tus amigos" with copy/online icon */}
              <button
                onClick={handleCopyInvite}
                title="Invita a tus amigos a jugar Online"
                className="ml-1 px-3 py-1.5 rounded-lg border border-sky-500/40 bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm"
              >
                <span>📋</span>
                <span className="whitespace-nowrap">
                  {copiedLink ? '¡Enlace copiado!' : 'Invita a tus amigos'}
                </span>
              </button>
            </div>
          </div>

          {/* 3. Action Launch Area: Shows flaming V seal when not chosen yet, turns into button when chosen */}
          <div className="w-full md:w-auto flex items-center justify-end min-h-[44px]">
            {selectedStartingHouse ? (
              <button
                onClick={() => {
                  onStartGame(selectedStartingHouse);
                }}
                className="w-full md:w-auto px-8 py-2.5 rounded-xl text-xs md:text-sm uppercase tracking-wider font-black transition-all transform flex items-center justify-center gap-2 whitespace-nowrap bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-[0_0_30px_rgba(245,158,11,0.8)] cursor-pointer active:scale-95 animate-fade-in"
              >
                <span>⚔️</span>
                <span>¡ENTRAR A LA BATALLA!</span>
              </button>
            ) : (
              <div
                className="flex items-center gap-2.5 px-4 py-1.5 rounded-xl bg-slate-900/80 border border-amber-500/30 text-amber-300 shadow-inner group transition-all"
                title="Toca cualquiera de las 4 ilustraciones para elegir con qué Soberano empezar"
              >
                <div className="relative w-8 h-8 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-amber-500/20 blur-md animate-pulse" />
                  <img
                    src="/assets/savage_gods_v_flame.png"
                    alt="Sello Savage Gods"
                    className="w-7 h-7 object-contain animate-flame-breathing filter drop-shadow-[0_0_8px_rgba(245,158,11,0.7)]"
                  />
                </div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-slate-300 whitespace-nowrap">
                  Elige tu Soberano
                </span>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
