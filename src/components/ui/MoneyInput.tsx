/**
 * MoneyInput — Currency input with live cents validation.
 * Handles $1,234.56 format, arrow step, blur formatting.
 */

import { forwardRef, useId, useState, type InputHTMLAttributes, type Ref } from "react";
import { parseDollarInput, formatCentsPlain } from "../../lib/format";

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  /** Value in integer cents. */
  valueCents: number;
  /** Called with new value in cents. */
  onChangeCents: (cents: number) => void;
  /** Placeholder text. */
  placeholder?: string;
  /** Minimum value in cents (default 0). */
  minCents?: number;
  /** Maximum value in cents (optional). */
  maxCents?: number;
  /** Step in cents for arrow keys (default 100 = $1). */
  stepCents?: number;
  /** Show error state. */
  error?: boolean;
  /** Error message. */
  errorMessage?: string;
  /** Input label. */
  label?: string;
  /** Helper text below input. */
  helperText?: string;
  /** Disable input. */
  disabled?: boolean;
}

export const MoneyInput = forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    {
      valueCents,
      onChangeCents,
      placeholder = "0.00",
      minCents = 0,
      maxCents,
      stepCents = 100,
      error = false,
      errorMessage,
      label,
      helperText,
      disabled = false,
      className = "",
      id,
      ...props
    },
    ref: Ref<HTMLInputElement>
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const [isFocused, setIsFocused] = useState(false);
    const [rawText, setRawText] = useState("");

    // Display value: raw string while typing, formatted plain number (no $ sign) when blurred
    const displayValue = isFocused ? rawText : valueCents > 0 ? formatCentsPlain(valueCents) : "";

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(true);
      setRawText(valueCents > 0 ? (valueCents / 100).toString() : "");
      props.onFocus?.(e);
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/,/g, "");
      if (raw !== "" && !/^\d*\.?\d{0,2}$/.test(raw)) return;

      setRawText(raw);
      const cents = parseDollarInput(raw);

      // Enforce min/max during typing (soft - allows intermediate states)
      if (cents < minCents) return;
      if (maxCents !== undefined && cents > maxCents) return;

      onChangeCents(cents);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      // Re-format on blur
      const raw = e.target.value;
      const cents = parseDollarInput(raw);
      const clamped = Math.max(minCents, maxCents !== undefined ? Math.min(maxCents, cents) : cents);
      onChangeCents(clamped);
      props.onBlur?.(e);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const delta = e.key === "ArrowUp" ? stepCents : -stepCents;
        const newCents = Math.max(minCents, maxCents !== undefined ? Math.min(maxCents, valueCents + delta) : valueCents + delta);
        onChangeCents(newCents);
        if (isFocused) {
          setRawText(newCents > 0 ? (newCents / 100).toString() : "");
        }
      }
      props.onKeyDown?.(e);
    };

    return (
      <div className={`w-full ${className}`}>
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1">
            {label}
          </label>
        )}
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium" aria-hidden="true">$</span>
          <input
            ref={ref}
            id={inputId}
            type="text"
            inputMode="decimal"
            value={displayValue}
            onFocus={handleFocus}
            onChange={handleChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onWheel={(e) => e.currentTarget.blur()}
            placeholder={placeholder}
            disabled={disabled}
            min={minCents / 100}
            max={maxCents !== undefined ? maxCents / 100 : undefined}
            step={stepCents / 100}
            className={`
              w-full pl-7 pr-3 py-2.5 text-right text-slate-900 placeholder:text-slate-400
              bg-white border rounded-lg shadow-sm transition-colors duration-150
              focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
              disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed
              ${error ? "border-rose-300 focus:ring-rose-500" : "border-slate-300 hover:border-slate-400"}
              tabular-nums font-mono text-sm
            `}
            aria-invalid={error}
            aria-describedby={errorMessage ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
            {...props}
          />
        </div>
        {(errorMessage || helperText) && (
          <p id={errorMessage ? `${inputId}-error` : `${inputId}-helper`} className="mt-1 text-xs" role={errorMessage ? "alert" : "status"}>
            {errorMessage ? (
              <span className="text-rose-600 flex items-center gap-1" aria-live="polite">
                <svg className="w-3 h-3 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/></svg>
                {errorMessage}
              </span>
            ) : (
              <span className="text-slate-500">{helperText}</span>
            )}
          </p>
        )}
      </div>
    );
  }
);

MoneyInput.displayName = "MoneyInput";