import { Button as BaseButton, type ButtonProps as BaseButtonProps } from '@base-ui/react/button';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'md' | 'sm' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-ink text-on-ink border border-ink hover:bg-accent hover:border-accent hover:text-on-accent',
  secondary:
    'glass-subtle text-ink hover:border-[var(--glass-border-hover)]',
  outline:
    'bg-transparent text-accent border border-accent/40 hover:bg-accent-soft hover:border-accent',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-surface-subtle hover:text-ink',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'min-h-11 px-4.5 py-2.5 text-sm gap-2 rounded-lg',
  lg: 'min-h-12 px-5 py-3 text-sm gap-2 rounded-xl',
};

export function buttonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(
    'inline-flex items-center justify-center font-semibold no-underline select-none cursor-pointer transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out-strong)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );
}

export interface ButtonProps extends Omit<BaseButtonProps, 'className'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  render,
  nativeButton,
  ...props
}: ButtonProps) {
  return (
    <BaseButton
      render={render}
      nativeButton={nativeButton ?? (render ? false : true)}
      className={buttonClasses(variant, size, className)}
      {...props}
    />
  );
}
