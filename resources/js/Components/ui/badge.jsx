import * as React from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#E8F1ED] text-[#173D32]',
        accent: 'bg-[#FAEDE7] text-[#B85C38]',
        success: 'bg-[#DCFCE7] text-[#15803D]',
        warning: 'bg-[#FDF6E7] text-[#9A6B16]',
        destructive: 'bg-[#FEE2E2] text-[#B91C1C]',
        outline: 'border border-[#E5DFD3] text-[#5C554C] bg-[#FAF7F2]',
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
