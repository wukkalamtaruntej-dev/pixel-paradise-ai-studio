"use client";

import { useEffect, useRef, useState } from "react";

const SPARK_COLORS = ["#a855f7", "#ec4899", "#06b6d4", "#fbbf24", "#818cf8", "#f472b6"];

export function StudioMotion() {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const auraRef = useRef<HTMLDivElement | null>(null);
  const [scrollPct, setScrollPct] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const layer = layerRef.current;

    const spawnRipple = (x: number, y: number, target: HTMLElement) => {
      if (!layer) return;
      const isPrimary =
        target.classList.contains("studio-btn-primary") ||
        target.getAttribute("type") === "submit";
      const rect = target.getBoundingClientRect();
      const size = Math.max(42, Math.min(180, Math.max(rect.width, rect.height) * 0.95));

      const ripple = document.createElement("span");
      ripple.className = isPrimary ? "pp-click-ripple pp-click-ripple-primary" : "pp-click-ripple";
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      layer.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 650);

      // Subtle glowing spark burst on interactive taps (bigger on primary buttons)
      const count = isPrimary ? 14 : 6;
      for (let i = 0; i < count; i++) {
        const spark = document.createElement("span");
        spark.className = "pp-tap-spark";
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        const dist = isPrimary ? 34 + Math.random() * 52 : 18 + Math.random() * 28;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - (isPrimary ? 10 : 4);
        const col = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];
        const sz = isPrimary ? 4 + Math.random() * 4 : 3 + Math.random() * 2.5;
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        spark.style.width = `${sz}px`;
        spark.style.height = `${sz}px`;
        spark.style.background = col;
        spark.style.boxShadow = `0 0 8px ${col}`;
        spark.style.setProperty("--dx", `${dx.toFixed(1)}px`);
        spark.style.setProperty("--dy", `${dy.toFixed(1)}px`);
        layer.appendChild(spark);
        window.setTimeout(() => spark.remove(), 700);
      }

      // Pop spring class directly on tapped element
      target.classList.remove("pp-tap-pop");
      void target.offsetWidth;
      target.classList.add("pp-tap-pop");
      window.setTimeout(() => target.classList.remove("pp-tap-pop"), 320);
    };

    const handlePointerDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest(
        "button, a, [role='button'], label.cursor-pointer, input[type='checkbox']"
      ) as HTMLElement | null;
      if (!el) {
        // Gentle mini-sparkle even when tapping open areas!
        if (layer) {
          const dot = document.createElement("span");
          dot.className = "pp-click-ripple pp-click-ripple-soft";
          dot.style.left = `${e.clientX}px`;
          dot.style.top = `${e.clientY}px`;
          dot.style.width = "48px";
          dot.style.height = "48px";
          layer.appendChild(dot);
          window.setTimeout(() => dot.remove(), 550);
        }
        return;
      }
      spawnRipple(e.clientX, e.clientY, el);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!auraRef.current) return;
      auraRef.current.style.transform = `translate3d(${e.clientX - 190}px, ${e.clientY - 190}px, 0)`;
    };

    const handleScroll = () => {
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollPct(Math.min(100, Math.max(0, (window.scrollY / max) * 100)));
    };

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      {/* Ambient floating aurora orbs behind studio UI */}
      <div className="pp-aurora-bg" aria-hidden="true">
        <span className="pp-orb pp-orb-1" />
        <span className="pp-orb pp-orb-2" />
        <span className="pp-orb pp-orb-3" />
      </div>

      {/* Soft cursor-tracking spotlight aura */}
      <div ref={auraRef} className="pp-cursor-aura hidden md:block" aria-hidden="true" />

      {/* Top glowing scroll progress bar */}
      <div
        className="pp-scroll-bar"
        aria-hidden="true"
        style={{ width: `${scrollPct}%` }}
      />

      {/* Global tap ripple & sparkle particle overlay */}
      <div ref={layerRef} className="pp-fx-layer" aria-hidden="true" />
    </>
  );
}
