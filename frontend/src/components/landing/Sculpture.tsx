import { useRef, useEffect } from "react";
import { useReducedMotion } from "framer-motion";

export function Sculpture() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    let frame = 0,
      last = -100,
      visible = false,
      x = 0,
      y = 0,
      tx = 0,
      ty = 0;
    function move(e: PointerEvent) {
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    }
    function draw(now: number) {
      if (!visible) return;
      if (!reduced) frame = requestAnimationFrame(draw);
      if (now - last < 32 && !reduced) return;
      last = now;
      const n = Math.max(
        1,
        Math.round(el.clientWidth * Math.min(2, devicePixelRatio)),
      );
      if (el.width !== n) {
        el.width = n;
        el.height = n;
      }
      x += (tx - x) * 0.045;
      y += (ty - y) * 0.045;
      ctx!.setTransform(n / 640, 0, 0, n / 640, n / 2, n / 2);
      ctx!.clearRect(-320, -320, 640, 640);
      render(ctx!, reduced ? 0 : now / 1000, x, y);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) draw(performance.now());
    });
    observer.observe(el);
    const resize = new ResizeObserver(() => {
      if (reduced) draw(0);
    });
    resize.observe(el);
    if (!reduced) window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      observer.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced]);
  return (
    <canvas
      ref={canvas}
      width="640"
      height="640"
      className="block w-full aspect-square"
      aria-hidden="true"
    />
  );
}
const tau = Math.PI * 2,
  { cos, sin } = Math;
function render(c: CanvasRenderingContext2D, t: number, x: number, y: number) {
  function circle(r: number) {
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
  }
  function metal(a: number, colors: string[]) {
    const g = c.createLinearGradient(-a, -a * 0.24, a, a * 0.24);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
  }
  const shine = [
    "#6e240e",
    "#ff9c4b",
    "#fff4c3",
    "#d26419",
    "#69210b",
    "#ee7424",
    "#fff1c0",
    "#ba450c",
    "#522006",
  ];
  c.save();
  c.rotate(-0.34 + x * 0.06);
  for (let k = 0; k < 3; k++) {
    c.save();
    c.scale(1, 0.58 + 0.15 * k);
    circle(279 + k * 12);
    c.strokeStyle = "rgba(253,173,109,.22)";
    c.lineWidth = 1;
    c.stroke();
    c.rotate(t * 0.18 + k * 2.15);
    c.translate(279 + k * 12, 0);
    circle(3.5);
    c.fillStyle = "#ffce9c";
    c.fill();
    c.restore();
  }
  c.restore();
  // Orthographic projection of three milled cylinders. The rim and face rotate together.
  for (let level = 0; level < 3; level++) {
    const angle = 0.17 + x * 0.24 + 0.08 * sin(t * 0.6 + level);
    const tilt = 0.51 + 0.12 * sin(t * 0.65 + level * 0.8) + y * 0.11;
    const a = 199,
      depth = 32 * Math.sqrt(1 - tilt * tilt);
    const h = (1 - level) * (119 + 12 * sin(t * 0.8));
    c.save();
    c.rotate(angle);
    c.translate(0, h + 8 * cos(t * 0.9));
    c.beginPath();
    c.ellipse(0, depth, a, tilt * a, 0, 0, Math.PI);
    c.lineTo(-a, 0);
    c.ellipse(0, 0, a, tilt * a, 0, Math.PI, 0);
    c.closePath();
    c.fillStyle = metal(a, shine);
    c.fill();
    c.lineWidth = 1.1;
    for (let j = 0; j < 155; j++) {
      const u = ((j + ((t * 0.6) % 1)) * Math.PI) / 155,
        px = cos(u) * a,
        py = sin(u) * a * tilt;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px, py + depth - 2);
      c.strokeStyle = "rgba(50,12,1,.68)";
      c.stroke();
      c.beginPath();
      c.moveTo(px + 1, py);
      c.lineTo(px + 1, py + depth - 2);
      c.strokeStyle = "rgba(255,230,172,.35)";
      c.stroke();
    }
    c.scale(1, tilt);
    circle(a);
    c.fillStyle = metal(a, [
      "#ab400e",
      "#ff9a4e",
      "#ffdcac",
      "#ff8b3d",
      "#942703",
    ]);
    c.fill();
    c.strokeStyle = "#ffe9bf";
    c.lineWidth = 2;
    c.stroke();
    circle(191);
    c.strokeStyle = metal(a, shine);
    c.lineWidth = 8;
    c.stroke();
    const tint = c.createRadialGradient(-68, -80, 10, 25, 15, 230);
    tint.addColorStop(0, "#ffcd87");
    tint.addColorStop(0.5, "#ed792e");
    tint.addColorStop(1, "#85300c");
    circle(184);
    c.fillStyle = tint;
    c.fill();
    c.save();
    c.rotate(0.1 * t);
    for (let j = 0; j < 112; j++) {
      c.rotate(tau / 112);
      c.strokeStyle = "#6a210b99";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 166);
      c.lineTo(0, j % 7 ? 174 : 179);
      c.stroke();
    }
    c.restore();
    for (const r of [153, 156, 181]) {
      circle(r);
      c.lineWidth = 2;
      c.strokeStyle = metal(a, shine);
      c.stroke();
    }
    if (level < 2) {
      circle(183);
      c.fillStyle = "#35130590";
      c.fill();
    } else {
      c.rotate(-angle + 0.08 * sin(t * 0.62));
      c.textAlign = "center";
      c.font = "italic 265px 'Instrument Serif', Georgia, serif";
      for (let k = 10; k >= 0; k--) {
        c.fillStyle = k
          ? "#87340d"
          : metal(150, ["#e67930", "#ffe0a5", "#fff2c3", "#de6f1a"]);
        c.fillText("A", -8, 82 + k);
      }
      c.strokeStyle = "#ffecbb";
      c.lineWidth = 2;
      c.strokeText("A", -8, 82);
    }
    c.restore();
  }
}
