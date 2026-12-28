import React, {useCallback, useEffect, useRef} from 'react';
import type {DoodlePoint, DoodleStroke} from '../types';

interface JournalDoodleLayerProps {
  strokes: DoodleStroke[];
  active: boolean;
  color: string;
  width: number;
  eraser: boolean;
  canvasSize: {w: number; h: number};
  arrowMode?: boolean;
  onCommitStroke: (stroke: DoodleStroke) => void;
}

function drawStrokeOnCtx(
  ctx: CanvasRenderingContext2D,
  stroke: DoodleStroke,
  w: number,
  h: number
) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = stroke.width;
  if (stroke.eraser) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.fillStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
  }

  const pts = stroke.points.map((p) => ({x: (p.x / 100) * w, y: (p.y / 100) * h}));
  if (stroke.kind === 'arrow' && pts.length >= 2 && !stroke.eraser) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    const headLen = Math.max(10, Math.min(24, stroke.width * 4.2));
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    if (len > 4) {
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    }
  } else if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1.2, stroke.width / 2), 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }
  ctx.restore();
}

export const JournalDoodleLayer: React.FC<JournalDoodleLayerProps> = ({
  strokes,
  active,
  color,
  width,
  eraser,
  canvasSize,
  arrowMode = false,
  onCommitStroke,
}) => {
  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const currentPointsRef = useRef<DoodlePoint[] | null>(null);
  const currentStrokeRef = useRef<DoodleStroke | null>(null);

  const redrawAll = useCallback(
    (extra?: DoodleStroke | null) => {
      const canvas = canvasElRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, canvasSize.w);
      const h = Math.max(1, canvasSize.h);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const s of strokes) {
        drawStrokeOnCtx(ctx, s, w, h);
      }
      if (extra) {
        drawStrokeOnCtx(ctx, extra, w, h);
      }
    },
    [strokes, canvasSize.w, canvasSize.h]
  );

  useEffect(() => {
    redrawAll(null);
  }, [redrawAll]);

  const toNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): DoodlePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    return {
      x: Math.round(Math.max(0, Math.min(100, x)) * 100) / 100,
      y: Math.round(Math.max(0, Math.min(100, y)) * 100) / 100,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNormalizedPoint(e);
    const isArrow = arrowMode && !eraser;
    currentPointsRef.current = isArrow ? [pt, pt] : [pt];
    const stroke: DoodleStroke = {
      id: `dr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      points: isArrow ? [pt, pt] : [pt],
      color,
      width: eraser ? Math.max(14, width * 3.2) : width,
      eraser,
      kind: isArrow ? 'arrow' : 'freehand',
    };
    currentStrokeRef.current = stroke;
    redrawAll(stroke);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !currentPointsRef.current || !currentStrokeRef.current) return;
    e.stopPropagation();
    const pt = toNormalizedPoint(e);
    if (currentStrokeRef.current.kind === 'arrow') {
      const start = currentPointsRef.current[0];
      currentPointsRef.current = [start, pt];
      const updated: DoodleStroke = {
        ...currentStrokeRef.current,
        points: [start, pt],
      };
      currentStrokeRef.current = updated;
      redrawAll(updated);
      return;
    }
    const prev = currentPointsRef.current[currentPointsRef.current.length - 1];
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 0.35) return;
    currentPointsRef.current.push(pt);
    const updated: DoodleStroke = {
      ...currentStrokeRef.current,
      points: currentPointsRef.current,
    };
    currentStrokeRef.current = updated;
    redrawAll(updated);
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!active || !currentStrokeRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const committed = currentStrokeRef.current;
    currentPointsRef.current = null;
    currentStrokeRef.current = null;
    if (committed.points.length > 0) {
      if (committed.kind === 'arrow' && committed.points.length >= 2) {
        const d = Math.hypot(
          committed.points[1].x - committed.points[0].x,
          committed.points[1].y - committed.points[0].y
        );
        if (d < 0.8) {
          redrawAll(null);
          return;
        }
      }
      onCommitStroke(committed);
    }
  };

  return (
    <canvas
      ref={canvasElRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      className={`absolute inset-0 w-full h-full ${
        active ? 'z-30 cursor-crosshair pointer-events-auto touch-none' : 'z-[14] pointer-events-none'
      }`}
      aria-label={active ? 'Drawing canvas' : undefined}
    />
  );
};
