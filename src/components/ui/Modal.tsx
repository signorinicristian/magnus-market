"use client";

import { useEffect, type ReactNode } from "react";
import Button from "@/components/ui/Button";

type ModalProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
};

export default function Modal({
  open,
  title,
  children,
  onClose,
}: ModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-carbon/60 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="modal-title"
        aria-modal="true"
        className="w-full max-w-lg rounded-xl border border-oro bg-marmol p-6 text-carbon shadow-xl"
        role="dialog"
      >
        <header className="mb-4 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl">{title}</h2>
          <Button onClick={onClose} variant="secondary">
            Cerrar
          </Button>
        </header>
        {children}
      </section>
    </div>
  );
}
