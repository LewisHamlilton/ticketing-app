"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";

export function Dialog({
  trigger,
  title,
  children,
}: {
  trigger: ReactNode;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);
  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      <dialog
        ref={dialog}
        aria-label={title}
        onCancel={() => setOpen(false)}
        onClick={(event) => {
          if (event.target === dialog.current) setOpen(false);
        }}
        className="m-auto max-h-[85vh] w-[min(92vw,34rem)] rounded-2xl border border-white/12 bg-[#191718] p-0 text-white shadow-2xl backdrop:bg-black/75"
      >
        <div className="flex items-center justify-between border-b border-white/[.08] px-5 py-4">
          <h2 className="font-semibold">{title}</h2>
          <button
            type="button"
            autoFocus
            aria-label="Close dialog"
            onClick={() => setOpen(false)}
            className="flex size-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#f15a60]"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </dialog>
    </>
  );
}
