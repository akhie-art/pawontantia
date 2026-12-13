import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#E7F3EF] text-[#00655A]',
        success: 'bg-[#DCFCE7] text-[#15803D]',
        warning: 'bg-[#FEF3C7] text-[#B45309]',
        destructive: 'bg-[#FEE2E2] text-[#B91C1C]',
        outline: 'border border-[#D5DDD9] text-[#3E4946]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
