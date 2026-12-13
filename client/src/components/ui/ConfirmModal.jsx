import React from 'react';
import { Button } from './Button';

export function ConfirmModal({
  open,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmLabel = 'Confirm',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white rounded-lg border border-line max-w-md w-full p-6 shadow-2xl"
      >
        <h3 className="text-lg font-display font-bold text-ink">{title}</h3>
        <p className="text-sm text-[var(--grey)] mt-2">{description}</p>
        <div className="flex items-center justify-end gap-2.5 mt-6">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
