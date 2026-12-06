import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";

type ButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
  disabled?: boolean;
  href?: string;
  type?: "button" | "submit" | "reset";
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

const variantClasses = {
  primary: "border-purpura bg-purpura text-marmol hover:bg-purpura/90",
  secondary: "border-oro bg-travertino text-purpura hover:bg-oro/20",
};

export default function Button({
  children,
  variant = "primary",
  className = "",
  disabled = false,
  href,
  type = "button",
  onClick,
}: ButtonProps) {
  const classes = `inline-flex min-h-10 items-center justify-center rounded-lg border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-oro ${variantClasses[variant]} ${className}`;

  if (href) {
    return (
      <Link
        aria-disabled={disabled || undefined}
        className={`${classes}${disabled ? " pointer-events-none opacity-60" : ""}`}
        href={href}
        tabIndex={disabled ? -1 : undefined}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      className={`${classes} disabled:cursor-not-allowed disabled:opacity-60`}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {children}
    </button>
  );
}
