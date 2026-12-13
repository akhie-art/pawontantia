import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-10 w-full rounded-xl border border-[#E5DFD3] bg-white px-3.5 py-2 text-[15px] text-[#1E1B18] placeholder:text-[#736A60] transition-colors focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15 disabled:cursor-not-allowed disabled:bg-[#F7F4EE] disabled:opacity-60',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
