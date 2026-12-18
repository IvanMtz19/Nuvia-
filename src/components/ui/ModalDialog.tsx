"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function ModalDialog({
  open,
  onClose,
  title,
  description,
  children,
  maxWidthClass = "max-w-lg",
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      className={`m-auto w-[calc(100%-1.5rem)] ${maxWidthClass} max-h-[90dvh] overflow-y-auto rounded-2xl border border-border bg-surface p-0 text-ink shadow-2xl`}
    >
      <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border/80 bg-surface px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <h1 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h1>
          {description ? (
            <p className="mt-0.5 text-xs sm:text-sm text-muted">{description}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar diálogo"
          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-muted transition-colors hover:bg-background hover:text-ink"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </dialog>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  destructive?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmar",
  loading = false,
  destructive = true,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={title}
      maxWidthClass="max-w-md"
    >
      <p className="text-sm leading-relaxed text-muted">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={loading}
          className="min-h-10 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-background"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`min-h-10 rounded-xl px-4 py-2 text-sm font-medium text-white transition-colors disabled:opacity-60 ${
            destructive
              ? "bg-expense hover:bg-expense/90"
              : "bg-primary hover:bg-primary/90"
          }`}
        >
          {loading ? "Procesando..." : confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
