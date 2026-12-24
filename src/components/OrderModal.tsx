import React, { useState } from 'react';
import { Check, Copy, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import {
  ASSET_PATHS,
  BRAND_NAME,
  PROMO_CODE,
  PROMO_NORMAL_PRICE,
  PROMO_SET_PRICE,
  PROMO_TEXT,
} from '../game/constants';

interface OrderModalProps {
  open: boolean;
  latestScore: number | null;
  onClose: () => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({ open, latestScore, onClose }) => {
  const [sets, setSets] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  if (!open) return null;

  const totalPacks = sets * 4; // ซื้อ 3 แถม 1
  const totalPrice = sets * PROMO_SET_PRICE;
  const totalNormal = sets * PROMO_NORMAL_PRICE;
  const totalSaved = totalNormal - totalPrice;

  const handleCopyCode = () => {
    try {
      navigator.clipboard.writeText(PROMO_CODE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) {
      setFormError('กรุณากรอกชื่อและเบอร์โทรศัพท์เพื่อยืนยันสิทธิ์โปรโมชั่น');
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  const handleClose = () => {
    setSubmitted(false);
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-roast-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-title"
      onClick={handleClose}
    >
      <div
        className="animate-pop-in w-full max-w-2xl overflow-hidden rounded-2xl border border-roast-700/15 bg-cream shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="grid grid-cols-1 md:grid-cols-5">
          {/* Left appetizing product photo */}
          <div className="relative h-48 overflow-hidden bg-roast-800 md:col-span-2 md:h-auto">
            <img
              src={ASSET_PATHS.promoPack}
              alt={`${BRAND_NAME} แคบหมูกรอบฟูในกระด้งใบตอง`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-roast-900/80 via-roast-900/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 text-cream">
              <p className="font-display text-lg font-bold leading-snug">{BRAND_NAME}</p>
              <p className="mt-0.5 text-xs text-gold-200">กรอบฟู สดใหม่ทุกวัน · สูตรต้นตำรับ</p>
            </div>
          </div>

          {/* Right order form & promo summary */}
          <div className="p-6 md:col-span-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="order-title" className="font-display text-2xl font-bold text-roast-900">
                  สั่งซื้อโปรโมชั่นพิเศษ
                </h2>
                <p className="mt-1 text-sm font-semibold text-amber-deep">{PROMO_TEXT}</p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="ปิดหน้าต่าง"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-roast-700 transition-colors hover:bg-cream-deep hover:text-roast-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-6 rounded-xl bg-gold-100 p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-warm text-white">
                  <Check className="h-6 w-6 stroke-[2.6]" aria-hidden="true" />
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-roast-900">
                  บันทึกคำสั่งซื้อเรียบร้อยแล้ว!
                </h3>
                <p className="mt-1.5 text-sm text-roast-800">
                  คุณ {customerName} · จำนวน {sets} ชุด (ได้รับ {totalPacks} ห่อ)
                </p>
                <p className="mt-1 font-display text-lg font-bold tabular-nums text-amber-deep">
                  ยอดรวม {totalPrice.toLocaleString('th-TH')} บาท (ประหยัด{' '}
                  {totalSaved.toLocaleString('th-TH')} บาท)
                </p>
                <p className="mt-3 text-xs text-roast-700">
                  รหัสสิทธิ์โปรโมชั่น: <strong className="font-semibold">{PROMO_CODE}</strong> ·
                  หน้านี้เป็นตัวอย่างระบบสั่งซื้อสำหรับกิจกรรมเกมหน้าร้าน
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-5 cursor-pointer rounded-xl bg-roast-900 px-6 py-2.5 font-display text-sm font-semibold text-white transition-colors hover:bg-roast-800 whitespace-nowrap"
                >
                  กลับไปหน้าเกม
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {latestScore !== null && latestScore > 0 && (
                  <p className="text-xs text-roast-700">
                    คะแนนภารกิจล่าสุดของคุณ:{' '}
                    <span className="font-semibold tabular-nums text-roast-900">
                      {latestScore.toLocaleString('th-TH')} คะแนน
                    </span>{' '}
                    · ใช้สิทธิ์รับโปรโมชั่นได้เลย
                  </p>
                )}

                {/* Bundle quantity selector */}
                <div className="flex items-center justify-between gap-4 border-y border-roast-700/12 py-3">
                  <div>
                    <div className="font-display text-sm font-semibold text-roast-900">
                      ชุดซื้อ 3 แถม 1 ({totalPacks} ห่อ)
                    </div>
                    <div className="text-xs tabular-nums text-roast-700">
                      <span className="line-through">{totalNormal.toLocaleString('th-TH')} บาท</span>{' '}
                      · ประหยัด {totalSaved.toLocaleString('th-TH')} บาท
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="ลดจำนวน"
                      onClick={() => setSets((v) => Math.max(1, v - 1))}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-roast-700/20 bg-white text-roast-900 hover:bg-gold-50"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="w-8 text-center font-display text-lg font-bold tabular-nums text-roast-900">
                      {sets}
                    </span>
                    <button
                      type="button"
                      aria-label="เพิ่มจำนวน"
                      onClick={() => setSets((v) => Math.min(20, v + 1))}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-roast-700/20 bg-white text-roast-900 hover:bg-gold-50"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Promo code copy row */}
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-roast-700">
                    โค้ดส่วนลด:{' '}
                    <strong className="font-display font-bold tracking-wide text-roast-900">
                      {PROMO_CODE}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-amber-deep hover:underline whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>คัดลอกโค้ด</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="order-name" className="block text-xs font-medium text-roast-800">
                      ชื่อผู้สั่งซื้อ
                    </label>
                    <input
                      id="order-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="เช่น คุณสมชาย"
                      className="mt-1 h-11 w-full rounded-lg border border-roast-700/20 bg-white px-3 text-sm text-roast-900 placeholder:text-roast-700/45 focus:border-amber-warm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="order-phone" className="block text-xs font-medium text-roast-800">
                      เบอร์โทรศัพท์
                    </label>
                    <input
                      id="order-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="08X-XXX-XXXX"
                      className="mt-1 h-11 w-full rounded-lg border border-roast-700/20 bg-white px-3 text-sm tabular-nums text-roast-900 placeholder:text-roast-700/45 focus:border-amber-warm focus:outline-none"
                    />
                  </div>
                </div>

                {formError && <p className="text-xs font-medium text-red-700">{formError}</p>}

                <div className="flex items-center justify-between gap-4 pt-1">
                  <div>
                    <span className="block text-xs text-roast-700">ยอดชำระทั้งหมด</span>
                    <span className="font-display text-2xl font-bold tabular-nums text-roast-900">
                      {totalPrice.toLocaleString('th-TH')} บาท
                    </span>
                  </div>
                  <button
                    type="submit"
                    className="flex cursor-pointer items-center gap-2 rounded-xl bg-amber-warm px-6 py-3 font-display text-base font-bold text-white shadow-sm transition-colors hover:bg-amber-deep whitespace-nowrap"
                  >
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    <span>ยืนยันสั่งซื้อ</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
