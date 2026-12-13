import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173D32]/25 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'bg-[#173D32] text-white hover:bg-[#1F5143] shadow-xs',
        accent: 'bg-[#B85C38] text-white hover:bg-[#9E4C2C] shadow-xs',
        destructive: 'bg-[#B91C1C] text-white hover:bg-[#991B1B]',
        outline: 'border border-[#E5DFD3] bg-white text-[#1E1B18] hover:bg-[#F7F4EE] hover:border-[#D4CBB8]',
        secondary: 'bg-[#F2EDE4] text-[#1E1B18] hover:bg-[#E8E0D2]',
        ghost: 'hover:bg-[#F2EDE4] text-[#5C554C] hover:text-[#1E1B18]',
        link: 'text-[#173D32] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-11 rounded-xl px-6',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const Button = React.forwardRef(({ className, variant, size, ...props }, ref) => (
  <button
    ref={ref}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
  />
));
Button.displayName = 'Button';

export { Button, buttonVariants };
