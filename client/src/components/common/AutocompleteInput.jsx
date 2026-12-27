import { useId, useMemo, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Keyboard-accessible autocomplete input supporting English & Gujarati text.
 */
export function AutocompleteInput({
  value = '',
  onChange,
  suggestions = [],
  placeholder,
  disabled = false,
  className,
  id,
  name,
  autoComplete = 'off',
  ...props
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const listboxId = useId();

  const filtered = useMemo(() => {
    const query = String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
    const seen = new Map();

    for (const item of suggestions) {
      if (typeof item !== 'string') continue;
      const normalized = item.trim().replace(/\s+/g, ' ');
      if (!normalized) continue;
      const key = normalized.toLowerCase();
      if (!seen.has(key)) {
        seen.set(key, normalized);
      }
    }

    const unique = Array.from(seen.values());
    if (!query) return unique.slice(0, 8);
    return unique
      .filter((item) => item.toLowerCase().includes(query))
      .slice(0, 8);
  }, [suggestions, value]);

  const selectOption = (option) => {
    onChange?.(option);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleKeyDown = (event) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      if (filtered.length > 0) {
        setOpen(true);
        setActiveIndex(0);
      }
      return;
    }

    if (!open || !filtered.length) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? filtered.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      selectOption(filtered[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <Input
        id={id}
        name={name}
        value={value}
        disabled={disabled}
        autoComplete={autoComplete}
        placeholder={placeholder}
        role="combobox"
        aria-expanded={open && filtered.length > 0}
        aria-controls={listboxId}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => {
            setOpen(false);
            setActiveIndex(-1);
          }, 120);
        }}
        onChange={(e) => {
          onChange?.(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={handleKeyDown}
        {...props}
      />

      {open && filtered.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-52 w-full overflow-auto overscroll-contain rounded-md border bg-popover p-1 text-sm shadow-md"
        >
          {filtered.map((option, index) => (
            <li
              key={option}
              role="option"
              aria-selected={index === activeIndex}
              onMouseDown={(e) => {
                e.preventDefault();
                selectOption(option);
              }}
              className={cn(
                'cursor-pointer rounded-sm px-2.5 py-1.5 text-slate-800',
                index === activeIndex
                  ? 'bg-slate-100 font-medium text-slate-900'
                  : 'hover:bg-slate-50'
              )}
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
