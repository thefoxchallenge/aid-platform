/**
 * SliderInput — Synchronized range slider + number input for allocation.
 */

import { type InputHTMLAttributes, forwardRef, useId, useState } from "react";
import { parseDollarInput, formatCentsPlain, clampCentsMinZero } from "../../lib/format";

interface SliderInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "onChange" | "min" | "max" | "step"> {
  /** Current value in cents. */
  valueCents: number;
  /** Called with new value in cents. */
  onChangeCents: (cents: number) => void;
  /** Minimum value in cents. */
  minCents?: number;
  /** Maximum value in cents (default: no max, but UI caps at this). */
  maxCents?: number;
  /** Step in cents for slider/arrows. */
  stepCents?: number;
  /** Label for the slider. */
  label: string;
  /** Icon name (for future icon integration). */
  icon?: string;
  /** Show current value as formatted currency next to label. */
  showValue?: boolean;
  /** Custom formatter for displayed value. */
  formatValue?: (cents: number) => string;
  /** Disabled state. */
  disabled?: boolean;
  /** Error state. */
  error?: boolean;
  /** Helper text. */
  helperText?: string;
}

export const SliderInput = forwardRef<HTMLInputElement, SliderInputProps>(
  (
    {
      valueCents,
      onChangeCents,
      minCents = 0,
      maxCents,
      stepCents = 100,
      label,
      icon,
      showValue = true,
      formatValue,
      disabled = false,
      error = false,
      helperText,
      className = "",
    },
    ref
  ) => {
    const sliderId = useId();
    const inputId = `${sliderId}-input`;
    const sliderElementId = `${sliderId}-slider`;
    const [isFocused, setIsFocused] = useState(false);
    const [rawText, setRawText] = useState("");

    const displayValue = formatValue ? formatValue(valueCents) : `$${formatCentsPlain(valueCents)}`;
    const inputDisplayValue = isFocused ? rawText : valueCents > 0 ? formatCentsPlain(valueCents) : "";
    const max = maxCents ?? valueCents * 2 + 10000; // default: 2x current + $100

    const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const cents = clampCentsMinZero(Math.round(Number(e.target.value)));
      onChangeCents(cents);
    };

    const handleInputFocus = () => {
      setIsFocused(true);
      setRawText(valueCents > 0 ? (valueCents / 100).toString() : "");
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/,/g, "");
      if (raw !== "" && !/^\d*\.?\d{0,2}$/.test(raw)) return;

      setRawText(raw);
      const cents = parseDollarInput(raw);
      if (cents < minCents) return;
      if (maxCents !== undefined && cents > maxCents) return;
      onChangeCents(cents);
    };

    const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      setIsFocused(false);
      const cents = clampCentsMinZero(parseDollarInput(e.target.value));
      const finalCents = maxCents !== undefined ? Math.min(maxCents, cents) : cents;
      onChangeCents(finalCents);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        const delta = e.key === "ArrowUp" ? stepCents : -stepCents;
        const newCents = clampCentsMinZero(valueCents + delta);
        const finalCents = maxCents !== undefined ? Math.min(maxCents, newCents) : newCents;
        onChangeCents(finalCents);
        if (isFocused) {
          setRawText(finalCents > 0 ? (finalCents / 100).toString() : "");
        }
      }
    };

    return (
      <div className={`w-full ${className}`}>
        <div className="flex items-center justify-between mb-2">
          <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
            {icon && <span className="text-slate-400" aria-hidden="true">{icon}</span>}
            <span>{label}</span>
            {showValue && (
              <span className="ml-auto text-sm font-mono tabular-nums font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                {displayValue}
              </span>
            )}
          </label>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            id={sliderElementId}
            min={minCents}
            max={max}
            step={stepCents}
            value={valueCents}
            onChange={handleSliderChange}
            onWheel={(e) => e.currentTarget.blur()}
            disabled={disabled}
            className={`
              flex-1 h-2 appearance-none bg-slate-200 rounded-lg cursor-pointer
              focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
              disabled:opacity-50 disabled:cursor-not-allowed
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:bg-indigo-600
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:shadow-md
              [&::-webkit-slider-thumb]:transition-transform
              [&::-webkit-slider-thumb]:hover:scale-110
              [&::-moz-range-thumb]:w-5
              [&::-moz-range-thumb]:h-5
              [&::-moz-range-thumb]:bg-indigo-600
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:border-none
            `}
            aria-label={label}
            aria-valuemin={minCents}
            aria-valuemax={max}
            aria-valuenow={valueCents}
          />
          <input
            ref={ref}
            type="text"
            id={inputId}
            inputMode="decimal"
            value={inputDisplayValue}
            onFocus={handleInputFocus}
            onChange={handleInputChange}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
            onWheel={(e) => e.currentTarget.blur()}
            disabled={disabled}
            placeholder="0.00"
            className={`
              w-24 text-right text-sm font-mono tabular-nums px-2 py-1.5
              bg-white border rounded-lg shadow-sm
              focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
              disabled:bg-slate-50 disabled:text-slate-500
              ${error ? "border-rose-300" : "border-slate-300"}
            `}
            aria-label={`${label} amount`}
            aria-describedby={helperText ? `${inputId}-helper` : undefined}
          />
        </div>

        {helperText && (
          <p id={`${inputId}-helper`} className="mt-1 text-xs text-slate-500">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

SliderInput.displayName = "SliderInput";