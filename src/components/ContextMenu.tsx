import React, { useEffect } from 'react';
import { PanelLeft, PanelRight } from 'lucide-react';

interface ContextMenuProps {
  x: number;
  y: number;
  onClose: () => void;
  sidebarPosition: 'left' | 'right';
  onTogglePosition: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  onClose,
  sidebarPosition,
  onTogglePosition,
}) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('click', onClose);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('click', onClose);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  // Grows toward the window's middle, so it never leaves the window.
  const side = sidebarPosition === 'left' ? { left: x } : { right: window.innerWidth - x };

  return (
    <div className="context-menu" style={{ top: y, ...side }}>
      <button onClick={onTogglePosition} autoFocus>
        {sidebarPosition === 'left' ? (
          <>
            <PanelRight size={14} /> Move to Right
          </>
        ) : (
          <>
            <PanelLeft size={14} /> Move to Left
          </>
        )}
      </button>
    </div>
  );
};
