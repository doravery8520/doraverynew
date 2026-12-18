import { Terrain, TILE, drawTerrain } from "./terrain";

export const W = 480;
export const H = 640;
const COLS = W / TILE;

export interface HudState {
  score: number;
  lives: number;
  area: number;
  power: number;
}

export interface GameEvents {
  onHud: (hud: HudState) => void;
  onGameOver: (score: number) => void;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
}

type EnemyKind = "dart" | "spinner" | "gunship" | "turret" | "dome" | "fortress";

interface Enemy {
  kind: EnemyKind;
  ground: boolean;
  x: number;
  y: number;
  bx: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  maxHp: number;
  score: number;
  t: number;
  fireCd: number;
  aimCd: number;
  flash: number;
  dead: boolean;
  angle: number;
  phase: number;
  dir: number;
}

interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  dead: boolean;
}
interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  dead: boolean;
}
interface Bomb {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  t: number;
  dur: number;
}
interface Item {
  x: number;
  y: number;
  t: number;
  dead: boolean;
}
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  ring: boolean;
}
interface Decal {
  x: number;
  y: number;
  r: number;
}
interface Player {
  x: number;
  y: number;
  dead: boolean;
  respawn: number;
  invuln: number;
  fireCd: number;
  tilt: number;
  power: number;
}
interface Queued {
  delay: number;
  enemy: Enemy;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const dist2 = (ax: number, ay: number, bx: number, by: number) =>
  (ax - bx) ** 2 + (ay - by) ** 2;

const BOMB_RANGE = 140;
const BASE_SCROLL = 60;

function makeEnemy(kind: EnemyKind, x: number, y: number): Enemy {
  const base: Enemy = {
    kind,
    ground: false,
    x,
    y,
    bx: x,
    vx: 0,
    vy: 0,
    r: 12,
    hp: 1,
    maxHp: 1,
    score: 100,
    t: 0,
    fireCd: rand(0.8, 2),
    aimCd: 1,
    flash: 0,
    dead: false,
    angle: 0,
    phase: 0,
    dir: Math.random() < 0.5 ? -1 : 1,
  };
  switch (kind) {
    case "dart":
      base.vy = 210;
      base.r = 11;
      base.score = 100;
      break;
    case "spinner":
      base.vy = 230;
      base.r = 13;
      base.score = 150;
      break;
    case "gunship":
      base.vy = 90;
      base.r = 20;
      base.hp = base.maxHp = 6;
      base.score = 500;
      base.fireCd = 1;
      break;
    case "turret":
      base.ground = true;
      base.r = 14;
      base.score = 300;
      base.fireCd = rand(1, 2.4);
      break;
    case "dome":
      base.ground = true;
      base.r = 15;
      base.score = 200;
      break;
    case "fortress":
      base.ground = true;
      base.r = 70;
      base.hp = base.maxHp = 10;
      base.score = 5000;
      base.fireCd = 2;
      base.aimCd = 1.2;
      break;
  }
  return base;
}

export class Game {
  input: InputState = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false,
    bomb: false,
  };
  pointer = { active: false, x: 0, y: 0 };

  private terrain = new Terrain(COLS);
  private player!: Player;
  private shots: Shot[] = [];
  private bombs: Bomb[] = [];
  private bullets: Bullet[] = [];
  private enemies: Enemy[] = [];
  private queue: Queued[] = [];
  private items: Item[] = [];
  private particles: Particle[] = [];
  private decals: Decal[] = [];
  private scroll = 400;
  private time = 0;
  private elapsed = 0;
  private airTimer = 0;
  private groundTimer = 0;
  private fortressTimer = 0;
  private fortressActive = false;
  private score = 0;
  private lives = 3;
  private area = 1;
  private shake = 0;
  private banner: { text: string; sub: string; t: number } | null = null;
  private overTimer = 0;
  private overSent = false;
  private bombRequest = false;
  private hudKey = "";

  constructor(private events: GameEvents) {
    this.reset();
  }

