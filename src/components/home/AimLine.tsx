"use client";

import { useCallback, useRef, type CSSProperties } from "react";
import { RECORD } from "@/lib/record-art";
import { aimProgress, rollAlong } from "@/lib/scroll";
import { useMotion, useScrollFrame } from "./useScrollFrame";

type End = { readonly label: string };
type Props = { readonly from: End; readonly to: End; readonly target: End; readonly aim: number; readonly alt: string };

// The three rings of the can's record, as shares of the disc.
const RING_RADII = [52, 66, 80] as const;

// A line from most energy drinks to coffee. The record rolls along it as the reader
// scrolls and comes to rest where Groove is aimed. Without JavaScript, or for readers
// who asked for less motion, it simply sits on the mark.
export function AimLine({ from, to, target, aim, alt }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const disc = useRef<HTMLDivElement>(null);
  const live = useMotion();
  const paint = useCallback(() => {
    const line = track.current;
    const record = disc.current;
    if (!line || !record) return;
    const box = line.getBoundingClientRect();
    const radius = record.offsetWidth / 2;
    const roll = rollAlong(aimProgress(box.bottom, window.innerHeight), box.width, aim, radius);
    record.style.transform = `translateX(${roll.x - radius}px) rotate(${roll.deg}deg)`;
  }, [aim]);
  useScrollFrame(paint, live);
  return (
    <div className="aim" role="img" aria-label={alt} style={{ "--aim": aim } as CSSProperties}>
      <div ref={track} className="aim-track" data-live={live}>
        <div ref={disc} className="aim-record">
          <svg viewBox="0 0 200 200" aria-hidden="true">
            <circle cx="100" cy="100" r={RECORD.radius} fill="#fff" />
            {RING_RADII.map((r) => (
              <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.4" />
            ))}
            <circle cx="100" cy="100" r={RECORD.labelRadius} fill="#000" />
            <text x="100" y="92" textAnchor="middle" className="aim-record-name" fill="#fff">
              {RECORD.name}
            </text>
            <circle cx="100" cy="100" r={RECORD.spindleRadius * 1.4} fill="#fff" />
          </svg>
        </div>
        <span className="aim-tick" />
      </div>
      <div className="aim-labels" aria-hidden="true">
        <span>{from.label}</span>
        <span className="aim-target">{target.label}</span>
        <span>{to.label}</span>
      </div>
    </div>
  );
}
