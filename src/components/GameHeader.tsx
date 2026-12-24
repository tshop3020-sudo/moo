import React from 'react';
import { BRAND_NAME } from '../game/constants';

interface GameHeaderProps {
  onOpenLeaderboard: () => void;
  onOpenOrder: () => void;
}

export const GameHeader: React.FC<GameHeaderProps> = ({
  onOpenLeaderboard,
  onOpenOrder,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-roast-700/12 bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single text element brand wordmark */}
        <a
          href="#game-arena"
          className="font-display text-lg font-bold tracking-tight text-roast-900 whitespace-nowrap shrink-0 sm:text-xl"
        >
          {BRAND_NAME}
        </a>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-roast-700 md:flex">
          <a
            href="#game-arena"
            className="transition-colors hover:text-amber-deep whitespace-nowrap shrink-0"
          >
            เล่นเกม
          </a>
          <a
            href="#how-to-play"
            className="transition-colors hover:text-amber-deep whitespace-nowrap shrink-0"
          >
            วิธีเล่น
          </a>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="cursor-pointer transition-colors hover:text-amber-deep whitespace-nowrap shrink-0"
          >
            ตารางคะแนนสูงสุด
          </button>
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenOrder}
            className="cursor-pointer rounded-lg bg-amber-warm px-4 py-2 font-display text-sm font-semibold text-white transition-colors hover:bg-amber-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-roast-900 whitespace-nowrap shrink-0"
          >
            สั่งซื้อเลย
          </button>
        </div>
      </div>
    </header>
  );
};
