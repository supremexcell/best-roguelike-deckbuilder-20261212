// Juice by hand, following the game-littlejs patterns: trauma-squared screen
// shake decaying at 1.8/s, brief hitstop on hits, a pooled particle burst,
// and floating text. Juice only reads events; it never changes game state.
// Everything is gated behind prefers-reduced-motion, flashing stays slow.

const POOL_SIZE = 500;

export class Juice {
  constructor(stageEl, canvas, floaterLayer) {
    this.stage = stageEl;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.floaters = floaterLayer;
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.trauma = 0;
    this.freezeUntil = 0;
    this.particles = [];
    for (let i = 0; i < POOL_SIZE; i += 1) {
      this.particles.push({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, color: '#fff' });
    }
    this.time = 0;
  }

  addTrauma(amount) {
    if (this.reduced) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  hitstop(seconds) {
    if (this.reduced) return;
    this.freezeUntil = Math.max(this.freezeUntil, performance.now() + seconds * 1000);
  }

  get frozen() {
    return performance.now() < this.freezeUntil;
  }

  burst(x, y, color, count = 14, speed = 220) {
    if (this.reduced) count = Math.min(count, 4);
    let spawned = 0;
    for (const p of this.particles) {
      if (p.alive) continue;
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      p.alive = true;
      p.x = x; p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 60;
      p.maxLife = 0.35 + Math.random() * 0.4;
      p.life = p.maxLife;
      p.size = 2 + Math.random() * 4;
      p.color = color;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  // Floating combat text. With freeze=true it holds mid-flight (screenshot staging).
  floater(x, y, text, cls = '', freeze = false) {
    const el = document.createElement('div');
    el.className = `floater ${cls}`;
    el.textContent = text;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.floaters.appendChild(el);
    if (freeze || this.reduced) {
      el.style.transform = 'translate(-50%, -130%) scale(1.15)';
      el.style.opacity = '1';
      if (!freeze) setTimeout(() => el.remove(), 900);
      return el;
    }
    const anim = el.animate([
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -120%) scale(1.25)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%, -210%) scale(1)', opacity: 0 },
    ], { duration: 950, easing: 'cubic-bezier(.2,.7,.3,1)' });
    anim.onfinish = () => el.remove();
    return el;
  }

  update(dt) {
    this.time += dt;
    // Trauma shake: squared falloff, smooth pseudo-noise offsets.
    if (this.trauma > 0) {
      this.trauma = Math.max(0, this.trauma - 1.8 * dt);
      const s = this.trauma * this.trauma;
      const dx = s * 16 * Math.sin(this.time * 71);
      const dy = s * 12 * Math.cos(this.time * 83);
      this.stage.style.transform = `translate(${dx}px, ${dy}px)`;
      if (this.trauma === 0) this.stage.style.transform = '';
    }
    // Particles.
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const p of this.particles) {
      if (!p.alive) continue;
      p.life -= dt;
      if (p.life <= 0) { p.alive = false; continue; }
      p.vy += 520 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
