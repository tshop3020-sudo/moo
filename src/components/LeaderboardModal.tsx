import React, { useState } from 'react';
import { Trash2, Trophy, X } from 'lucide-react';
import { HighScoreEntry } from '../types/game';
import { BRAND_NAME } from '../game/constants';

interface LeaderboardModalProps {
  open: boolean;
  scores: HighScoreEntry[];
  onClose: () => void;
  onClear: () => void;
  onPlayNow: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  scores,
  onClose,
  onClear,
  onPlayNow,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const formatThaiDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-roast-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-xl rounded-2xl border border-roast-700/15 bg-cream p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-roast-700/12 pb-4">
          <div>
            <h2
              id="leaderboard-title"
              className="flex items-center gap-2 font-display text-2xl font-bold text-roast-900"
            >
              <Trophy className="h-6 w-6 text-amber-warm" aria-hidden="true" />
              <span>ตารางคะแนนสูงสุด</span>
            </h2>
            <p className="mt-1 text-sm text-roast-700">
              บันทึกสถิตินักล่าแคบหมูบนอุปกรณ์นี้ · {BRAND_NAME}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-roast-700 transition-colors hover:bg-cream-deep hover:text-roast-900"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 max-h-80 overflow-y-auto">
          {scores.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-display text-lg font-semibold text-roast-900">
                ยังไม่มีสถิติคะแนนสูงสุด
              </p>
              <p className="mt-1 text-sm text-roast-700">
                เริ่มเล่นภารกิจเพื่อสร้างสถิติคนแรกของร้านเจ๊วันเพ็ญได้เลย!
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPlayNow();
                }}
                className="mt-5 cursor-pointer rounded-xl bg-amber-warm px-6 py-2.5 font-display text-sm font-semibold text-white transition-colors hover:bg-amber-deep whitespace-nowrap"
              >
                เริ่มเกมเลย
              </button>
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-roast-700/12 text-xs font-semibold text-roast-700">
                  <th className="py-2 pr-2">อันดับ</th>
                  <th className="py-2 pr-2">ชื่อผู้เล่น</th>
                  <th className="py-2 pr-2">ระดับ</th>
                  <th className="py-2 text-right">คะแนน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-roast-700/10">
                {scores.map((entry, idx) => (
                  <tr key={entry.id} className={idx === 0 ? 'bg-gold-100/70' : ''}>
                    <td className="py-3 pr-2 font-display font-bold tabular-nums text-roast-900">
                      {idx + 1}
                    </td>
                    <td className="py-3 pr-2">
                      <div className="font-semibold text-roast-900">{entry.playerName}</div>
                      <div className="text-xs text-roast-700">
                        {entry.caughtCount} ชิ้น · {formatThaiDate(entry.playedAt)}
                      </div>
                    </td>
                    <td className="py-3 pr-2 text-xs text-roast-800">{entry.rankTitle}</td>
                    <td className="py-3 text-right font-display text-base font-bold tabular-nums text-amber-deep">
                      {entry.score.toLocaleString('th-TH')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-roast-700/12 pt-4">
          {scores.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-roast-800">ยืนยันล้างสถิติทั้งหมด?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClear();
                    setConfirmClear(false);
                  }}
                  className="cursor-pointer font-semibold text-red-700 hover:underline whitespace-nowrap"
                >
                  ลบเลย
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="cursor-pointer text-roast-700 hover:underline whitespace-nowrap"
                >
                  ยกเลิก
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-roast-700 transition-colors hover:text-red-700 whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>ล้างสถิติ</span>
              </button>
            )
          ) : (
            <span />
          )}

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-roast-700/20 bg-white px-5 py-2 font-display text-sm font-semibold text-roast-900 transition-colors hover:bg-cream-deep whitespace-nowrap"
          >
            ปิด
          </button>
        </div>
      </div>
    </div>
  );
};
