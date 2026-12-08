import type { CasinoEffect, CasinoPreferences } from "./casinoStore";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  rotation: number;
  spin: number;
  kind: "coin" | "ribbon" | "spark";
};
const COLORS = ["#ffd16a", "#ff315d", "#ff3acb", "#39ddff", "#ad6aff", "#fff0bf"];
const random = (min: number, max: number) => min + Math.random() * (max - min);
let audio: AudioContext | null = null;

export function unlockCasinoAudio() {
  audio ??= new AudioContext();
  void audio.resume().catch(() => undefined);
}

function sound(kind: CasinoEffect["kind"]) {
  if (!audio || audio.state !== "running") return;
  const context = audio;
  const notes =
    kind === "jackpot"
      ? [523, 659, 784, 1047, 784, 1047, 1319, 1568]
      : kind === "reward"
        ? [659, 880, 1319]
        : kind === "win"
          ? [523, 659, 784, 1047]
          : kind === "spin"
            ? [196, 261, 392]
            : [880];
  for (const [index, frequency] of notes.entries()) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = kind === "spin" ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    const start = context.currentTime + index * 0.09;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.07, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.25);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }
}

function createCoin() {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const gold = context.createLinearGradient(8, 6, 88, 90);
  gold.addColorStop(0, "#fff9c0");
  gold.addColorStop(0.26, "#ffdf6c");
  gold.addColorStop(0.55, "#f5a825");
  gold.addColorStop(0.77, "#fff3a2");
  gold.addColorStop(1, "#a96707");
  context.fillStyle = gold;
  context.beginPath();
  context.arc(48, 48, 43, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#fff4a9";
  context.lineWidth = 3;
  context.stroke();
  context.beginPath();
  context.arc(48, 48, 34, 0, Math.PI * 2);
  context.strokeStyle = "#b97816";
  context.lineWidth = 2;
  context.stroke();
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    context.beginPath();
    context.moveTo(48 + Math.cos(angle) * 36.5, 48 + Math.sin(angle) * 36.5);
    context.lineTo(48 + Math.cos(angle) * 40, 48 + Math.sin(angle) * 40);
    context.strokeStyle = i % 2 ? "#a86e13" : "#fff5c2";
    context.lineWidth = 1.4;
    context.stroke();
  }
  context.font = "italic 900 48px Georgia, serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#a5610b";
  context.fillText("7", 50, 52);
  context.fillStyle = "#fff6ac";
  context.fillText("7", 48, 50);
  return canvas;
}

export function createCasinoEffects(canvas: HTMLCanvasElement, reducedMotion = false) {
  const context = canvas.getContext("2d");
  const particles: Particle[] = [];
  const coin = createCoin();
  let frame = 0;
  let previous = 0;
  let width = 1;
  let height = 1;
  let disposed = false;

  function clear() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    particles.length = 0;
    context?.clearRect(0, 0, width, height);
  }

  function draw(now: number) {
    if (!context || disposed || document.hidden) {
      clear();
      return;
    }
    const elapsed = previous === 0 ? 0.016 : Math.min(0.05, (now - previous) / 1000);
    previous = now;
    context.clearRect(0, 0, width, height);
    for (let index = particles.length - 1; index >= 0; index--) {
      const particle = particles[index];
      if (!particle) continue;
      particle.age += elapsed;
      if (particle.age > particle.life) {
        particles.splice(index, 1);
        continue;
      }
      if (particle.age < 0) continue;
      particle.vy += (particle.kind === "spark" ? 120 : 330) * elapsed;
      particle.x += particle.vx * elapsed;
      particle.y += particle.vy * elapsed;
      particle.rotation += particle.spin * elapsed;
      context.save();
      context.globalAlpha = Math.min(1, (particle.life - particle.age) * 1.5);
      context.translate(particle.x, particle.y);
      context.rotate(particle.rotation);
      if (particle.kind === "coin") {
        context.scale(Math.max(0.18, Math.abs(Math.cos(particle.age * 5 + particle.rotation))), 1);
        context.drawImage(
          coin,
          -particle.size,
          -particle.size,
          particle.size * 2,
          particle.size * 2,
        );
      } else if (particle.kind === "ribbon") {
        context.fillStyle = particle.color;
        context.fillRect(-particle.size / 2, -particle.size / 4, particle.size, particle.size / 2);
      } else {
        context.fillStyle = particle.color;
        context.shadowColor = particle.color;
        context.shadowBlur = 10;
        context.beginPath();
        context.arc(0, 0, particle.size / 2, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }
    if (particles.length > 0) frame = requestAnimationFrame(draw);
    else {
      frame = 0;
      previous = 0;
    }
  }

  function burst(effect: CasinoEffect, preferences: CasinoPreferences) {
    if (disposed || document.hidden) return;
    if (preferences.sound) sound(effect.kind);
    if (!context || reducedMotion || preferences.reducedMotion) return;
    const rect = canvas.getBoundingClientRect();
    width = rect.width || window.innerWidth;
    height = rect.height || window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(width * pixelRatio) ||
      canvas.height !== Math.round(height * pixelRatio)
    ) {
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }
    const jackpot = effect.kind === "jackpot";
    const reward = effect.kind === "reward";
    const count = Math.round(
      (jackpot
        ? 320
        : reward
          ? 85
          : effect.kind === "win"
            ? 100 * effect.strength
            : effect.kind === "spin"
              ? 24
              : 35) * (preferences.maxEffects ? 1 : 0.4),
    );
    for (let i = 0; i < count; i++) {
      const rain = jackpot && i % 3 === 0;
      const side = i % 2 === 0;
      const originX = jackpot ? (side ? 0 : width) : reward ? width * 0.86 : width / 2;
      const originY = jackpot ? height * 0.9 : reward ? 100 : height * 0.48;
      const angle = jackpot
        ? side
          ? random(-1.35, -0.5)
          : random(-2.65, -1.8)
        : random(-Math.PI, 0.3);
      const speed = jackpot ? random(300, 850) : random(80, reward ? 380 : 460);
      particles.push({
        x: rain ? random(0, width) : originX,
        y: rain ? random(-120, -20) : originY,
        vx: rain ? random(-60, 60) : Math.cos(angle) * speed,
        vy: rain ? random(80, 180) : Math.sin(angle) * speed,
        age: jackpot ? -random(0, 1.1) : 0,
        life: jackpot ? random(2.3, 4.5) : random(1.2, 2.5),
        size: i % 3 === 0 ? random(12, 24) : random(5, 11),
        color: COLORS[i % COLORS.length] ?? "#ffd16a",
        rotation: random(0, Math.PI * 2),
        spin: random(-6, 6),
        kind:
          effect.kind === "spin" || effect.kind === "reel"
            ? "spark"
            : i % 3 === 0
              ? "coin"
              : i % 3 === 1
                ? "ribbon"
                : "spark",
      });
    }
    if (particles.length > 550) particles.splice(0, particles.length - 550);
    if (frame === 0) frame = requestAnimationFrame(draw);
  }
  document.addEventListener("visibilitychange", clear);
  return {
    burst,
    destroy() {
      disposed = true;
      clear();
      document.removeEventListener("visibilitychange", clear);
    },
  };
}
