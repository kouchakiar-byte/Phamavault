"use client";

import { useEffect, useRef } from "react";
import { mountBenzeneCapsule } from "./benzene-capsule-scene";

type BenzeneCapsuleProps = {
  className?: string;
  /**
   * Freeze the loop at this openness, from 0 (closed benzene ring) to 1
   * (capsule revealed). Omit to play the calm loop.
   */
  still?: number;
};

/**
 * Decorative 3D benzene ring that unfolds to a pharmaceutical capsule.
 * Reserves a square box (override the size with `className`) so dropping it
 * into the hero does not shift layout. Pauses as a still ring when the
 * visitor asks for reduced motion.
 */
export function BenzeneCapsule({ className, still }: BenzeneCapsuleProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = mount(media.matches);
    const onChange = () => {
      current.stop();
      current = mount(media.matches);
    };
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
      current.stop();
    };

    function mount(reduced: boolean) {
      return mountBenzeneCapsule(canvas!, {
        animate: !reduced && still === undefined,
        still: reduced ? 0 : still,
      });
    }
  }, [still]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none block bg-vault-900 ${className ?? "aspect-square w-full"}`}
    />
  );
}
