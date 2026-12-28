import React, {useEffect, useRef, useState} from 'react';
import {RotateCw} from 'lucide-react';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getDistance(a: {x: number; y: number}, b: {x: number; y: number}): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function getAngleDeg(a: {x: number; y: number}, b: {x: number; y: number}): number {
  return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
}

function getMidpoint(a: {x: number; y: number}, b: {x: number; y: number}): {x: number; y: number} {
  return {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
}

function normalizeDeg(deg: number): number {
  let d = deg;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export interface ScrapTransformPatch {
  x?: number;
  y?: number;
  scale?: number;
  size?: number;
  rotate?: number;
}

interface ScrapTransformItemProps {
  kind: 'photo' | 'sticker';
  xPercent: number;
  yPercent: number;
  rotateDeg: number;
  /** Used when kind === 'photo' */
  scaleValue?: number;
  /** Used when kind === 'sticker' */
  sizePx?: number;
  baseWidth: number;
  baseHeight?: number;
  zIndex: number;
  canvasSize: {w: number; h: number};
  canvasRef: React.RefObject<HTMLDivElement | null>;
  isSelected: boolean;
  ringClassName: string;
  handleAccent: string;
  filterCss?: string;
  onSelect: () => void;
  onDragStateChange: (dragging: boolean) => void;
  onCommit: (patch: ScrapTransformPatch) => void;
  children: React.ReactNode;
}

interface LiveTransform {
  xPercent: number;
  yPercent: number;
  scaleValue: number;
  sizePx: number;
  rotateDeg: number;
}

type GestureMode =
  | {type: 'none'}
  | {type: 'drag'; startX: number; startY: number; basePxX: number; basePxY: number}
  | {
      type: 'pinch';
      startDist: number;
      startAngle: number;
      startMidX: number;
      startMidY: number;
      basePxX: number;
      basePxY: number;
      baseScale: number;
      baseSize: number;
      baseRotate: number;
    };

export const ScrapTransformItem: React.FC<ScrapTransformItemProps> = ({
  kind,
  xPercent,
  yPercent,
  rotateDeg,
  scaleValue = 1,
  sizePx = 46,
  baseWidth,
  baseHeight,
  zIndex,
  canvasSize,
  canvasRef,
  isSelected,
  ringClassName,
  handleAccent,
  filterCss,
  onSelect,
  onDragStateChange,
  onCommit,
  children,
}) => {
  const itemRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const gestureRef = useRef<GestureMode>({type: 'none'});
  const [live, setLive] = useState<LiveTransform | null>(null);
  const liveRef = useRef<LiveTransform | null>(null);

  const minX = kind === 'photo' ? 10 : 6;
  const maxX = kind === 'photo' ? 90 : 94;
  const minY = kind === 'photo' ? 12 : 6;
  const maxY = kind === 'photo' ? 88 : 94;

  const setLiveBoth = (next: LiveTransform | null) => {
    liveRef.current = next;
    setLive(next);
  };

  useEffect(() => {
    return () => {
      pointersRef.current.clear();
      gestureRef.current = {type: 'none'};
    };
  }, []);

  const currentX = live ? live.xPercent : xPercent;
  const currentY = live ? live.yPercent : yPercent;
  const currentScale = live ? live.scaleValue : scaleValue;
  const currentSize = live ? live.sizePx : sizePx;
  const currentRotate = live ? live.rotateDeg : rotateDeg;

  const startDragFromSingle = (p: {x: number; y: number}, cur: LiveTransform) => {
    gestureRef.current = {
      type: 'drag',
      startX: p.x,
      startY: p.y,
      basePxX: (cur.xPercent / 100) * Math.max(1, canvasSize.w),
      basePxY: (cur.yPercent / 100) * Math.max(1, canvasSize.h),
    };
  };

  const startPinchFromPair = (
    p1: {x: number; y: number},
    p2: {x: number; y: number},
    cur: LiveTransform
  ) => {
    const mid = getMidpoint(p1, p2);
    gestureRef.current = {
      type: 'pinch',
      startDist: Math.max(12, getDistance(p1, p2)),
      startAngle: getAngleDeg(p1, p2),
      startMidX: mid.x,
      startMidY: mid.y,
      basePxX: (cur.xPercent / 100) * Math.max(1, canvasSize.w),
      basePxY: (cur.yPercent / 100) * Math.max(1, canvasSize.h),
      baseScale: cur.scaleValue,
      baseSize: cur.sizePx,
      baseRotate: cur.rotateDeg,
    };
  };

  const getCurrentSnapshot = (): LiveTransform =>
    liveRef.current || {
      xPercent,
      yPercent,
      scaleValue,
      sizePx,
      rotateDeg,
    };

  const commitLive = () => {
    const finalVal = liveRef.current;
    if (!finalVal) return;
    if (kind === 'photo') {
      onCommit({
        x: Number(finalVal.xPercent.toFixed(2)),
        y: Number(finalVal.yPercent.toFixed(2)),
        scale: Number(finalVal.scaleValue.toFixed(2)),
        rotate: Math.round(finalVal.rotateDeg),
      });
    } else {
      onCommit({
        x: Number(finalVal.xPercent.toFixed(2)),
        y: Number(finalVal.yPercent.toFixed(2)),
        size: Math.round(finalVal.sizePx),
        rotate: Math.round(finalVal.rotateDeg),
      });
    }
    setLiveBoth(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, [data-scrap-handle]')) {
      return;
    }
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }

    onSelect();
    onDragStateChange(true);

    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
    const cur = getCurrentSnapshot();
    const pts = Array.from(pointersRef.current.values());

    if (pts.length === 1) {
      startDragFromSingle(pts[0], cur);
    } else if (pts.length >= 2) {
      startPinchFromPair(pts[0], pts[1], cur);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();
    pointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});

    const pts = Array.from(pointersRef.current.values());
    const g = gestureRef.current;
    const w = Math.max(1, canvasSize.w);
    const h = Math.max(1, canvasSize.h);

    if (pts.length >= 2 && g.type === 'pinch') {
      const dist = Math.max(12, getDistance(pts[0], pts[1]));
      const angle = getAngleDeg(pts[0], pts[1]);
      const mid = getMidpoint(pts[0], pts[1]);
      const ratio = dist / g.startDist;
      const dAngle = normalizeDeg(angle - g.startAngle);

      const nextX = clamp(((g.basePxX + (mid.x - g.startMidX)) / w) * 100, minX, maxX);
      const nextY = clamp(((g.basePxY + (mid.y - g.startMidY)) / h) * 100, minY, maxY);
      const nextScale = clamp(g.baseScale * ratio, 0.45, 2.0);
      const nextSize = clamp(g.baseSize * ratio, 24, 150);
      const nextRotate = normalizeDeg(g.baseRotate + dAngle);

      setLiveBoth({
        xPercent: nextX,
        yPercent: nextY,
        scaleValue: nextScale,
        sizePx: nextSize,
        rotateDeg: nextRotate,
      });
    } else if (pts.length === 1 && g.type === 'drag') {
      const dx = pts[0].x - g.startX;
      const dy = pts[0].y - g.startY;
      const nextX = clamp(((g.basePxX + dx) / w) * 100, minX, maxX);
      const nextY = clamp(((g.basePxY + dy) / h) * 100, minY, maxY);
      const prev = getCurrentSnapshot();
      setLiveBoth({
        ...prev,
        xPercent: nextX,
        yPercent: nextY,
      });
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    e.stopPropagation();
    pointersRef.current.delete(e.pointerId);

    const remaining = Array.from(pointersRef.current.values());
    if (remaining.length === 1) {
      // Smooth handoff from 2-finger pinch back to 1-finger move
      startDragFromSingle(remaining[0], getCurrentSnapshot());
    } else if (remaining.length === 0) {
      gestureRef.current = {type: 'none'};
      commitLive();
      onDragStateChange(false);
    }
  };

  const getItemCenterClient = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      return {
        cx: rect.left + (currentX / 100) * rect.width,
        cy: rect.top + (currentY / 100) * rect.height,
      };
    }
    const el = itemRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      return {cx: rect.left + rect.width / 2, cy: rect.top + rect.height / 2};
    }
    return {cx: 0, cy: 0};
  };

  // Desktop Corner Resize Handle
  const handleResizeHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onDragStateChange(true);
    const {cx, cy} = getItemCenterClient();
    const startDist = Math.max(18, Math.hypot(e.clientX - cx, e.clientY - cy));
    const base = getCurrentSnapshot();

    const onMove = (ev: PointerEvent) => {
      const dist = Math.max(18, Math.hypot(ev.clientX - cx, ev.clientY - cy));
      const ratio = dist / startDist;
      setLiveBoth({
        ...base,
        scaleValue: clamp(base.scaleValue * ratio, 0.45, 2.0),
        sizePx: clamp(base.sizePx * ratio, 24, 150),
      });
    };

    const onEnd = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onEnd);
      target.removeEventListener('pointercancel', onEnd);
      commitLive();
      onDragStateChange(false);
    };

    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onEnd);
    target.addEventListener('pointercancel', onEnd);
  };

  // Desktop Top Rotate Handle
  const handleRotateHandleDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    const target = e.currentTarget;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    onDragStateChange(true);
    const {cx, cy} = getItemCenterClient();
    const startAngle = (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
    const base = getCurrentSnapshot();

    const onMove = (ev: PointerEvent) => {
      const angle = (Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI;
      const nextRot = normalizeDeg(base.rotateDeg + (angle - startAngle));
      setLiveBoth({
        ...base,
        rotateDeg: nextRot,
      });
    };

    const onEnd = () => {
      target.removeEventListener('pointermove', onMove);
      target.removeEventListener('pointerup', onEnd);
      target.removeEventListener('pointercancel', onEnd);
      commitLive();
      onDragStateChange(false);
    };

    target.addEventListener('pointermove', onMove);
    target.addEventListener('pointerup', onEnd);
    target.addEventListener('pointercancel', onEnd);
  };

  const pxX = (currentX / 100) * canvasSize.w;
  const pxY = (currentY / 100) * canvasSize.h;
  const boxW = kind === 'sticker' ? currentSize + 10 : baseWidth;
  const boxH = kind === 'sticker' ? currentSize + 10 : baseHeight;

  return (
    <div
      ref={itemRef}
      data-scrap-item={kind}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      className={`select-none cursor-grab active:cursor-grabbing ${
        kind === 'sticker' ? 'flex items-center justify-center leading-none' : ''
      } ${isSelected ? ringClassName : ''}`}
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: boxW,
        height: boxH,
        transform: `translate3d(${pxX - boxW / 2}px, ${pxY - (boxH ?? boxW) / 2}px, 0) rotate(${currentRotate}deg)${
          kind === 'photo' ? ` scale(${currentScale})` : ''
        }`,
        transformOrigin: 'center center',
        fontSize: kind === 'sticker' ? `${currentSize}px` : undefined,
        zIndex,
        touchAction: 'none',
        filter: filterCss,
        willChange: live ? 'transform' : 'auto',
      }}
    >
      {children}

      {/* Selected Handles: Top Rotate Stem + Bottom-End Corner Resize */}
      {isSelected && (
        <>
          <div
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-5 w-px h-5 opacity-75"
            style={{backgroundColor: handleAccent}}
          />
          <button
            type="button"
            data-scrap-handle="rotate"
            aria-label="Rotate"
            title="Drag to rotate"
            onPointerDown={handleRotateHandleDown}
            onClick={(e) => e.stopPropagation()}
            className="absolute left-1/2 -translate-x-1/2 -top-9 w-7 h-7 rounded-full shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing border-2 border-white z-40"
            style={{backgroundColor: handleAccent, color: '#ffffff', touchAction: 'none'}}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-scrap-handle="resize"
            aria-label="Resize"
            title="Drag to resize"
            onPointerDown={handleResizeHandleDown}
            onClick={(e) => e.stopPropagation()}
            className="absolute -bottom-3 -end-3 w-6 h-6 rounded-full shadow-lg flex items-center justify-center cursor-nwse-resize border-2 border-white z-40"
            style={{backgroundColor: handleAccent, touchAction: 'none'}}
          >
            <span className="w-2 h-2 rounded-sm bg-white block" />
          </button>
        </>
      )}
    </div>
  );
};
