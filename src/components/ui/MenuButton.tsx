import React, { useEffect, useId, useRef, useState } from 'react';

export interface MenuItem {
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  onSelect: () => void;
  danger?: boolean;
}

interface MenuButtonProps {
  label: React.ReactNode;
  /** Accessible name when the label is only an icon. */
  ariaLabel?: string;
  /** Groups of items, separated by a divider. */
  groups: MenuItem[][];
  className?: string;
}

/** A button that opens a dropdown menu; closes on outside click or Escape, arrow keys move. */
export const MenuButton: React.FC<MenuButtonProps> = ({ label, ariaLabel, groups, className = '' }) => {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    rootRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const moveFocus = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
        className={className}
      >
        {label}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          onKeyDown={moveFocus}
          className="absolute right-0 top-full z-50 mt-2 w-80 rounded-xl border border-[#e3e8e2] bg-white p-1.5 shadow-[0_12px_32px_rgba(16,36,29,0.14)]"
        >
          {groups.map((group, gi) => (
            <div key={gi} className={gi > 0 ? 'mt-1.5 border-t border-[#eef1ed] pt-1.5' : ''}>
              {group.map((item, ii) => (
                <button
                  key={ii}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setOpen(false);
                    item.onSelect();
                  }}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left text-sm focus:outline-none ${
                    item.danger ? 'text-rose-800 hover:bg-rose-50 focus:bg-rose-50' : 'text-[#29483b] hover:bg-[#f4f7f5] focus:bg-[#f4f7f5]'
                  }`}
                >
                  {item.icon && (
                    <span aria-hidden="true" className="mt-0.5 shrink-0">
                      {item.icon}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block font-semibold">{item.label}</span>
                    {item.description && (
                      <span className={`mt-0.5 block text-xs ${item.danger ? 'text-rose-700/80' : 'text-[#7b8982]'}`}>
                        {item.description}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
