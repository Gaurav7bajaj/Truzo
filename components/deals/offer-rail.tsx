"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./urgency-home.module.css";

export function OfferRail({
  id,
  title,
  badge,
  badgeColor,
  children,
  count,
  action,
  slide = true,
}: {
  id: string;
  title: ReactNode;
  badge?: string;
  badgeColor?: string;
  children: ReactNode;
  count: number;
  action?: ReactNode;
  slide?: boolean;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(false);
  const [held, setHeld] = useState(false);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const section = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAuto(slide && fine.matches && !reduce.matches && count > 1);
    sync();
    fine.addEventListener("change", sync);
    reduce.addEventListener("change", sync);
    return () => {
      fine.removeEventListener("change", sync);
      reduce.removeEventListener("change", sync);
    };
  }, [count, slide]);

  function settle() {
    const view = viewport.current;
    const rail = track.current;
    if (!view || !rail || rail.dataset.auto !== "true") return;
    const transform = getComputedStyle(rail).transform;
    const shift = transform && transform !== "none" ? -new DOMMatrixReadOnly(transform).m41 : 0;
    const half = rail.scrollWidth / 2;
    rail.dataset.auto = "false";
    rail.style.animation = "none";
    rail.style.transform = "none";
    let left = view.scrollLeft + shift;
    if (half > 0) left = ((left % half) + half) % half;
    view.scrollLeft = left;
    setHeld(true);
  }

  function resume() {
    const view = viewport.current;
    const rail = track.current;
    if (!view || !rail || !auto || !held) return;
    const half = rail.scrollWidth / 2;
    const left = half > 0 ? ((view.scrollLeft % half) + half) % half : 0;
    const duration = Math.max(28, count * 5);
    view.scrollLeft = 0;
    rail.style.animation = "";
    rail.style.transform = "";
    rail.style.animationDelay = `${half > 0 ? -(left / half) * duration : 0}s`;
    setHeld(false);
  }

  function scrollBy(direction: number) {
    settle();
    viewport.current?.scrollBy({ left: direction * 448, behavior: "smooth" });
  }

  useEffect(() => {
    const view = viewport.current;
    if (!view) return;
    const onWheel = (event: WheelEvent) => {
      // Vertical wheel scrolls the page. Only sideways trackpad or Shift+wheel moves the rail.
      const sideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!sideways) return;
      const delta = event.deltaX || event.deltaY;
      if (!delta) return;
      const before = view.scrollLeft;
      settle();
      event.preventDefault();
      view.scrollLeft = before + delta;
    };
    view.addEventListener("wheel", onWheel, { passive: false });
    return () => view.removeEventListener("wheel", onWheel);
  });

  return (
    <section ref={section} id={id} className={`${styles.shell} ${styles.railSection}`}>
      <div className={styles.railPanel}>
        <div className={styles.railHead}>
          <h2 id={`${id}-title`} className={styles.railTitle}>
            {title}
            {badge ? (
              <span className={styles.railBadge} style={{ background: badgeColor }}>
                {badge}
              </span>
            ) : null}
          </h2>
          <span className={styles.railHint}>
            {action}
            <span className={styles.railHintText}>{slide ? "Hover to browse · scroll sideways →" : "Slide or scroll sideways →"}</span>
            <button type="button" className={styles.arrow} aria-label="Scroll left" onClick={() => scrollBy(-1)}>
              <ChevronLeft size={16} />
            </button>
            <button type="button" className={styles.arrow} aria-label="Scroll right" onClick={() => scrollBy(1)}>
              <ChevronRight size={16} />
            </button>
          </span>
        </div>
        <div
          ref={viewport}
          className={styles.railViewport}
          tabIndex={0}
          role="region"
          aria-label={typeof title === "string" ? title : undefined}
          aria-labelledby={typeof title === "string" ? undefined : `${id}-title`}
          onMouseLeave={() => resume()}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) resume();
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              scrollBy(event.key === "ArrowRight" ? 1 : -1);
            }
          }}
          onPointerDown={(event) => {
            if (event.pointerType !== "mouse" || event.button !== 0) return;
            settle();
            drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
          }}
          onPointerMove={(event) => {
            const state = drag.current;
            if (!state) return;
            const dx = event.clientX - state.x;
            if (Math.abs(dx) > 4) {
              state.moved = true;
              event.currentTarget.dataset.dragging = "true";
              event.currentTarget.scrollLeft = state.left - dx;
            }
          }}
          onPointerUp={() => {
            if (viewport.current) viewport.current.dataset.dragging = "false";
            window.setTimeout(() => {
              drag.current = null;
            }, 0);
          }}
          onClickCapture={(event) => {
            if (drag.current?.moved) {
              event.preventDefault();
              event.stopPropagation();
              drag.current = null;
            }
          }}
        >
          <div
            ref={track}
            className={styles.railTrack}
            data-auto={auto && !held ? "true" : "false"}
            style={{ ["--slide-duration" as string]: `${Math.max(28, count * 5)}s` }}
          >
            <div className={styles.railCopy}>{near ? children : <div style={{ height: 250 }} />}</div>
            {auto && near ? (
              <div className={styles.railCopy} aria-hidden="true" inert>
                {children}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
