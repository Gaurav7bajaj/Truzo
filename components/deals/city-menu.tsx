"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import styles from "./urgency-home.module.css";

export type CityOption = { value: string; label: string };

export function CityMenu({
  value,
  label,
  options,
  onChange,
}: {
  value: string;
  label: string;
  options: CityOption[];
  onChange: (value: string) => void;
}) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [active, setActive] = useState(selectedIndex);

  useEffect(() => {
    if (!open) return;
    setActive(selectedIndex);
    listRef.current?.focus();
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, selectedIndex]);

  useEffect(() => {
    if (!open) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function choose(next: string) {
    onChange(next);
    setOpen(false);
    buttonRef.current?.focus();
  }

  function onButtonKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setOpen(true);
    }
  }

  function onListKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(options.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(options.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const option = options[active];
      if (option) choose(option.value);
    }
  }

  return (
    <div className={styles.city} ref={rootRef}>
      <span className={styles.citySmall}>Deals near</span>
      <button
        ref={buttonRef}
        type="button"
        className={styles.cityButton}
        aria-label="Deals near"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={onButtonKey}
      >
        <span>{label}</span>
        <ChevronDown size={14} strokeWidth={2.4} aria-hidden />
      </button>
      {open ? (
        <div
          id={listId}
          ref={listRef}
          className={styles.cityMenu}
          role="listbox"
          aria-label="Choose a city"
          tabIndex={-1}
          onKeyDown={onListKey}
        >
          <p className={styles.cityMenuLabel}>Choose a city</p>
          <p className={styles.cityMenuGroup}>Cities</p>
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <div key={option.value} role="none">
                <button
                  type="button"
                  role="option"
                  data-index={index}
                  tabIndex={-1}
                  aria-selected={selected}
                  className={`${styles.cityOption} ${selected ? styles.cityOptionSelected : ""} ${index === active ? styles.cityOptionActive : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(option.value)}
                >
                  <span>{option.label}</span>
                  {selected ? <Check size={15} strokeWidth={2.4} aria-hidden /> : null}
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
