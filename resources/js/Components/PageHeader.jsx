export default function PageHeader({ title, subtitle, eyebrow, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
      <div className="space-y-1">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#B85C38]">
            {eyebrow}
          </p>
        )}
        <h1
          className="text-2xl sm:text-3xl font-bold text-[#1E1B18] tracking-tight leading-tight"
          style={{ fontFamily: "'Playfair', Georgia, serif" }}
        >
          {title}
        </h1>
        {subtitle && <p className="text-sm sm:text-base text-[#4A433B]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