  reset() {
    this.player = {
      x: W / 2,
      y: H - 90,
      dead: false,
      respawn: 0,
      invuln: 2,
      fireCd: 0,
      tilt: 0,
      power: 1,
    };
    this.shots = [];
    this.bombs = [];
    this.bullets = [];
    this.enemies = [];
    this.queue = [];
    this.items = [];
    this.particles = [];
    this.decals = [];
    this.elapsed = 0;
    this.airTimer = 1.5;
    this.groundTimer = 2.5;
    this.fortressTimer = 70;
    this.fortressActive = false;
    this.score = 0;
    this.lives = 3;
    this.area = 1;
    this.shake = 0;
    this.overTimer = 0;
    this.overSent = false;
    this.bombRequest = false;
    this.hudKey = "";
    this.showBanner("AREA 1", "지상 목표는 폭탄으로!");
    this.emitHud();
  }

  /** 터치 버튼용: 다음 프레임에 폭탄 1회 투하 */
  requestBomb() {
    this.bombRequest = true;
  }

  private showBanner(text: string, sub = "") {
    this.banner = { text, sub, t: 2.4 };
  }

  private difficulty() {
    return 1 + this.elapsed / 80 + (this.area - 1) * 0.35;
  }

  private emitHud() {
    const hud: HudState = {
      score: this.score,
      lives: this.lives,
      area: this.area,
      power: this.player.power,
    };
    const key = `${hud.score}|${hud.lives}|${hud.area}|${hud.power}`;
    if (key !== this.hudKey) {
      this.hudKey = key;
      this.events.onHud(hud);
    }
  }

  /** 타이틀 화면 등에서 배경만 흐르게 */
  idle(dt: number) {
    this.time += dt;
    this.scroll += BASE_SCROLL * dt;
    this.updateParticles(dt);
  }

  update(dt: number) {
    this.time += dt;
    this.elapsed += dt;
    const groundDy = BASE_SCROLL * dt;
    this.scroll += groundDy;
    if (this.shake > 0) this.shake -= dt;
    if (this.banner) {
      this.banner.t -= dt;
      if (this.banner.t <= 0) this.banner = null;
    }

    this.updatePlayer(dt);
    if (this.lives > 0) this.director(dt);
    this.updateQueue(dt);
    this.updateShots(dt);
    this.updateBombs(dt, groundDy);
    this.updateEnemies(dt, groundDy);
    this.updateBullets(dt);
    this.updateItems(dt);
    this.updateParticles(dt);
    for (const d of this.decals) d.y += groundDy;
    this.decals = this.decals.filter((d) => d.y < H + 40);

    this.collide();

    if (this.lives <= 0 && !this.overSent) {
      this.overTimer -= dt;
      if (this.overTimer <= 0) {
        this.overSent = true;
        this.events.onGameOver(this.score);
      }
    }
    this.emitHud();
  }

  // ───────────────────────── 플레이어 ─────────────────────────
  private updatePlayer(dt: number) {
    const p = this.player;
    if (p.dead) {
      if (this.lives > 0) {
        p.respawn -= dt;
        if (p.respawn <= 0) {
          p.dead = false;
          p.x = W / 2;
          p.y = H - 90;
          p.invuln = 2.5;
        }
      }
      return;
    }
    const speed = 270;
    let dx = 0;
    let dy = 0;
    if (this.pointer.active) {
      const tx = this.pointer.x - p.x;
      const ty = this.pointer.y - 70 - p.y;
      const d = Math.hypot(tx, ty);
      const max = speed * 1.5 * dt;
      if (d > 1) {
        const k = Math.min(1, max / d);
        p.x += tx * k;
        p.y += ty * k;
        dx = clamp(tx / 30, -1, 1);
      }
    } else {
      dx = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      dy = (this.input.down ? 1 : 0) - (this.input.up ? 1 : 0);
      const len = Math.hypot(dx, dy) || 1;
      p.x += (dx / len) * speed * dt;
      p.y += (dy / len) * speed * dt;
    }
    p.x = clamp(p.x, 20, W - 20);
    p.y = clamp(p.y, BOMB_RANGE + 40, H - 30);
    p.tilt += (dx - p.tilt) * Math.min(1, dt * 10);
    p.invuln = Math.max(0, p.invuln - dt);

    p.fireCd -= dt;
    if ((this.input.fire || this.pointer.active) && p.fireCd <= 0) {
      this.fireShots();
      p.fireCd = 0.11;
    }
    if ((this.input.bomb || this.bombRequest) && this.bombs.length === 0) {
      this.bombs.push({
        sx: p.x,
        sy: p.y - 10,
        tx: p.x,
        ty: p.y - BOMB_RANGE,
        t: 0,
        dur: 0.5,
      });
    }
    this.bombRequest = false;
  }

