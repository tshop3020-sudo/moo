import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Heart,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  ASSET_PATHS,
  BONUS_REWARD_POINTS,
  BONUS_THRESHOLD,
  BRAND_NAME,
  GAME_DURATION_SECONDS,
  GAME_TITLE,
  INITIAL_LIVES,
  PROMO_HEADLINE,
  PROMO_TEXT,
  getPlayerRank,
} from '../game/constants';
import { KaebMooGameEngine } from '../game/engine';
import { soundFx } from '../game/sound';
import { GameState, HudSnapshot } from '../types/game';
import { ArcadeControls } from './ArcadeControls';

interface GameStageProps {
  savedPlayerName: string;
  onSaveScore: (name: string, snapshot: HudSnapshot) => void;
  onOpenLeaderboard: () => void;
  onOpenOrder: (latestScore: number | null) => void;
}

const INITIAL_HUD: HudSnapshot = {
  score: 0,
  timeLeft: GAME_DURATION_SECONDS,
  lives: INITIAL_LIVES,
  maxLives: INITIAL_LIVES,
  caughtCount: 0,
  goldenCount: 0,
  hitsTaken: 0,
  combo: 0,
  bonusTriggered: false,
  goldenRushRemaining: 0,
  endReason: null,
};

export const GameStage: React.FC<GameStageProps> = ({
  savedPlayerName,
  onSaveScore,
  onOpenLeaderboard,
  onOpenOrder,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KaebMooGameEngine | null>(null);
  const pointerActiveRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [showBonusBanner, setShowBonusBanner] = useState(false);
  const [playerName, setPlayerName] = useState(savedPlayerName);
  const [scoreSaved, setScoreSaved] = useState(false);

  useEffect(() => {
    setPlayerName(savedPlayerName);
  }, [savedPlayerName]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new KaebMooGameEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStateChange: (nextState) => {
        setGameState(nextState);
        if (nextState === 'PLAYING') {
          setScoreSaved(false);
        }
      },
      onBonusTriggered: () => {
        setShowBonusBanner(true);
        window.setTimeout(() => setShowBonusBanner(false), 2900);
      },
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Global keyboard controls (Arrow Left/Right, A/D, P/Space for pause)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        engineRef.current?.setKeyState('left', true);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        engineRef.current?.setKeyState('right', true);
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (engineRef.current?.getState() === 'PLAYING' || engineRef.current?.getState() === 'PAUSED') {
          e.preventDefault();
          engineRef.current?.togglePause();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        engineRef.current?.setKeyState('left', false);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        engineRef.current?.setKeyState('right', false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const updatePointerFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normalizedX = (e.clientX - rect.left) / rect.width;
    engineRef.current?.setPointerTarget(normalizedX);
  };

  const handleStart = () => {
    setShowBonusBanner(false);
    setScoreSaved(false);
    engineRef.current?.start();
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundFx.setMuted(next);
    if (!next) {
      soundFx.unlock();
    }
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (scoreSaved) return;
    const cleanName = playerName.trim() || 'นักชิมเจ๊วันเพ็ญ';
    onSaveScore(cleanName, hud);
    setScoreSaved(true);
  };

  const bonusProgress = Math.min(100, (hud.score / BONUS_THRESHOLD) * 100);
  const timeDisplay = Math.ceil(hud.timeLeft);
  const isTimeLow = gameState === 'PLAYING' && timeDisplay <= 10;
  const rank = getPlayerRank(hud.score);

  return (
    <div id="game-arena" className="w-full scroll-mt-20">
      {/* Unobtrusive Top HUD Bar strictly OUTSIDE the active play canvas */}
      <div className="mb-3 grid grid-cols-3 items-center gap-3 rounded-2xl border border-roast-700/15 bg-white/90 px-4 py-3 shadow-xs sm:px-6">
        {/* Score + 300 bonus progress */}
        <div className="min-w-0">
          <div className="text-xs font-medium text-roast-700">คะแนนสะสม</div>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold tabular-nums leading-none text-roast-900 sm:text-3xl">
              {hud.score.toLocaleString('th-TH')}
            </span>
            {hud.bonusTriggered && (
              <span className="hidden text-xs font-semibold text-amber-deep sm:inline">
                โบนัสแล้ว
              </span>
            )}
          </div>
          <div className="mt-1.5 hidden h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-cream-deep sm:block">
            <div
              className={`h-full transition-all duration-200 ${
                hud.bonusTriggered ? 'bg-amber-warm' : 'bg-gold-500'
              }`}
              style={{ width: `${bonusProgress}%` }}
            />
          </div>
        </div>

        {/* Timer */}
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-xs font-medium text-roast-700">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>เวลาที่เหลือ</span>
          </div>
          <div
            className={`font-display text-2xl font-bold tabular-nums leading-none sm:text-3xl ${
              isTimeLow ? 'text-red-600' : 'text-roast-900'
            }`}
          >
            {timeDisplay}
            <span className="ml-1 text-sm font-semibold text-roast-700">วิ</span>
          </div>
          {hud.goldenRushRemaining > 0 && gameState === 'PLAYING' && (
            <div className="mt-1 text-xs font-semibold text-amber-deep">
              ฝนทองคำ {Math.ceil(hud.goldenRushRemaining)} วิ
            </div>
          )}
        </div>

        {/* Lives (with both icons and explicit numeric text for accessibility) */}
        <div className="flex flex-col items-end">
          <div className="text-xs font-medium text-roast-700">
            พลังชีวิต ({hud.lives}/{hud.maxLives})
          </div>
          <div className="mt-1 flex items-center gap-1.5" aria-label={`เหลือ ${hud.lives} จาก ${hud.maxLives} ชีวิต`}>
            {Array.from({ length: hud.maxLives }).map((_, idx) => {
              const alive = idx < hud.lives;
              return (
                <Heart
                  key={idx}
                  className={`h-6 w-6 transition-transform duration-200 sm:h-7 sm:w-7 ${
                    alive
                      ? 'fill-red-500 text-red-600 scale-100'
                      : 'fill-roast-700/10 text-roast-700/25 scale-90'
                  }`}
                  aria-hidden="true"
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Game Arena Frame */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-roast-700/25 bg-roast-900 shadow-lg">
        <div className="relative aspect-[16/9] w-full">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              if (gameState !== 'PLAYING') return;
              pointerActiveRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              updatePointerFromEvent(e);
            }}
            onPointerMove={(e) => {
              if (!pointerActiveRef.current || gameState !== 'PLAYING') return;
              updatePointerFromEvent(e);
            }}
            onPointerUp={() => {
              pointerActiveRef.current = false;
              engineRef.current?.setPointerTarget(null);
            }}
            onPointerCancel={() => {
              pointerActiveRef.current = false;
              engineRef.current?.setPointerTarget(null);
            }}
            className={`block h-full w-full ${
              gameState === 'PLAYING' ? 'cursor-ew-resize touch-none' : ''
            }`}
          />

          {/* Bonus Celebration Floating Toast inside arena */}
          {showBonusBanner && gameState === 'PLAYING' && (
            <div className="animate-bonus-banner pointer-events-none absolute top-4 left-1/2 z-20 flex items-center gap-2 rounded-xl border border-gold-200 bg-roast-900/95 px-5 py-2.5 text-center shadow-lg">
              <Sparkles className="h-5 w-5 text-gold-400 shrink-0" aria-hidden="true" />
              <span className="font-display text-base font-bold text-gold-200 whitespace-nowrap sm:text-lg">
                โบนัสพิเศษ! +{BONUS_REWARD_POINTS} คะแนน · ฝนแคบหมูทองคำ!
              </span>
            </div>
          )}

          {/* TITLE MENU OVERLAY */}
          {gameState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-gradient-to-t from-roast-900/80 via-roast-900/45 to-roast-900/40 p-4">
              <div className="animate-pop-in flex w-full max-w-lg flex-col items-center rounded-2xl border border-gold-200/60 bg-cream/95 px-6 py-5 text-center shadow-2xl sm:py-7">
                <p className="font-display text-sm font-semibold text-amber-deep">{BRAND_NAME}</p>
                <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-roast-900 text-balance sm:text-4xl">
                  {GAME_TITLE}
                </h1>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-roast-800 sm:text-sm">
                  บังคับนักชิมวิ่งเก็บแคบหมูกรอบฟู ชิ้นละ 10 คะแนน ระวังพริกและกระทะร้อน
                  สะสมครบ 300 คะแนน รับโบนัสพิเศษทันที!
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-roast-700">
                  <span>เวลา 60 วินาที</span>
                  <span aria-hidden="true">·</span>
                  <span>พลังชีวิต 3 หัวใจ</span>
                  <span aria-hidden="true">·</span>
                  <span>โบนัสที่ 300 คะแนน</span>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleStart}
                    className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-warm px-7 py-3 font-display text-lg font-bold text-white shadow-md transition-transform hover:bg-amber-deep active:scale-97 whitespace-nowrap"
                  >
                    <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                    <span>เริ่มเกม</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border border-roast-700/20 bg-white px-5 py-3 font-display text-base font-semibold text-roast-900 transition-colors hover:bg-gold-50 whitespace-nowrap"
                  >
                    <Trophy className="h-4 w-4 text-amber-warm" aria-hidden="true" />
                    <span>ตารางคะแนนสูงสุด</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {gameState === 'PAUSED' && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-roast-900/55 p-4 backdrop-blur-[2px]">
              <div className="animate-pop-in w-full max-w-sm rounded-2xl border border-gold-200/50 bg-cream p-6 text-center shadow-xl">
                <h2 className="font-display text-2xl font-bold text-roast-900">พักเกมชั่วคราว</h2>
                <p className="mt-1 text-sm text-roast-700">
                  คะแนนปัจจุบัน {hud.score.toLocaleString('th-TH')} · เหลือ {timeDisplay} วินาที
                </p>
                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.togglePause()}
                    className="w-full cursor-pointer rounded-xl bg-amber-warm py-2.5 font-display text-base font-bold text-white transition-colors hover:bg-amber-deep"
                  >
                    เล่นต่อ
                  </button>
                  <button
                    type="button"
                    onClick={handleStart}
                    className="w-full cursor-pointer rounded-xl border border-roast-700/20 bg-white py-2.5 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-gold-50"
                  >
                    เริ่มเกมใหม่
                  </button>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.returnToTitle()}
                    className="w-full cursor-pointer py-2 text-xs font-medium text-roast-700 hover:underline"
                  >
                    กลับหน้าแรก
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* GAME OVER / MISSION COMPLETE PANEL (responsive overlay on desktop, clean attached panel on narrow phones so nothing ever clips) */}
        {gameState === 'GAME_OVER' && (
          <div className="z-20 flex items-center justify-center bg-roast-900/90 p-4 sm:absolute sm:inset-0 sm:bg-roast-900/72 sm:backdrop-blur-[2px]">
            <div className="animate-pop-in w-full max-w-2xl rounded-2xl border border-gold-200/70 bg-cream p-5 shadow-2xl sm:p-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-center">
                {/* Left: Mission complete summary & save score */}
                <div className="sm:col-span-7">
                  <p className="text-xs font-semibold text-amber-deep">
                    {hud.endReason === 'OUT_OF_LIVES'
                      ? 'พลังชีวิตหมดลงแล้ว · สรุปภารกิจ'
                      : 'หมดเวลา 60 วินาที · สรุปภารกิจ'}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold leading-tight text-roast-900 text-balance">
                    {PROMO_HEADLINE}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                    <div>
                      <span className="block text-xs text-roast-700">คะแนนรวม</span>
                      <span className="font-display text-4xl font-extrabold tabular-nums text-amber-deep">
                        {hud.score.toLocaleString('th-TH')}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-roast-700">ระดับผู้เล่น</span>
                      <span className="font-display text-lg font-bold text-roast-900">
                        {rank.title}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-roast-700">
                    เก็บได้ {hud.caughtCount} ชิ้น
                    {hud.goldenCount > 0 ? ` (ทองคำ ${hud.goldenCount} ชิ้น)` : ''} ·{' '}
                    {rank.description}
                  </p>

                  {/* Save to local leaderboard */}
                  <form onSubmit={handleSaveRecord} className="mt-3 flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      disabled={scoreSaved}
                      placeholder="ใส่ชื่อเพื่อบันทึกสถิติ"
                      aria-label="ชื่อผู้เล่นสำหรับตารางคะแนนสูงสุด"
                      className="h-10 min-w-0 flex-1 rounded-lg border border-roast-700/20 bg-white px-3 text-sm text-roast-900 placeholder:text-roast-700/45 focus:border-amber-warm focus:outline-none disabled:opacity-65"
                    />
                    <button
                      type="submit"
                      disabled={scoreSaved}
                      className="flex h-10 cursor-pointer items-center gap-1 rounded-lg bg-roast-900 px-3.5 font-display text-xs font-semibold text-white transition-colors hover:bg-roast-800 disabled:cursor-default disabled:bg-emerald-700 whitespace-nowrap shrink-0"
                    >
                      {scoreSaved ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>บันทึกแล้ว</span>
                        </>
                      ) : (
                        <span>บันทึกสถิติ</span>
                      )}
                    </button>
                  </form>
                </div>

                {/* Right: Promo Box */}
                <div className="overflow-hidden rounded-xl border border-gold-400/50 bg-gold-100/90 sm:col-span-5">
                  <div className="relative h-24 w-full overflow-hidden bg-roast-800">
                    <img
                      src={ASSET_PATHS.promoPack}
                      alt={BRAND_NAME}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-roast-900/75 via-transparent to-transparent" />
                    <span className="absolute bottom-2 left-3 font-display text-xs font-bold text-white">
                      {BRAND_NAME}
                    </span>
                  </div>
                  <div className="p-3.5 text-center">
                    <p className="text-xs font-medium text-roast-800">โปรโมชั่นพิเศษสำหรับผู้เล่น</p>
                    <p className="mt-0.5 font-display text-base font-extrabold leading-snug text-roast-900">
                      {PROMO_TEXT}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenOrder(hud.score)}
                      className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-warm px-4 py-2.5 font-display text-base font-bold text-white shadow-sm transition-colors hover:bg-amber-deep whitespace-nowrap"
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      <span>สั่งซื้อเลย</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom secondary actions */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-roast-700/12 pt-3.5">
                <button
                  type="button"
                  onClick={handleStart}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-gold-400 px-5 py-2.5 font-display text-sm font-bold text-roast-900 transition-colors hover:bg-gold-500 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>เล่นอีกครั้ง</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLeaderboard}
                  className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-roast-700/20 bg-white px-4 py-2.5 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-gold-50 whitespace-nowrap"
                >
                  <Trophy className="h-4 w-4 text-amber-warm" aria-hidden="true" />
                  <span>ตารางคะแนนสูงสุด</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Tactile arcade controls below the stage */}
      <ArcadeControls
        gameState={gameState}
        muted={muted}
        onMoveStart={(dir) => engineRef.current?.setKeyState(dir, true)}
        onMoveEnd={(dir) => engineRef.current?.setKeyState(dir, false)}
        onTogglePause={() => engineRef.current?.togglePause()}
        onToggleMute={handleToggleMute}
      />
    </div>
  );
};
