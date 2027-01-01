import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmText: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmText,
  onConfirm,
  onCancel,
}) => (
  <Modal maxWidth="400px" onClose={onCancel}>
    <h2 className="modal-title">
      <AlertTriangle size={18} color="var(--danger)" /> {title}
    </h2>
    <p className="modal-message">{message}</p>
    <div className="modal-actions">
      <button className="button" onClick={onCancel}>
        Cancel
      </button>
      <button className="button button-danger" onClick={onConfirm} data-autofocus>
        {confirmText}
      </button>
    </div>
  </Modal>
);
