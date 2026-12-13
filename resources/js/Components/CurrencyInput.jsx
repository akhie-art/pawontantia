import { cn } from '@/lib/utils';
import { formatCurrencyInput, parseCurrencyInput } from '@/Utils/format';

export default function CurrencyInput({
  value,
  onValueChange,
  className,
  showPrefix = true,
  placeholder = '0',
  ...props
}) {
  return (
    <div className="relative">
      {showPrefix && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#8A8176]">
          Rp
        </span>
      )}
      <input
        type="text"
        inputMode="numeric"
        value={formatCurrencyInput(value)}
        onChange={(e) => onValueChange(parseCurrencyInput(e.target.value))}
        placeholder={placeholder}
        className={cn(
          'flex h-10 w-full rounded-xl border border-[#E5DFD3] bg-white py-2 pr-3.5 text-[15px] font-medium text-[#1E1B18] tabular-nums placeholder:text-[#736A60] transition-colors focus:border-[#173D32] focus:outline-none focus:ring-2 focus:ring-[#173D32]/15 disabled:cursor-not-allowed disabled:bg-[#F7F4EE] disabled:opacity-60',
          showPrefix ? 'pl-10' : 'pl-3.5',
          className
        )}
        {...props}
      />
    </div>
  );
}
