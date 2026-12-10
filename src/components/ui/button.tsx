import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'destructive';
  size?: 'default' | 'sm' | 'lg';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    const variantStyles: Record<NonNullable<ButtonProps['variant']>, string> = {
      default: 'bg-[#166534] text-white hover:bg-[#14532D] dark:bg-emerald-700 dark:hover:bg-emerald-600',
      secondary: 'bg-[#22C55E] text-slate-950 hover:bg-[#16A34A] hover:text-white',
      accent: 'bg-[#F59E0B] text-slate-950 hover:bg-amber-400',
      outline:
        'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800',
      ghost: 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
      destructive: 'bg-red-600 text-white hover:bg-red-700',
    };

    const sizeStyles: Record<NonNullable<ButtonProps['size']>, string> = {
      default: 'min-h-[42px] px-4 py-2 text-sm',
      sm: 'min-h-[38px] px-3.5 py-1.5 text-xs',
      lg: 'min-h-[48px] px-6 py-3 text-base',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#166534] disabled:pointer-events-none disabled:opacity-50',
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';
