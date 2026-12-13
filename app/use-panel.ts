'use client';

import { useLayoutEffect, useRef } from 'react';

// Native dialogs keep keyboard focus inside the current visit. Return focus
// to its trigger without moving the page when the visit is dismissed.
export function usePanel() {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const panel = dialog.current!;
    const trigger = document.activeElement;
    panel.showModal();
    return () => {
      panel.close();
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, []);
  return dialog;
}
