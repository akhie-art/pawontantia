import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';

const ACTIVE =
  'bg-[#E7F3EF] text-[#00655A] border border-[#00655A]/20 font-semibold';
const INACTIVE =
  'text-[#3E4946] hover:bg-[#EBEFEC] hover:text-[#181D1B] border border-transparent';

function useIsActive() {
  const { url } = usePage();
  const path = url.split('?')[0];

  return (href) => path === href || path.startsWith(href + '/');
}

function SidebarItem({ item, isActive, collapsed, onShowTip, onHideTip }) {
  const active = isActive(item.href);
  return (
    <Link
      href={item.href}
      onMouseEnter={(e) => collapsed && onShowTip(item.name, e.currentTarget)}
      onMouseLeave={onHideTip}
      onFocus={(e) => collapsed && onShowTip(item.name, e.currentTarget)}
      onBlur={onHideTip}
      className={`flex items-center ${
        collapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
      } py-2.5 rounded-[8px] transition-colors duration-120 ${
        active ? ACTIVE : INACTIVE
      }`}
      aria-label={item.name}
    >
      <i className={`${item.icon} w-5 text-base text-center flex-shrink-0`}></i>
      <span className={`text-sm ml-3 truncate ${collapsed ? 'lg:hidden' : ''}`}>
        {item.name}
      </span>
    </Link>
  );
}

