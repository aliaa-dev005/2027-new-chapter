import React, {useEffect, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {
  Camera,
  Download,
  HelpCircle,
  ImagePlus,
  Loader2,
  Move,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {AppState, RealityFrame, ThemeWorld, VisionArrow, VisionBoardState, VisionNode} from '../types';
import {apiFetch} from '../utils/apiKeys';
import {UnifiedStickerDrawer} from './UnifiedStickerDrawer';

interface VisionBoardViewProps {
  state: AppState;
  theme: ThemeWorld;
  unlockedStickers?: string[];
  onAddCustomStickers?: (dataUrls: string[]) => string[];
  onRemoveCustomSticker?: (id: string) => void;
  onUpdateVisionBoard: (updater: (prev: VisionBoardState) => VisionBoardState) => void;
}

const NOTE_COLORS = ['#FEF3C7', '#DBEAFE', '#FCE7F3', '#DCFCE7', '#EDE9FE', '#FFEDD5'];

async function compressFileToDataUrl(file: File, maxDim = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

interface BoardCanvasProps {
  variant: 'vision' | 'reality';
  board: VisionBoardState;
  theme: ThemeWorld;
  isAr: boolean;
  pan: {x: number; y: number};
  zoom: number;
  selectedId: string | null;
  arrowStartId: string | null;
  onPanChange: (next: {x: number; y: number}) => void;
  onSelect: (id: string | null) => void;
  onArrowClick: (id: string) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onTransformNode: (id: string, patch: Partial<Pick<VisionNode, 'scale' | 'rotate'>>) => void;
  onDeleteNode: (id: string) => void;
  onUploadGoalPhoto: (nodeId: string, file: File) => void;
  onUploadRealityPhoto: (nodeId: string, file: File) => void;
  onUpdateNodeText: (id: string, text: string) => void;
  onTogglePhotoRole?: (id: string) => void;
  unlockedFriendshipFrame?: boolean;
  onToggleFriendshipFrame?: (id: string) => void;
  onMoveFrame?: (id: string, x: number, y: number) => void;
  onDeleteFrame?: (id: string) => void;
}

const BoardCanvas: React.FC<BoardCanvasProps> = ({
  variant,
  board,
  theme,
  isAr,
  pan,
  zoom,
  selectedId,
  arrowStartId,
  onPanChange,
  onSelect,
  onArrowClick,
  onMoveNode,
  onTransformNode,
  onDeleteNode,
  onUploadGoalPhoto,
  onUploadRealityPhoto,
  onUpdateNodeText,
  onTogglePhotoRole,
  unlockedFriendshipFrame = false,
  onToggleFriendshipFrame,
  onMoveFrame,
  onDeleteFrame,
}) => {
  const isReality = variant === 'reality';
  const panDragRef = useRef<{startX: number; startY: number; origX: number; origY: number} | null>(null);
  const nodeDragRef = useRef<{id: string; startX: number; startY: number; origX: number; origY: number} | null>(null);
  const frameDragRef = useRef<{id: string; startX: number; startY: number; origX: number; origY: number} | null>(null);
  const photoPointersRef = useRef<Map<number, {x: number; y: number}>>(new Map());
  const pinchRef = useRef<{
    id: string;
    initDist: number;
    initAngle: number;
    initScale: number;
    initRotate: number;
  } | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const nodeMap = useMemo(() => {
    const m = new Map<string, VisionNode>();
    board.nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [board.nodes]);

  const handleBgPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    onSelect(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    panDragRef.current = {startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y};
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (photoPointersRef.current.has(e.pointerId)) {
      photoPointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
      if (photoPointersRef.current.size === 2 && pinchRef.current && !isReality) {
        const pts = Array.from(photoPointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const angle = (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI;
        const {id, initDist, initAngle, initScale, initRotate} = pinchRef.current;
        const nextScale = Math.max(0.4, Math.min(2.6, initScale * (dist / Math.max(10, initDist))));
        const nextRotate = Math.round(initRotate + (angle - initAngle));
        onTransformNode(id, {
          scale: Math.round(nextScale * 100) / 100,
          rotate: nextRotate,
        });
        return;
      }
    }
    if (frameDragRef.current && isReality && onMoveFrame) {
      const {id, startX, startY, origX, origY} = frameDragRef.current;
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      onMoveFrame(id, Math.round(origX + dx), Math.round(origY + dy));
      return;
    }
    if (nodeDragRef.current && !isReality) {
      const {id, startX, startY, origX, origY} = nodeDragRef.current;
      const dx = (e.clientX - startX) / zoom;
      const dy = (e.clientY - startY) / zoom;
      onMoveNode(id, Math.round(origX + dx), Math.round(origY + dy));
      return;
    }
    if (panDragRef.current) {
      const {startX, startY, origX, origY} = panDragRef.current;
      onPanChange({x: origX + (e.clientX - startX), y: origY + (e.clientY - startY)});
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    photoPointersRef.current.delete(e.pointerId);
    if (photoPointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    panDragRef.current = null;
    nodeDragRef.current = null;
    frameDragRef.current = null;
  };

  return (
    <div
      className="relative w-full h-[500px] sm:h-[580px] rounded-3xl overflow-hidden select-none touch-none"
      style={{
        backgroundColor: '#FFFFFF',
        backgroundImage: 'radial-gradient(rgba(100, 116, 139, 0.24) 1.15px, transparent 1.15px)',
        backgroundSize: `${22 * zoom}px ${22 * zoom}px`,
        backgroundPosition: `${pan.x}px ${pan.y}px`,
        color: '#0F172A',
        border: isReality
          ? '2px solid rgba(16, 185, 129, 0.45)'
          : `2px solid rgba(${theme.primaryRgb}, 0.30)`,
        boxShadow: 'inset 0 2px 12px rgba(15, 23, 42, 0.05)',
        cursor: panDragRef.current ? 'grabbing' : 'grab',
      }}
      onPointerDown={handleBgPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Subtle Board Header Label */}
      <div
        className="absolute top-3 start-3 z-20 px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm pointer-events-none"
        style={{
          backgroundColor: isReality ? 'rgba(6, 95, 70, 0.90)' : 'rgba(15, 23, 42, 0.80)',
          color: '#FFFFFF',
        }}
      >
        <span>{isReality ? '📸' : '🖼️'}</span>
        <span>
          {isReality
            ? isAr ? 'لوحة التحقيق المطابقة (الواقع)' : 'Reality Mirror Board (Achieved)'
            : isAr ? 'لوحة الأحلام (الفيجن بورد)' : 'Dream Vision Board'}
        </span>
      </div>

      {/* Transformed Infinite Plane */}
      <div
        className="absolute inset-0 origin-top-left"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
        }}
      >
        {/* Optional Imported Canva / Pre-made Vision Board Background */}
        {board.canvaBoardUrl && (
          <img
            src={board.canvaBoardUrl}
            alt={isAr ? 'لوحة جاهزة مستوردة' : 'Imported Vision Board'}
            draggable={false}
            className={`absolute left-8 top-12 rounded-2xl shadow-lg pointer-events-none select-none border border-slate-200 max-w-[780px] h-auto ${
              isReality ? 'opacity-45' : 'opacity-100'
            }`}
          />
        )}

        {/* SVG Connector Arrows Layer */}
        <svg
          width="4000"
          height="4000"
          className="absolute -top-[1500px] -left-[1500px] pointer-events-none"
          viewBox="-1500 -1500 4000 4000"
        >
          <defs>
            <marker
              id={`vb-arrow-${variant}`}
              markerWidth="10"
              markerHeight="8"
              refX="8"
              refY="4"
              orient="auto"
            >
              <polygon
                points="0 0, 10 4, 0 8"
                fill={isReality ? '#10B981' : theme.primary}
              />
            </marker>
          </defs>
          {board.arrows.map((arrow) => {
            const from = nodeMap.get(arrow.fromId);
            const to = nodeMap.get(arrow.toId);
            if (!from || !to) return null;
            const fw = (from.width || (from.kind === 'sticker' ? 56 : 210)) / 2;
            const tw = (to.width || (to.kind === 'sticker' ? 56 : 210)) / 2;
            const x1 = from.x + fw;
            const y1 = from.y + 60;
            const x2 = to.x + tw;
            const y2 = to.y + 60;
            return (
              <line
                key={arrow.id}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isReality ? '#10B981' : arrow.color || theme.primary}
                strokeWidth="2.8"
                strokeDasharray={isReality ? '6 4' : undefined}
                markerEnd={`url(#vb-arrow-${variant})`}
                opacity={0.85}
              />
            );
          })}
        </svg>

        {/* Nodes */}
        {board.nodes.map((node) => {
          const isSelected = selectedId === node.id;
          const isArrowSource = arrowStartId === node.id;
          const realityPhoto = board.realityPhotos?.[node.id];

          if (node.kind === 'sticker') {
            return (
              <div
                key={node.id}
                style={{left: node.x, top: node.y}}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (arrowStartId) {
                    onArrowClick(node.id);
                    return;
                  }
                  onSelect(node.id);
                  if (!isReality) {
                    nodeDragRef.current = {id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y};
                  }
                }}
                className={`absolute text-5xl leading-none p-1.5 rounded-2xl transition-shadow ${
                  isSelected ? 'ring-2 ring-amber-400 bg-white/30' : ''
                } ${isArrowSource ? 'ring-2 ring-rose-500' : ''}`}
              >
                {node.imageUrl ? (
                  <img
                    src={node.imageUrl}
                    alt=""
                    className="w-16 h-16 object-contain pointer-events-none select-none"
                  />
                ) : (
                  node.emoji || '✨'
                )}
                {!isReality && isSelected && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteNode(node.id);
                    }}
                    className="absolute -top-2 -end-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          }

          if (node.kind === 'photo') {
            const pScale = node.scale ?? 1;
            const pRotate = node.rotate ?? 0;
            const pWidth = node.width || 190;
            const isStickerRole = node.isSticker === true;
            const isGoalPhotoRole = !isStickerRole;
            const showEmptyRealityFrame = isReality && isGoalPhotoRole;
            return (
              <div
                key={node.id}
                style={{
                  left: node.x,
                  top: node.y,
                  width: pWidth,
                  transform: `scale(${pScale}) rotate(${pRotate}deg)`,
                  transformOrigin: 'center center',
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (arrowStartId) {
                    onArrowClick(node.id);
                    return;
                  }
                  onSelect(node.id);
                  if (!isReality) {
                    photoPointersRef.current.set(e.pointerId, {x: e.clientX, y: e.clientY});
                    if (photoPointersRef.current.size === 2) {
                      const pts = Array.from(photoPointersRef.current.values());
                      pinchRef.current = {
                        id: node.id,
                        initDist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
                        initAngle: (Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) * 180) / Math.PI,
                        initScale: pScale,
                        initRotate: pRotate,
                      };
                      nodeDragRef.current = null;
                    } else {
                      nodeDragRef.current = {id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y};
                    }
                  }
                }}
                className={`absolute rounded-2xl p-2 shadow-xl ${
                  node.friendshipFrame
                    ? 'border-[3px] border-pink-500 ring-2 ring-amber-300/80 bg-gradient-to-br from-pink-50 via-white to-amber-50'
                    : 'border-2'
                } ${
                  showEmptyRealityFrame
                    ? realityPhoto
                      ? node.friendshipFrame ? 'cursor-pointer' : 'bg-emerald-50 border-emerald-500 cursor-pointer'
                      : node.friendshipFrame ? 'cursor-pointer' : 'bg-emerald-50/75 border-dashed border-emerald-500 cursor-pointer'
                    : isSelected
                      ? node.friendshipFrame ? 'z-20 cursor-move' : 'bg-white border-sky-500 z-20 cursor-move'
                      : isArrowSource
                        ? node.friendshipFrame ? 'cursor-move' : 'bg-white border-rose-500 cursor-move'
                        : node.friendshipFrame ? 'cursor-move' : 'bg-white border-slate-200 cursor-move'
                }`}
              >
                {node.friendshipFrame && (
                  <span
                    className="pointer-events-none absolute -top-2.5 -end-2 w-6 h-6 rounded-full bg-white shadow flex items-center justify-center text-xs z-20 border border-pink-300"
                    aria-hidden="true"
                  >
                    🫶
                  </span>
                )}
                {showEmptyRealityFrame ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileRefs.current[`real-photo-${node.id}`]?.click();
                    }}
                    className="w-full cursor-pointer text-center"
                  >
                    <input
                      ref={(el) => {
                        fileRefs.current[`real-photo-${node.id}`] = el;
                      }}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) onUploadRealityPhoto(node.id, f);
                        e.target.value = '';
                      }}
                    />
                    {realityPhoto ? (
                      <div className="relative">
                        <img
                          src={realityPhoto}
                          alt={node.text || 'Achieved photo'}
                          draggable={false}
                          className="w-full h-auto rounded-xl object-cover select-none"
                        />
                        <span className="absolute bottom-1.5 end-1.5 px-2 py-0.5 rounded-lg bg-emerald-600/90 text-white text-[10px] font-bold">
                          {isAr ? 'تحقق ✓' : 'Achieved ✓'}
                        </span>
                      </div>
                    ) : (
                      <div className="h-36 rounded-xl flex flex-col items-center justify-center gap-1.5 px-2 text-emerald-800">
                        <Camera className="w-6 h-6" />
                        <span className="text-[11px] font-bold leading-snug">
                          {isAr
                            ? 'اضغط لرفع صورة تحقيق الحلم 📸'
                            : 'Tap to upload real-life proof 📸'}
                        </span>
                      </div>
                    )}
                  </button>
                ) : node.imageUrl ? (
                  <div className="relative">
                    <img
                      src={node.imageUrl}
                      alt={node.text || 'Vision photo'}
                      draggable={false}
                      className="w-full h-auto rounded-xl object-cover pointer-events-none select-none"
                    />
                    {!isReality && (
                      <span
                        className="absolute top-1.5 start-1.5 px-1.5 py-0.5 rounded-lg text-[9px] font-bold text-white shadow"
                        style={{backgroundColor: isStickerRole ? 'rgba(245,158,11,0.92)' : 'rgba(15,23,42,0.75)'}}
                      >
                        {isStickerRole ? (isAr ? '⭐ ستيكر' : '⭐ Sticker') : isAr ? '🎯 هدف' : '🎯 Goal'}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="h-32 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400">
                    <ImagePlus className="w-6 h-6" />
                  </div>
                )}

                {!isReality && isSelected && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute -bottom-10 start-1/2 -translate-x-1/2 flex items-center gap-1 bg-slate-900/90 text-white px-2 py-1 rounded-xl shadow-lg whitespace-nowrap"
                  >
                    {onTogglePhotoRole && (
                      <button
                        type="button"
                        onClick={() => onTogglePhotoRole(node.id)}
                        className="px-1.5 py-0.5 rounded-lg text-[10px] font-bold bg-white/15 hover:bg-white/25 cursor-pointer"
                        title={isAr ? 'تبديل بين صورة هدف وستيكر زينة' : 'Toggle Goal Photo vs Decorative Sticker'}
                      >
                        {isStickerRole ? (isAr ? '🎯 هدف' : '🎯 Goal') : isAr ? '⭐ ستيكر' : '⭐ Sticker'}
                      </button>
                    )}
                    {unlockedFriendshipFrame && onToggleFriendshipFrame && (
                      <button
                        type="button"
                        onClick={() => onToggleFriendshipFrame(node.id)}
                        className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                          node.friendshipFrame ? 'bg-pink-500 text-white' : 'bg-white/15 hover:bg-white/25'
                        }`}
                        title={isAr ? 'فريم الصداقة' : 'Friendship Frame'}
                      >
                        🫶
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onTransformNode(node.id, {scale: Math.max(0.4, Number((pScale - 0.15).toFixed(2)))})}
                      className="p-1 hover:text-sky-300 cursor-pointer"
                      aria-label="Zoom out photo"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTransformNode(node.id, {scale: Math.min(2.6, Number((pScale + 0.15).toFixed(2)))})}
                      className="p-1 hover:text-sky-300 cursor-pointer"
                      aria-label="Zoom in photo"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTransformNode(node.id, {rotate: pRotate - 10})}
                      className="p-1 hover:text-amber-300 cursor-pointer"
                      aria-label="Rotate left"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTransformNode(node.id, {rotate: pRotate + 10})}
                      className="p-1 hover:text-amber-300 cursor-pointer"
                      aria-label="Rotate right"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNode(node.id)}
                      className="p-1 hover:text-rose-400 cursor-pointer"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          }

          if (node.kind === 'note') {
            return (
              <div
                key={node.id}
                style={{
                  left: node.x,
                  top: node.y,
                  width: node.width || 195,
                  backgroundColor: node.color || '#FEF3C7',
                  color: '#1E293B',
                }}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (arrowStartId) {
                    onArrowClick(node.id);
                    return;
                  }
                  onSelect(node.id);
                  if (!isReality) {
                    nodeDragRef.current = {id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y};
                  }
                }}
                className={`absolute rounded-2xl p-3 shadow-md border border-black/10 ${
                  isSelected ? 'ring-2 ring-sky-500' : ''
                } ${isArrowSource ? 'ring-2 ring-rose-500' : ''}`}
              >
                {!isReality && (
                  <div className="flex items-center justify-between mb-1 opacity-55">
                    <Move className="w-3 h-3" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNode(node.id);
                      }}
                      className="text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                {isReality ? (
                  <p className="text-xs font-semibold leading-relaxed whitespace-pre-wrap">{node.text}</p>
                ) : (
                  <textarea
                    value={node.text}
                    rows={3}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateNodeText(node.id, e.target.value)}
                    className="w-full bg-transparent text-xs font-semibold leading-relaxed outline-none resize-none"
                    placeholder={isAr ? 'اكتب ملاحظتك...' : 'Write your note...'}
                  />
                )}
              </div>
            );
          }

          // GOAL FRAME NODE (Dream image slot vs Twin Reality empty placeholder!)
          const displayImg = isReality ? realityPhoto : node.imageUrl;
          return (
            <div
              key={node.id}
              style={{
                left: node.x,
                top: node.y,
                width: node.width || 226,
                backgroundColor: isReality ? '#FFFFFF' : node.color || '#FFFFFF',
                color: '#0F172A',
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (arrowStartId) {
                  onArrowClick(node.id);
                  return;
                }
                onSelect(node.id);
                if (!isReality) {
                  nodeDragRef.current = {id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y};
                }
              }}
              className={`absolute rounded-2xl overflow-hidden shadow-lg ${
                node.friendshipFrame
                  ? 'border-[3px] border-pink-500 ring-2 ring-amber-300/80'
                  : `border-2 ${
                      isReality
                        ? realityPhoto
                          ? 'border-emerald-500'
                          : 'border-dashed border-emerald-400'
                        : isSelected
                          ? 'border-sky-500'
                          : isArrowSource
                            ? 'border-rose-500'
                            : 'border-black/10'
                    }`
              }`}
            >
              {node.friendshipFrame && (
                <span className="absolute top-1.5 start-1.5 z-20 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-pink-500 to-amber-500 text-white shadow">
                  🫶 {isAr ? 'صداقة' : 'Friends'}
                </span>
              )}
              {/* Goal Image Area */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  fileRefs.current[node.id]?.click();
                }}
                className="relative w-full h-32 flex flex-col items-center justify-center cursor-pointer overflow-hidden bg-slate-100/80 hover:bg-slate-200/70 transition-colors"
              >
                <input
                  ref={(el) => {
                    fileRefs.current[node.id] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    if (isReality) onUploadRealityPhoto(node.id, f);
                    else onUploadGoalPhoto(node.id, f);
                    e.target.value = '';
                  }}
                />
                {displayImg ? (
                  <>
                    <img src={displayImg} alt={node.text} className="w-full h-full object-cover" />
                    {isReality && (
                      <span className="absolute top-2 end-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow">
                        {isAr ? 'تحقق ✅' : 'Achieved ✅'}
                      </span>
                    )}
                  </>
                ) : isReality ? (
                  <div className="p-3 text-center space-y-1 text-emerald-700">
                    <Camera className="w-6 h-6 mx-auto opacity-80" />
                    <div className="text-[11px] font-bold">
                      {isAr ? 'اضغط لرفع صورة تحقيق الحلم 📸' : 'Tap to upload reality photo 📸'}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 text-center space-y-1 text-slate-600">
                    <span className="text-3xl block">{node.emoji || '🎯'}</span>
                    <span className="text-[10px] font-bold flex items-center justify-center gap-1">
                      <ImagePlus className="w-3.5 h-3.5" />
                      {isAr ? 'أضف صورة لحلمك' : 'Add dream photo'}
                    </span>
                    {node.imageQuery && (
                      <span className="text-[9px] opacity-65 block truncate max-w-[190px]">
                        🔍 {node.imageQuery}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Goal Text, Metric & Milestones */}
              <div className="p-3 space-y-1.5">
                <div className="flex items-start justify-between gap-1.5">
                  <div className="text-xs font-extrabold leading-snug flex-1">
                    {node.emoji && <span className="me-1">{node.emoji}</span>}
                    {node.text}
                  </div>
                  {!isReality && (
                    <div className="flex items-center gap-1 shrink-0">
                      {unlockedFriendshipFrame && onToggleFriendshipFrame && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFriendshipFrame(node.id);
                          }}
                          title={isAr ? 'فريم الصداقة' : 'Friendship Frame'}
                          className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs cursor-pointer ${
                            node.friendshipFrame ? 'bg-pink-500 text-white' : 'bg-black/5 hover:bg-pink-100'
                          }`}
                        >
                          🫶
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteNode(node.id);
                        }}
                        className="text-rose-500 opacity-65 hover:opacity-100 cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
                {node.metric && (
                  <div className="text-[10px] font-bold px-2 py-0.5 rounded-lg inline-block bg-black/5 text-slate-700">
                    📏 {node.metric}
                  </div>
                )}
                {Array.isArray(node.milestones) && node.milestones.length > 0 && (
                  <ul className="text-[10px] space-y-0.5 text-slate-600 list-disc list-inside">
                    {node.milestones.slice(0, 3).map((m, idx) => (
                      <li key={idx} className="leading-snug">{m}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          );
        })}

        {/* Overlay Empty Achievement Frames over Imported Canva Board (Reality twin only) */}
        {isReality &&
          (board.realityFrames || []).map((fr) => {
            const frPhoto = board.realityPhotos?.[fr.id];
            return (
              <div
                key={fr.id}
                style={{left: fr.x, top: fr.y, width: fr.width, height: fr.height}}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (onMoveFrame) {
                    frameDragRef.current = {
                      id: fr.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: fr.x,
                      origY: fr.y,
                    };
                  }
                }}
                className={`absolute rounded-2xl border-2 overflow-hidden flex items-center justify-center shadow-md cursor-move ${
                  frPhoto
                    ? 'border-emerald-500 bg-white'
                    : 'border-dashed border-emerald-500 bg-white/85 backdrop-blur-xs'
                }`}
              >
                <input
                  ref={(el) => {
                    fileRefs.current[`frame-${fr.id}`] = el;
                  }}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onUploadRealityPhoto(fr.id, f);
                    e.target.value = '';
                  }}
                />
                {frPhoto ? (
                  <img
                    src={frPhoto}
                    alt={fr.label || 'Achieved'}
                    draggable={false}
                    onClick={() => fileRefs.current[`frame-${fr.id}`]?.click()}
                    className="w-full h-full object-cover cursor-pointer"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileRefs.current[`frame-${fr.id}`]?.click();
                    }}
                    className="flex flex-col items-center justify-center gap-1 p-2 text-emerald-800 cursor-pointer text-center"
                  >
                    <Camera className="w-5 h-5" />
                    <span className="text-[10px] font-bold">
                      {fr.label || (isAr ? 'ارفع صورة التحقيق 📸' : 'Upload proof 📸')}
                    </span>
                  </button>
                )}
                {onDeleteFrame && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFrame(fr.id);
                    }}
                    className="absolute top-1 end-1 w-5 h-5 rounded-full bg-rose-500 text-white flex items-center justify-center cursor-pointer shadow"
                    aria-label="Delete frame"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

        {board.nodes.length === 0 && !board.canvaBoardUrl && (
          <div className="absolute left-[140px] top-[180px] text-center pointer-events-none opacity-65 max-w-xs space-y-1">
            <div className="text-3xl">{isReality ? '🌱' : '🖼️'}</div>
            <p className="text-xs font-bold">
              {isReality
                ? isAr
                  ? 'أي هدف أو صورة هدف تضيفها في الفيجن بورد هتظهر مكانها هنا إطار فاضي مستني صورة تحقيقه!'
                  : 'Goals and goal photos added to your Vision Board automatically appear here as empty frames awaiting real-life proof!'
                : isAr
                  ? 'ابدأ بإضافة أول هدف أو ملاحظة أو ستيكر على اللوحة اللانهائية ✨'
                  : 'Start by adding your first goal card, note, or sticker onto the infinite canvas ✨'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export const VisionBoardView: React.FC<VisionBoardViewProps> = ({
  state,
  theme,
  unlockedStickers = ['✨', '💛', '🌸', '☀️', '🍀'],
  onAddCustomStickers,
  onRemoveCustomSticker,
  onUpdateVisionBoard,
}) => {
  const isAr = state.language === 'ar';
  const board: VisionBoardState = state.visionBoard || {
    nodes: [],
    arrows: [],
    realityPhotos: {},
    realityNotes: {},
  };

  const [viewMode, setViewMode] = useState<'dual' | 'vision' | 'reality'>('dual');
  const [creationMode, setCreationMode] = useState<'manual' | 'ai'>('manual');
  const [showGuide, setShowGuide] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pan, setPan] = useState({x: 20, y: 20});
  const [zoom, setZoom] = useState(1);

  // Composer inputs
  const [goalInput, setGoalInput] = useState('');
  const [metricInput, setMetricInput] = useState('');
  const [milestoneInput, setMilestoneInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const directPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const canvaInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveViewMode = isDesktop ? viewMode : viewMode === 'dual' ? 'vision' : viewMode;

  const nextSpawn = () => {
    const count = board.nodes.length;
    return {
      x: 40 + ((count * 52) % 360),
      y: 72 + ((count * 44) % 240),
    };
  };

  const handleAddManualGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput.trim()) return;
    const pos = nextSpawn();
    const milestones = milestoneInput
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    const node: VisionNode = {
      id: `vb-${Date.now()}`,
      kind: 'goal',
      x: pos.x,
      y: pos.y,
      text: goalInput.trim(),
      metric: metricInput.trim() || undefined,
      milestones: milestones.length > 0 ? milestones : undefined,
      emoji: '🎯',
      color: NOTE_COLORS[board.nodes.length % NOTE_COLORS.length],
    };
    onUpdateVisionBoard((prev) => ({...prev, nodes: [...prev.nodes, node]}));
    setGoalInput('');
    setMetricInput('');
    setMilestoneInput('');
  };

  const handleAiAssistGoal = async () => {
    if (!goalInput.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await apiFetch('/api/vision/assist', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          goal: goalInput.trim(),
          language: state.language,
          arabicTone: state.arabicTone,
          gender: state.gender,
          userName: state.userName,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI assist failed.');
      const pos = nextSpawn();
      const node: VisionNode = {
        id: `vb-ai-${Date.now()}`,
        kind: 'goal',
        x: pos.x,
        y: pos.y,
        text: String(data.refinedGoal || goalInput.trim()),
        metric: data.metric ? String(data.metric) : undefined,
        milestones: Array.isArray(data.milestones) ? data.milestones.slice(0, 3).map(String) : undefined,
        emoji: data.emoji ? String(data.emoji) : '✨',
        imageQuery: data.imageQuery ? String(data.imageQuery) : undefined,
        color: data.color ? String(data.color) : '#EDE9FE',
      };
      onUpdateVisionBoard((prev) => ({...prev, nodes: [...prev.nodes, node]}));
      setGoalInput('');
      setMetricInput('');
      setMilestoneInput('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setAiLoading(false);
    }
  };

  const addNote = () => {
    const pos = nextSpawn();
    const node: VisionNode = {
      id: `vb-note-${Date.now()}`,
      kind: 'note',
      x: pos.x,
      y: pos.y,
      text: isAr ? 'خطوة جديدة أو عبارة ملهمة...' : 'A new inspiring note...',
      color: NOTE_COLORS[board.nodes.length % NOTE_COLORS.length],
    };
    onUpdateVisionBoard((prev) => ({...prev, nodes: [...prev.nodes, node]}));
  };

  const addSticker = (emoji: string, imageUrl?: string) => {
    const pos = nextSpawn();
    const node: VisionNode = {
      id: `vb-stk-${Date.now()}`,
      kind: 'sticker',
      x: pos.x,
      y: pos.y,
      text: emoji,
      emoji,
      imageUrl,
      isSticker: true,
      isGoalPhoto: false,
    };
    onUpdateVisionBoard((prev) => ({...prev, nodes: [...prev.nodes, node]}));
    setShowStickers(false);
  };

  const handleUploadGoalPhoto = async (nodeId: string, file: File) => {
    try {
      const dataUrl = await compressFileToDataUrl(file);
      onUpdateVisionBoard((prev) => ({
        ...prev,
        nodes: prev.nodes.map((n) => (n.id === nodeId ? {...n, imageUrl: dataUrl} : n)),
      }));
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadRealityPhoto = async (nodeId: string, file: File) => {
    try {
      const dataUrl = await compressFileToDataUrl(file);
      onUpdateVisionBoard((prev) => ({
        ...prev,
        realityPhotos: {...(prev.realityPhotos || {}), [nodeId]: dataUrl},
      }));
    } catch {
      // ignore invalid file
    }
  };

  const handleUploadFreePhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const newNodes: VisionNode[] = [];
    for (let i = 0; i < files.length; i += 1) {
      try {
        const dataUrl = await compressFileToDataUrl(files[i]);
        const pos = nextSpawn();
        newNodes.push({
          id: `vb-photo-${Date.now()}-${i}`,
          kind: 'photo',
          x: pos.x + i * 24,
          y: pos.y + i * 20,
          width: 200,
          scale: 1,
          rotate: (i % 2 === 0 ? -1 : 1) * ((i * 3) % 8),
          text: '',
          imageUrl: dataUrl,
          isGoalPhoto: true,
          isSticker: false,
        });
      } catch {
        // skip unreadable file
      }
    }
    if (newNodes.length > 0) {
      onUpdateVisionBoard((prev) => ({...prev, nodes: [...prev.nodes, ...newNodes]}));
      setSelectedId(newNodes[newNodes.length - 1].id);
    }
  };

  const handleImportCanvaBoard = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressFileToDataUrl(file, 1400);
      onUpdateVisionBoard((prev) => ({
        ...prev,
        canvaBoardUrl: dataUrl,
      }));
    } catch {
      // ignore invalid file
    }
  };

  const addRealityFrame = () => {
    const idx = (board.realityFrames || []).length;
    const frame: RealityFrame = {
      id: `rf-${Date.now()}`,
      x: 80 + (idx % 3) * 185,
      y: 90 + Math.floor(idx / 3) * 155,
      width: 165,
      height: 135,
      label: isAr ? `إطار هدف ${idx + 1}` : `Goal Frame ${idx + 1}`,
    };
    onUpdateVisionBoard((prev) => ({
      ...prev,
      realityFrames: [...(prev.realityFrames || []), frame],
    }));
    if (effectiveViewMode === 'vision') setViewMode('reality');
  };

  const handleExportPng = () => {
    const w = 1200;
    const h = 800;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(isAr ? '2027 Vision Board' : '2027 Vision Board', 36, 48);

    // Draw arrows
    const map = new Map(board.nodes.map((n) => [n.id, n]));
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 3;
    board.arrows.forEach((a) => {
      const from = map.get(a.fromId);
      const to = map.get(a.toId);
      if (!from || !to) return;
      ctx.beginPath();
      ctx.moveTo(from.x + 100, from.y + 80);
      ctx.lineTo(to.x + 100, to.y + 80);
      ctx.stroke();
    });

    // Draw nodes
    board.nodes.forEach((n) => {
      const x = Math.max(16, Math.min(w - 230, n.x + 20));
      const y = Math.max(70, Math.min(h - 140, n.y + 40));
      if (n.kind === 'sticker') {
        ctx.font = '44px serif';
        ctx.fillText(n.emoji || '✨', x, y + 40);
        return;
      }
      ctx.fillStyle = n.color || '#FFFFFF';
      ctx.fillRect(x, y, 220, n.kind === 'goal' ? 120 : 90);
      ctx.strokeStyle = 'rgba(15,23,42,0.18)';
      ctx.strokeRect(x, y, 220, n.kind === 'goal' ? 120 : 90);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 14px sans-serif';
      ctx.fillText(`${n.emoji || ''} ${n.text}`.slice(0, 28), x + 12, y + 30);
      if (n.metric) {
        ctx.font = '12px sans-serif';
        ctx.fillStyle = '#475569';
        ctx.fillText(n.metric.slice(0, 32), x + 12, y + 54);
      }
    });

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `2027-vision-board.png`;
    a.click();
  };

  const goalTargets = [
    ...board.nodes
      .filter((n) => n.kind === 'goal' || (n.kind === 'photo' && !n.isSticker))
      .map((n) => n.id),
    ...(board.realityFrames || []).map((f) => f.id),
  ];
  const goalNodesCount = goalTargets.length;
  const achievedCount = goalTargets.filter((id) => Boolean(board.realityPhotos?.[id])).length;

  return (
    <div className="space-y-5 pb-32">
      {/* Header */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        className="glass-card rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <span>🖼️</span>
            <span>{isAr ? 'الفيجن بورد المزدوج' : 'Dual Vision Board'}</span>
          </h1>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{
              backgroundColor: `rgba(${theme.primaryRgb}, 0.14)`,
              color: theme.primary,
              border: `1.5px solid rgba(${theme.primaryRgb}, 0.35)`,
            }}
            aria-label={isAr ? 'دليل الفيجن بورد' : 'Vision Board Guide'}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <span
            className="px-2.5 py-1 rounded-xl text-xs font-bold tabular-nums"
            style={{backgroundColor: 'rgba(16,185,129,0.14)', color: '#059669'}}
          >
            {isAr ? `${achievedCount}/${goalNodesCount} تحقق بالواقع` : `${achievedCount}/${goalNodesCount} achieved`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
            {isDesktop && (
              <button
                type="button"
                onClick={() => setViewMode('dual')}
                className="min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer"
                style={{
                  backgroundColor: viewMode === 'dual' ? theme.primary : 'transparent',
                  color: viewMode === 'dual' ? theme.onPrimary : 'var(--theme-ink)',
                }}
              >
                {isAr ? 'مزدوج' : 'Side-by-Side'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setViewMode('vision')}
              className="min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: effectiveViewMode === 'vision' ? theme.primary : 'transparent',
                color: effectiveViewMode === 'vision' ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              {isAr ? 'الأحلام 🖼️' : 'Vision 🖼️'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('reality')}
              className="min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: effectiveViewMode === 'reality' ? '#10B981' : 'transparent',
                color: effectiveViewMode === 'reality' ? '#FFFFFF' : 'var(--theme-ink)',
              }}
            >
              {isAr ? 'التحقيق 📸' : 'Reality 📸'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportPng}
            className="min-h-[38px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'حفظ كصورة' : 'Export PNG'}</span>
          </button>
        </div>
      </motion.section>

      {/* Interactive Guide */}
      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{opacity: 0, height: 0}}
            animate={{opacity: 1, height: 'auto'}}
            exit={{opacity: 0, height: 0}}
            className="overflow-hidden"
          >
            <div
              className="glass-card rounded-3xl p-4 sm:p-5 text-xs space-y-2 leading-relaxed"
              style={{border: `1.5px solid rgba(${theme.primaryRgb}, 0.28)`}}
            >
              <div className="font-bold text-sm">
                {isAr ? '💡 إزاي تكتب هدف قوي وقابل للقياس؟' : '💡 How to write measurable Vision Board goals'}
              </div>
              <ul className="list-disc list-inside space-y-1" style={{color: 'var(--theme-muted)'}}>
                <li>
                  {isAr
                    ? 'بدل «أتعلّم لغة»، اكتب: «أخلص مستوى A2 خلال 4 شهور (20 دقيقة يومياً)».'
                    : 'Instead of "Learn a language", write "Reach A2 level in 4 months (20 min/day)".'}
                </li>
                <li>
                  {isAr
                    ? 'قسّم كل حلم لـ 3 محطات صغيرة (Milestones) عشان تشوف تقدمك بوضوح.'
                    : 'Break each dream into 3 checkpoints so progress feels tangible.'}
                </li>
                <li>
                  {isAr
                    ? 'استخدم «لوحة التحقيق المطابقة» عشان ترفع صورة حقيقية مكان كل حلم يتحقق في الواقع 📸.'
                    : 'Use the Twin Reality Mirror Board to upload real-life photos into each achieved frame.'}
                </li>
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Creation Mode Toolbar (Manual vs AI-Assisted) + Canvas Tools */}
      <section className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 rounded-2xl" style={{backgroundColor: 'var(--theme-soft)'}}>
            <button
              type="button"
              onClick={() => setCreationMode('manual')}
              className="min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: creationMode === 'manual' ? theme.primary : 'transparent',
                color: creationMode === 'manual' ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              {isAr ? '✏️ وضع يدوي' : '✏️ Manual'}
            </button>
            <button
              type="button"
              onClick={() => setCreationMode('ai')}
              className="min-h-[34px] px-3 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: creationMode === 'ai' ? theme.primary : 'transparent',
                color: creationMode === 'ai' ? theme.onPrimary : 'var(--theme-ink)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'بمساعدة AI' : 'AI-Assisted'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <input
              ref={directPhotoInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleUploadFreePhotos(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => directPhotoInputRef.current?.click()}
              className="min-h-[34px] px-3 rounded-xl text-xs font-bold theme-btn-primary flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>{isAr ? '+ صورة 📸' : '+ Photo 📸'}</span>
            </button>
            <input
              ref={canvaInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                handleImportCanvaBoard(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => canvaInputRef.current?.click()}
              className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'rgba(139, 92, 246, 0.14)',
                color: '#7C3AED',
                border: '1px solid rgba(139, 92, 246, 0.28)',
              }}
            >
              {isAr ? 'استيراد من Canva / صورة جاهزة' : 'Import Canva / Image'}
            </button>
            {board.canvaBoardUrl && (
              <>
                <button
                  type="button"
                  onClick={addRealityFrame}
                  className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                    color: '#059669',
                    border: '1px solid rgba(16, 185, 129, 0.30)',
                  }}
                >
                  {isAr ? '+ إطار هدف' : '+ Goal Frame'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateVisionBoard((prev) => ({
                      ...prev,
                      canvaBoardUrl: undefined,
                    }))
                  }
                  className="min-h-[34px] px-2 rounded-xl text-xs font-bold text-rose-500 cursor-pointer"
                  title={isAr ? 'إزالة الخلفية المستوردة' : 'Remove imported background'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={addNote}
              className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              {isAr ? '+ ملاحظة' : '+ Note'}
            </button>
            <button
              type="button"
              onClick={() => setShowStickers((v) => !v)}
              className="min-h-[34px] px-2.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
            >
              {isAr ? '+ ستيكر' : '+ Sticker'}
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
              className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-bold tabular-nums w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              className="min-h-[34px] min-w-[34px] rounded-xl flex items-center justify-center cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setPan({x: 20, y: 20});
                setZoom(1);
              }}
              className="min-h-[34px] px-2.5 rounded-xl text-[11px] font-bold cursor-pointer"
              style={{backgroundColor: 'var(--theme-soft)'}}
            >
              {isAr ? 'إعادة ضبط' : 'Reset'}
            </button>
          </div>
        </div>

        {showStickers && (
          <div className="pt-1">
            <UnifiedStickerDrawer
              unlockedStickers={unlockedStickers}
              customStickers={state.customStickers}
              theme={theme}
              isAr={isAr}
              compact
              onSelectEmoji={(em) => addSticker(em)}
              onSelectCustomSticker={(item) => addSticker('✨', item.dataUrl)}
              onAddCustomStickers={onAddCustomStickers}
              onRemoveCustomSticker={onRemoveCustomSticker}
              onClose={() => setShowStickers(false)}
            />
          </div>
        )}

        <form onSubmit={handleAddManualGoal} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
          <input
            type="text"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder={
              creationMode === 'ai'
                ? isAr ? 'اكتب حلمك والـ AI هيحوّله لهدف قابل للقياس ومراحل...' : 'Type a dream and AI will turn it into a measurable goal...'
                : isAr ? 'اكتب عنوان الهدف...' : 'Goal title...'
            }
            className="sm:col-span-5 min-h-[40px] rounded-xl px-3 text-xs outline-none"
            style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
          />
          {creationMode === 'manual' && (
            <>
              <input
                type="text"
                value={metricInput}
                onChange={(e) => setMetricInput(e.target.value)}
                placeholder={isAr ? 'مقياس (مثلاً: 12 كتاب / سنة)' : 'Metric (e.g. 12 books/yr)'}
                className="sm:col-span-3 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
              <input
                type="text"
                value={milestoneInput}
                onChange={(e) => setMilestoneInput(e.target.value)}
                placeholder={isAr ? 'محطة أولى (اختياري)' : 'First milestone (optional)'}
                className="sm:col-span-2 min-h-[40px] rounded-xl px-3 text-xs outline-none"
                style={{backgroundColor: 'var(--theme-soft)', color: 'var(--theme-ink)'}}
              />
            </>
          )}
          <div className={creationMode === 'ai' ? 'sm:col-span-7 flex items-center gap-2' : 'sm:col-span-2'}>
            {creationMode === 'ai' ? (
              <button
                type="button"
                disabled={aiLoading || !goalInput.trim()}
                onClick={handleAiAssistGoal}
                className="w-full min-h-[40px] px-4 rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
              >
                {aiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                <span>{isAr ? 'صياغة الهدف بالـ AI ✨' : 'Refine with AI ✨'}</span>
              </button>
            ) : (
              <button
                type="submit"
                className="w-full min-h-[40px] px-4 rounded-xl text-xs font-bold theme-btn-primary flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            )}
          </div>
        </form>
        {aiError && <p className="text-xs text-rose-500 font-semibold">{aiError}</p>}
      </section>

      {/* Dual Infinite Canvas Area */}
      <div className={effectiveViewMode === 'dual' ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : 'grid grid-cols-1'}>
        {(effectiveViewMode === 'dual' || effectiveViewMode === 'vision') && (
          <BoardCanvas
            variant="vision"
            board={board}
            theme={theme}
            isAr={isAr}
            pan={pan}
            zoom={zoom}
            selectedId={selectedId}
            arrowStartId={null}
            onPanChange={setPan}
            onSelect={setSelectedId}
            onArrowClick={() => {}}
            onMoveNode={(id, x, y) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                nodes: prev.nodes.map((n) => (n.id === id ? {...n, x, y} : n)),
              }))
            }
            onTransformNode={(id, patch) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                nodes: prev.nodes.map((n) => (n.id === id ? {...n, ...patch} : n)),
              }))
            }
            onDeleteNode={(id) => {
              onUpdateVisionBoard((prev) => {
                const nextReality = {...(prev.realityPhotos || {})};
                delete nextReality[id];
                return {
                  ...prev,
                  nodes: prev.nodes.filter((n) => n.id !== id),
                  arrows: prev.arrows.filter((a) => a.fromId !== id && a.toId !== id),
                  realityPhotos: nextReality,
                };
              });
              setSelectedId(null);
            }}
            onUploadGoalPhoto={handleUploadGoalPhoto}
            onUploadRealityPhoto={handleUploadRealityPhoto}
            onUpdateNodeText={(id, text) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                nodes: prev.nodes.map((n) => (n.id === id ? {...n, text} : n)),
              }))
            }
            onTogglePhotoRole={(id) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                nodes: prev.nodes.map((n) =>
                  n.id === id
                    ? {
                        ...n,
                        isSticker: !n.isSticker,
                        isGoalPhoto: Boolean(n.isSticker),
                      }
                    : n
                ),
              }))
            }
            unlockedFriendshipFrame={Boolean(state.unlockedFriendshipFrame)}
            onToggleFriendshipFrame={(id) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                nodes: prev.nodes.map((n) =>
                  n.id === id ? {...n, friendshipFrame: !n.friendshipFrame} : n
                ),
              }))
            }
          />
        )}

        {(effectiveViewMode === 'dual' || effectiveViewMode === 'reality') && (
          <BoardCanvas
            variant="reality"
            board={board}
            theme={theme}
            isAr={isAr}
            pan={pan}
            zoom={zoom}
            selectedId={null}
            arrowStartId={null}
            onPanChange={setPan}
            onSelect={() => {}}
            onArrowClick={() => {}}
            onMoveNode={() => {}}
            onTransformNode={() => {}}
            onDeleteNode={() => {}}
            onUploadGoalPhoto={handleUploadGoalPhoto}
            onUploadRealityPhoto={handleUploadRealityPhoto}
            onUpdateNodeText={() => {}}
            onMoveFrame={(id, x, y) =>
              onUpdateVisionBoard((prev) => ({
                ...prev,
                realityFrames: (prev.realityFrames || []).map((f) =>
                  f.id === id ? {...f, x, y} : f
                ),
              }))
            }
            onDeleteFrame={(id) =>
              onUpdateVisionBoard((prev) => {
                const nextReality = {...(prev.realityPhotos || {})};
                delete nextReality[id];
                return {
                  ...prev,
                  realityFrames: (prev.realityFrames || []).filter((f) => f.id !== id),
                  realityPhotos: nextReality,
                };
              })
            }
          />
        )}
      </div>

      {/* Clear Board Action if needed */}
      {board.nodes.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onUpdateVisionBoard(() => ({nodes: [], arrows: [], realityPhotos: {}, realityNotes: {}}))}
            className="text-xs font-semibold text-rose-500/80 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'مسح اللوحة بالكامل' : 'Clear board'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
