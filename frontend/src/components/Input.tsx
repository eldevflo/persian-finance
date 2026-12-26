import * as React from "react";

/** Join conditional class names (no clsx dependency — app convention). */
function classes(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Content rendered at the inline-start edge (e.g. a country code). */
  startAddon?: React.ReactNode;
  /** Content rendered at the inline-end edge (e.g. a unit or icon). */
  endAddon?: React.ReactNode;
  /** Optional error message; renders below and sets aria-invalid. */
  error?: string;
}

/**
 * ورودی متن — adapted from vibefarsi's Input to the app's design tokens.
 * Persian text is RTL by default; pass `dir="ltr"` for phone numbers, emails
 * and codes so digits keep their natural order.
 */
export function Input({
  className,
  type,
  startAddon,
  endAddon,
  error,
  id,
  dir,
  ...props
}: InputProps) {
  const grouped = Boolean(startAddon || endAddon);

  const input = (
    <input
      id={id}
      type={type}
      dir={grouped ? undefined : dir}
      aria-invalid={error ? true : undefined}
      className={classes(
        "w-full min-w-0 text-foreground placeholder:text-muted/50",
        "disabled:cursor-not-allowed disabled:opacity-50",
        grouped
          ? "bg-transparent px-0 outline-none"
          : classes(
              "rounded-xl border border-border bg-background/60 px-3 py-2 transition-colors",
              "focus:outline-none focus:ring-2 focus:ring-accent",
              error && "border-negative",
            ),
        className,
      )}
      {...props}
    />
  );

  if (!grouped) return withError(input, error);

  // The whole group takes the direction, so a `dir="ltr"` phone field puts «+۹۸» on the inline-start.
  return withError(
    <div
      dir={dir}
      className={classes(
        "flex w-full items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 transition-colors",
        "focus-within:ring-2 focus-within:ring-accent",
        error && "border-negative",
      )}
    >
      {startAddon && (
        <span className="shrink-0 text-muted">{startAddon}</span>
      )}
      {input}
      {endAddon && <span className="shrink-0 text-muted">{endAddon}</span>}
    </div>,
    error,
  );
}

function withError(node: React.ReactNode, error?: string) {
  if (!error) return node;
  return (
    <div className="flex flex-col gap-1.5">
      {node}
      <p className="text-xs text-negative">{error}</p>
    </div>
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={classes("text-sm text-foreground", className)}
      {...props}
    />
  );
}

/** Stacks a Label above a control with consistent spacing. */
export function Field({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={classes("flex flex-col gap-1", className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}
