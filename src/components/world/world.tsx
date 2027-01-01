"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { site } from "@/lib/site";
import type { Article } from "@/types/article";
import type { Repo } from "@/types/repo";
import { Engine } from "@/world/engine";
import type { Poi, WorldData } from "@/world/level";

type Phase = "loading" | "ready" | "playing" | "paused" | "failed";

export function World({
  repos,
  articles,
  autoEnter = false,
}: {
  repos: Repo[];
  articles: Article[];
  /** Skip the intro and start walking as soon as the engine is ready. */
  autoEnter?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const minimapRef = useRef<HTMLCanvasElement>(null);
  const resumeRef = useRef<HTMLButtonElement>(null);
  const engineRef = useRef<Engine | null>(null);
  const phaseRef = useRef<Phase>("loading");

  const [phase, setPhaseState] = useState<Phase>("loading");
  const [poi, setPoi] = useState<Poi | null>(null);
  const [stats, setStats] = useState<{ renderer: string; fps: number } | null>(
    null
  );
  const touch = useSyncExternalStore(
    subscribeCoarsePointer,
    getCoarsePointer,
    () => false
  );

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const data: WorldData = {
      repos,
      articles,
      journey: site.journey.map(({ city, jp, label, note }) => ({
        city,
        jp,
        label,
        note,
      })),
      socials: [...site.socials],
      intro: site.intro,
      skills: [...site.skills],
      name: site.name,
      role: site.role,
      tagline: site.tagline,
    };

    // Deferred start keeps StrictMode's throwaway first mount from
    // configuring the canvas with a GPU device it immediately destroys —
    // two devices on one canvas can deadlock the compositor.
    const timer = window.setTimeout(() => {
      Engine.create(canvas, minimapRef.current, data, {
        onPrompt: setPoi,
        onStats: (renderer, fps) => setStats({ renderer, fps }),
      })
        .then((engine) => {
          if (cancelled) {
            engine.destroy();
            return;
          }
          engineRef.current = engine;
          if (autoEnter) {
            // /play: no user gesture yet, so walking starts immediately and
            // pointer lock is picked up on the first canvas click.
            engine.start();
            setPhase("playing");
          } else {
            setPhase("ready");
          }
        })
        .catch((err) => {
          console.error("world: engine failed to start", err);
          if (!cancelled) setPhase("failed");
        });
    }, 80);

    const onLockChange = () => {
      const locked = document.pointerLockElement === canvas;
      if (
        !locked &&
        phaseRef.current === "playing" &&
        !window.matchMedia("(pointer: coarse)").matches
      ) {
        engineRef.current?.stop();
        setPhase("paused");
      }
    };
    document.addEventListener("pointerlockchange", onLockChange);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      document.removeEventListener("pointerlockchange", onLockChange);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
    // The data props are fetched once on the server; safe to init once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = useCallback(() => {
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    engine.start();
    setPhase("playing");
    if (!window.matchMedia("(pointer: coarse)").matches) {
      // Chrome returns a promise that rejects when pointer lock is not
      // available (iframes, permissions) — the keyboard still works then.
      try {
        void Promise.resolve(canvas.requestPointerLock?.()).catch(
          () => undefined
        );
      } catch {
        // Older engines throw synchronously; walking works regardless.
      }
    }
  }, [setPhase]);

  const pause = useCallback(() => {
    engineRef.current?.stop();
    if (document.pointerLockElement) document.exitPointerLock();
    setPhase("paused");
  }, [setPhase]);

  useEffect(() => {
    if (phase === "paused") resumeRef.current?.focus();
    if (phase !== "playing") return;
    canvasRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector('[role="dialog"]')
      )
        pause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pause]);

  const interact = useCallback(() => {
    engineRef.current?.interact();
  }, []);

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-(--bg)">
      <canvas
        ref={canvasRef}
        tabIndex={-1}
        onClick={() => {
          // Grab pointer lock on the first click after an auto-entered
          // (/play) session, or whenever the lock was lost without pausing.
          if (
            phaseRef.current !== "playing" ||
            document.pointerLockElement ||
            window.matchMedia("(pointer: coarse)").matches
          ) {
            return;
          }
          try {
            void Promise.resolve(
              canvasRef.current?.requestPointerLock?.()
            ).catch(() => undefined);
          } catch {
            // Pointer lock unavailable — keyboard walking still works.
          }
        }}
        className="h-full w-full touch-none outline-none"
        aria-label="A walkable 3D gallery of Yusuke Hakamaya's work and airsoft self-portrait"
      />

      {/* Print-style vignette on top of both render paths. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.22) 100%)",
        }}
      />

      {/* Keep the map mounted for the engine, even behind the ticket. */}
      <div
        className={
          phase === "playing"
            ? "absolute inset-x-4 top-4 flex items-start justify-between"
            : "invisible absolute"
        }
      >
        <button
          type="button"
          onClick={pause}
          onKeyDown={(e) => e.stopPropagation()}
          className="glass min-h-11 cursor-pointer px-4 text-sm hover:text-(--color-accent)"
        >
          II　Menu{!touch && " · Esc"}
        </button>
        <div className="glass pointer-events-none p-1">
          <canvas
            ref={minimapRef}
            aria-label="Gallery map, north up"
            className="block h-auto w-24 sm:w-32 [@media(max-height:480px)]:w-20"
          />
        </div>
      </div>

      {phase === "playing" && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-(--bg) bg-(--fg)/80"
          />

          {!poi && (
            <div className="pointer-events-none absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] flex justify-center text-sm">
              {touch ? (
                <div className="flex w-full justify-around">
                  <span className="glass px-3 py-2">✥ Drag to walk</span>
                  <span className="glass px-3 py-2">↔ Swipe to turn</span>
                </div>
              ) : (
                <p className="glass px-4 py-2 text-center">
                  WASD walk · Mouse or ← → turn · E open
                </p>
              )}
            </div>
          )}

          {/* Interaction prompt */}
          <div
            role="status"
            aria-atomic="true"
            className="pointer-events-none absolute inset-x-3 bottom-[max(1rem,env(safe-area-inset-bottom))] mx-auto max-w-md"
          >
            {poi && (
              <div className="glass flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="eyebrow">
                    {poi.kind === "exit" ? "Doorway" : "Exhibit"}
                  </p>
                  <p className="line-clamp-2 break-words font-medium leading-tight">
                    {poi.label}
                  </p>
                  {poi.sub && (
                    <p className="mt-1 line-clamp-3 text-xs text-(--muted) [@media(max-height:480px)]:line-clamp-1">
                      {poi.sub}
                    </p>
                  )}
                </div>
                {poi.url && (
                  <button
                    type="button"
                    onClick={interact}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="pointer-events-auto min-h-11 cursor-pointer bg-(--fg) px-3 text-sm text-(--bg)"
                  >
                    {!touch && "E · "}
                    {poi.internal ? "Enter →" : "Open ↗"}
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* --------------------------------------------- Overlay screens */}
      {phase !== "playing" && (
        <div className="absolute inset-0 flex overflow-y-auto bg-(--bg)/65 p-4">
          <div className="glass m-auto w-full max-w-2xl p-5 sm:p-8">
            {phase === "failed" ? (
              <>
                <p className="eyebrow">yhakamay.me</p>
                <h1 className="mt-4 text-3xl font-medium">
                  The gallery could not open.
                </h1>
                <p className="mt-3 leading-relaxed text-(--muted)">
                  Your browser refused either WebAssembly or the canvas. The
                  classic edition has everything, in plain print.
                </p>
                <Link
                  href="/classic"
                  className="rule-link mt-6 inline-block text-(--color-accent)"
                >
                  Read the classic edition →
                </Link>
              </>
            ) : (
              <>
                <header className="flex items-center justify-between border-b pb-3">
                  <p className="font-medium">{site.name}</p>
                  <p className="eyebrow">Gallery pass</p>
                </header>
                <div className="my-6 grid items-center gap-5 sm:grid-cols-[1fr_14rem]">
                  <div>
                    <h1 className="text-4xl font-medium leading-none tracking-tight sm:text-5xl">
                      {phase === "paused" ? (
                        "Intermission"
                      ) : (
                        <>
                          A walk through{" "}
                          <em className="text-(--color-accent)">my work.</em>
                        </>
                      )}
                    </h1>
                    <p className="mt-3 text-base leading-snug text-(--muted)">
                      {phase === "paused"
                        ? "Resume from where you stopped."
                        : "Explore my projects, writing and life in a 3D gallery built from my 42 Tokyo raycaster."}{" "}
                      Walk up to a wall to read its label.
                    </p>
                  </div>
                  <FloorGuide />
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed pt-5">
                  <button
                    ref={resumeRef}
                    type="button"
                    onClick={enter}
                    disabled={phase === "loading"}
                    className="min-h-12 cursor-pointer bg-(--fg) px-5 text-(--bg) hover:opacity-80 disabled:cursor-wait disabled:opacity-60"
                  >
                    {phase === "loading"
                      ? "Preparing gallery…"
                      : phase === "paused"
                        ? "Resume →"
                        : "Enter gallery →"}
                  </button>
                  <Link
                    href="/classic"
                    className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
                  >
                    Classic edition
                  </Link>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-(--muted)">
                  {touch
                    ? "Drag on the left to walk, swipe on the right to turn. Tap Open to follow a link."
                    : "WASD or ↑ ↓ to walk · Mouse or ← → to turn · E to open · Esc for menu"}
                </p>
                {phase === "paused" && stats && (
                  <p className="mt-3 font-mono text-xs text-(--muted)">
                    {stats.renderer} · WASM · {stats.fps} fps
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Virtual stick indicator (touch) */}
      {phase === "playing" && touch && <TouchStick engineRef={engineRef} />}
    </div>
  );
}

/** Simplified plan of the north corridor and the two wings off the lobby. */
function FloorGuide() {
  return (
    <svg
      viewBox="0 0 224 158"
      role="img"
      aria-label="From the lobby, go west for Work, east for Writing, north for Journey and About."
      className="mx-auto w-full max-w-56 text-(--color-accent) max-sm:h-32"
    >
      <path
        d="M76 5H148V43H126V96H219V153H5V96H98V43H76Z"
        fill="currentColor"
        fillOpacity=".06"
        stroke="currentColor"
      />
      <path d="M78 60H146V81H78Z" fill="var(--card)" />
      <path
        d="M80 119H144M112 119V84M112 56V40"
        stroke="currentColor"
        strokeDasharray="2 3"
      />
      <circle cx="112" cy="119" r="4" fill="currentColor" />
      <g textAnchor="middle" fill="currentColor" fontSize="16">
        <text x="112" y="30">
          About
        </text>
        <text x="112" y="76">
          Journey
        </text>
        <text x="42" y="125">
          Work
        </text>
        <text x="181" y="125">
          Writing
        </text>
        <text x="112" y="143" fontSize="12" letterSpacing="2">
          LOBBY
        </text>
      </g>
    </svg>
  );
}

function subscribeCoarsePointer(onChange: () => void): () => void {
  const mq = window.matchMedia("(pointer: coarse)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getCoarsePointer(): boolean {
  return window.matchMedia("(pointer: coarse)").matches;
}

/** Renders the virtual-stick origin/knob while the left thumb is down. */
function TouchStick({
  engineRef,
}: {
  engineRef: React.RefObject<Engine | null>;
}) {
  const [joy, setJoy] = useState({
    active: false,
    originX: 0,
    originY: 0,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const j = engineRef.current?.input.joy;
      if (j) {
        setJoy((prev) =>
          prev.active !== j.active ||
          prev.x !== j.x ||
          prev.y !== j.y ||
          prev.originX !== j.originX
            ? {
                active: j.active,
                originX: j.originX,
                originY: j.originY,
                x: j.x,
                y: j.y,
              }
            : prev
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engineRef]);

  if (!joy.active) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-(--rule) bg-(--card)/40"
      style={{ left: joy.originX, top: joy.originY }}
    >
      <div
        className="absolute left-1/2 top-1/2 h-8 w-8 rounded-full bg-(--fg)/70"
        style={{
          transform: `translate(calc(-50% + ${joy.x * 24}px), calc(-50% + ${joy.y * 24}px))`,
        }}
      />
    </div>
  );
}
