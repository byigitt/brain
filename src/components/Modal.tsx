import React, { useLayoutEffect, useRef } from 'react';
import { useGlass } from '../hooks/useGlass';

interface ModalProps {
  maxWidth: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Native modal dialog: traps focus, closes on Escape, restores focus.
 * Starts on the `data-autofocus` element: React's `autoFocus` runs too early,
 * while the dialog is still closed.
 */
export const Modal: React.FC<ModalProps> = ({ maxWidth, onClose, children }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog.close();
  }, []);
  useGlass(dialogRef);

  return (
    <dialog
      ref={dialogRef}
      className="modal glass"
      style={{ maxWidth }}
      onCancel={e => {
        e.preventDefault();
        onClose();
      }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div className="modal-body">{children}</div>
    </dialog>
  );
};
