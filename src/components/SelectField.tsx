import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { EASE_IN_FAST, EASE_OUT_EXPO } from '../lib/motion';

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
  avatarStyle?: CSSProperties;
}

interface SelectFieldProps {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
  showAvatar?: boolean;
  disabled?: boolean;
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  placement: 'bottom' | 'top';
}

export function SelectField({
  id,
  value,
  options,
  onChange,
  placeholder = 'Chọn...',
  ariaLabel,
  compact = false,
  showAvatar = false,
  disabled = false,
}: SelectFieldProps) {
  const listboxId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [menuPos, setMenuPos] = useState<MenuPosition>({
    top: 0,
    left: 0,
    width: 200,
    placement: 'bottom',
  });

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const computePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const minWidth = compact ? Math.max(rect.width, 168) : rect.width;
    const width = Math.min(minWidth, window.innerWidth - 16);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const estimatedHeight = Math.min(options.length * 42 + 16, 260);
    const placement: 'bottom' | 'top' =
      spaceBelow < 220 && spaceAbove > spaceBelow ? 'top' : 'bottom';
    const top =
      placement === 'bottom'
        ? rect.bottom + 6
        : Math.max(12, rect.top - estimatedHeight - 6);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    setMenuPos({ top, left, width, placement });
  }, [compact, options.length]);

  const openMenu = () => {
    if (disabled || options.length === 0) return;
    computePosition();
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const selectValue = useCallback(
    (nextValue: string) => {
      onChange(nextValue);
      setOpen(false);
      triggerRef.current?.focus();
    },
    [onChange],
  );

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleScrollOrResize = (e: Event) => {
      const target = e.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % Math.max(1, options.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          (prev - 1 + Math.max(1, options.length)) % Math.max(1, options.length),
        );
      } else if (e.key === 'Home') {
        e.preventDefault();
        setHighlightedIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setHighlightedIndex(Math.max(0, options.length - 1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const opt = options[highlightedIndex];
        if (opt) {
          selectValue(opt.value);
        }
      }
    };

    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [highlightedIndex, open, options, selectValue]);

  const handleTriggerKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (open) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openMenu();
    }
  };

  const renderLabel = (opt: SelectOption) => (
    <span className="custom-select-value">
      {showAvatar && (
        <span
          className={`custom-select-avatar ${opt.avatarStyle ? 'mc-avatar' : ''}`}
          style={opt.avatarStyle}
          aria-hidden="true"
        >
          {opt.label.trim().charAt(0).toUpperCase() || '?'}
        </span>
      )}
      <span
        className={opt.avatarStyle ? 'mc-name' : undefined}
        style={{
          ...(opt.avatarStyle ?? {}),
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {opt.label}
      </span>
    </span>
  );

  const menuTree = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="custom-select-menu"
          style={{
            top: `${menuPos.top}px`,
            left: `${menuPos.left}px`,
            width: `${menuPos.width}px`,
          }}
          initial={{
            opacity: 0,
            y: menuPos.placement === 'bottom' ? -4 : 4,
            scale: 0.98,
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { duration: 0.16, ease: EASE_OUT_EXPO },
          }}
          exit={{
            opacity: 0,
            y: menuPos.placement === 'bottom' ? -4 : 4,
            scale: 0.98,
            transition: { duration: 0.12, ease: EASE_IN_FAST },
          }}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlightedIndex;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`custom-select-option ${isSelected ? 'is-selected' : ''} ${
                  isHighlighted ? 'is-highlighted' : ''
                }`}
                onMouseEnter={() => setHighlightedIndex(idx)}
                onClick={() => selectValue(opt.value)}
              >
                {renderLabel(opt)}
                {isSelected && (
                  <Check size={15} strokeWidth={2.5} className="custom-select-check" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        aria-label={ariaLabel}
        disabled={disabled}
        className={`custom-select-trigger ${compact ? 'is-compact' : ''} ${open ? 'is-open' : ''}`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        {selectedOption ? (
          renderLabel(selectedOption)
        ) : (
          <span className="custom-select-value" style={{ color: 'var(--text-muted)' }}>
            {placeholder}
          </span>
        )}
        <ChevronDown size={16} className="custom-select-chevron" aria-hidden="true" />
      </button>
      {typeof document !== 'undefined' ? createPortal(menuTree, document.body) : menuTree}
    </>
  );
}
