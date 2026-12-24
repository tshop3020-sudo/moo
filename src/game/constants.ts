import { PlayerRank } from '../types/game';

export const BRAND_NAME = 'แคบหมูพรีเมียม เจ๊วันเพ็ญ';
export const GAME_TITLE = 'ภารกิจนักล่าแคบหมู เจ๊วันเพ็ญ';
export const PROMO_HEADLINE = 'ยินดีด้วย! คุณทำภารกิจสำเร็จแล้ว';
export const PROMO_TEXT = 'ซื้อ 3 แถม 1 เพียง 150 บาท จากปกติ 200 บาท';
export const PROMO_CODE = 'WANPHEN31';
export const PROMO_SET_PRICE = 150;
export const PROMO_NORMAL_PRICE = 200;

export const GAME_DURATION_SECONDS = 60;
export const INITIAL_LIVES = 3;
export const PORK_RIND_POINTS = 10;
export const GOLDEN_RIND_POINTS = 20;
export const BONUS_THRESHOLD = 300;
export const BONUS_REWARD_POINTS = 50;
export const GOLDEN_RUSH_SECONDS = 8;

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const STORAGE_KEY_SCORES = 'wanphen_kaebmoo_high_scores_v1';
export const STORAGE_KEY_PLAYER_NAME = 'wanphen_kaebmoo_player_name_v1';
export const MAX_HIGH_SCORES = 10;

export const ASSET_PATHS = {
  background: '/src/assets/images/thai_diner_bg_1798092301682.jpg',
  porkRind: '/src/assets/images/kaebmoo_crispy_1798092300715.jpg',
  chili: '/src/assets/images/chili_obstacle_1798092302352.jpg',
  mascot: '/src/assets/images/foodie_mascot_1798092301872.jpg',
  promoPack: '/src/assets/images/kaebmoo_promo_pack_1798092302576.jpg',
} as const;

export function getPlayerRank(score: number): PlayerRank {
  if (score >= 450) {
    return {
      title: 'ตำนานนักล่าแคบหมู',
      description: 'มือไวระดับปรมาจารย์ คว้าความกรอบฟูได้เกือบทุกชิ้น!',
      tier: 'legend',
    };
  }
  if (score >= 300) {
    return {
      title: 'เซียนแคบหมูทองคำ',
      description: 'ทะลุเป้าหมาย 300 คะแนน ปลดล็อกโบนัสพิเศษสำเร็จ!',
      tier: 'master',
    };
  }
  if (score >= 150) {
    return {
      title: 'นักชิมสายกรอบ',
      description: 'ฝีมือดีเยี่ยม เก็บแคบหมูได้เต็มกระด้ง!',
      tier: 'pro',
    };
  }
  return {
    title: 'มือใหม่หัดกร๊อบ',
    description: 'เริ่มต้นได้น่ารัก ลองอีกรอบเพื่อพิชิตโบนัส 300 คะแนน!',
    tier: 'rookie',
  };
}
