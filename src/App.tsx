import { useState } from 'react';
import { Flame, ShoppingBag, Sparkles, Trophy } from 'lucide-react';
import { GameHeader } from './components/GameHeader';
import { GameStage } from './components/GameStage';
import { LeaderboardModal } from './components/LeaderboardModal';
import { OrderModal } from './components/OrderModal';
import {
  ASSET_PATHS,
  BONUS_REWARD_POINTS,
  BONUS_THRESHOLD,
  BRAND_NAME,
  GOLDEN_RIND_POINTS,
  PORK_RIND_POINTS,
  PROMO_TEXT,
  getPlayerRank,
} from './game/constants';
import {
  clearHighScores,
  loadHighScores,
  loadSavedPlayerName,
  saveHighScore,
  savePlayerName,
} from './game/storage';
import { HighScoreEntry, HudSnapshot } from './types/game';

export default function App() {
  const [scores, setScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [savedName, setSavedName] = useState<string>(() => loadSavedPlayerName());
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [latestScore, setLatestScore] = useState<number | null>(null);

  const handleSaveScore = (name: string, snapshot: HudSnapshot) => {
    const rank = getPlayerRank(snapshot.score);
    const entry: HighScoreEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playerName: name,
      score: snapshot.score,
      caughtCount: snapshot.caughtCount,
      rankTitle: rank.title,
      playedAt: new Date().toISOString(),
      reachedBonus: snapshot.bonusTriggered,
    };
    savePlayerName(name);
    setSavedName(name);
    setScores(saveHighScore(entry));
    setLatestScore(snapshot.score);
  };

  const handleClearScores = () => {
    clearHighScores();
    setScores([]);
  };

  const handleOpenOrder = (scoreValue: number | null = null) => {
    if (scoreValue !== null) {
      setLatestScore(scoreValue);
    }
    setOrderOpen(true);
  };

  const topScore = scores[0]?.score ?? 0;

  return (
    <div className="min-h-screen flex flex-col">
      <GameHeader
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
        onOpenOrder={() => handleOpenOrder(null)}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* Main playable arcade game stage */}
        <GameStage
          savedPlayerName={savedName}
          onSaveScore={handleSaveScore}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenOrder={handleOpenOrder}
        />

        {/* Visual scoring & obstacle legend strip */}
        <section
          id="how-to-play"
          className="mt-10 scroll-mt-20 border-t border-roast-700/12 pt-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-roast-900">
                วิธีเล่นและคะแนนไอเทม
              </h2>
              <p className="mt-1 text-sm text-roast-700">
                ควบคุมตัวละครนักชิมด้วยปุ่มซ้าย / ขวา แป้นลูกศร A / D หรือลากนิ้วบนจอได้เลย
              </p>
            </div>
            {topScore > 0 && (
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-amber-deep hover:underline whitespace-nowrap"
              >
                <Trophy className="h-4 w-4" aria-hidden="true" />
                <span className="tabular-nums">
                  สถิติสูงสุด {topScore.toLocaleString('th-TH')} คะแนน
                </span>
              </button>
            )}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center gap-3.5 rounded-xl bg-white/80 p-4 shadow-xs">
              <img
                src={ASSET_PATHS.porkRind}
                alt="แคบหมูกรอบฟู"
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-lg bg-gold-50 object-contain p-1 mix-blend-multiply shrink-0"
              />
              <div>
                <h3 className="font-display text-base font-bold text-roast-900">แคบหมูกรอบฟู</h3>
                <p className="text-sm font-semibold tabular-nums text-amber-deep">
                  +{PORK_RIND_POINTS} คะแนน
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-gold-100/80 p-4 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-gold-400/35 text-amber-deep shrink-0">
                <Sparkles className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-roast-900">
                  โบนัส {BONUS_THRESHOLD} คะแนน
                </h3>
                <p className="text-xs leading-snug text-roast-800">
                  รับทันที +{BONUS_REWARD_POINTS} และแคบหมูทองคำ +{GOLDEN_RIND_POINTS}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-white/80 p-4 shadow-xs">
              <img
                src={ASSET_PATHS.chili}
                alt="พริกขี้หนูแดง"
                referrerPolicy="no-referrer"
                className="h-14 w-14 rounded-lg bg-red-50 object-contain p-1 mix-blend-multiply shrink-0"
              />
              <div>
                <h3 className="font-display text-base font-bold text-roast-900">พริกเผ็ดจี๊ด</h3>
                <p className="text-sm font-semibold text-red-700">ชนแล้วเสีย 1 ชีวิต</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl bg-white/80 p-4 shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-amber-warm/15 text-red-700 shrink-0">
                <Flame className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-roast-900">กระทะร้อน</h3>
                <p className="text-sm font-semibold text-red-700">ชนแล้วเสีย 1 ชีวิต</p>
              </div>
            </div>
          </div>
        </section>

        {/* Promotional product showcase strip */}
        <section className="mt-10 overflow-hidden rounded-2xl border border-roast-700/12 bg-white/90 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 md:items-stretch">
            <div className="relative h-56 md:col-span-5 md:h-auto">
              <img
                src={ASSET_PATHS.promoPack}
                alt={`${BRAND_NAME} เสิร์ฟร้อน ๆ ในกระด้ง`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
              <p className="font-display text-sm font-semibold text-amber-deep">{BRAND_NAME}</p>
              <h2 className="mt-1 font-display text-2xl font-extrabold leading-snug text-roast-900 text-balance sm:text-3xl">
                กรอบฟู หอมกลิ่นคั่วเตาถ่าน ทุกคำที่ได้ลอง
              </h2>
              <p className="mt-2 text-base font-semibold text-roast-800">{PROMO_TEXT}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleOpenOrder(null)}
                  className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-warm px-6 py-3 font-display text-base font-bold text-white transition-colors hover:bg-amber-deep whitespace-nowrap"
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                  <span>สั่งซื้อเลย</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeaderboardOpen(true)}
                  className="cursor-pointer rounded-xl border border-roast-700/20 bg-cream px-5 py-3 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-gold-50 whitespace-nowrap"
                >
                  ดูตารางคะแนนสูงสุด
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-roast-700/12 py-6 text-center text-xs text-roast-700">
        {BRAND_NAME} · เกมกิจกรรมออนไลน์สำหรับลูกค้าทุกวัย
      </footer>

      <LeaderboardModal
        open={leaderboardOpen}
        scores={scores}
        onClose={() => setLeaderboardOpen(false)}
        onClear={handleClearScores}
        onPlayNow={() => {
          document.getElementById('game-arena')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <OrderModal
        open={orderOpen}
        latestScore={latestScore}
        onClose={() => setOrderOpen(false)}
      />
    </div>
  );
}
