import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  RefObject,
  TouchEvent as ReactTouchEvent,
} from "react";

interface HorizontalSwipeOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  threshold?: number;
  disabled?: boolean;
}

function isSwipeBlockedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (
    target.closest(
      '[data-no-swipe], canvas, input, textarea, select, [role="slider"], [contenteditable="true"]',
    )
  ) {
    return true;
  }

  let el: HTMLElement | null = target instanceof HTMLElement ? target : target.parentElement;
  while (el && el !== document.body) {
    const style = window.getComputedStyle(el);
    const overflowX = style.overflowX;
    if ((overflowX === "auto" || overflowX === "scroll") && el.scrollWidth > el.clientWidth + 6) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

export function useHorizontalSwipe({
  onSwipeLeft,
  onSwipeRight,
  threshold = 48,
  disabled = false,
}: HorizontalSwipeOptions) {
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const lockedAxisRef = useRef<"x" | "y" | null>(null);
  const blockedRef = useRef(false);

  const reset = useCallback(() => {
    startXRef.current = null;
    startYRef.current = null;
    lockedAxisRef.current = null;
    blockedRef.current = false;
  }, []);

  const onTouchStart = useCallback(
    (event: ReactTouchEvent) => {
      if (disabled || event.touches.length !== 1) {
        reset();
        return;
      }
      if (isSwipeBlockedTarget(event.target)) {
        blockedRef.current = true;
        return;
      }
      const touch = event.touches[0];
      if (!touch) return;
      blockedRef.current = false;
      startXRef.current = touch.clientX;
      startYRef.current = touch.clientY;
      lockedAxisRef.current = null;
    },
    [disabled, reset],
  );

  const onTouchMove = useCallback((event: ReactTouchEvent) => {
    if (
      blockedRef.current ||
      startXRef.current === null ||
      startYRef.current === null ||
      event.touches.length !== 1
    ) {
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    const dx = touch.clientX - startXRef.current;
    const dy = touch.clientY - startYRef.current;

    if (!lockedAxisRef.current && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      lockedAxisRef.current = Math.abs(dy) * 1.15 > Math.abs(dx) ? "y" : "x";
    }
  }, []);

  const onTouchEnd = useCallback(
    (event: ReactTouchEvent) => {
      if (
        disabled ||
        blockedRef.current ||
        startXRef.current === null ||
        startYRef.current === null ||
        lockedAxisRef.current === "y"
      ) {
        reset();
        return;
      }

      const touch = event.changedTouches[0];
      if (!touch) {
        reset();
        return;
      }

      const dx = touch.clientX - startXRef.current;
      const dy = touch.clientY - startYRef.current;

      if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.25) {
        if (dx < 0) {
          onSwipeLeft?.();
        } else {
          onSwipeRight?.();
        }
      }
      reset();
    },
    [disabled, onSwipeLeft, onSwipeRight, reset, threshold],
  );

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onTouchCancel: reset,
  };
}

/**
 * Enables smooth mouse/pen drag-to-scroll on horizontal scroll strips while
 * keeping native 60/120fps touch inertia on mobile screens untouched.
 */
export function useDragToScroll<T extends HTMLElement>(ref: RefObject<T | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let isDown = false;
    let dragged = false;
    let startX = 0;
    let scrollLeft = 0;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === "touch" || event.button !== 0) return;
      isDown = true;
      dragged = false;
      startX = event.clientX;
      scrollLeft = el.scrollLeft;
      el.classList.add("is-dragging");
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isDown) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 6) {
        dragged = true;
      }
      if (dragged) {
        el.scrollLeft = scrollLeft - dx;
      }
    };

    const handlePointerUp = () => {
      if (!isDown) return;
      isDown = false;
      el.classList.remove("is-dragging");
      if (dragged) {
        window.setTimeout(() => {
          dragged = false;
        }, 40);
      }
    };

    const handleClickCapture = (event: MouseEvent) => {
      if (dragged) {
        event.preventDefault();
        event.stopPropagation();
        dragged = false;
      }
    };

    el.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    el.addEventListener("click", handleClickCapture, true);

    return () => {
      el.classList.remove("is-dragging");
      el.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      el.removeEventListener("click", handleClickCapture, true);
    };
  }, [ref]);
}

interface BottomSheetDismissOptions {
  onClose: () => void;
  threshold?: number;
}

