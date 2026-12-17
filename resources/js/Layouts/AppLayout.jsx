import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import PortalAppearanceWidget from '../Components/PortalAppearanceWidget';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tags,
  TrendingDown,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';

const ICON_BY_HREF = {
  '/dashboard': LayoutDashboard,
  '/kasir': ShoppingBag,
  '/pesanan': ClipboardList,
  '/menu': UtensilsCrossed,
  '/kategori': Tags,
  '/penjualan': Receipt,
  '/uang-keluar': Wallet,
  '/toko': Building2,
  '/laporan-penjualan': BarChart3,
  '/laporan-faktur-penjualan': FileText,
  '/laporan-gudang': Package,
  '/laporan-uang-keluar': TrendingDown,
  '/pengelolaan-pengguna': Users,
  '/pengelolaan-rbac': ShieldCheck,
};

const ACTIVE =
  'bg-[#F7F4EE] text-[#173D32] font-semibold shadow-sm';
const INACTIVE =
  'text-[#D4E2DC] hover:bg-white/10 hover:text-white font-medium';

function getIcon(href) {
  return ICON_BY_HREF[href] ?? FolderKanban;
}

function useIsActive() {
  const { url } = usePage();
  const path = url.split('?')[0];
  return (href) => path === href || path.startsWith(href + '/');
}

