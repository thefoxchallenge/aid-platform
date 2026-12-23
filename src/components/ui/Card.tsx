/**
 * Card — Consistent card wrapper with optional header/footer.
 */

import { type HTMLAttributes, forwardRef } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Optional title in header. */
  title?: string;
  /** Optional subtitle/description in header. */
  subtitle?: string;
  /** Optional action element in header (e.g., button, link). */
  headerAction?: React.ReactNode;
  /** Padding variant. */
  padding?: "none" | "sm" | "md" | "lg";
  /** Border variant. */
  border?: "default" | "subtle" | "none";
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ title, subtitle, headerAction, padding = "md", border = "default", className = "", children, ...props }, ref) => {
    const paddingClasses = {
      none: "",
      sm: "p-4",
      md: "p-6",
      lg: "p-8",
    };

    const borderClasses = {
      default: "border border-slate-200",
      subtle: "border border-slate-100",
      none: "",
    };

    return (
      <div
        ref={ref}
        className={`
          bg-white rounded-xl shadow-sm ${borderClasses[border]} ${paddingClasses[padding]}
          ${className}
        `}
        {...props}
      >
        {(title || headerAction) && (
          <div className="flex items-start justify-between mb-4">
            <div>
              {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
              {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
            </div>
            {headerAction && <div className="flex-shrink-0 ml-4">{headerAction}</div>}
          </div>
        )}
        <div>{children}</div>
      </div>
    );
  }
);

Card.displayName = "Card";

/** CardSection — visual grouping within a card. */
export function CardSection({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`${className}`}>
      {title && <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{title}</h4>}
      {children}
    </div>
  );
}

/** CardFooter — consistent footer styling. */
export function CardFooter({ children, className = "", divided = true }: { children: React.ReactNode; className?: string; divided?: boolean }) {
  return (
    <div className={`mt-4 pt-4 ${divided ? "border-t border-slate-100" : ""} ${className}`}>
      {children}
    </div>
  );
}