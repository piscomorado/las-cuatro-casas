import React from 'react';
import { House } from '@lcch/engine';

import blueImg from '../assets/sovereigns_battle/sovereign_battle_blue.webp';
import amberImg from '../assets/sovereigns_battle/sovereign_battle_amber.webp';
import redImg from '../assets/sovereigns_battle/sovereign_battle_red.webp';
import greenImg from '../assets/sovereigns_battle/sovereign_battle_green.webp';

interface ComicStartScreenProps {
  numHouses: 2 | 3 | 4;
  setNumHouses: (n: 2 | 3 | 4) => void;
  gameMode: 'pvp' | 'bot';
  setGameMode: (m: 'pvp' | 'bot') => void;
  humanHouse: House;
  setHumanHouse: (h: House) => void;
  botDifficulty: 'easy' | 'medium' | 'hard';
  setBotDifficulty: (d: 'easy' | 'medium' | 'hard') => void;
  onStartGame: () => void;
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
  humanHouse,
  setHumanHouse,
  botDifficulty,
  setBotDifficulty,
  onStartGame,
  onOpenOnlineModal,
  isInitialScreen = true,
  onClose,
}) => {


  // Check if a house is active given current numHouses
  // 2 houses: Red, Blue
  // 3 houses: Red, Blue, Green
  // 4 houses: Red, Blue, Green, Amber
  const isHouseActive = (houseId: House) => {
    if (numHouses === 2) return houseId === 'red' || houseId === 'blue';
    if (numHouses === 3) return houseId === 'red' || houseId === 'blue' || houseId === 'green';
    return true;
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white select-none overflow-hidden font-sans">
      {/* 4 BATTLE PANELS: Responsive Layout */}
      <div className="relative flex-1 w-full grid grid-cols-2 md:grid-cols-4 h-full overflow-hidden">
        {HOUSE_DATA.map((house) => {
          const active = isHouseActive(house.id);
          const isSelectedPlayer = gameMode === 'bot' && humanHouse === house.id && active;

          return (
            <div
              key={house.id}
              
              
              onClick={() => {
                if (gameMode === 'bot' && active) {
                  setHumanHouse(house.id);
                }
              }}
              className={`relative h-full flex flex-col justify-end overflow-hidden transition-all duration-500 group border-r border-b md:border-b-0 border-slate-900/60 ${
                active ? 'cursor-pointer opacity-100' : 'opacity-35 grayscale contrast-125'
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
                  active ? 'opacity-80 group-hover:opacity-65' : 'opacity-95'
                }`}
              />

              {/* Lightning / Energy Aura on Hover */}
              {active && (
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{
                    boxShadow: `inset 0 0 60px ${house.glowColor}, inset 0 -40px 80px ${house.glowColor}`,
                  }}
                />
              )}

              {/* Top Status Tag */}
              <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10 pointer-events-none">
                <span
                  className="px-2.5 py-1 text-[10px] md:text-xs font-black tracking-widest uppercase rounded shadow-lg backdrop-blur-md border"
                  style={{
                    backgroundColor: active ? 'rgba(0, 0, 0, 0.75)' : 'rgba(30, 41, 59, 0.75)',
                    borderColor: active ? house.themeColor : '#475569',
                    color: active ? house.themeColor : '#94a3b8',
                  }}
                >
                  {house.name}
                </span>

                {active && (
                  <span className="text-[10px] tracking-wider uppercase font-bold text-slate-300 bg-black/60 px-2 py-0.5 rounded border border-white/10 backdrop-blur-sm">
                    {gameMode === 'bot' && isSelectedPlayer ? '⭐ TU ELECCIÓN' : active ? 'EN GUERRA' : 'EN PAZ'}
                  </span>
                )}
              </div>

              {/* Bottom Character Info */}
              <div className="relative z-10 p-4 md:p-5 pb-6 bg-gradient-to-t from-black via-black/80 to-transparent">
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
                  <div className="mt-2 flex items-center gap-1.5">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full transition-transform ${
                        isSelectedPlayer ? 'scale-125' : 'opacity-40'
                      }`}
                      style={{ backgroundColor: house.themeColor }}
                    />
                    <span className="text-[10px] text-slate-400 font-semibold">
                      {isSelectedPlayer ? 'Juegas con este Soberano' : 'Clic para jugar'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* FLOATING COMIC CONTROL CONSOLE (Bottom Dock) */}
      <div className="relative z-20 w-full bg-slate-950/95 border-t-2 border-slate-800 backdrop-blur-xl px-4 py-4 md:py-5 shadow-[0_-10px_40px_rgba(0,0,0,0.8)]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Logo & Header / Close Button */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2">
              <span className="text-2xl">⚔️</span>
              <div>
                <h1 className="font-black text-sm md:text-base tracking-wider text-white uppercase leading-none">
                  SAVAGE GODS
                </h1>
                <p className="text-[10px] text-slate-400 font-medium tracking-widest uppercase">
                  Las Cuatro Casas
                </p>
              </div>
            </div>

            {!isInitialScreen && onClose && (
              <button
                onClick={onClose}
                className="md:hidden text-slate-400 hover:text-white p-1 text-sm rounded bg-slate-800"
              >
                ✕ Volver
              </button>
            )}
          </div>

          {/* Config Controls Grid */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto">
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

            {/* Game Mode (Hotseat vs Bot) */}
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
            </div>

            {/* Bot Difficulty Selector (Only visible if Bot Mode) */}
            {gameMode === 'bot' && (
              <div className="flex items-center bg-slate-900 border border-slate-700/80 rounded-xl p-1 shadow-inner animate-fade-in">
                {(['easy', 'medium', 'hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setBotDifficulty(diff)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-all ${
                      botDifficulty === diff
                        ? 'bg-emerald-600 text-white font-black shadow-lg'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {diff === 'easy' ? 'Fácil' : diff === 'medium' ? 'Media' : 'Calibrada'}
                  </button>
                ))}
              </div>
            )}

            {/* Online Room Button (Optional Shortcut) */}
            {onOpenOnlineModal && (
              <button
                onClick={onOpenOnlineModal}
                className="px-3 py-2 rounded-xl border border-sky-500/40 bg-sky-950/40 hover:bg-sky-900/60 text-sky-300 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <span>🌐</span>
                <span className="hidden sm:inline">Online</span>
              </button>
            )}
          </div>

          {/* Action Launch Buttons */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            {!isInitialScreen && onClose && (
              <button
                onClick={onClose}
                className="hidden md:block px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold text-xs uppercase tracking-wider transition-all"
              >
                Cancelar
              </button>
            )}

            <button
              onClick={onStartGame}
              className="flex-1 md:flex-none px-8 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(245,158,11,0.5)] transition-all transform active:scale-95 flex items-center justify-center gap-2"
            >
              <span>⚔️</span>
              <span>¡ENTRAR A LA BATALLA!</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
