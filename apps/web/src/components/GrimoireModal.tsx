import React, { useEffect, useState } from 'react';
import { House } from '@lcch/engine';
import { PieceIcon } from './PieceIcon';
import {
  FATALITY_CATALOG,
  FatalityEntry,
  HOUSE_LABELS,
  PlayerProgress,
  getHouseRank,
  exportProgressCode,
  importProgressCode,
} from '../utils/playerProgress';

export interface GrimoireModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  onOpenDaily?: () => void;
  onProgressImported?: (next: PlayerProgress) => void;
}

const HOUSE_COLORS: Record<House, { bar: string; badge: string; border: string; text: string }> = {
  red: { bar: 'from-red-600 to-amber-500', badge: 'bg-red-950/80 text-red-200 border-red-500/50', border: 'border-red-500/45', text: 'text-red-300' },
  blue: { bar: 'from-blue-600 to-cyan-400', badge: 'bg-blue-950/80 text-cyan-200 border-cyan-500/50', border: 'border-cyan-500/45', text: 'text-cyan-300' },
  green: { bar: 'from-emerald-600 to-lime-400', badge: 'bg-emerald-950/80 text-emerald-200 border-emerald-500/50', border: 'border-emerald-500/45', text: 'text-emerald-300' },
  amber: { bar: 'from-amber-600 to-yellow-400', badge: 'bg-amber-950/80 text-amber-200 border-amber-500/50', border: 'border-amber-500/45', text: 'text-amber-300' },
};

// Lightweight 6x5 sprite sheet preview player for unlocked Fatalities
const FatalitySpritePreview: React.FC<{ entry: FatalityEntry }> = ({ entry }) => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    setFrame(0);
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % 30);
    }, 95);
    return () => window.clearInterval(id);
  }, [entry.id]);

  const col = frame % 6;
  const row = Math.floor(frame / 6);

  return (
    <div className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-black border border-amber-500/50 shadow-2xl">
      <div
        className="w-full h-full"
        style={{
          backgroundImage: `url(${entry.spriteUrl})`,
          backgroundSize: '600% 500%',
          backgroundPosition: `${(col / 5) * 100}% ${(row / 4) * 100}%`,
          backgroundRepeat: 'no-repeat',
        }}
      />
      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between px-2.5 py-1 rounded-lg bg-black/80 border border-amber-400/40 text-[11px]">
        <span className="font-black text-amber-300 uppercase">
          ☠️ {entry.warriorName} vs {entry.victimHouseName}
        </span>
        <span className="text-slate-400 font-mono">HD 6×5</span>
      </div>
    </div>
  );
};

