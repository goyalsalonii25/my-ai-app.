import type { ButtonHTMLAttributes, InputHTMLAttributes, LabelHTMLAttributes, ReactNode, Ref } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
}

export function Button({
  variant = "default",
  size = "default",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  const variantClasses = {
    default:
      "bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-primary/40",
    outline:
      "border border-border bg-card text-foreground hover:bg-muted focus-visible:ring-primary/30",
    ghost:
      "text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-primary/30",
    secondary:
      "bg-secondary text-secondary-foreground hover:bg-slate-200/80 focus-visible:ring-primary/30",
  }[variant];

  const sizeClasses = {
    default: "h-10 px-4 py-2 text-sm",
    sm: "h-9 px-3.5 py-1.5 text-sm",
    lg: "h-11 px-5 py-2.5 text-sm",
    icon: "size-9 p-0",
  }[size];

  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
        variantClasses,
        sizeClasses,
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  variant = "secondary",
  className,
  children,
}: {
  variant?: "default" | "secondary" | "outline";
  className?: string;
  children: ReactNode;
}) {
  const variantClasses = {
    default: "bg-primary/10 text-primary",
    secondary: "bg-muted text-muted-foreground",
    outline: "border border-border bg-card text-muted-foreground",
  }[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variantClasses,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Input({
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export function Label({ className, ...props }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-sm font-medium text-foreground", className)}
      {...props}
    />
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

export function SelectField({
  ariaLabel,
  value,
  onValueChange,
  placeholder,
  options,
  className,
}: {
  ariaLabel: string;
  value: string;
  onValueChange: (val: string) => void;
  placeholder?: string;
  options: SelectOption[];
  className?: string;
}) {
  return (
    <div className="relative">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-border bg-card pr-10 pl-3.5 text-sm font-medium text-foreground transition-colors focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
          !value && "text-muted-foreground",
          className,
        )}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
    </div>
  );
}
