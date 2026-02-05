import React from 'react';

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export const TextField = React.forwardRef<HTMLInputElement, Props>(
  ({ label, error, ...rest }, ref) => (
    <div className="flex flex-col gap-1">
      {label && <label className="text-sm text-gray-600">{label}</label>}
      <input
        ref={ref}
        {...rest}
        // Ensure controlled value is respected without truncation
        onChange={(e) => rest.onChange?.(e)}
        autoComplete="off"
        inputMode={rest.type === 'number' ? 'decimal' : undefined}
        className={
          'rounded-md border px-3 py-2 outline-none focus:ring-2 ring-blue-400 ' +
          (rest.className || '')
        }
      />
      {error && <div className="text-xs text-red-600">{error}</div>}
    </div>
  )
);
TextField.displayName = 'TextField';
