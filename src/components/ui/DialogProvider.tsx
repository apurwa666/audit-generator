import React, { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, Info, Trash2 } from 'lucide-react';

/**
 * In-app replacement for window.confirm / window.alert: styled like the rest of the app,
 * able to show a short list of consequences, and able to ask the user to type a word before
 * a destructive action.
 */

export type DialogTone = 'default' | 'warning' | 'danger';

export interface ConfirmOptions {
  title: string;
  /** A sentence or two under the title. */
  message?: React.ReactNode;
  /** What will happen, as a short list. */
  items?: React.ReactNode[];
  /** Highlighted note under the list (e.g. "This cannot be undone"). */
  note?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
  /** The user must type this exact text before the confirm button turns on. */
  requireText?: string;
}

export interface NoticeOptions {
  title: string;
  message?: React.ReactNode;
  items?: React.ReactNode[];
  okLabel?: string;
  tone?: DialogTone;
}

interface DialogApi {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  notify: (options: NoticeOptions) => Promise<void>;
}

const DialogContext = createContext<DialogApi | null>(null);

export function useDialog(): DialogApi {
  const api = useContext(DialogContext);
  if (!api) throw new Error('useDialog must be used inside <DialogProvider>');
  return api;
}

interface OpenDialog extends ConfirmOptions {
  kind: 'confirm' | 'notice';
  resolve: (ok: boolean) => void;
}

export const DialogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) => new Promise<boolean>((resolve) => setDialog({ ...options, kind: 'confirm', resolve })),
    []
  );
  const notify = useCallback(
    (options: NoticeOptions) =>
      new Promise<void>((resolve) =>
        setDialog({ ...options, confirmLabel: options.okLabel, kind: 'notice', resolve: () => resolve() })
      ),
    []
  );

  const close = (ok: boolean) => {
    dialog?.resolve(ok);
    setDialog(null);
  };

  return (
    <DialogContext.Provider value={{ confirm, notify }}>
      {children}
      {dialog && <DialogView dialog={dialog} onClose={close} />}
    </DialogContext.Provider>
  );
};

const TONE = {
  default: { icon: Info, iconClass: 'bg-[#eaf4ef] text-[#287b60]', button: 'bg-[#287b60] hover:bg-[#21694f] text-white' },
  warning: { icon: AlertTriangle, iconClass: 'bg-amber-50 text-amber-700', button: 'bg-[#287b60] hover:bg-[#21694f] text-white' },
  danger: { icon: Trash2, iconClass: 'bg-rose-50 text-rose-700', button: 'bg-rose-700 hover:bg-rose-800 text-white' },
} as const;

const DialogView: React.FC<{ dialog: OpenDialog; onClose: (ok: boolean) => void }> = ({ dialog, onClose }) => {
  const titleId = useId();
  const inputId = useId();
  const [typed, setTyped] = useState('');
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tone = TONE[dialog.tone ?? 'default'];
  const Icon = tone.icon;
  const canConfirm = !dialog.requireText || typed.trim() === dialog.requireText;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    // Start on the safe choice for destructive dialogs, on the main button otherwise.
    if (dialog.requireText) inputRef.current?.focus();
    else if (dialog.tone === 'danger') cancelRef.current?.focus();
    else confirmRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current(false);
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [dialog]);

  // Keep Tab inside the dialog.
  const trapFocus = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const focusable = Array.from(
      e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])')
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#10241d]/45 p-4 no-print" onMouseDown={() => onClose(false)}>
      <div
        role={dialog.tone === 'danger' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={trapFocus}
        className="w-full max-w-lg rounded-2xl border border-[#e3e8e2] bg-white p-6 text-[#18352d] shadow-[0_20px_60px_rgba(16,36,29,0.25)]"
      >
        <div className="flex items-start gap-4">
          <span className={`shrink-0 rounded-xl p-2.5 ${tone.iconClass}`}>
            <Icon size={20} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold leading-snug">
              {dialog.title}
            </h2>
            {dialog.message && <div className="mt-2 text-sm leading-6 text-[#4d6158]">{dialog.message}</div>}
            {dialog.items && dialog.items.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm leading-6 text-[#38534a]">
                {dialog.items.map((item, i) => (
                  <li key={i} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9fb6aa]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
            {dialog.note && (
              <div
                className={`mt-4 rounded-lg px-3 py-2 text-sm ${
                  dialog.tone === 'danger' ? 'bg-rose-50 text-rose-900' : 'bg-amber-50 text-amber-900'
                }`}
              >
                {dialog.note}
              </div>
            )}
            {dialog.requireText && (
              <div className="mt-4">
                <label htmlFor={inputId} className="block text-sm font-medium text-[#38534a]">
                  Type <strong className="font-mono">{dialog.requireText}</strong> to confirm
                </label>
                <input
                  id={inputId}
                  ref={inputRef}
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && canConfirm) onClose(true);
                  }}
                  autoComplete="off"
                  className="mt-1.5 w-full rounded-lg border border-[#cbd8d3] px-3 py-2 font-mono text-sm focus:border-[#287b60] focus:outline-none focus:ring-3 focus:ring-[#287b60]/15"
                />
              </div>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
          {dialog.kind === 'confirm' && (
            <button
              ref={cancelRef}
              type="button"
              onClick={() => onClose(false)}
              className="rounded-lg border border-[#d4ddd7] bg-white px-4 py-2.5 text-sm font-semibold text-[#38534a] hover:bg-[#f4f7f5]"
            >
              {dialog.cancelLabel ?? 'Cancel (रद्द)'}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            disabled={!canConfirm}
            onClick={() => onClose(true)}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold shadow-sm disabled:cursor-not-allowed disabled:opacity-40 ${tone.button}`}
          >
            {dialog.confirmLabel ?? (dialog.kind === 'notice' ? 'OK' : 'Continue')}
          </button>
        </div>
      </div>
    </div>
  );
};