  private fireShots() {
    const p = this.player;
    const add = (ox: number, angle: number) => {
      const a = -Math.PI / 2 + angle;
      this.shots.push({
        x: p.x + ox,
        y: p.y - 14,
        vx: Math.cos(a) * 760,
        vy: Math.sin(a) * 760,
        dead: false,
      });
    };
    add(-6, 0);
    add(6, 0);
    if (p.power >= 2) {
      add(-12, -0.12);
      add(12, 0.12);
    }
    if (p.power >= 3) {
      add(-16, -0.26);
      add(16, 0.26);
    }
  }

  private killPlayer() {
    const p = this.player;
    if (p.dead || p.invuln > 0) return;
    p.dead = true;
    p.respawn = 1.6;
    p.power = 1;
    this.lives -= 1;
    this.shake = 0.5;
    this.explode(p.x, p.y, 2.2, ["#ffffff", "#ffd36b", "#ff7b3a", "#7cc4ff"]);
    for (const b of this.bullets) b.dead = true;
    if (this.lives <= 0) this.overTimer = 2.2;
  }

  // ───────────────────────── 스폰 ─────────────────────────
  private director(dt: number) {
    const d = this.difficulty();
    this.airTimer -= dt;
    this.groundTimer -= dt;
    this.fortressTimer -= dt;

    if (this.airTimer <= 0) {
      if (!this.fortressActive || Math.random() < 0.35) this.spawnAirWave(d);
      this.airTimer = rand(1.2, 2.3) / Math.sqrt(d);
    }
    if (this.groundTimer <= 0) {
      if (!this.fortressActive) this.spawnGround();
      this.groundTimer = rand(1.3, 2.4) / Math.sqrt(d);
    }
    if (this.fortressTimer <= 0 && !this.fortressActive) {
      this.spawnFortress();
    }
  }