function SidebarGroup({
  group,
  isActive,
  openByDefault,
  collapsed,
  onExpandSidebar,
  onShowTip,
  onHideTip,
}) {
  const [open, setOpen] = useState(openByDefault);
  const groupActive = group.items.some((it) => isActive(it.href));

  useEffect(() => {
    if (groupActive) setOpen(true);
  }, [groupActive]);

  const handleGroupClick = () => {
    if (collapsed) {
      onExpandSidebar();
      setOpen(true);
      onHideTip();
      return;
    }
    setOpen((v) => !v);
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleGroupClick}
        onMouseEnter={(e) => collapsed && onShowTip(group.name, e.currentTarget)}
        onMouseLeave={onHideTip}
        aria-expanded={!collapsed && open}
        className={`flex items-center ${
          collapsed ? 'lg:justify-center lg:px-0 px-3' : 'justify-between px-3'
        } w-full py-2.5 rounded-[8px] transition-colors duration-120 cursor-pointer ${
          groupActive ? ACTIVE : INACTIVE
        }`}
      >
        <span className="flex items-center">
          <i className="bi bi-folder2-open w-5 text-base text-center flex-shrink-0"></i>
          <span className={`text-sm ml-3 truncate ${collapsed ? 'lg:hidden' : ''}`}>
            {group.name}
          </span>
        </span>
        <i
          className={`bi bi-chevron-down text-xs transition-transform ${
            open ? 'rotate-180' : ''
          } ${collapsed ? 'lg:hidden' : ''}`}
        ></i>
      </button>
      {open && !collapsed && (
        <div className="space-y-1 pl-3 border-l border-[#D5DDD9] ml-3">
          {group.items.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center px-3 py-2 rounded-[8px] text-sm transition-colors duration-120 ${
                isActive(item.href) ? ACTIVE : INACTIVE
              }`}
            >
              <i className={`${item.icon} w-4 text-sm flex-shrink-0`}></i>
              <span className="ml-2.5 truncate">{item.name}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function FlashToasts() {
  const { flash } = usePage().props;
  const [items, setItems] = useState([]);
  const seq = useRef(0);

  useEffect(() => {
    const incoming = ['success', 'error', 'warning']
      .filter((k) => flash?.[k])
      .map((k) => ({ id: ++seq.current, type: k, message: flash[k] }));
    if (incoming.length === 0) return;
    setItems((prev) => [...incoming, ...prev]);
    const timer = setTimeout(() => {
      setItems((prev) =>
        prev.filter((it) => !incoming.some((n) => n.id === it.id))
      );
    }, 4000);
    return () => clearTimeout(timer);
  }, [flash]);

  const style = {
    success: {
      icon: 'bi-check-circle-fill',
      text: 'text-[#00655A]',
      bg: 'bg-[#CBECE6]',
      border: 'border-[#00655A]/20',
    },
    error: {
      icon: 'bi-x-octagon-fill',
      text: 'text-[#BA1A1A]',
      bg: 'bg-[#FFDAD6]',
      border: 'border-[#BA1A1A]/20',
    },
    warning: {
      icon: 'bi-exclamation-triangle-fill',
      text: 'text-[#9E3818]',
      bg: 'bg-[#F7DCD3]',
      border: 'border-[#9E3818]/20',
    },
  };

  return (
    <div className="fixed top-4 right-4 z-[1000] max-w-[360px] space-y-2">
      {items.map((it) => {
        const s = style[it.type];
        return (
          <div
            key={it.id}
            className="p-3.5 bg-white border border-[#D5DDD9] rounded-[12px] shadow-sm flex items-center justify-between space-x-3"
          >
            <div className="flex items-center space-x-3">
              <div
                className={`w-8 h-8 rounded-[8px] ${s.bg} flex items-center justify-center border ${s.border} flex-shrink-0`}
              >
                <i className={`${s.icon} text-lg ${s.text}`}></i>
              </div>
              <p className="text-sm font-medium text-[#181D1B]">{it.message}</p>
            </div>
            <button
              onClick={() =>
                setItems((prev) => prev.filter((x) => x.id !== it.id))
              }
              className="p-1 rounded-full text-[#6E7976] hover:bg-[#F0F4F2] cursor-pointer"
              aria-label="Tutup"
            >
              <i className="bi bi-x text-lg"></i>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default function AppLayout({ children, title, breadcrumb }) {
  const { auth, permissions } = usePage().props;
  const isActive = useIsActive();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('pawon_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [tooltip, setTooltip] = useState(null);

  const user = auth?.user;
  const tokoName = user?.toko?.nama_toko;
  const menus = useMemo(
    () => permissions?.menus ?? { single: [], groups: [] },
    [permissions]
  );

  const toggleCollapsed = () => {
    setTooltip(null);
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('pawon_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const showTip = (label, el) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTip = () => setTooltip(null);

  return (
    <div className="min-h-screen bg-[#F6FAF8] text-[#181D1B]">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#181D1B]/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        ></div>
      )}

      {/* Left Sidebar (Collapsible) */}
      <aside
        className={`fixed left-0 top-0 z-50 h-[100dvh] w-60 ${
          collapsed ? 'lg:w-[72px]' : 'lg:w-60'
        } overflow-y-auto bg-[#F0F4F2] border-r border-[#D5DDD9] text-[#3E4946] transition-all duration-200 flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div
            className={`h-16 px-4 border-b border-[#D5DDD9] bg-white flex items-center ${
              collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
            }`}
          >
            <Link
              href="/dashboard"
              onMouseEnter={(e) =>
                collapsed && showTip('Pawon Tantia', e.currentTarget)
              }
              onMouseLeave={hideTip}
              className="flex items-center gap-2.5 min-w-0"
            >
              <span className="w-9 h-9 rounded-[10px] bg-[#00655A] flex items-center justify-center text-white shrink-0">
                <span
                  className="material-symbols-outlined text-xl"
                  aria-hidden="true"
                >
                  eco
                </span>
              </span>
              <div className={`flex flex-col min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <span
                  className="text-sm font-bold text-[#181D1B] leading-none truncate"
                  style={{ fontFamily: "'Red Hat Text', sans-serif" }}
                >
                  Pawon Tantia
                </span>
                <span className="text-[11px] font-medium text-[#3E4946] mt-0.5 leading-none truncate">
                  {tokoName || 'Catering POS'}
                </span>
              </div>
            </Link>

            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="p-1.5 hover:bg-[#EBEFEC] rounded-[8px] lg:hidden cursor-pointer"
            >
              <i className="bi bi-x-lg text-lg"></i>
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {menus.single.map((item) => (
              <SidebarItem
                key={item.name}
                item={item}
                isActive={isActive}
                collapsed={collapsed}
                onShowTip={showTip}
                onHideTip={hideTip}
              />
            ))}
            {menus.groups.map((group) => (
              <SidebarGroup
                key={group.name}
                group={group}
                isActive={isActive}
                openByDefault={false}
                collapsed={collapsed}
                onExpandSidebar={() => {
                  setCollapsed(false);
                  try {
                    localStorage.setItem('pawon_sidebar_collapsed', '0');
                  } catch {
                    // ignore
                  }
                }}
                onShowTip={showTip}
                onHideTip={hideTip}
              />
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-[#D5DDD9]">
          <Link
            href="/"
            onMouseEnter={(e) =>
              collapsed && showTip('Lihat Landing Page', e.currentTarget)
            }
            onMouseLeave={hideTip}
            className={`flex items-center ${
              collapsed ? 'lg:justify-center lg:px-0 px-3' : 'gap-2.5 px-3'
            } py-2 rounded-[8px] text-xs font-medium text-[#3E4946] hover:bg-[#EBEFEC] hover:text-[#181D1B] transition-colors`}
          >
            <i className="bi bi-globe2 text-sm flex-shrink-0"></i>
            <span className={collapsed ? 'lg:hidden' : ''}>
              Lihat Landing Page
            </span>
          </Link>
        </div>
      </aside>

      {/* Floating Tooltip for Collapsed Sidebar */}
      {collapsed && tooltip && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="hidden lg:block fixed z-[100] -translate-y-1/2 px-2.5 py-1.5 rounded-[6px] bg-[#181D1B] text-white text-xs font-medium shadow-md whitespace-nowrap pointer-events-none"
        >
          {tooltip.label}
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`ml-0 ${
          collapsed ? 'lg:ml-[72px]' : 'lg:ml-60'
        } min-h-screen flex flex-col transition-all duration-200`}
        role="main"
      >
        <header
          className="h-16 bg-white border-b border-[#D5DDD9] sticky top-0 z-30 px-4 sm:px-6 flex items-center justify-between gap-4"
          role="banner"
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="p-2 hover:bg-[#F0F4F2] rounded-[8px] text-[#3E4946] lg:hidden cursor-pointer"
            >
              <i className="bi bi-list text-xl"></i>
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-[8px] border border-[#D5DDD9] bg-[#F6FAF8] hover:bg-[#E7F3EF] hover:border-[#00655A] text-[#3E4946] hover:text-[#00655A] transition-colors cursor-pointer"
            >
              <i
                className={`bi ${
                  collapsed ? 'bi-layout-sidebar' : 'bi-layout-sidebar-inset'
                } text-base`}
              ></i>
            </button>

            <div className="hidden sm:block text-sm font-medium text-[#3E4946]">
              {breadcrumb || title || 'Operasional Catering'}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/kasir"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-[#00655A] hover:bg-[#158073] text-white text-xs sm:text-sm font-semibold transition-colors duration-120"
            >
              <span
                className="material-symbols-outlined text-base"
                aria-hidden="true"
              >
                point_of_sale
              </span>
              <span>Buka Kasir POS</span>
            </Link>

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2.5 hover:bg-[#F0F4F2] rounded-full px-2.5 py-1 border border-transparent hover:border-[#D5DDD9] transition-colors cursor-pointer"
              >
                <div className="w-9 h-9 rounded-full bg-[#00655A] flex items-center justify-center text-white font-bold text-xs">
                  {(user?.name ?? 'PT').substring(0, 2).toUpperCase()}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-semibold text-[#181D1B] leading-tight">
                    {user?.name ?? 'Guest'}
                  </p>
                  <p className="text-xs text-[#3E4946] capitalize leading-tight">
                    {user?.role ?? '-'}
                  </p>
                </div>
                <i className="bi bi-chevron-down text-[#6E7976] text-xs"></i>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-[12px] border border-[#D5DDD9] py-1.5 shadow-sm z-50">
                  <button
                    onClick={() => router.post('/logout')}
                    className="flex items-center w-full px-4 py-2 text-sm text-[#BA1A1A] hover:bg-[#FFDAD6]/40 cursor-pointer"
                  >
                    <i className="bi bi-box-arrow-right mr-2.5"></i>
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>

      <FlashToasts />
    </div>
  );
}
