import type { HTMLAttributes, ReactNode } from "react";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export default function Card({
  children,
  className = "",
  ...cardProps
}: CardProps) {
  return (
    <div
      {...cardProps}
      className={`rounded-xl border border-oro/50 bg-travertino p-5 text-carbon shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}
