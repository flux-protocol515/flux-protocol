"use client";
import { useEffect, useRef } from "react";

const FOLLOW_EASING = 0.25;
const INTERACTIVE = "a,button,input,textarea";

/** Moves `element` toward the pointer every frame. Returns a cleanup function. */
function followPointer(element: HTMLElement): () => void {
  const target = { x: innerWidth / 2, y: innerHeight / 2 };
  const current = { ...target };
  let frame = 0;

  const move = (event: PointerEvent) => {
    target.x = event.clientX;
    target.y = event.clientY;
    element.classList.toggle("is-hover", Boolean((event.target as Element).closest(INTERACTIVE)));
  };
  const press = () => element.classList.add("is-down");
  const release = () => element.classList.remove("is-down");
  const render = () => {
    current.x += (target.x - current.x) * FOLLOW_EASING;
    current.y += (target.y - current.y) * FOLLOW_EASING;
    element.style.transform = `translate3d(${current.x}px, ${current.y}px, 0)`;
    frame = requestAnimationFrame(render);
  };

  addEventListener("pointermove", move);
  addEventListener("pointerdown", press);
  addEventListener("pointerup", release);
  render();
  return () => {
    removeEventListener("pointermove", move);
    removeEventListener("pointerdown", press);
    removeEventListener("pointerup", release);
    cancelAnimationFrame(frame);
  };
}

/** Glowing ring that follows the pointer with a little lag. Hidden on touch devices. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? followPointer(ref.current) : undefined), []);
  return (
    <div ref={ref} className="cursor" aria-hidden>
      <div className="cursor-inner" />
    </div>
  );
}