export function useBottomSheetDismiss({ onClose, threshold = 85 }: BottomSheetDismissOptions) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number | null>(null);

  const onHandleTouchStart = useCallback((event: ReactTouchEvent) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    startYRef.current = touch.clientY;
    setIsDragging(true);
  }, []);

  const onHandleTouchMove = useCallback((event: ReactTouchEvent) => {
    if (startYRef.current === null || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    const deltaY = touch.clientY - startYRef.current;
    if (deltaY > 0) {
      setDragOffset(deltaY);
    } else {
      setDragOffset(0);
    }
  }, []);

  const onHandleTouchEnd = useCallback(() => {
    if (startYRef.current === null) return;
    if (dragOffset >= threshold) {
      setDragOffset(0);
      setIsDragging(false);
      startYRef.current = null;
      onClose();
      return;
    }
    setDragOffset(0);
    setIsDragging(false);
    startYRef.current = null;
  }, [dragOffset, onClose, threshold]);

  const sheetStyle: CSSProperties =
    dragOffset > 0
      ? {
          transform: `translateY(${dragOffset}px)`,
          transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }
      : {
          transition: isDragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        };

  return {
    dragOffset,
    isDragging,
    sheetStyle,
    handleProps: {
      onTouchStart: onHandleTouchStart,
      onTouchMove: onHandleTouchMove,
      onTouchEnd: onHandleTouchEnd,
      onTouchCancel: onHandleTouchEnd,
    },
  };
}

interface PanZoomOptions {
  minScale?: number;
  maxScale?: number;
  step?: number;
}

export function usePanZoom({ minScale = 1, maxScale = 3.5, step = 0.45 }: PanZoomOptions = {}) {
  const [scale, setScale] = useState(minScale);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; scale: number } | null>(null);
  const didPanRef = useRef(false);
  const lastTapRef = useRef<number>(0);

  const clampScale = useCallback(
    (next: number) => Math.min(maxScale, Math.max(minScale, Number(next.toFixed(2)))),
    [maxScale, minScale],
  );

  const clampOffset = useCallback((nextX: number, nextY: number, currentScale: number) => {
    if (currentScale <= 1.02) return { x: 0, y: 0 };
    const limit = (currentScale - 1) * 180;
    return {
      x: Math.max(-limit, Math.min(limit, nextX)),
      y: Math.max(-limit, Math.min(limit, nextY)),
    };
  }, []);

  const zoomIn = useCallback(() => {
    setScale((prev) => clampScale(prev + step));
  }, [clampScale, step]);

  const zoomOut = useCallback(() => {
    setScale((prev) => {
      const next = clampScale(prev - step);
      if (next <= minScale + 0.02) {
        setOffset({ x: 0, y: 0 });
      } else {
        setOffset((o) => clampOffset(o.x, o.y, next));
      }
      return next;
    });
  }, [clampOffset, clampScale, minScale, step]);

  const reset = useCallback(() => {
    setScale(minScale);
    setOffset({ x: 0, y: 0 });
  }, [minScale]);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<Element>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      didPanRef.current = false;

      if (pointersRef.current.size === 1) {
        const now = Date.now();
        if (
          now - lastTapRef.current < 280 &&
          !(event.target instanceof Element && event.target.closest("[data-map-interactive]"))
        ) {
          lastTapRef.current = 0;
          if (scale > minScale + 0.1) {
            reset();
          } else {
            setScale(clampScale(1.9));
          }
          return;
        }
        lastTapRef.current = now;
        dragOriginRef.current = {
          x: event.clientX,
          y: event.clientY,
          ox: offset.x,
          oy: offset.y,
        };
      } else if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        if (pts[0] && pts[1]) {
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          pinchStartRef.current = { dist, scale };
          dragOriginRef.current = null;
          setIsInteracting(true);
        }
      }
    },
    [clampScale, minScale, offset.x, offset.y, reset, scale],
  );

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<Element>) => {
      if (!pointersRef.current.has(event.pointerId)) return;
      pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(pointersRef.current.values());
        if (pts[0] && pts[1] && pinchStartRef.current.dist > 0) {
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          const ratio = dist / pinchStartRef.current.dist;
          const next = clampScale(pinchStartRef.current.scale * ratio);
          setScale(next);
          if (next <= minScale + 0.02) {
            setOffset({ x: 0, y: 0 });
          }
        }
        return;
      }

      if (pointersRef.current.size === 1 && dragOriginRef.current && scale > 1.02) {
        const dx = event.clientX - dragOriginRef.current.x;
        const dy = event.clientY - dragOriginRef.current.y;
        if (Math.hypot(dx, dy) > 5) {
          didPanRef.current = true;
          setIsInteracting(true);
        }
        if (didPanRef.current) {
          setOffset(
            clampOffset(dragOriginRef.current.ox + dx, dragOriginRef.current.oy + dy, scale),
          );
        }
      }
    },
    [clampOffset, clampScale, minScale, scale],
  );

  const endPointer = useCallback((event: ReactPointerEvent<Element>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragOriginRef.current = null;
      setIsInteracting(false);
    }
  }, []);

  return {
    scale,
    offset,
    isInteracting,
    didPanRef,
    zoomIn,
    zoomOut,
    reset,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
      onPointerLeave: endPointer,
    },
  };
}
