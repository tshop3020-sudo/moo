import {
  BONUS_REWARD_POINTS,
  BONUS_THRESHOLD,
  BRAND_NAME,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GAME_DURATION_SECONDS,
  GOLDEN_RIND_POINTS,
  GOLDEN_RUSH_SECONDS,
  INITIAL_LIVES,
  PORK_RIND_POINTS,
} from './constants';
import { soundFx } from './sound';
import {
  SpriteBank,
  drawChiliFallback,
  drawHotWok,
  drawMascotFallback,
  drawPorkRindFallback,
  loadSpriteBank,
} from './sprites';
import {
  FallingItem,
  FloatingText,
  GameState,
  HudSnapshot,
  ItemKind,
  Particle,
} from '../types/game';

interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStateChange: (state: GameState) => void;
  onBonusTriggered: () => void;
}

export class KaebMooGameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private sprites: SpriteBank = {
    background: null,
    porkRind: null,
    chili: null,
    mascot: null,
    loaded: false,
  };

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsedClock = 0;
  private lastHudPush = 0;
  private lastSecondTick = GAME_DURATION_SECONDS;

  private state: GameState = 'TITLE_MENU';

  // Player state
  private playerX = CANVAS_WIDTH / 2;
  private playerY = CANVAS_HEIGHT - 96;
  private playerVx = 0;
  private readonly playerWidth = 118;
  private readonly playerHeight = 136;
  private readonly playerMaxSpeed = 620;
  private moveLeftHeld = false;
  private moveRightHeld = false;
  private pointerTargetX: number | null = null;
  private invulnerableTimer = 0;
  private catchBounceTimer = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Game metrics
  private score = 0;
  private timeLeft = GAME_DURATION_SECONDS;
  private lives = INITIAL_LIVES;
  private caughtCount = 0;
  private goldenCount = 0;
  private hitsTaken = 0;
  private combo = 0;
  private bonusTriggered = false;
  private goldenRushRemaining = 0;
  private endReason: 'TIME_UP' | 'OUT_OF_LIVES' | null = null;

  // Entities
  private items: FallingItem[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private spawnTimer = 0.55;
  private nextItemId = 1;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;

    this.configureCanvasSize();
    loadSpriteBank().then((bank) => {
      this.sprites = bank;
      if (this.state !== 'PLAYING') {
        this.render();
      }
    });

    this.render();
    this.pushHud(true);
    this.startLoop();
  }

  private configureCanvasSize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = CANVAS_WIDTH * dpr;
    this.canvas.height = CANVAS_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public start(): void {
    soundFx.unlock();
    soundFx.playStart();
    this.score = 0;
    this.timeLeft = GAME_DURATION_SECONDS;
    this.lives = INITIAL_LIVES;
    this.caughtCount = 0;
    this.goldenCount = 0;
    this.hitsTaken = 0;
    this.combo = 0;
    this.bonusTriggered = false;
    this.goldenRushRemaining = 0;
    this.endReason = null;
    this.lastSecondTick = GAME_DURATION_SECONDS;

    this.playerX = CANVAS_WIDTH / 2;
    this.playerVx = 0;
    this.pointerTargetX = null;
    this.moveLeftHeld = false;
    this.moveRightHeld = false;
    this.invulnerableTimer = 0;
    this.catchBounceTimer = 0;
    this.shakeTimer = 0;

    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.spawnTimer = 0.45;

    // Seed two welcoming crispy pork rinds right at the start so the action feels immediate!
    this.spawnSpecificItem('pork_rind', CANVAS_WIDTH * 0.32, -28);
    this.spawnSpecificItem('pork_rind', CANVAS_WIDTH * 0.68, -96);

    this.setState('PLAYING');
    this.pushHud(true);
  }

  public togglePause(): void {
    if (this.state === 'PLAYING') {
      this.moveLeftHeld = false;
      this.moveRightHeld = false;
      this.pointerTargetX = null;
      this.setState('PAUSED');
    } else if (this.state === 'PAUSED') {
      this.lastTimestamp = performance.now();
      this.setState('PLAYING');
    }
  }

  public returnToTitle(): void {
    this.items = [];
    this.particles = [];
    this.floatingTexts = [];
    this.moveLeftHeld = false;
    this.moveRightHeld = false;
    this.pointerTargetX = null;
    this.playerX = CANVAS_WIDTH / 2;
    this.setState('TITLE_MENU');
    this.pushHud(true);
  }

  public setKeyState(direction: 'left' | 'right', pressed: boolean): void {
    if (direction === 'left') {
      this.moveLeftHeld = pressed;
      if (pressed) this.pointerTargetX = null;
    } else {
      this.moveRightHeld = pressed;
      if (pressed) this.pointerTargetX = null;
    }
  }

  public setPointerTarget(normalizedX: number | null): void {
    if (normalizedX === null) {
      this.pointerTargetX = null;
      return;
    }
    const clamped = Math.max(0, Math.min(1, normalizedX));
    this.pointerTargetX = 64 + clamped * (CANVAS_WIDTH - 128);
  }

  public getState(): GameState {
    return this.state;
  }

  private setState(next: GameState): void {
    this.state = next;
    this.callbacks.onStateChange(next);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.elapsedClock += dt;
      if (this.state === 'PLAYING') {
        this.update(dt);
      } else {
        // Gentle idle particles decay on pause/title/end
        this.updateParticles(dt * 0.5);
      }

      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    // Timer update
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    const wholeSec = Math.ceil(this.timeLeft);
    if (wholeSec <= 5 && wholeSec >= 1 && wholeSec < this.lastSecondTick) {
      this.lastSecondTick = wholeSec;
      soundFx.playTick();
    } else if (wholeSec < this.lastSecondTick) {
      this.lastSecondTick = wholeSec;
    }

    if (this.goldenRushRemaining > 0) {
      this.goldenRushRemaining = Math.max(0, this.goldenRushRemaining - dt);
    }
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
    }
    if (this.catchBounceTimer > 0) {
      this.catchBounceTimer = Math.max(0, this.catchBounceTimer - dt);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    // Player movement
    const margin = 66;
    if (this.pointerTargetX !== null) {
      const diff = this.pointerTargetX - this.playerX;
      const step = Math.sign(diff) * Math.min(Math.abs(diff) * 14, this.playerMaxSpeed * 1.45);
      this.playerVx = step;
      this.playerX += step * dt;
    } else {
      let desiredDir = 0;
      if (this.moveLeftHeld) desiredDir -= 1;
      if (this.moveRightHeld) desiredDir += 1;

      const targetVx = desiredDir * this.playerMaxSpeed;
      const accel = desiredDir !== 0 ? 18 : 14;
      this.playerVx += (targetVx - this.playerVx) * Math.min(1, accel * dt);
      if (Math.abs(this.playerVx) < 4 && desiredDir === 0) {
        this.playerVx = 0;
      }
      this.playerX += this.playerVx * dt;
    }
    this.playerX = Math.max(margin, Math.min(CANVAS_WIDTH - margin, this.playerX));

    // Dynamic spawn pacing over the 60s match
    const elapsed = GAME_DURATION_SECONDS - this.timeLeft;
    const difficulty = Math.min(1, elapsed / 52); // ramps smoothly 0 -> 1
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnWaveItem(difficulty);
      const baseInterval = this.goldenRushRemaining > 0 ? 0.34 : 0.78 - difficulty * 0.34;
      const jitter = (Math.random() - 0.5) * 0.14;
      this.spawnTimer = Math.max(0.26, baseInterval + jitter);
    }

    // Catch basket hitbox aligned directly with mascot's woven bamboo basket (กระด้ง)
    const basketCenterX = this.playerX;
    const basketCenterY = this.playerY + 18;
    const basketHalfW = 50;
    const basketHalfH = 22;

    // Update falling items
    const remaining: FallingItem[] = [];
    for (const item of this.items) {
      item.y += item.vy * dt;
      item.x += item.vx * dt + Math.sin(this.elapsedClock * 3 + item.wobblePhase) * 20 * dt;
      item.rotation += item.rotationSpeed * dt;

      // Keep horizontally within bounds
      if (item.x < 40) {
        item.x = 40;
        item.vx = Math.abs(item.vx);
      } else if (item.x > CANVAS_WIDTH - 40) {
        item.x = CANVAS_WIDTH - 40;
        item.vx = -Math.abs(item.vx);
      }

      const isHazard = item.kind === 'chili' || item.kind === 'hot_wok';
      // Slightly forgiving hitbox for hazards, generous hitbox for delicious pork rinds
      const hitPad = isHazard ? item.radius * 0.56 : item.radius * 0.88;
      const dx = Math.abs(item.x - basketCenterX);
      const dy = Math.abs(item.y - basketCenterY);
      const hitBasket = dx < basketHalfW + hitPad && dy < basketHalfH + hitPad;

      // Also check body overlap for hazards so avoiding looks visually honest
      const hitBody =
        isHazard &&
        Math.abs(item.x - this.playerX) < 34 + item.radius * 0.48 &&
        Math.abs(item.y - (this.playerY - 12)) < 48 + item.radius * 0.4;

      if (hitBasket || hitBody) {
        if (isHazard) {
          if (this.invulnerableTimer <= 0) {
            this.handleHazardHit(item);
          } else {
            remaining.push(item);
            continue;
          }
        } else {
          this.handlePorkRindCatch(item);
        }
        continue;
      }

      if (item.y > CANVAS_HEIGHT + 70) {
        // Missed a normal pork rind gently resets combo without losing life
        if (!isHazard) {
          this.combo = 0;
        }
        continue;
      }

      remaining.push(item);
    }
    this.items = remaining;

    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // End conditions
    if (this.lives <= 0) {
      this.finishGame('OUT_OF_LIVES');
      return;
    }
    if (this.timeLeft <= 0) {
      this.finishGame('TIME_UP');
      return;
    }

    // Throttle HUD React updates (~15Hz) for rock-solid 60fps Canvas
    if (this.elapsedClock - this.lastHudPush >= 0.065) {
      this.pushHud(false);
    }
  }

  private spawnWaveItem(difficulty: number): void {
    const roll = Math.random();
    let kind: ItemKind = 'pork_rind';

    if (this.goldenRushRemaining > 0) {
      // Golden Rush bonus wave: generous shower of golden & regular pork rinds, lighter hazards
      if (roll < 0.45) kind = 'golden_rind';
      else if (roll < 0.84) kind = 'pork_rind';
      else if (roll < 0.94) kind = 'chili';
      else kind = 'hot_wok';
    } else {
      const hazardChance = 0.22 + difficulty * 0.14;
      if (roll < hazardChance * 0.68) {
        kind = 'chili';
      } else if (roll < hazardChance) {
        kind = 'hot_wok';
      } else {
        kind = 'pork_rind';
      }
    }

    const x = 58 + Math.random() * (CANVAS_WIDTH - 116);
    const baseSpeed = 215 + difficulty * 135;
    const speedMult =
      kind === 'golden_rind' ? 1.12 : kind === 'hot_wok' ? 0.95 : kind === 'chili' ? 1.08 : 1.0;

    this.spawnSpecificItem(kind, x, -44, baseSpeed * speedMult + Math.random() * 45);
  }

  private spawnSpecificItem(kind: ItemKind, x: number, y: number, customVy?: number): void {
    const radius = kind === 'hot_wok' ? 30 : kind === 'golden_rind' ? 28 : 26;
    this.items.push({
      id: this.nextItemId++,
      kind,
      x,
      y,
      vx: (Math.random() - 0.5) * 24,
      vy: customVy ?? 210 + Math.random() * 30,
      radius,
      rotation: (Math.random() - 0.5) * 0.45,
      rotationSpeed: (Math.random() - 0.5) * 1.8,
      wobblePhase: Math.random() * Math.PI * 2,
      scale: kind === 'golden_rind' ? 1.14 : 1,
    });
  }

  private handlePorkRindCatch(item: FallingItem): void {
    const isGolden = item.kind === 'golden_rind';
    const points = isGolden ? GOLDEN_RIND_POINTS : PORK_RIND_POINTS;
    this.score += points;
    this.caughtCount += 1;
    if (isGolden) this.goldenCount += 1;
    this.combo += 1;
    this.catchBounceTimer = 0.2;

    soundFx.playCatch(isGolden);

    // Burst golden crispy crumbs & sparkles
    const colors = isGolden
      ? ['#fef08a', '#facc15', '#fb923c', '#ffffff']
      : ['#fde68a', '#fbbf24', '#f59e0b', '#d97706'];
    this.spawnBurst(item.x, item.y, isGolden ? 16 : 10, colors, isGolden ? 'spark' : 'crumb');

    this.floatingTexts.push({
      x: item.x,
      y: item.y - 10,
      text: isGolden ? `+${points} ทองคำ!` : `+${points}`,
      color: isGolden ? '#fef08a' : '#fff7ed',
      outline: isGolden ? '#92400e' : '#5c280a',
      life: 0,
      maxLife: 0.78,
      scale: isGolden ? 1.25 : 1.05,
    });

    // Check 300-point Special Bonus!
    if (!this.bonusTriggered && this.score >= BONUS_THRESHOLD) {
      this.bonusTriggered = true;
      this.score += BONUS_REWARD_POINTS;
      this.goldenRushRemaining = GOLDEN_RUSH_SECONDS;
      soundFx.playBonus();
      this.spawnBurst(CANVAS_WIDTH / 2, CANVAS_HEIGHT * 0.34, 34, ['#fef08a', '#fbbf24', '#f97316', '#ffffff'], 'spark');
      this.floatingTexts.push({
        x: CANVAS_WIDTH / 2,
        y: this.playerY - 90,
        text: `โบนัสพิเศษ! +${BONUS_REWARD_POINTS}`,
        color: '#fef08a',
        outline: '#78350f',
        life: 0,
        maxLife: 1.45,
        scale: 1.45,
      });
      this.callbacks.onBonusTriggered();
    }

    this.pushHud(true);
  }

  private handleHazardHit(item: FallingItem): void {
    this.lives = Math.max(0, this.lives - 1);
    this.hitsTaken += 1;
    this.combo = 0;
    this.invulnerableTimer = 1.15;
    this.shakeTimer = 0.28;
    this.shakeIntensity = 9;

    soundFx.playHit();
    this.spawnBurst(item.x, item.y, 16, ['#ef4444', '#f97316', '#fde047', '#450a0a'], 'circle');
    this.floatingTexts.push({
      x: this.playerX,
      y: this.playerY - 65,
      text: item.kind === 'chili' ? 'เผ็ดจี๊ด! -1 ชีวิต' : 'ร้อนมาก! -1 ชีวิต',
      color: '#fee2e2',
      outline: '#7f1d1d',
      life: 0,
      maxLife: 0.95,
      scale: 1.12,
    });

    this.pushHud(true);
  }

  private finishGame(reason: 'TIME_UP' | 'OUT_OF_LIVES'): void {
    this.endReason = reason;
    this.moveLeftHeld = false;
    this.moveRightHeld = false;
    this.pointerTargetX = null;
    soundFx.playGameOver();
    this.spawnBurst(this.playerX, this.playerY - 40, 28, ['#fde047', '#fbbf24', '#f97316', '#ffffff'], 'spark');
    this.setState('GAME_OVER');
    this.pushHud(true);
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    shape: Particle['shape']
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 75 + Math.random() * 195;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 65,
        size: 3.5 + Math.random() * 5,
        color: colors[i % colors.length],
        alpha: 1,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.35,
        shape,
      });
    }
  }

  private updateParticles(dt: number): void {
    const alive: Particle[] = [];
    for (const p of this.particles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
      p.alpha = 1 - p.life / p.maxLife;
      alive.push(p);
    }
    this.particles = alive;
  }

  private updateFloatingTexts(dt: number): void {
    const alive: FloatingText[] = [];
    for (const ft of this.floatingTexts) {
      ft.life += dt;
      if (ft.life >= ft.maxLife) continue;
      ft.y -= 52 * dt;
      alive.push(ft);
    }
    this.floatingTexts = alive;
  }

  private pushHud(force: boolean): void {
    if (!force && this.elapsedClock - this.lastHudPush < 0.06) return;
    this.lastHudPush = this.elapsedClock;
    this.callbacks.onHudUpdate({
      score: this.score,
      timeLeft: this.timeLeft,
      lives: this.lives,
      maxLives: INITIAL_LIVES,
      caughtCount: this.caughtCount,
      goldenCount: this.goldenCount,
      hitsTaken: this.hitsTaken,
      combo: this.combo,
      bonusTriggered: this.bonusTriggered,
      goldenRushRemaining: this.goldenRushRemaining,
      endReason: this.endReason,
    });
  }

  private render(): void {
    const ctx = this.ctx;
    ctx.save();

    // Screen shake on obstacle hit
    if (this.shakeTimer > 0) {
      const decay = this.shakeTimer / 0.28;
      const ox = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      const oy = (Math.random() - 0.5) * 2 * this.shakeIntensity * decay;
      ctx.translate(ox, oy);
    }

    // 1. Background Thai Diner Scene
    if (this.sprites.background) {
      const img = this.sprites.background;
      const scale = Math.max(CANVAS_WIDTH / img.naturalWidth, CANVAS_HEIGHT / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (CANVAS_WIDTH - dw) / 2;
      const dy = (CANVAS_HEIGHT - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, '#78350f');
      grad.addColorStop(0.65, '#b45309');
      grad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Subtle warm lighting wash so foreground items pop crisply
    const wash = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    wash.addColorStop(0, 'rgba(51, 23, 8, 0.26)');
    wash.addColorStop(0.55, 'rgba(255, 240, 200, 0.06)');
    wash.addColorStop(1, 'rgba(51, 23, 8, 0.16)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Golden Rush celebratory aura during bonus wave
    if (this.goldenRushRemaining > 0 && this.state === 'PLAYING') {
      const pulse = 0.09 + 0.05 * Math.sin(this.elapsedClock * 8);
      const aura = ctx.createRadialGradient(
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.45,
        80,
        CANVAS_WIDTH / 2,
        CANVAS_HEIGHT * 0.45,
        CANVAS_WIDTH * 0.65
      );
      aura.addColorStop(0, `rgba(253, 224, 71, ${pulse})`);
      aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    // Integrated wooden diner signboard displaying the brand name clearly inside the scene
    this.drawInSceneBrandSign(ctx);

    // 2. Floor ground shadow beneath mascot
    ctx.save();
    ctx.fillStyle = 'rgba(51, 23, 8, 0.28)';
    ctx.beginPath();
    ctx.ellipse(this.playerX, this.playerY + 66, 48, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Draw falling items
    for (const item of this.items) {
      this.drawFallingItem(ctx, item);
    }

    // 4. Draw animated foodie mascot character
    this.drawPlayer(ctx);

    // 5. Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        ctx.translate(p.x, p.y);
        ctx.rotate(this.elapsedClock * 5 + p.x);
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 1.4);
        ctx.lineTo(p.size * 0.45, -p.size * 0.45);
        ctx.lineTo(p.size * 1.4, 0);
        ctx.lineTo(p.size * 0.45, p.size * 0.45);
        ctx.lineTo(0, p.size * 1.4);
        ctx.lineTo(-p.size * 0.45, p.size * 0.45);
        ctx.lineTo(-p.size * 1.4, 0);
        ctx.lineTo(-p.size * 0.45, -p.size * 0.45);
        ctx.closePath();
        ctx.fill();
      } else if (p.shape === 'crumb') {
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.85);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 6. Floating score & feedback texts
    for (const ft of this.floatingTexts) {
      const progress = ft.life / ft.maxLife;
      const alpha = progress < 0.7 ? 1 : 1 - (progress - 0.7) / 0.3;
      const pop = progress < 0.14 ? 0.75 + (progress / 0.14) * 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale * pop, ft.scale * pop);
      ctx.font = '700 22px "Kanit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ft.outline;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawInSceneBrandSign(ctx: CanvasRenderingContext2D): void {
    // Positioned neatly on the central carved teak plaque of the Thai diner backdrop
    const cx = CANVAS_WIDTH / 2;
    const cy = 154;
    const w = 166;
    const h = 42;
    ctx.save();
    ctx.fillStyle = '#5c2d10';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 6);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 11.5px "Kanit", sans-serif';
    ctx.fillText('แคบหมูพรีเมียม', cx, cy - 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13.5px "Kanit", sans-serif';
    ctx.fillText('เจ๊วันเพ็ญ', cx, cy + 9);
    ctx.restore();
  }

  private drawFallingItem(ctx: CanvasRenderingContext2D, item: FallingItem): void {
    ctx.save();
    ctx.translate(item.x, item.y);

    // Subtle soft glow behind golden bonus pork rind
    if (item.kind === 'golden_rind') {
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, item.radius * 1.9);
      glow.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
      glow.addColorStop(0.55, 'rgba(245, 158, 11, 0.45)');
      glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, item.radius * 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle warning halo behind chili & hot wok hazards for instant readability
    if (item.kind === 'chili' || item.kind === 'hot_wok') {
      const hazardGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, item.radius * 1.45);
      hazardGlow.addColorStop(0, 'rgba(239, 68, 68, 0.34)');
      hazardGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = hazardGlow;
      ctx.beginPath();
      ctx.arc(0, 0, item.radius * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(item.rotation);
    ctx.scale(item.scale, item.scale);

    const drawSize = item.radius * 2.25;
    if (item.kind === 'pork_rind' || item.kind === 'golden_rind') {
      if (this.sprites.porkRind) {
        if (item.kind === 'golden_rind') {
          ctx.filter = 'brightness(1.22) saturate(1.38) drop-shadow(0 0 6px #facc15)';
        } else {
          ctx.filter = 'drop-shadow(0 3px 4px rgba(51,23,8,0.32))';
        }
        ctx.drawImage(this.sprites.porkRind, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.filter = 'none';
      } else {
        drawPorkRindFallback(ctx, item.radius, item.kind === 'golden_rind');
      }
    } else if (item.kind === 'chili') {
      if (this.sprites.chili) {
        ctx.filter = 'drop-shadow(0 3px 4px rgba(69,10,10,0.34))';
        ctx.drawImage(this.sprites.chili, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
        ctx.filter = 'none';
      } else {
        drawChiliFallback(ctx, item.radius);
      }
    } else {
      drawHotWok(ctx, item.radius, this.elapsedClock + item.wobblePhase);
    }

    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    // Invulnerability blink after hitting a chili or hot wok
    if (this.invulnerableTimer > 0 && Math.floor(this.invulnerableTimer * 14) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    const speedRatio = Math.min(1, Math.abs(this.playerVx) / this.playerMaxSpeed);
    const runBob =
      this.state === 'PLAYING'
        ? Math.sin(this.elapsedClock * 15) * 4.5 * speedRatio + Math.sin(this.elapsedClock * 3.5) * 1.6
        : Math.sin(this.elapsedClock * 3) * 2.5;
    const lean = (this.playerVx / this.playerMaxSpeed) * 0.11;

    let scaleX = 1;
    let scaleY = 1;
    if (this.catchBounceTimer > 0) {
      const b = Math.sin((this.catchBounceTimer / 0.2) * Math.PI);
      scaleX = 1 + b * 0.12;
      scaleY = 1 - b * 0.08;
    }

    ctx.translate(this.playerX, this.playerY + runBob);
    ctx.rotate(lean);
    ctx.scale(scaleX, scaleY);

    if (this.sprites.mascot) {
      const aspect = this.sprites.mascot.width / Math.max(1, this.sprites.mascot.height);
      const h = this.playerHeight;
      const w = Math.min(138, h * aspect);
      ctx.drawImage(this.sprites.mascot, -w / 2, -h / 2, w, h);
    } else {
      drawMascotFallback(ctx, this.playerWidth, this.playerHeight);
    }

    ctx.restore();

    // Subtle accessibility label for brand on basket during title menu
    if (this.state === 'TITLE_MENU') {
      ctx.save();
      ctx.font = '600 13px "Kanit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff8eb';
      ctx.strokeStyle = '#4d250d';
      ctx.lineWidth = 4;
      ctx.strokeText(`พร้อมเก็บ ${BRAND_NAME}!`, this.playerX, this.playerY - 82);
      ctx.fillText(`พร้อมเก็บ ${BRAND_NAME}!`, this.playerX, this.playerY - 82);
      ctx.restore();
    }
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