  private spawnAirWave(d: number) {
    const roll = Math.random();
    if (roll < 0.4) {
      const x0 = rand(60, W - 60);
      const count = 4 + Math.min(3, Math.floor(d));
      const dir = Math.random() < 0.5 ? -1 : 1;
      for (let i = 0; i < count; i++) {
        const e = makeEnemy("dart", x0, -20);
        e.dir = dir;
        e.vy = 200 + d * 15;
        this.queue.push({ delay: i * 0.2, enemy: e });
      }
    } else if (roll < 0.75 || this.elapsed < 20) {
      const n = d > 2 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const e = makeEnemy("spinner", rand(40, W - 40), -20);
        this.queue.push({ delay: i * 0.35, enemy: e });
      }
    } else {
      const e = makeEnemy("gunship", rand(80, W - 80), -40);
      e.hp = e.maxHp = 5 + Math.floor(d);
      this.queue.push({ delay: 0, enemy: e });
    }
  }

  private screenToRow(y: number) {
    return Math.floor((H - TILE + this.scroll - y) / TILE);
  }

  private spawnGround() {
    const y = -24;
    const r = this.screenToRow(y);
    for (let tries = 0; tries < 8; tries++) {
      const x = rand(40, W - 40);
      if (!this.terrain.isLand(Math.floor(x / TILE), r)) continue;
      const kind: EnemyKind = Math.random() < 0.6 ? "turret" : "dome";
      this.enemies.push(makeEnemy(kind, x, y));
      if (kind === "turret" && Math.random() < 0.35) {
        const x2 = x + (x < W / 2 ? 56 : -56);
        if (this.terrain.isLand(Math.floor(x2 / TILE), r)) {
          this.enemies.push(makeEnemy("turret", x2, y));
        }
      }
      return;
    }
  }

  private spawnFortress() {
    const e = makeEnemy("fortress", W / 2, -90);
    e.hp = e.maxHp = 8 + this.area * 2;
    e.score = 5000 * this.area;
    this.enemies.push(e);
    this.fortressActive = true;
    this.showBanner("WARNING", "거대 요새 접근 중 — 중앙 코어를 폭격하라");
  }

  private updateQueue(dt: number) {
    for (const q of this.queue) {
      q.delay -= dt;
      if (q.delay <= 0) this.enemies.push(q.enemy);
    }
    this.queue = this.queue.filter((q) => q.delay > 0);
  }

  // ───────────────────────── 갱신 ─────────────────────────
  private updateShots(dt: number) {
    for (const s of this.shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -20 || s.x < -20 || s.x > W + 20) s.dead = true;
    }
    this.shots = this.shots.filter((s) => !s.dead);
  }

  private updateBombs(dt: number, groundDy: number) {
    for (const b of this.bombs) {
      b.t += dt;
      b.ty += groundDy;
      if (b.t >= b.dur) this.bombImpact(b.tx, b.ty);
    }
    this.bombs = this.bombs.filter((b) => b.t < b.dur);
  }

  private bombImpact(x: number, y: number) {
    this.explode(x, y, 0.9, ["#ffe08a", "#ff9a3c", "#8a6a4a"]);
    let hit = false;
    for (const e of this.enemies) {
      if (!e.ground || e.dead) continue;
      if (e.kind === "fortress") {
        if (dist2(x, y, e.x, e.y) < 30 * 30) {
          this.damage(e, 1);
          hit = true;
        }
      } else if (dist2(x, y, e.x, e.y) < (e.r + 16) ** 2) {
        this.damage(e, 1);
        hit = true;
      }
    }
    if (!hit) this.decals.push({ x, y, r: 7 });
  }

  private aim(x: number, y: number, speed: number, offset = 0) {
    const p = this.player;
    const a = p.dead
      ? Math.PI / 2 + offset
      : Math.atan2(p.y - y, p.x - x) + offset;
    this.bullets.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: 4,
      dead: false,
    });
  }

  private canFire(e: Enemy) {
    return !this.player.dead && e.y > 10 && e.y < H - 140;
  }

  private updateEnemies(dt: number, groundDy: number) {
    const d = this.difficulty();
    const bulletSpeed = Math.min(240, 140 + d * 18);
    const p = this.player;

    for (const e of this.enemies) {
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      switch (e.kind) {
        case "dart": {
          e.y += e.vy * dt;
          e.x = e.bx + Math.sin(e.t * 3.2) * 46 * e.dir;
          if (e.y > H + 30) e.dead = true;
          break;
        }
        case "spinner": {
          e.angle += dt * 12;
          if (e.phase === 0) {
            e.vx = clamp((p.x - e.x) * 1.6, -200, 200);
            if (e.y > p.y - 180 || e.t > 1.5) {
              e.phase = 1;
              e.vx = (e.x < p.x ? -1 : 1) * 150;
              if (this.canFire(e) && Math.random() < 0.35 + d * 0.15) {
                this.aim(e.x, e.y, bulletSpeed);
              }
            }
          } else {
            e.vy -= 700 * dt;
          }
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (e.phase === 1 && e.y < -40) e.dead = true;
          break;
        }
        case "gunship": {
          if (e.phase === 0) {
            e.y += e.vy * dt;
            if (e.y >= 110) {
              e.phase = 1;
              e.vx = 70 * e.dir;
            }
          } else if (e.phase === 1) {
            e.x += e.vx * dt;
            if (e.x < 40 || e.x > W - 40) e.vx *= -1;
            e.fireCd -= dt;
            if (e.fireCd <= 0 && this.canFire(e)) {
              for (const off of [-0.22, 0, 0.22]) {
                this.aim(e.x, e.y + 14, bulletSpeed, off);
              }
              e.fireCd = Math.max(0.8, 1.6 - d * 0.12);
            }
            if (e.t > 8) e.phase = 2;
          } else {
            e.y += 140 * dt;
            if (e.y > H + 40) e.dead = true;
          }
          break;
        }
        case "turret": {
          e.y += groundDy;
          e.angle = Math.atan2(p.y - e.y, p.x - e.x);
          e.fireCd -= dt;
          if (e.fireCd <= 0) {
            if (this.canFire(e)) this.aim(e.x, e.y, bulletSpeed * 0.9);
            e.fireCd = rand(1.6, 2.6) / Math.sqrt(d);
          }
          if (e.y > H + 30) e.dead = true;
          break;
        }
        case "dome": {
          e.y += groundDy;
          if (e.y > H + 30) e.dead = true;
          break;
        }
        case "fortress": {
          e.y += e.y < 170 ? groundDy * 1.2 : groundDy * 0.38;
          e.angle += dt * 0.6;
          if (e.y > 0 && e.y < H - 160 && !p.dead) {
            e.fireCd -= dt;
            if (e.fireCd <= 0) {
              const n = 10 + this.area * 2;
              const off = e.t * 0.7;
              for (let i = 0; i < n; i++) {
                const a = off + (i / n) * Math.PI * 2;
                this.bullets.push({
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * 120,
                  vy: Math.sin(a) * 120,
                  r: 4.5,
                  dead: false,
                });
              }
              e.fireCd = Math.max(1.3, 2.6 - this.area * 0.2);
            }
            e.aimCd -= dt;
            if (e.aimCd <= 0) {
              this.aim(e.x - 52, e.y + 26, bulletSpeed);
              this.aim(e.x + 52, e.y + 26, bulletSpeed);
              e.aimCd = 1.1;
            }
          }
          if (e.y > H + 100) {
            e.dead = true;
            this.fortressEnd(false);
          }
          break;
        }
      }
    }
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private fortressEnd(destroyed: boolean) {
    this.fortressActive = false;
    this.fortressTimer = 85;
    this.area += 1;
    this.showBanner(
      destroyed ? "AREA CLEAR" : `AREA ${this.area}`,
      destroyed ? `다음 구역: AREA ${this.area}` : "요새를 놓쳤다…",
    );
  }

  private updateBullets(dt: number) {
    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -10 || b.x > W + 10 || b.y < -10 || b.y > H + 10) b.dead = true;
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
  }

  private updateItems(dt: number) {
    for (const it of this.items) {
      it.t += dt;
      it.y += 70 * dt;
      it.x += Math.sin(it.t * 3) * 30 * dt;
      if (it.y > H + 20) it.dead = true;
    }
    this.items = this.items.filter((i) => !i.dead);
  }

  private updateParticles(dt: number) {
    for (const pt of this.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 1 - dt * 2.5;
      pt.vy *= 1 - dt * 2.5;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private explode(x: number, y: number, scale: number, colors: string[]) {
    const n = Math.floor(14 * scale);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(40, 220) * scale;
      const life = rand(0.35, 0.9);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life,
        max: life,
        size: rand(2, 4.5) * Math.sqrt(scale),
        color: colors[i % colors.length],
        ring: false,
      });
    }
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      life: 0.4,
      max: 0.4,
      size: 26 * scale,
      color: colors[0],
      ring: true,
    });
  }

  private damage(e: Enemy, amount: number) {
    e.hp -= amount;
    e.flash = 0.08;
    if (e.hp > 0) return;
    e.dead = true;
    this.score += e.score;
    if (e.kind === "fortress") {
      for (let i = 0; i < 6; i++) {
        this.explode(
          e.x + rand(-60, 60),
          e.y + rand(-40, 40),
          1.6,
          ["#ffffff", "#ffd36b", "#ff5a3a"],
        );
      }
      this.shake = 0.6;
      this.decals.push({ x: e.x, y: e.y, r: 50 });
      for (const b of this.bullets) b.dead = true;
      this.items.push({ x: e.x, y: e.y, t: 0, dead: false });
      this.fortressEnd(true);
      return;
    }
    if (e.ground) {
      this.decals.push({ x: e.x, y: e.y, r: e.r * 0.9 });
      this.explode(e.x, e.y, 1.1, ["#ffd36b", "#ff7b3a", "#5a4a3a"]);
      if (e.kind === "dome" && Math.random() < 0.4) {
        this.items.push({ x: e.x, y: e.y, t: 0, dead: false });
      }
    } else {
      this.explode(
        e.x,
        e.y,
        e.kind === "gunship" ? 1.6 : 1,
        ["#ffffff", "#ffd36b", "#ff7b3a"],
      );
      if (e.kind === "gunship" && Math.random() < 0.5) {
        this.items.push({ x: e.x, y: e.y, t: 0, dead: false });
      }
    }
  }

  // ───────────────────────── 충돌 ─────────────────────────
  private collide() {
    for (const s of this.shots) {
      for (const e of this.enemies) {
        if (e.ground || e.dead) continue;
        if (dist2(s.x, s.y, e.x, e.y) < (e.r + 4) ** 2) {
          s.dead = true;
          this.damage(e, 1);
          break;
        }
      }
    }
    this.shots = this.shots.filter((s) => !s.dead);

    const p = this.player;
    if (!p.dead) {
      if (p.invuln <= 0) {
        for (const b of this.bullets) {
          if (dist2(b.x, b.y, p.x, p.y) < (b.r + 5) ** 2) {
            b.dead = true;
            this.killPlayer();
            break;
          }
        }
        for (const e of this.enemies) {
          if (e.ground || e.dead || p.dead) continue;
          if (dist2(e.x, e.y, p.x, p.y) < (e.r * 0.7 + 7) ** 2) {
            this.damage(e, 99);
            this.killPlayer();
          }
        }
      }
      for (const it of this.items) {
        if (!p.dead && dist2(it.x, it.y, p.x, p.y) < 24 * 24) {
          it.dead = true;
          if (p.power < 3) p.power += 1;
          else this.score += 1000;
          this.particles.push({
            x: p.x,
            y: p.y,
            vx: 0,
            vy: 0,
            life: 0.35,
            max: 0.35,
            size: 34,
            color: "#7cf0ff",
            ring: true,
          });
        }
      }
    }
    this.bullets = this.bullets.filter((b) => !b.dead);
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  // ───────────────────────── 렌더링 ─────────────────────────
  render(ctx: CanvasRenderingContext2D, showPlayer = true) {
    ctx.save();
    if (this.shake > 0) {
      const s = this.shake * 10;
      ctx.translate(rand(-s, s), rand(-s, s));
    }
    drawTerrain(ctx, this.terrain, this.scroll, W, H, this.time);

    for (const d of this.decals) {
      ctx.fillStyle = "rgba(30,22,15,0.55)";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.r, d.r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const e of this.enemies) if (e.ground) this.drawEnemy(ctx, e);

    if (showPlayer) {
      this.drawReticle(ctx);
      for (const b of this.bombs) this.drawBomb(ctx, b);
    }

    // 공중 물체의 그림자
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    for (const e of this.enemies) {
      if (e.ground) continue;
      ctx.beginPath();
      ctx.ellipse(e.x + 16, e.y + 26, e.r * 0.8, e.r * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (showPlayer && !this.player.dead) {
      ctx.beginPath();
      ctx.ellipse(this.player.x + 18, this.player.y + 30, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const it of this.items) this.drawItem(ctx, it);
    for (const e of this.enemies) if (!e.ground) this.drawEnemy(ctx, e);

    ctx.globalCompositeOperation = "lighter";
    for (const s of this.shots) {
      ctx.fillStyle = "#9ff3ff";
      ctx.fillRect(s.x - 1.5, s.y - 8, 3, 14);
      ctx.fillStyle = "rgba(80,200,255,0.35)";
      ctx.fillRect(s.x - 3, s.y - 10, 6, 18);
    }
    ctx.globalCompositeOperation = "source-over";

    if (showPlayer) this.drawPlayer(ctx);

    for (const b of this.bullets) {
      ctx.fillStyle = "#ff3d6e";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffe3ea";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r - 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalCompositeOperation = "lighter";
    for (const pt of this.particles) {
      const k = pt.life / pt.max;
      ctx.globalAlpha = Math.max(0, k);
      if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3 * k;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.2 - k), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.5 + k * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.restore();

    if (showPlayer && this.banner) this.drawBanner(ctx);
  }

  private drawBanner(ctx: CanvasRenderingContext2D) {
    const b = this.banner!;
    const alpha = Math.min(1, b.t * 2, (2.4 - b.t) * 4);
    const warn = b.text === "WARNING";
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = warn ? "rgba(120,0,20,0.55)" : "rgba(0,0,0,0.45)";
    ctx.fillRect(0, H / 2 - 54, W, 92);
    ctx.textAlign = "center";
    ctx.fillStyle =
      warn && Math.floor(this.time * 6) % 2 === 0 ? "#ffd0d0" : warn ? "#ff4d5e" : "#ffffff";
    ctx.font = "bold 40px ui-monospace, monospace";
    ctx.fillText(b.text, W / 2, H / 2 - 6);
    if (b.sub) {
      ctx.font = "15px system-ui, sans-serif";
      ctx.fillStyle = "#e6f0ff";
      ctx.fillText(b.sub, W / 2, H / 2 + 24);
    }
    ctx.restore();
  }

  private drawReticle(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (p.dead) return;
    const x = p.x;
    const y = p.y - BOMB_RANGE;
    const locked = this.enemies.some(
      (e) =>
        e.ground &&
        (e.kind === "fortress"
          ? dist2(x, y, e.x, e.y) < 30 * 30
          : dist2(x, y, e.x, e.y) < (e.r + 14) ** 2),
    );
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * (locked ? 4 : 1.2));
    ctx.strokeStyle = locked ? "#ff4d5e" : "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2;
    const s = locked ? 11 : 13;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(s, s - 6);
      ctx.lineTo(s, s);
      ctx.lineTo(s - 6, s);
      ctx.stroke();
    }
    ctx.restore();
    if (locked) {
      ctx.fillStyle = "#ff4d5e";
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawBomb(ctx: CanvasRenderingContext2D, b: Bomb) {
    const k = b.t / b.dur;
    const x = b.sx + (b.tx - b.sx) * k;
    const y = b.sy + (b.ty - b.sy) * k;
    const r = 6 - k * 3;
    ctx.fillStyle = "#2b2b2b";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawItem(ctx: CanvasRenderingContext2D, it: Item) {
    const pulse = 1 + Math.sin(it.t * 8) * 0.12;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(124,240,255,0.25)";
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff9d2e";
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 16, 6);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 12px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("P", 0, 1);
    ctx.restore();
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const p = this.player;
    if (p.dead) return;
    if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) return;
    ctx.save();
    ctx.translate(p.x, p.y);
    // 엔진 불꽃
    const fl = 8 + Math.random() * 7;
    ctx.fillStyle = "#ffb347";
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 12 + fl);
    ctx.lineTo(4, 12);
    ctx.fill();
    ctx.fillStyle = "#fff3c4";
    ctx.beginPath();
    ctx.moveTo(-2, 12);
    ctx.lineTo(0, 12 + fl * 0.6);
    ctx.lineTo(2, 12);
    ctx.fill();
    // 날개 (기울기에 따라 한쪽이 좁아짐)
    const lw = 18 - Math.max(0, -p.tilt) * 6;
    const rw = 18 - Math.max(0, p.tilt) * 6;
    ctx.fillStyle = "#8fa6bd";
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(rw, 8);
    ctx.lineTo(rw - 3, 12);
    ctx.lineTo(0, 6);
    ctx.lineTo(-lw + 3, 12);
    ctx.lineTo(-lw, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3aa0ff";
    ctx.fillRect(rw - 5, 7, 3, 3);
    ctx.fillRect(-lw + 2, 7, 3, 3);
    // 동체
    ctx.fillStyle = "#e8eef5";
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(6, -6);
    ctx.lineTo(5, 13);
    ctx.lineTo(-5, 13);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#1e73c8";
    ctx.beginPath();
    ctx.ellipse(0, -7, 2.6, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
    const flash = e.flash > 0;
    ctx.save();
    ctx.translate(e.x, e.y);
    switch (e.kind) {
      case "dart": {
        ctx.fillStyle = flash ? "#fff" : "#e0414f";
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(12, -10);
        ctx.lineTo(0, -4);
        ctx.lineTo(-12, -10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd36b";
        ctx.fillRect(-2, -2, 4, 6);
        break;
      }
      case "spinner": {
        ctx.rotate(e.angle);
        ctx.fillStyle = flash ? "#fff" : "#36c9b4";
        for (let i = 0; i < 3; i++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(14, -4);
          ctx.lineTo(12, 5);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#e6fffb";
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "gunship": {
        ctx.fillStyle = flash ? "#fff" : "#6b4bc4";
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.lineTo(24, 2);
        ctx.lineTo(20, -14);
        ctx.lineTo(0, -8);
        ctx.lineTo(-20, -14);
        ctx.lineTo(-24, 2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#b9a6ff";
        ctx.beginPath();
        ctx.arc(0, 4, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ff4d5e";
        ctx.fillRect(-16, 4, 4, 6);
        ctx.fillRect(12, 4, 4, 6);
        this.drawHpBar(ctx, e, -18, -24, 36);
        break;
      }
      case "turret": {
        ctx.fillStyle = "#4a4f57";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = flash ? "#fff" : "#8a929c";
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.rotate(e.angle);
        ctx.fillStyle = "#2c3036";
        ctx.fillRect(4, -2.5, 14, 5);
        break;
      }
      case "dome": {
        ctx.fillStyle = "#59606a";
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 13);
        g.addColorStop(0, flash ? "#fff" : "#e8eef5");
        g.addColorStop(1, "#7d8896");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle =
          Math.floor(e.t * 3) % 2 === 0 ? "#ff9d2e" : "rgba(255,157,46,0.3)";
        ctx.beginPath();
        ctx.arc(0, 0, 3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case "fortress": {
        ctx.fillStyle = "#3a3f47";
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          ctx.lineTo(Math.cos(a) * 78, Math.sin(a) * 58);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#5c636e";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.strokeStyle = "#2a2e34";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-60, 0);
        ctx.lineTo(60, 0);
        ctx.moveTo(0, -46);
        ctx.lineTo(0, 46);
        ctx.stroke();
        // 측면 포대
        for (const sx of [-52, 52]) {
          ctx.fillStyle = "#555c66";
          ctx.beginPath();
          ctx.arc(sx, 26, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#22262b";
          ctx.fillRect(sx - 2.5, 26, 5, 14);
        }
        // 회전 링
        ctx.save();
        ctx.rotate(e.angle);
        ctx.strokeStyle = "#ffb347";
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        // 코어
        const pulse = 0.6 + Math.sin(e.t * 6) * 0.4;
        const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        g.addColorStop(0, flash ? "#ffffff" : "#ffe3ea");
        g.addColorStop(0.4, `rgba(255,60,90,${0.7 + pulse * 0.3})`);
        g.addColorStop(1, "rgba(120,0,30,0.9)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fill();
        this.drawHpBar(ctx, e, -50, -72, 100);
        break;
      }
    }
    ctx.restore();
  }

  private drawHpBar(
    ctx: CanvasRenderingContext2D,
    e: Enemy,
    x: number,
    y: number,
    w: number,
  ) {
    if (e.hp >= e.maxHp) return;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = "#ff4d5e";
    ctx.fillRect(x, y, (w * e.hp) / e.maxHp, 5);
  }
}
