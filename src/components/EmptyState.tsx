import React from 'react';
import { FileText } from 'lucide-react';

interface EmptyStateProps {
  isLoading: boolean;
  error: string | null;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ isLoading, error }) => (
  <div className="empty-state">
    {isLoading ? (
      <p>Loading...</p>
    ) : (
      <>
        <FileText size={40} strokeWidth={1.25} style={{ opacity: 0.35 }} />
        <h2>{error ? "Can't load your notes" : 'No note selected'}</h2>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <p>
            Press <kbd>Ctrl+N</kbd> to create a new note
          </p>
        )}
      </>
    )}
  </div>
);
