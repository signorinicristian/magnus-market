import { useId } from "react";
import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export default function Input({
  label,
  error,
  id,
  className = "",
  ...inputProps
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label className="text-sm font-medium text-carbon" htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <input
        {...inputProps}
        aria-describedby={error ? errorId : inputProps["aria-describedby"]}
        aria-invalid={error ? true : inputProps["aria-invalid"]}
        className={`min-h-10 rounded-lg border border-travertino bg-marmol px-3 py-2 text-carbon outline-none transition focus:border-oro focus:ring-2 focus:ring-oro/30 ${className}`}
        id={inputId}
      />
      {error ? (
        <p className="text-sm text-pompeyano" id={errorId}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
