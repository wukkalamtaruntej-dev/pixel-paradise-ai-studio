"use client";

const MOTES = [
  { left: "12%", top: "78%", size: 6, dur: "6.5s", delay: "0s" },
  { left: "26%", top: "86%", size: 4, dur: "7.8s", delay: "1.1s" },
  { left: "41%", top: "72%", size: 8, dur: "8.4s", delay: "0.4s" },
  { left: "58%", top: "84%", size: 5, dur: "6.9s", delay: "2.0s" },
  { left: "71%", top: "75%", size: 7, dur: "7.4s", delay: "0.8s" },
  { left: "84%", top: "82%", size: 4, dur: "6.2s", delay: "1.6s" },
  { left: "19%", top: "55%", size: 5, dur: "8.1s", delay: "2.4s" },
  { left: "64%", top: "50%", size: 6, dur: "7.2s", delay: "1.4s" },
  { left: "48%", top: "62%", size: 3, dur: "5.8s", delay: "0.9s" },
  { left: "89%", top: "60%", size: 5, dur: "7.9s", delay: "2.8s" },
];

const DROPS = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 6.5 + 3) % 98}%`,
  dur: `${0.75 + (i % 4) * 0.14}s`,
  delay: `${(i % 7) * 0.18}s`,
  opacity: 0.22 + (i % 3) * 0.12,
}));

export function AtmosphereOverlay({ fx }: { fx?: string }) {
  if (!fx || fx === "none" || fx === "freeze") return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {(fx === "vignette_dust" || fx === "glow_motes" || fx === "rain_streaks") && (
        <div
          className="absolute inset-0"
          style={{
            background:
              fx === "vignette_dust"
                ? "radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,0.58) 100%)"
                : "radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.34) 100%)",
          }}
        />
      )}

      {(fx === "glow_motes" || fx === "sparkles") &&
        MOTES.map((m, idx) => (
          <span
            key={idx}
            className={fx === "sparkles" ? "pp-sparkle-dot" : "pp-mote-dot"}
            style={{
              left: m.left,
              top: m.top,
              width: `${m.size}px`,
              height: `${m.size}px`,
              animationDuration: m.dur,
              animationDelay: m.delay,
            }}
          />
        ))}

      {fx === "vignette_dust" && (
        <div className="pp-film-grain absolute inset-0 opacity-20 mix-blend-overlay" />
      )}

      {fx === "rain_streaks" &&
        DROPS.map((d, idx) => (
          <span
            key={idx}
            className="pp-rain-drop"
            style={{
              left: d.left,
              animationDuration: d.dur,
              animationDelay: d.delay,
              opacity: d.opacity,
            }}
          />
        ))}
    </div>
  );
}
