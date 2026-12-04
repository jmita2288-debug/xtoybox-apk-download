import { useEffect, useRef, useState } from "react";

/**
 * Neve discreta na temporada de Natal (1º de dezembro a 6 de janeiro, data do aparelho).
 *
 * Desempenho e navegação:
 * - um único <canvas> fixo, com pointer-events: none: não intercepta toque, clique nem rolagem;
 * - começa depois do carregamento da página (requestIdleCallback), sem atrasar o conteúdo;
 * - poucos flocos (proporcional à área da tela, no máximo 56) e densidade de pixels limitada;
 * - pausa quando a aba fica em segundo plano e para de desenhar fora do horário da temporada;
 * - desligada com "reduzir movimento" do sistema ou com economia de dados ativa.
 * Fica abaixo do cabeçalho e dos menus (z-index em xt-ui.css), então nunca cobre a navegação.
 */

type Flake = { x: number; y: number; r: number; speed: number; drift: number; phase: number; alpha: number };

const MAX_FLAKES = 56;
const MIN_FLAKES = 16;
const AREA_PER_FLAKE = 26_000; // px² por floco
const MAX_DPR = 1.5;

export function isSnowSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

function snowAllowed() {
  if (typeof window === "undefined") return false;
  if (!isSnowSeason()) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return !connection?.saveData;
}

function makeFlake(width: number, height: number, anywhere: boolean): Flake {
  const r = 0.8 + Math.random() * 1.9;
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -6 - Math.random() * 40,
    r,
    // Flocos maiores caem um pouco mais rápido, como perspectiva.
    speed: 14 + r * 12 + Math.random() * 10,
    drift: 6 + Math.random() * 14,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.45,
  };
}

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);

  // Liga só depois que a página terminou de carregar e o navegador está ocioso.
  useEffect(() => {
    if (!snowAllowed()) return;
    const start = () => setEnabled(true);
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
      .requestIdleCallback;
    let handle = 0;
    const schedule = () => {
      handle = idle ? idle(start, { timeout: 2500 }) : window.setTimeout(start, 1200);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      if (motion.matches) setEnabled(false);
    };
    motion.addEventListener?.("change", onMotionChange);
    return () => {
      window.removeEventListener("load", schedule);
      motion.removeEventListener?.("change", onMotionChange);
      if (handle) {
        const cancel = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
        if (idle && cancel) cancel(handle);
        else window.clearTimeout(handle);
      }
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;
    let color = "255, 255, 255";

    const readTheme = () => {
      // Tema claro: flocos cinza-azulados para continuarem visíveis sem pesar.
      color = document.documentElement.dataset.theme === "light" ? "120, 136, 156" : "255, 255, 255";
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.max(MIN_FLAKES, Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE)));
      if (flakes.length > target) flakes = flakes.slice(0, target);
      while (flakes.length < target) flakes.push(makeFlake(width, height, true));
    };

    const draw = (now: number) => {
      // Passo limitado: após uma pausa longa os flocos não "saltam".
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.phase += dt * 0.9;
        flake.y += flake.speed * dt;
        flake.x += Math.sin(flake.phase) * flake.drift * dt;
        if (flake.y - flake.r > height || flake.x < -10 || flake.x > width + 10) {
          Object.assign(flake, makeFlake(width, height, false));
        }
        context.globalAlpha = flake.alpha;
        context.beginPath();
        context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        context.fill();
      }
      context.globalAlpha = 1;
      context.fillStyle = `rgb(${color})`;
      frame = window.requestAnimationFrame(draw);
    };

    const startLoop = () => {
      if (frame) return;
      last = 0;
      context.fillStyle = `rgb(${color})`;
      frame = window.requestAnimationFrame(draw);
    };
    const stopLoop = () => {
      window.cancelAnimationFrame(frame);
      frame = 0;
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    };
    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else if (isSnowSeason()) startLoop();
    };
    const themeObserver = new MutationObserver(() => {
      readTheme();
      context.fillStyle = `rgb(${color})`;
    });

    readTheme();
    resize();
    startLoop();
    window.addEventListener("resize", onResize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      stopLoop();
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      themeObserver.disconnect();
    };
  }, [enabled]);

  if (!enabled) return null;
  return <canvas ref={canvasRef} className="xt-snow" aria-hidden="true" />;
}
