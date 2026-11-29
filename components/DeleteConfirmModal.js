"use client";

import { useEffect, useRef } from "react";

export default function DeleteConfirmModal({
  task,
  busy,
  error,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const busyRef = useRef(busy);
  onCancelRef.current = onCancel;
  busyRef.current = busy;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        if (!busyRef.current) onCancelRef.current();
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable.length) {
        event.preventDefault();
        dialogRef.current.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!dialogRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  useEffect(() => {
    if (busy) dialogRef.current?.focus();
  }, [busy]);

  function closeFromBackdrop(event) {
    if (event.target === event.currentTarget && !busy) onCancel();
  }

  return (
    <div className="modal-backdrop" onMouseDown={closeFromBackdrop}>
      <section
        className="task-modal delete-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        ref={dialogRef}
        tabIndex={-1}
      >
        <header className="modal-header delete-modal-header">
          <div className="delete-modal-heading">
            <span className="delete-modal-icon" aria-hidden="true">!</span>
            <div>
              <span className="modal-eyebrow">CONFIRM DELETE</span>
              <h2 id="delete-dialog-title">Delete this task?</h2>
            </div>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        <div className="delete-modal-body">
          <p id="delete-dialog-description">
            <strong>{task.title}</strong> will be permanently deleted. This action can’t be undone.
          </p>
          {error && <p className="form-request-error" role="alert">{error}</p>}
        </div>

        <footer className="modal-footer delete-modal-footer">
          <button
            ref={cancelButtonRef}
            type="button"
            className="button button-quiet"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="button"
            className="button button-danger"
            onClick={onConfirm}
            disabled={busy}
          >
            {busy && <span className="button-spinner" aria-hidden="true" />}
            {busy ? "Deleting..." : "Delete task"}
          </button>
        </footer>
      </section>
    </div>
  );
}
