"use client";
import { useEffect, useRef, useState } from "react";

export function Avatar() {
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ReturnType<
    typeof import("@/world/avatar").viewAvatar
  > | null>(null);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState("Loading…");
  useEffect(() => {
    if (!open) return;
    let active = true;
    const fail = () => {
      if (active)
        setStatus("3D preview unavailable. Try a WebGL-enabled browser.");
    };
    void import("@/world/avatar")
      .then(({ viewAvatar }) => {
        if (active && host.current)
          viewer.current = viewAvatar(host.current, () => setStatus(""), fail);
      })
      .catch(fail);
    return () => {
      active = false;
      viewer.current?.destroy();
      viewer.current = null;
    };
  }, [open]);
  return (
    <figure className="mt-8 border-t pt-5">
      <figcaption className="flex items-center justify-between gap-4">
        <span>Airsoft · 3D self-portrait</span>
        <button
          className="min-h-11 underline underline-offset-4"
          aria-expanded={open}
          onClick={() => {
            setStatus("Loading…");
            setOpen(!open);
          }}
        >
          {open ? "Close" : "View in 3D"}
        </button>
      </figcaption>
      {open && (
        <>
          <p role="status">{status}</p>
          <div
            ref={host}
            role="img"
            aria-label="Yusuke Hakamaya in airsoft gear, standing in a relaxed pose"
            className="h-[min(55vh,26rem)] bg-stone-200"
          />
          <div className="flex flex-wrap justify-center gap-2">
            {(
              [
                ["Rotate left", -0.35, 1],
                ["Rotate right", 0.35, 1],
                ["Zoom in", 0, 0.8],
                ["Zoom out", 0, 1.25],
              ] as const
            ).map(([name, angle, zoom]) => (
              <button
                key={name}
                disabled={!!status}
                className="min-h-11 px-2 text-sm underline"
                onClick={() => viewer.current?.move(angle, zoom)}
              >
                {name}
              </button>
            ))}
          </div>
        </>
      )}
    </figure>
  );
}
