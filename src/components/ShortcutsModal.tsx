import React from 'react';
import { X } from 'lucide-react';
import { shortcuts } from '../hooks/useKeyboardShortcuts';
import { Modal } from './Modal';

const KEY_LABELS: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓', Enter: 'Enter' };

const formatKeys = (shortcut: (typeof shortcuts)[number]) =>
  [
    'ctrl' in shortcut && 'Ctrl',
    'alt' in shortcut && 'Alt',
    'shift' in shortcut && 'Shift',
    KEY_LABELS[shortcut.key] ?? shortcut.key.toUpperCase(),
  ]
    .filter(Boolean)
    .join(' + ');

export const ShortcutsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <Modal maxWidth="640px" onClose={onClose}>
    <h2 className="modal-title">
      Keyboard Shortcuts
      <button className="icon-button" onClick={onClose} title="Close (Esc)">
        <X size={18} />
      </button>
    </h2>
    <dl className="shortcut-grid">
      {shortcuts.map(shortcut => (
        <div key={shortcut.id} className="shortcut">
          <dt>{shortcut.description}</dt>
          <dd>
            <kbd>{formatKeys(shortcut)}</kbd>
          </dd>
        </div>
      ))}
    </dl>
  </Modal>
);
