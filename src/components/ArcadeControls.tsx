import React from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { GameState } from '../types/game';

interface ArcadeControlsProps {
  gameState: GameState;
  muted: boolean;
  onMoveStart: (dir: 'left' | 'right') => void;
  onMoveEnd: (dir: 'left' | 'right') => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

export const ArcadeControls: React.FC<ArcadeControlsProps> = ({
  gameState,
  muted,
  onMoveStart,
  onMoveEnd,
  onTogglePause,
  onToggleMute,
}) => {
  const isInteractive = gameState === 'PLAYING';

  const makeHandlers = (dir: 'left' | 'right') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onMoveStart(dir);
    },
    onPointerUp: () => onMoveEnd(dir),
    onPointerCancel: () => onMoveEnd(dir),
    onPointerLeave: () => onMoveEnd(dir),
  });

  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
      {/* Left & Right tactile movement buttons */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          aria-label="วิ่งไปทางซ้าย"
          disabled={!isInteractive}
          {...makeHandlers('left')}
          className="arcade-control flex h-13 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-roast-700/20 bg-gold-400 px-5 font-display text-base font-bold text-roast-900 shadow-sm transition-transform active:scale-97 active:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-45 sm:max-w-44"
        >
          <ChevronLeft className="h-6 w-6 stroke-[2.6]" aria-hidden="true" />
          <span className="whitespace-nowrap shrink-0">ซ้าย</span>
        </button>
        <button
          type="button"
          aria-label="วิ่งไปทางขวา"
          disabled={!isInteractive}
          {...makeHandlers('right')}
          className="arcade-control flex h-13 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-roast-700/20 bg-gold-400 px-5 font-display text-base font-bold text-roast-900 shadow-sm transition-transform active:scale-97 active:bg-gold-500 disabled:cursor-not-allowed disabled:opacity-45 sm:max-w-44"
        >
          <span className="whitespace-nowrap shrink-0">ขวา</span>
          <ChevronRight className="h-6 w-6 stroke-[2.6]" aria-hidden="true" />
        </button>
      </div>

      <p className="hidden text-xs text-roast-700 lg:block">
        กดปุ่มลูกศร ซ้าย / ขวา · A / D · หรือลากบนหน้าจอ
      </p>

      {/* Utility controls: Pause & Mute */}
      <div className="flex items-center gap-2 shrink-0">
        {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <button
            type="button"
            onClick={onTogglePause}
            className="flex h-13 cursor-pointer items-center gap-1.5 rounded-xl border border-roast-700/18 bg-white px-4 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-gold-50 whitespace-nowrap shrink-0"
          >
            {gameState === 'PAUSED' ? (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>เล่นต่อ</span>
              </>
            ) : (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>พักเกม</span>
              </>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'เปิดเสียงเกม' : 'ปิดเสียงเกม'}
          className="flex h-13 cursor-pointer items-center gap-1.5 rounded-xl border border-roast-700/18 bg-white px-4 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-gold-50 whitespace-nowrap shrink-0"
        >
          {muted ? (
            <>
              <VolumeX className="h-4 w-4 text-roast-700" aria-hidden="true" />
              <span className="hidden sm:inline">ปิดเสียง</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-amber-deep" aria-hidden="true" />
              <span className="hidden sm:inline">เปิดเสียง</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
