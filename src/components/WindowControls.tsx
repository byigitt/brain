import React from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Square, X } from 'lucide-react';

export const WindowControls: React.FC = () => {
  const appWindow = getCurrentWindow();

  return (
    <div className="window-controls">
      <button onClick={() => appWindow.minimize()} title="Minimize">
        <Minus size={15} strokeWidth={1.5} />
      </button>
      <button onClick={() => appWindow.toggleMaximize()} title="Maximize">
        <Square size={12} strokeWidth={1.5} />
      </button>
      <button className="window-close" onClick={() => appWindow.close()} title="Close">
        <X size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
};
