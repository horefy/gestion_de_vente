'use client';

import { useEffect, useRef } from 'react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { AlertTriangle, Trash2, XCircle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  variant?: 'danger' | 'warning';
}

/**
 * Reusable confirmation dialog for destructive actions.
 * Focus on the cancel button by default to prevent accidental confirmation.
 * Shows clear warning icons for destructive actions.
 */
export default function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  variant = 'danger',
}: ConfirmDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);

  // Focus cancel button when dialog opens to prevent accidental confirmation
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        cancelButtonRef.current?.focus();
      }, 100);
    }
  }, [open]);

  const iconMap = {
    danger: <Trash2 className="size-6 text-red-600" />,
    warning: <AlertTriangle className="size-6 text-amber-600" />,
  };

  const confirmBtnClass = {
    danger: 'bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white',
    warning: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500 text-white',
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="sm:max-w-md">
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 mt-0.5">
              {iconMap[variant]}
            </div>
            <div className="space-y-2">
              <AlertDialogTitle className="text-left">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription className="text-left">
                {message}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-0">
          <AlertDialogCancel ref={cancelButtonRef}>
            {cancelLabel || 'Annuler'}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={confirmBtnClass[variant]}
          >
            {confirmLabel || 'Confirmer'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
