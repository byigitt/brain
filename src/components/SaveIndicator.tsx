import React from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

const LABELS: Record<SaveStatus, string> = {
  idle: '',
  saving: 'Saving',
  saved: 'Saved',
  error: "Couldn't save. Press Ctrl+S to retry",
};

export const SaveIndicator: React.FC<{ status: SaveStatus }> = ({ status }) => (
  <div className="save-indicator" data-status={status} role="status">
    {LABELS[status]}
  </div>
);
