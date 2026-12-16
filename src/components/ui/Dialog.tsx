import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

type Props = { title: string; description: string; close: () => void; children: ReactNode };

export function Dialog({ title, description, close, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="detail-title"
      aria-describedby="detail-description"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        <div>
          <p className="label" id="detail-description">
            {description}
          </p>
          <h2 id="detail-title">{title}</h2>
        </div>
        <button className="button" onClick={close}>
          <X size={16} aria-hidden />
          Close
        </button>
      </header>
      <div className="dialog-body stack">{children}</div>
    </dialog>
  );
}
