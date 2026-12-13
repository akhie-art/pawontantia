import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00655A]/25 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#00655A] text-white hover:bg-[#005249]',
        destructive: 'bg-red-600 text-white hover:bg-red-700',
        outline: 'border border-[#D5DDD9] bg-white text-[#181D1B] hover:bg-[#F0F4F2]',
        secondary: 'bg-[#F0F4F2] text-[#181D1B] hover:bg-[#E7F3EF]',
        ghost: 'hover:bg-[#F0F4F2] text-[#3E4946]',
        link: 'text-[#00655A] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-[8px] px-3 text-xs',
        lg: 'h-10 rounded-[8px] px-6',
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
