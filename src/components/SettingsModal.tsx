import React from 'react';
import { X } from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { Modal } from './Modal';

interface SwitchRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const SwitchRow: React.FC<SwitchRowProps> = ({ label, description, checked, onChange }) => (
  <label className="setting">
    <span>
      {label}
      <small>{description}</small>
    </span>
    <input
      type="checkbox"
      role="switch"
      className="switch"
      checked={checked}
      onChange={e => onChange(e.target.checked)}
    />
  </label>
);

export const SettingsModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { settings, update } = useSettings();

  return (
    <Modal maxWidth="440px" onClose={onClose}>
      <h2 className="modal-title">
        Settings
        <button className="icon-button" onClick={onClose} title="Close (Esc)">
          <X size={18} />
        </button>
      </h2>
      <div className="settings">
        <SwitchRow
          label="Dark theme"
          description="Light text on a dark background"
          checked={settings.theme === 'dark'}
          onChange={dark => update({ theme: dark ? 'dark' : 'light' })}
        />
        <SwitchRow
          label="Liquid glass"
          description="See-through sidebar, and panels that bend what is behind them"
          checked={settings.glass}
          onChange={glass => update({ glass })}
        />
        <SwitchRow
          label="Rounded corners"
          description="Round the window, panels, and buttons"
          checked={settings.rounded}
          onChange={rounded => update({ rounded })}
        />
      </div>
    </Modal>
  );
};
