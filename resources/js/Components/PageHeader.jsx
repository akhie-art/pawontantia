export default function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        <h1
          className="text-2xl font-bold text-[#181D1B] tracking-tight"
          style={{ fontFamily: "'Red Hat Text', sans-serif" }}
        >
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#3E4946]">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