function SidebarItem({ item, isActive, collapsed, onShowTip, onHideTip, onMobileSelect }) {
  const active = isActive(item.href);
  const Icon = getIcon(item.href);
  return (
    <Link
      href={item.href}
      onClick={onMobileSelect}
      onMouseEnter={(e) => collapsed && onShowTip(item.name, e.currentTarget)}
      onMouseLeave={onHideTip}
      onFocus={(e) => collapsed && onShowTip(item.name, e.currentTarget)}
      onBlur={onHideTip}
      className={`group relative flex items-center ${
        collapsed ? 'lg:justify-center lg:px-0 px-3.5' : 'px-3.5'
      } py-2.5 rounded-xl transition-all duration-150 ${
        active ? ACTIVE : INACTIVE
      }`}
      aria-label={item.name}
    >
      <Icon
        className={`w-[18px] h-[18px] shrink-0 ${
          active ? 'text-[#B85C38]' : 'text-[#A8C4B9] group-hover:text-white'
        }`}
      />
      <span className={`text-base ml-3 truncate ${collapsed ? 'lg:hidden' : ''}`}>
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
  onMobileSelect,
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
        className={`group flex items-center ${
          collapsed ? 'lg:justify-center lg:px-0 px-3.5' : 'justify-between px-3.5'
        } w-full py-2.5 rounded-xl transition-all duration-150 cursor-pointer ${
          groupActive ? 'bg-white/15 text-white font-semibold' : INACTIVE
        }`}
      >
        <span className="flex items-center min-w-0">
          <FolderKanban
            className={`w-[18px] h-[18px] shrink-0 ${
              groupActive ? 'text-[#C8943A]' : 'text-[#A8C4B9] group-hover:text-white'
            }`}
          />
          <span className={`text-base ml-3 truncate ${collapsed ? 'lg:hidden' : ''}`}>
            {group.name}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 text-[#A8C4B9] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${collapsed ? 'lg:hidden' : ''}`}
        />
      </button>

      {open && !collapsed && (
        <div className="space-y-1 pl-3 border-l border-white/15 ml-4 mt-1">
          {group.items.map((item) => {
            const Icon = getIcon(item.href);
            const active = isActive(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onMobileSelect}
                className={`flex items-center px-3 py-2 rounded-xl text-sm transition-all duration-150 ${
                  active ? ACTIVE : 'text-[#C6D9D1] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#B85C38]' : 'text-[#92B3A6]'
                  }`}
                />
                <span className="ml-2.5 truncate">{item.name}</span>
              </Link>
            );
          })}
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
    }, 4200);
    return () => clearTimeout(timer);
  }, [flash]);

  const styles = {
    success: {
      Icon: CheckCircle2,
      text: 'text-[#173D32]',
      bg: 'bg-[#E8F1ED]',
      border: 'border-[#173D32]/20',
    },
    error: {
      Icon: XCircle,
      text: 'text-[#B91C1C]',
      bg: 'bg-[#FEE2E2]',
      border: 'border-[#B91C1C]/20',
    },
    warning: {
      Icon: AlertTriangle,
      text: 'text-[#B85C38]',
      bg: 'bg-[#FAEDE7]',
      border: 'border-[#B85C38]/20',
    },
  };

  return (
    <div className="fixed top-5 right-5 z-[1000] max-w-[380px] space-y-2.5">
      {items.map((it) => {
        const s = styles[it.type];
        const Icon = s.Icon;
        return (
          <div
            key={it.id}
            className="p-3.5 bg-white border border-[#E5DFD3] rounded-2xl shadow-lg flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3">
              <div
                className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center border ${s.border} shrink-0`}
              >
                <Icon className={`w-4 h-4 ${s.text}`} />
              </div>
              <p className="text-sm font-medium text-[#1E1B18]">{it.message}</p>
            </div>
            <button
              onClick={() =>
                setItems((prev) => prev.filter((x) => x.id !== it.id))
              }
              className="p-1 rounded-lg text-[#5C554C] hover:bg-[#F2EDE4] hover:text-[#1E1B18] cursor-pointer"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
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

  const todayLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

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
      left: rect.right + 12,
    });
  };

  const hideTip = () => setTooltip(null);

  useEffect(() => {
    document.documentElement.classList.add('portal-root');
    return () => document.documentElement.classList.remove('portal-root');
  }, []);

  return (
    <div className="portal-root min-h-screen bg-[#F7F4EE] text-[#1E1B18]">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-[#1E1B18]/45 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Deep Forest Green Culinary Studio Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 h-[100dvh] w-64 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        } overflow-y-auto bg-[#173D32] text-[#F7F4EE] border-r border-[#0F2A22] transition-all duration-200 flex flex-col justify-between ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div
            className={`h-[72px] px-4 border-b border-white/10 flex items-center ${
              collapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
            }`}
          >
            <Link
              href="/dashboard"
              onMouseEnter={(e) =>
                collapsed && showTip('Warung Pawon Tantia', e.currentTarget)
              }
              onMouseLeave={hideTip}
              className="flex items-center gap-3 min-w-0"
            >
              <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#C8943A] to-[#B85C38] flex items-center justify-center text-white shadow-sm shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <div className={`flex flex-col min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <span
                  className="text-lg font-bold text-white leading-tight truncate tracking-tight"
                  style={{ fontFamily: "'Playfair', Georgia, serif" }}
                >
                  Warung Pawon Tantia
                </span>
                <span className="text-xs font-medium text-[#C8943A] leading-tight truncate">
                  {tokoName || 'Culinary Studio'}
                </span>
              </div>
            </Link>

            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Tutup menu"
              className="p-1.5 hover:bg-white/10 rounded-xl text-[#D4E2DC] lg:hidden cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="p-3 space-y-1.5">
            {!collapsed && (
              <p className="px-3.5 pt-2 pb-1 text-xs font-bold uppercase tracking-[0.16em] text-[#88A99B]">
                Menu Portal
              </p>
            )}
            {menus.single.map((item) => (
              <SidebarItem
                key={item.name}
                item={item}
                isActive={isActive}
                collapsed={collapsed}
                onShowTip={showTip}
                onHideTip={hideTip}
                onMobileSelect={() => setMobileOpen(false)}
              />
            ))}
            {menus.groups.length > 0 && (
              <div className="pt-2 space-y-1.5 border-t border-white/10 mt-2">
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
                    onMobileSelect={() => setMobileOpen(false)}
                  />
                ))}
              </div>
            )}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 space-y-2">
          <Link
            href="/"
            onMouseEnter={(e) =>
              collapsed && showTip('Lihat Landing Page', e.currentTarget)
            }
            onMouseLeave={hideTip}
            className={`flex items-center ${
              collapsed ? 'lg:justify-center lg:px-0 px-3.5' : 'gap-2.5 px-3.5'
            } py-2.5 rounded-xl text-xs font-medium text-[#D4E2DC] bg-white/5 hover:bg-white/10 hover:text-white transition-colors`}
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-[#C8943A]" />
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
          className="hidden lg:block fixed z-[100] -translate-y-1/2 px-3 py-1.5 rounded-xl bg-[#1E1B18] text-[#FAF7F2] text-xs font-semibold shadow-lg border border-white/10 whitespace-nowrap pointer-events-none"
        >
          {tooltip.label}
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={`ml-0 ${
          collapsed ? 'lg:ml-[76px]' : 'lg:ml-64'
        } min-h-screen flex flex-col transition-all duration-200`}
        role="main"
      >
        {/* Warm Floating Topbar */}
        <header
          className="h-[72px] bg-[#FAF7F2]/90 backdrop-blur-md border-b border-[#E5DFD3] sticky top-0 z-30 px-4 sm:px-7 flex items-center justify-between gap-4"
          role="banner"
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu"
              className="p-2 hover:bg-[#F2EDE4] rounded-xl text-[#1E1B18] lg:hidden cursor-pointer"
            >
              <MenuIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              title={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[#E5DFD3] bg-white hover:bg-[#F2EDE4] hover:border-[#173D32]/30 text-[#5C554C] hover:text-[#173D32] transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>

            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <span className="text-base font-semibold text-[#1E1B18] truncate">
                {breadcrumb || title || 'Operasional Warung'}
              </span>
              {todayLabel && (
                <>
                  <span className="text-[#D4CBB8]">•</span>
                  <span className="text-xs font-medium text-[#5C554C] truncate">
                    {todayLabel}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/kasir"
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-xl bg-[#B85C38] hover:bg-[#9E4C2C] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Buka Kasir POS</span>
            </Link>

            <PortalAppearanceWidget />

            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2.5 bg-white hover:bg-[#F2EDE4] rounded-xl px-2.5 py-1.5 border border-[#E5DFD3] transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#173D32] text-[#F7F4EE] ring-2 ring-[#C8943A]/40 flex items-center justify-center font-bold text-xs">
                  {(user?.name ?? 'PT').substring(0, 2).toUpperCase()}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-bold text-[#1E1B18] leading-tight">
                    {user?.name ?? 'Guest'}
                  </p>
                  <p className="text-xs text-[#5C554C] capitalize leading-tight">
                    {user?.role ?? '-'}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#5C554C]" />
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl border border-[#E5DFD3] p-1.5 shadow-xl z-50">
                    <div className="px-3 py-2 border-b border-[#E5DFD3] mb-1">
                      <p className="text-xs font-bold text-[#1E1B18] truncate">
                        {user?.name}
                      </p>
                      <p className="text-xs text-[#5C554C] truncate">
                        {user?.email}
                      </p>
                    </div>
                    <button
                      onClick={() => router.post('/logout')}
                      className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/60 cursor-pointer transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Keluar
                    </button>
                  </div>
                </>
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
