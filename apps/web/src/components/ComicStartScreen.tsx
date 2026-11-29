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
  // Modal state: emerges only after clicking a Sovereign
  const [selectedHouseForModal, setSelectedHouseForModal] = useState<House | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Check if a house is active given current numHouses
  const isHouseActive = (houseId: House) => {
    if (numHouses === 2) return houseId === 'red' || houseId === 'blue';
    if (numHouses === 3) return houseId === 'red' || houseId === 'blue' || houseId === 'green';
    return true;
  };

  // Clicking any active Sovereign directly opens the Battle Confirmation Modal
  const handleSelectSovereign = (houseId: House) => {
    if (!isHouseActive(houseId)) return;
    setHumanHouse(houseId);
    setSelectedHouseForModal(houseId);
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

  const selectedData = selectedHouseForModal
    ? HOUSE_DATA.find((h) => h.id === selectedHouseForModal)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white select-none overflow-hidden font-sans">
      {/* 4 BATTLE PANELS: Full Bleed Responsive Layout */}
      <div className="relative flex-1 w-full grid grid-cols-2 md:grid-cols-4 h-full overflow-hidden">
        {HOUSE_DATA.map((house) => {
          const active = isHouseActive(house.id);

          return (
            <div
              key={house.id}
              onClick={() => handleSelectSovereign(house.id)}
              className={`relative h-full flex flex-col justify-end overflow-hidden transition-all duration-500 group border-r border-b md:border-b-0 border-slate-900/60 ${
                active ? 'cursor-pointer opacity-100 hover:brightness-110' : 'opacity-30 grayscale contrast-125'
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
                  active ? 'opacity-75 group-hover:opacity-55' : 'opacity-95'
                }`}
              />

              {/* Energy Aura on Hover */}
              {active && (
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{
                    boxShadow: `inset 0 0 60px ${house.glowColor}, inset 0 -40px 80px ${house.glowColor}`,
                  }}
                />
              )}

              {/* Bottom Character Info */}
              <div className="relative z-10 p-3.5 sm:p-4 md:p-5 pb-5 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none">
                <h4
                  className="font-black text-sm md:text-base lg:text-lg tracking-wider uppercase drop-shadow-md leading-tight"
                  style={{ color: active ? house.themeColor : '#94a3b8' }}
                >
                  {house.title}
                </h4>
                <p className="text-[10px] md:text-xs text-slate-300 font-medium tracking-wide mt-0.5 line-clamp-1 drop-shadow">
                  {house.sub}
                </p>

                {active && (
                  <div className="mt-1.5 flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                    <span
                      className="inline-block w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]"
                      style={{ backgroundColor: house.themeColor, color: house.themeColor }}
                    />
                    <span className="text-[10px] text-slate-300 font-semibold tracking-wide">
                      Clic para elegir e iniciar batalla
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* FLOATING COMIC CONTROL CONSOLE (Clean Bottom Dock: No buttons, no seals) */}
      <div className="relative z-20 w-full bg-slate-950/95 border-t-2 border-slate-800 backdrop-blur-xl px-4 py-3 md:py-3.5 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Logo Original de Savage Gods */}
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

          {/* Options Container: Casas -> Modo & Invitar */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 w-full md:w-auto">
            {/* Number of Houses */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner">
              <span className="text-[10px] font-bold text-slate-400 uppercase px-2 hidden sm:inline">
                Casas:
              </span>
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  onClick={() => setNumHouses(count)}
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

            {/* Game Mode & Invitar a tus amigos box */}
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

          {/* Right helper instruction (Clean, no buttons) */}
          <div className="hidden md:flex items-center text-xs text-slate-400 font-medium">
            <span className="text-amber-400 font-bold mr-1.5">⚡</span>
            <span>Toca a tu Soberano para entrar a la batalla</span>
          </div>

        </div>
      </div>

      {/* MODAL EMERGENTE: APARECE TRAS ELEGIR EL SOBERANO CON EL SELLO CON LA V DE FUEGO COMO FONDO COMPLETO */}
      {selectedHouseForModal && selectedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md bg-black border-2 border-amber-500/60 rounded-3xl p-6 sm:p-7 shadow-[0_0_70px_rgba(245,158,11,0.5)] flex flex-col items-center text-center overflow-hidden min-h-[420px] justify-between">
            
            {/* SELLO DE FONDO COMPLETO (Full background cover) */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
              <img
                src="/assets/battle_seal_animated.webp"
                alt="Sello de Batalla Savage Gods"
                className="w-full h-full object-cover object-center opacity-70 filter brightness-110 contrast-125"
              />
              {/* Radial gradient mask to blend edges smoothly into black */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/80" />
              <div
                className="absolute inset-0 opacity-30 mix-blend-color-dodge"
                style={{ backgroundColor: selectedData.themeColor }}
              />
            </div>

            {/* Close / Cancel Button */}
            <button
              onClick={() => setSelectedHouseForModal(null)}
              className="relative z-10 self-end text-slate-300 hover:text-white w-8 h-8 rounded-full bg-black/70 border border-slate-600 flex items-center justify-center transition-colors text-sm shadow-md"
              title="Volver y cambiar"
            >
              ✕
            </button>

            {/* Central spacing area to admire the blazing seal */}
            <div className="relative z-10 my-auto py-6">
              <h3 className="font-black text-2xl sm:text-3xl text-white tracking-widest uppercase drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)] filter">
                ¡COMIENZA LA BATALLA!
              </h3>
              <p className="text-xs sm:text-sm text-amber-300/90 font-bold tracking-wider uppercase mt-1 drop-shadow">
                {selectedData.title}
              </p>
            </div>

            {/* Selected House & Sovereign Info Glass Pill */}
            <div className="relative z-10 w-full px-4 py-2.5 rounded-xl bg-black/75 border border-white/20 backdrop-blur-md flex items-center justify-between shadow-lg mb-3">
              <div className="text-left">
                <span
                  className="text-[11px] font-black uppercase tracking-wider block"
                  style={{ color: selectedData.themeColor }}
                >
                  {selectedData.name}
                </span>
                <span className="text-xs sm:text-sm font-bold text-slate-200">
                  {selectedData.sub}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 font-semibold block uppercase">
                  {numHouses} Casas
                </span>
                <span className="text-[11px] text-amber-400 font-bold">
                  {gameMode === 'bot' ? 'Vs Bots' : 'PVP Local'}
                </span>
              </div>
            </div>

            {/* Final Action Button: "Vamos a la Guerra" */}
            <button
              onClick={() => {
                onStartGame(selectedHouseForModal);
              }}
              className="relative z-10 w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base uppercase tracking-wider shadow-[0_0_35px_rgba(245,158,11,0.8)] transition-all transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>⚔️</span>
              <span>VAMOS A LA GUERRA</span>
            </button>

            {/* Secondary Back Link */}
            <button
              onClick={() => setSelectedHouseForModal(null)}
              className="relative z-10 mt-2 text-xs text-slate-300/80 hover:text-white font-medium transition-colors drop-shadow"
            >
              Cambiar de Soberano o configuración
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