export const GrimoireModal: React.FC<GrimoireModalProps> = ({
  isOpen,
  onClose,
  progress,
  onOpenDaily,
  onProgressImported,
}) => {
  const [tab, setTab] = useState<'fatalities' | 'mastery'>('fatalities');
  const [previewEntry, setPreviewEntry] = useState<FatalityEntry | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [importInput, setImportInput] = useState('');
  const [importFeedback, setImportFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  if (!isOpen) return null;

  const handleGenerateAndCopyCode = () => {
    const code = exportProgressCode(progress);
    setGeneratedCode(code);
    try {
      navigator.clipboard?.writeText(code);
    } catch {}
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2600);
  };

  const handleImportCode = () => {
    const res = importProgressCode(importInput);
    if (res.ok) {
      onProgressImported?.(res.progress);
      setImportInput('');
      setImportFeedback({ ok: true, msg: '✅ ¡Progreso cargado y fusionado con éxito!' });
    } else {
      setImportFeedback({ ok: false, msg: `❌ ${res.error}` });
    }
  };

  const unlockedSet = new Set(progress.unlockedFatalities);
  const unlockedCount = unlockedSet.size;
  const pct = Math.round((unlockedCount / FATALITY_CATALOG.length) * 100);

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/88 backdrop-blur-md p-3 sm:p-5 animate-fade-in">
      <div className="bg-slate-950 border-2 border-amber-500/45 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-[0_20px_60px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-gradient-to-r from-slate-950 via-amber-950/25 to-slate-950 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <span>🏆</span>
              <span>Grimorio & Maestría</span>
            </h2>
            <p className="text-[11px] text-slate-400">
              Fatalities reveladas: <strong className="text-amber-300">{unlockedCount} / 24</strong> ({pct}%) · Racha diaria:{' '}
              <strong className="text-emerald-300">🔥 {progress.dailyStreak}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white font-bold text-sm cursor-pointer"
            aria-label="Cerrar Grimorio"
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div className="px-4 sm:px-5 py-2.5 bg-slate-900/70 border-b border-slate-800 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTab('fatalities')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              tab === 'fatalities'
                ? 'bg-amber-500 text-slate-950 shadow-lg'
                : 'bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            ☠️ Grimorio Fatalities ({unlockedCount}/24)
          </button>
          <button
            type="button"
            onClick={() => setTab('mastery')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
              tab === 'mastery'
                ? 'bg-amber-500 text-slate-950 shadow-lg'
                : 'bg-slate-800/80 text-slate-300 hover:text-white'
            }`}
          >
            👑 Maestría de Casas
          </button>
          {onOpenDaily && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDaily();
              }}
              className="ml-auto px-3 py-2 rounded-xl bg-emerald-950/80 hover:bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold cursor-pointer"
            >
              🔥 Ir al Reto Diario
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {tab === 'fatalities' ? (
            <>
              {/* Global Progress Bar */}
              <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-bold text-slate-200">Progreso de Colección (6 Guerreros × 4 Casas)</span>
                  <span className="font-black text-amber-300">{unlockedCount} / 24</span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 transition-all duration-500"
                    style={{ width: `${Math.max(pct, unlockedCount > 0 ? 4 : 0)}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Cada vez que das el golpe mortal <strong>6/6</strong> a un Soberano rival en partida real, su Fatality HD queda revelada aquí para siempre.
                </p>
              </div>

              {/* Active Fatality Preview */}
              {previewEntry && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-amber-300">Vista previa en vivo</span>
                    <button
                      type="button"
                      onClick={() => setPreviewEntry(null)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Ocultar vista previa ✕
                    </button>
                  </div>
                  <FatalitySpritePreview entry={previewEntry} />
                </div>
              )}

              {/* 24 Fatalities Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {FATALITY_CATALOG.map((entry) => {
                  const isUnlocked = unlockedSet.has(entry.id);
                  const hc = HOUSE_COLORS[entry.victimHouse];
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      disabled={!isUnlocked}
                      onClick={() => isUnlocked && setPreviewEntry(entry)}
                      className={`text-left rounded-xl p-2.5 border transition-all flex flex-col gap-1.5 ${
                        isUnlocked
                          ? `bg-slate-900/95 ${hc.border} hover:scale-[1.02] cursor-pointer shadow-lg`
                          : 'bg-slate-950/80 border-slate-800/80 opacity-65 cursor-default'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="w-8 h-8 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center">
                          <PieceIcon
                            type={entry.pieceType}
                            size={20}
                            white
                            className={isUnlocked ? '' : 'opacity-30'}
                          />
                        </div>
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full border ${
                            isUnlocked ? hc.badge : 'bg-slate-900 text-slate-500 border-slate-800'
                          }`}
                        >
                          {isUnlocked ? '▶ Ver' : '🔒 Oculta'}
                        </span>
                      </div>
                      <div className={`text-xs font-black ${isUnlocked ? 'text-white' : 'text-slate-400'}`}>
                        {entry.warriorName}
                      </div>
                      <div className={`text-[10px] font-semibold ${isUnlocked ? hc.text : 'text-slate-500'}`}>
                        vs {entry.victimHouseName}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Top Stats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-amber-300">{progress.totalWins}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Victorias Totales</div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-orange-300">🔥 {progress.bestWinStreak}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Mejor Racha</div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-emerald-300">📅 {progress.dailyBestStreak}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Racha Reto Diario</div>
                </div>
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-center">
                  <div className="text-xl font-black text-purple-300">{progress.oracleSeal ? '✨ Sí' : '🔒 No'}</div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Sello del Oráculo</div>
                </div>
              </div>

              {/* 4 House Mastery Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['red', 'blue', 'green', 'amber'] as House[]).map((h) => {
                  const rank = getHouseRank(progress.houseXp[h] ?? 0);
                  const wins = progress.houseWins[h] ?? 0;
                  const hc = HOUSE_COLORS[h];
                  return (
                    <div key={h} className={`rounded-xl bg-slate-900/90 border ${hc.border} p-3.5 space-y-2`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-black uppercase ${hc.text}`}>{HOUSE_LABELS[h]}</span>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${hc.badge}`}>
                          Nv.{rank.level} · {rank.title}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${hc.bar} transition-all duration-500`}
                          style={{ width: `${Math.max(rank.progressPct, rank.currentXp > 0 ? 6 : 0)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{wins} victorias</span>
                        <span>
                          {rank.currentXp} / {rank.nextLevelXp} XP
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Serverless Backup / Transfer Code Panel */}
              <div className="rounded-xl bg-slate-900/90 border border-sky-500/40 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-300">
                      💾 Código de Respaldo (Sin Login)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Guarda tu progreso o pásalo de tu celular al computador en 1 clic.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateAndCopyCode}
                    className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black uppercase tracking-wider shadow-lg cursor-pointer transition-all active:scale-95"
                  >
                    {copiedCode ? '✅ ¡Código Copiado!' : '📋 Crear y Copiar Código'}
                  </button>
                </div>

                {generatedCode && (
                  <div className="rounded-lg bg-slate-950 border border-sky-500/40 px-3 py-2 font-mono text-[10.5px] text-sky-200 break-all select-all">
                    {generatedCode}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <input
                    type="text"
                    value={importInput}
                    onChange={(e) => {
                      setImportInput(e.target.value);
                      if (importFeedback) setImportFeedback(null);
                    }}
                    placeholder="Pega aquí tu código SG1-..."
                    className="flex-1 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 outline-none px-3 py-2 text-xs text-slate-100 font-mono placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={handleImportCode}
                    disabled={!importInput.trim()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    📥 Cargar Código
                  </button>
                </div>

                {importFeedback && (
                  <p className={`text-[11px] font-bold ${importFeedback.ok ? 'text-emerald-300' : 'text-red-300'}`}>
                    {importFeedback.msg}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
