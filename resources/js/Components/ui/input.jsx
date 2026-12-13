import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-[8px] border border-[#D5DDD9] bg-white px-3 py-2 text-sm text-[#181D1B] placeholder:text-[#6E7976] focus:border-[#00655A] focus:outline-none focus:ring-2 focus:ring-[#00655A]/20 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export { Input };
