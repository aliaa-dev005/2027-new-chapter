import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {AnimatePresence} from 'framer-motion';

// Reference-counted body scroll lock so stacked modals never unlock scrolling early.
let openModalCount = 0;
let previousBodyOverflow = '';

export function useBodyScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked || typeof document === 'undefined') return;
    if (openModalCount === 0) {
      previousBodyOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    openModalCount += 1;

    return () => {
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.style.overflow = previousBodyOverflow;
      }
    };
  }, [locked]);
}

export const MODAL_BACKDROP_CLASS =
  'fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md pointer-events-auto overflow-y-auto';

export const MODAL_PANEL_CLASS =
  'bg-white/95 dark:bg-slate-950/95 modal-surface pointer-events-auto max-h-[85vh] overflow-y-auto';

export const modalEventBlocker = {
  onClick: (e: React.SyntheticEvent) => e.stopPropagation(),
  onMouseDown: (e: React.SyntheticEvent) => e.stopPropagation(),
  onPointerDown: (e: React.SyntheticEvent) => e.stopPropagation(),
  onTouchStart: (e: React.SyntheticEvent) => e.stopPropagation(),
};

interface ModalPortalProps {
  open: boolean;
  children: React.ReactNode;
}

/**
 * Renders modals/dialogs directly into document.body with z-[9999],
 * locked background scroll, and preserved Framer Motion exit animations.
 */
export const ModalPortal: React.FC<ModalPortalProps> = ({open, children}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useBodyScrollLock(open);

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(<AnimatePresence>{open ? children : null}</AnimatePresence>, document.body);
};
