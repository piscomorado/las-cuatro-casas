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
  onOpenManual?: () => void;
  onOpenTutorial?: () => void;
  onOpenGrimoire?: () => void;
  onOpenDaily?: () => void;
  unlockedFatalitiesCount?: number;
  dailySolvedToday?: boolean;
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
  onOpenManual,
  onOpenTutorial,
  onOpenGrimoire,
  onOpenDaily,
  unlockedFatalitiesCount = 0,
  dailySolvedToday = false,
  isInitialScreen = true,
  onClose,
}) => {
  // Modal state: emerges only after clicking a Sovereign
  const [selectedHouseForModal, setSelectedHouseForModal] = useState<House | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // All 4 sovereigns are ALWAYS open and available for the player to choose from!
  const isHouseActive = (_houseId: House) => true;

  // Clicking any Sovereign opens the Battle Confirmation Modal
  const handleSelectSovereign = (houseId: House) => {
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
                className={`absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-transform duration-700 ease-out ${
                  active ? 'group-hover:scale-105' : 'scale-100'
                }`}
                loading="eager"
              />

              {/* Dynamic Vignette / Comic Tint */}
              <div
                className={`absolute inset-0 bg-gradient-to-t ${house.bgGradient} transition-opacity duration-300 pointer-events-none ${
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

      {/* FLOATING COMIC CONTROL CONSOLE (Clean Bottom Dock: Single-row on desktop 1280px+) */}
      <div className="relative z-20 w-full bg-slate-950/95 border-t-2 border-slate-800 backdrop-blur-xl px-3 sm:px-4 py-2.5 md:py-3 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
        <div className="max-w-[1400px] mx-auto flex flex-col lg:flex-row items-center justify-between gap-2.5">
          
          {/* Logo Original de Savage Gods */}
          <div className="flex items-center gap-3 w-full lg:w-auto justify-between lg:justify-start shrink-0">
            <div className="flex items-center">
              <img
                src={savageGodsLogo}
                alt="Savage Gods"
                className="h-9 sm:h-11 lg:h-12 w-auto object-contain filter drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] drop-shadow-[0_2px_14px_rgba(245,158,11,0.35)]"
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

          {/* Options Container: Casas -> Modo & Acciones (single row on lg/xl desktop) */}
          <div className="flex flex-wrap lg:flex-nowrap items-center justify-center gap-2 w-full lg:w-auto">
            {/* Number of Houses */}
            <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner shrink-0">
              <span className="text-[10px] font-bold text-slate-400 uppercase px-1.5 hidden xl:inline">
                Casas:
              </span>
              {([2, 3, 4] as const).map((count) => (
                <button
                  key={count}
                  onClick={() => setNumHouses(count)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    numHouses === count
                      ? 'bg-amber-500 text-slate-950 font-black shadow-lg scale-105'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {count} Casas
                </button>
              ))}
            </div>

            {/* Game Mode & Quick Action Buttons */}
            <div className="flex flex-wrap lg:flex-nowrap items-center justify-center gap-1 max-w-full bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner">
              <button
                onClick={() => setGameMode('pvp')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                  gameMode === 'pvp'
                    ? 'bg-indigo-600 text-white font-black shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>👥</span>
                <span>PVP</span>
              </button>

              <button
                onClick={() => setGameMode('bot')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 ${
                  gameMode === 'bot'
                    ? 'bg-indigo-600 text-white font-black shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🤖</span>
                <span>Vs Bots</span>
              </button>

              {/* Bot Difficulty Selector (Wraps cleanly on narrow mobile viewports) */}
              {gameMode === 'bot' && (
                <div className="flex items-center sm:ml-0.5 sm:pl-1 sm:border-l border-slate-800 animate-fade-in">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      onClick={() => setBotDifficulty(diff)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold capitalize whitespace-nowrap transition-all ${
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

              {/* Integrated "Invitar" with copy/online icon */}
              <button
                onClick={handleCopyInvite}
                title="Invita a tus amigos a jugar Online"
                className="sm:ml-0.5 px-2.5 py-2 min-h-[40px] rounded-lg border border-sky-500/40 bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 text-xs font-bold flex items-center gap-1 transition-all shadow-sm"
              >
                <span>📋</span>
                <span className="whitespace-nowrap">
                  {copiedLink ? '¡Copiado!' : 'Invitar'}
                </span>
              </button>

              {/* Quick access to Oracle Visual-Novel Tutorial from Start Screen */}
              {onOpenTutorial && (
                <button
                  onClick={onOpenTutorial}
                  title="Aprende a jugar con El Oráculo de las Ruinas"
                  className="px-2.5 py-2 min-h-[40px] rounded-lg border border-purple-400/50 bg-purple-950/50 hover:bg-purple-900/60 text-purple-200 text-xs font-bold flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                >
                  <span>✨</span>
                  <span className="whitespace-nowrap">Cómo Jugar</span>
                </button>
              )}

              {/* Quick access to Official Illustrated Manual (PDF) from Start Screen */}
              {onOpenManual && (
                <button
                  onClick={onOpenManual}
                  title="Ver y descargar el Manual Oficial Ilustrado"
                  className="px-2.5 py-2 min-h-[40px] rounded-lg border border-amber-500/50 bg-amber-950/45 hover:bg-amber-900/60 text-amber-300 text-xs font-bold flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                >
                  <span>📖</span>
                  <span className="whitespace-nowrap">Manual</span>
                </button>
              )}

              {/* Daily Tactical 6/6 Puzzle */}
              {onOpenDaily && (
                <button
                  onClick={onOpenDaily}
                  title="Resuelve el Reto Diario 6/6 del Oráculo"
                  className={`px-2.5 py-2 min-h-[40px] rounded-lg border text-xs font-bold flex items-center gap-1 transition-all shadow-sm cursor-pointer ${
                    dailySolvedToday
                      ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                      : 'border-emerald-400/70 bg-emerald-900/55 text-emerald-100 hover:bg-emerald-800/70 animate-pulse'
                  }`}
                >
                  <span>🔥</span>
                  <span className="whitespace-nowrap">
                    {dailySolvedToday ? 'Reto ✓' : 'Reto Diario'}
                  </span>
                </button>
              )}

              {/* 24 Fatalities Grimoire & House Mastery */}
              {onOpenGrimoire && (
                <button
                  onClick={onOpenGrimoire}
                  title="Explora las 24 Fatalities y tu Maestría de Casas"
                  className="px-2.5 py-2 min-h-[40px] rounded-lg border border-orange-400/50 bg-orange-950/45 hover:bg-orange-900/60 text-orange-200 text-xs font-bold flex items-center gap-1 transition-all shadow-sm cursor-pointer"
                >
                  <span>🏆</span>
                  <span className="whitespace-nowrap">Grimorio ({unlockedFatalitiesCount}/24)</span>
                </button>
              )}
            </div>
          </div>

          {/* Right helper instruction (visible only on very wide screens so 1280px stays clean 1-row) */}
          <div className="hidden 2xl:flex items-center text-xs text-slate-400 font-medium shrink-0">
            <span className="text-amber-400 font-bold mr-1.5">⚡</span>
            <span>Toca a tu Soberano</span>
          </div>

        </div>
      </div>

      {/* MODAL EMERGENTE VERTICAL: MUESTRA LA V EN LLAMAS COMPLETA ARRIBA SIN TEXTO ENCIMA */}
      {selectedHouseForModal && selectedData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-[340px] sm:max-w-[360px] max-h-[92vh] overflow-y-auto bg-black border-2 border-amber-500/60 rounded-3xl shadow-[0_0_70px_rgba(245,158,11,0.5)] flex flex-col items-center text-center">

            {/* Close / Cancel Button (floating cleanly in top-right corner) */}
            <button
              onClick={() => setSelectedHouseForModal(null)}
              className="absolute top-3 right-3 z-20 text-slate-300 hover:text-white w-8 h-8 rounded-full bg-black/75 border border-slate-600/80 flex items-center justify-center transition-colors text-sm shadow-md cursor-pointer"
              title="Volver y cambiar"
            >
              ✕
            </button>

            {/* ZONA SUPERIOR DEDICADA AL SELLO DE LA V CON LLAMAS (100% despejado y visible) */}
            <div className="relative w-full pt-4 px-4 pb-1 bg-black flex items-center justify-center overflow-hidden shrink-0">
              <div className="relative w-full aspect-square max-w-[245px] sm:max-w-[265px] flex items-center justify-center">
                <img
                  src="/assets/battle_seal_animated.webp"
                  alt="Sello de Batalla Savage Gods"
                  className="w-full h-full object-contain"
                />
              </div>
              {/* Soft bottom fade into the lower card section */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black via-black/70 to-transparent" />
            </div>

            {/* ZONA INFERIOR VERTICAL: TÍTULO, CASA Y BOTÓN DE BATALLA */}
            <div className="relative z-10 w-full px-5 pb-6 pt-1 flex flex-col items-center">
              <div className="mb-4">
                <h3 className="font-black text-xl sm:text-2xl text-white tracking-widest uppercase leading-tight drop-shadow-[0_4px_12px_rgba(0,0,0,0.9)]">
                  ¡COMIENZA LA BATALLA!
                </h3>
                <p className="text-xs sm:text-sm text-amber-300/90 font-bold tracking-wider uppercase mt-1 drop-shadow">
                  {selectedData.title}
                </p>
              </div>

              {/* Selected House & Sovereign Info Glass Pill */}
              <div className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-white/15 flex items-center justify-between shadow-lg mb-3.5">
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
                className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base uppercase tracking-wider shadow-[0_0_35px_rgba(245,158,11,0.8)] transition-all transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>⚔️</span>
                <span>VAMOS A LA GUERRA</span>
              </button>

              {/* Secondary Back Link */}
              <button
                onClick={() => setSelectedHouseForModal(null)}
                className="mt-3 text-xs text-slate-300/80 hover:text-white font-medium transition-colors drop-shadow cursor-pointer"
              >
                Cambiar de Soberano o configuración
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
