import { useEffect, useMemo, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import CustomSelect from '@/Components/ui/select';

const GALLERY_IMAGES = {
  interior: {
    src: '/images/gallery-interior.webp',
    caption: 'Suasana Hangat Ruang Makan Pawon Tantia',
    label: 'Lihat Interior',
  },
  sate: {
    src: '/images/gallery-sate.webp',
    caption: 'Sate Ayam Madura dengan Bumbu Kacang Panggang',
    label: 'Sate Ayam Madura',
  },
  spices: {
    src: '/images/gallery-spices.webp',
    caption: 'Ragam Rempah Asli Pilihan Nusantara',
    label: 'Rempah Pilihan',
  },
  betutu: {
    src: '/images/ayam-betutu.webp',
    caption: 'Ayam Betutu Bali dengan Sambal Matah',
    label: 'Ayam Betutu Bali',
  },
};

const HERO_IMG = '/images/hero-banner.webp';

const STORY_IMG = '/images/story-kitchen.webp';

const NAV_LINKS = [
  { href: '#beranda', label: 'Beranda' },
  { href: '#menu', label: 'Menu Favorit' },
  { href: '#cerita', label: 'Cerita Kami' },
  { href: '#galeri', label: 'Galeri' },
];

function formatRupiah(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

export default function Landing({ menus = [], categories = [], tokos = [] }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState('semua');
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotes, setCartNotes] = useState('');
  const [orderForm, setOrderForm] = useState({
    nama_pelanggan: '',
    no_telepon: '',
    tanggal_acara: new Date().toISOString().slice(0, 10),
    toko_id: '',
    alamat_pengiriman: '',
  });
  const [orderSubmitting, setOrderSubmitting] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [reservationSubmitted, setReservationSubmitted] = useState(false);
  const [resForm, setResForm] = useState({ name: '', date: '', guests: 4 });
  const [lightbox, setLightbox] = useState(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('#beranda');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  const filteredDishes = useMemo(
    () =>
      activeCategory === 'semua'
        ? menus
        : menus.filter((d) => String(d.category_id) === String(activeCategory)),
    [menus, activeCategory]
  );

  const totalQty = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const totalPrice = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setLightbox(null);
        setCartOpen(false);
        setReservationOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let ticking = false;
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY || window.pageYOffset || 0;
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0);
        setShowBackToTop(y > 480);
        if (!prefersReduced) setScrollY(y);

        const sections = document.querySelectorAll('main > section[id]');
        let current = '#beranda';
        sections.forEach((sec) => {
          if (y >= sec.offsetTop - 160) {
            current = '#' + sec.getAttribute('id');
          }
        });
        setActiveSection(current);
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const addToCart = (dish) => {
    setOrderSuccess(null);
    setOrderError('');
    setCart((prev) => {
      const existing = prev.find((it) => it.id === dish.id);
      if (existing) {
        return prev.map((it) =>
          it.id === dish.id ? { ...it, qty: it.qty + 1 } : it
        );
      }
      return [
        ...prev,
        {
          id: dish.id,
          name: dish.name,
          price: dish.price,
          toko_id: dish.toko_id,
          qty: 1,
        },
      ];
    });
    setCartOpen(true);
  };

  const updateQty = (name, delta) => {
    setCart((prev) =>
      prev
        .map((it) => (it.name === name ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const submitOrderToPortal = async (e) => {
    e.preventDefault();
    if (cart.length === 0 || orderSubmitting) return;
    setOrderError('');
    setOrderSubmitting(true);

    const orderedItems = [...cart];
    const customerSnapshot = { ...orderForm };
    const notesSnapshot = cartNotes.trim();
    const totalSnapshot = totalPrice;

    try {
      const res = await window.axios.post('/pesanan-publik', {
        toko_id: customerSnapshot.toko_id || orderedItems[0]?.toko_id || null,
        nama_pelanggan: customerSnapshot.nama_pelanggan,
        no_telepon: customerSnapshot.no_telepon,
        tanggal_acara: customerSnapshot.tanggal_acara,
        alamat_pengiriman: customerSnapshot.alamat_pengiriman,
        catatan: notesSnapshot,
        items: orderedItems.map((item) => ({ id: item.id, qty: item.qty })),
      });

      const createdPesanan = res.data.pesanan;
      const lines = [
        'Halo Pawon Tantia, saya ingin memesan:',
        `Kode Pesanan: ${createdPesanan.kode_pesanan}`,
        `Nama: ${customerSnapshot.nama_pelanggan}`,
        `No. HP: ${customerSnapshot.no_telepon}`,
        `Tanggal Acara: ${customerSnapshot.tanggal_acara}`,
      ];
      if (customerSnapshot.alamat_pengiriman?.trim()) {
        lines.push(`Alamat: ${customerSnapshot.alamat_pengiriman.trim()}`);
      }
      lines.push('');
      lines.push('Rincian Menu:');
      orderedItems.forEach((item) => {
        lines.push(
          `- ${item.name} x${item.qty} (${formatRupiah(item.price * item.qty)})`
        );
      });
      lines.push('');
      lines.push(`Total: ${formatRupiah(createdPesanan.total_harga ?? totalSnapshot)}`);
      if (notesSnapshot) {
        lines.push(`Catatan: ${notesSnapshot}`);
      }

      const waUrl =
        'https://wa.me/6288290085663?text=' + encodeURIComponent(lines.join('\n'));
      window.open(waUrl, '_blank', 'noopener,noreferrer');

      setOrderSuccess(createdPesanan);
      setCart([]);
      setCartNotes('');
      setOrderForm((prev) => ({
        ...prev,
        nama_pelanggan: '',
        no_telepon: '',
        alamat_pengiriman: '',
      }));
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        Object.values(err.response?.data?.errors ?? {})?.[0]?.[0] ||
        'Gagal mengirim pesanan. Periksa kembali data Anda.';
      setOrderError(msg);
    } finally {
      setOrderSubmitting(false);
    }
  };

  const openReservation = () => {
    setReservationSubmitted(false);
    setReservationOpen(true);
  };

  const submitReservation = (e) => {
    e.preventDefault();
    setReservationSubmitted(true);
  };

  return (
    <div
      className="min-h-screen flex flex-col relative overflow-x-hidden bg-surface text-on-surface antialiased selection:bg-primary selection:text-on-primary"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <Head title="Warung Pawon Tantia — Warisan Rasa, Cerita Nusantara" />

      {/* Indonesian Batik Kawung Background Pattern */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.07] text-deep-forest-green z-0"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="batik-kawung-bg"
            x="0"
            y="0"
            width="64"
            height="64"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="32" cy="14" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="32" cy="50" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="14" cy="32" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="50" cy="32" r="11" fill="none" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="32" cy="32" r="3" fill="currentColor" />
            <circle cx="0" cy="0" r="3" fill="currentColor" />
            <circle cx="64" cy="0" r="3" fill="currentColor" />
            <circle cx="0" cy="64" r="3" fill="currentColor" />
            <circle cx="64" cy="64" r="3" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#batik-kawung-bg)" />
      </svg>

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div
          className="h-1 w-full bg-golden-yellow origin-left transition-transform duration-150"
          style={{ transform: `scaleX(${scrollProgress})` }}
          aria-hidden="true"
        />
        <div className="max-w-7xl mx-auto px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <a href="#beranda" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-base font-semibold">
              PT
            </span>
            <div className="flex flex-col">
              <span className="font-headline text-lg lg:text-xl font-semibold text-on-surface tracking-tight leading-none">
                WARUNG PAWON TANTIA
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-secondary">
                Warisan Rasa, Cerita Nusantara
              </span>
            </div>
          </a>

          <nav aria-label="Navigasi Utama" className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`text-sm font-semibold transition-colors duration-150 ${
                  activeSection === item.href
                    ? 'text-secondary'
                    : 'text-on-surface-variant hover:text-secondary'
                }`}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Buka keranjang pesanan"
              className="relative inline-flex items-center justify-center gap-1.5 px-3 lg:px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant text-sm font-semibold hover:border-primary hover:text-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                shopping_bag
              </span>
              <span className="hidden lg:inline">Pesanan</span>
              <span className="inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-terracotta text-on-primary text-[11px] font-medium tabular-nums">
                {totalQty}
              </span>
            </button>

            <button
              type="button"
              onClick={openReservation}
              className="hidden sm:inline-flex items-center justify-center px-5 py-2 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors cursor-pointer"
            >
              Reservasi Meja
            </button>

            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary hover:text-primary text-sm font-semibold transition-colors"
            >
              Masuk
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Navigasi Mobile"
            className="lg:hidden px-6 pb-6 pt-2 bg-surface-container-low border-t border-outline-variant flex flex-col gap-3"
          >
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-sm font-semibold text-on-surface hover:text-secondary"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 flex gap-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  openReservation();
                }}
                className="flex-1 py-2.5 rounded-full bg-primary text-on-primary text-sm font-semibold cursor-pointer"
              >
                Reservasi Meja
              </button>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="px-5 py-2.5 rounded-full border border-outline-variant bg-surface-container-lowest text-on-surface text-sm font-semibold text-center"
              >
                Masuk
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main className="flex-1 relative z-10">
        {/* SECTION 1: HERO */}
        <section
          id="beranda"
          className="relative overflow-hidden bg-deep-forest-green text-on-primary py-10 lg:py-20"
        >
          <div
            className="absolute inset-0 overflow-hidden pointer-events-none"
            aria-hidden="true"
          >
            <img
              src={HERO_IMG}
              alt=""
              style={{
                transform: `scale(1.1) translate3d(0, ${Math.round(scrollY * 0.22 * 10) / 10}px, 0)`,
              }}
              className="w-full h-full object-cover opacity-45 will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-deep-forest-green via-deep-forest-green/85 to-deep-forest-green/45" />
          </div>

          <svg
            style={{
              transform: `translate3d(0, ${Math.round(scrollY * 0.14 * 10) / 10}px, 0)`,
            }}
            className="hidden lg:block absolute -top-10 -right-10 w-80 h-80 text-golden-yellow opacity-20 pointer-events-none will-change-transform"
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden="true"
          >
            <pattern
              id="kawung-hero"
              x="0"
              y="0"
              width="30"
              height="30"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="15" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="15" cy="22.5" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="7.5" cy="15" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="22.5" cy="15" r="5.5" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="15" cy="15" r="1.5" fill="currentColor" />
            </pattern>
            <rect width="120" height="120" fill="url(#kawung-hero)" />
          </svg>

          <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="order-2 lg:order-1 lg:col-span-6 flex flex-col items-start gap-5">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-golden-yellow">
                <span className="hidden lg:inline-block w-8 h-px bg-golden-yellow" aria-hidden="true" />
                AUTHENTIC INDONESIAN CUISINE
              </span>

              <h1 className="font-headline text-3xl sm:text-4xl lg:text-[56px] lg:leading-[62px] font-bold tracking-tight text-warm-cream text-balance">
                Cita Rasa Nusantara, Hadir di Setiap Sajian.
              </h1>

              <p className="text-sm sm:text-base lg:text-[17px] lg:leading-7 text-primary-container max-w-prose text-pretty">
                Nikmati keautentikan kuliner tradisional Indonesia yang diracik dari
                rempah pilihan nusantara, bahan segar lokal terbaik, dan resep
                warisan keluarga yang terjaga dari generasi ke generasi.
              </p>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <a
                  href="#menu"
                  className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-golden-yellow text-dark-charcoal text-sm font-semibold shadow-lg hover:bg-warm-cream transition-colors"
                >
                  Lihat Menu
                </a>
                <button
                  type="button"
                  onClick={openReservation}
                  className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-deep-forest-green/60 text-warm-cream border border-golden-yellow text-sm font-semibold hover:bg-golden-yellow hover:text-dark-charcoal transition-colors cursor-pointer"
                >
                  Reservasi Meja
                </button>
              </div>
            </div>

            <div
              className="order-1 lg:order-2 lg:col-span-6 relative"
              style={{
                transform: `translate3d(0, ${Math.round(scrollY * -0.06 * 10) / 10}px, 0)`,
              }}
            >
              <div className="rounded-2xl overflow-hidden border-2 border-golden-yellow/50 shadow-2xl bg-deep-forest-green">
                <img
                  src={HERO_IMG}
                  alt="Sajian lengkap Rendang Padang, Nasi Liwet, sambal, dan lauk tradisional Nusantara"
                  fetchPriority="high"
                  decoding="async"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: SIGNATURE DISHES */}
        <section
          id="menu"
          className="py-12 lg:py-20 bg-surface-container-low border-y border-outline-variant"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div className="flex flex-col gap-2 max-w-2xl">
                <span className="text-xs font-semibold uppercase tracking-widest text-secondary">
                  HIDANGAN UNGGULAN
                </span>
                <h2 className="font-headline text-3xl lg:text-[40px] lg:leading-[48px] font-bold text-on-surface text-balance">
                  Menu Favorit, Rasa yang Tak Terlupakan
                </h2>
              </div>

              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Filter kategori menu"
              >
                <button
                  type="button"
                  onClick={() => setActiveCategory('semua')}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    activeCategory === 'semua'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:border-primary'
                  }`}
                >
                  Semua
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      activeCategory === cat.id
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-lowest text-on-surface-variant border border-outline-variant hover:border-primary'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredDishes.length === 0 ? (
              <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-10 text-center">
                <span
                  className="material-symbols-outlined text-4xl text-on-surface-variant mb-2 block"
                  aria-hidden="true"
                >
                  restaurant_menu
                </span>
                <p className="text-sm text-on-surface-variant">
                  Menu catering belum tersedia untuk kategori ini. Silakan hubungi kami melalui WhatsApp untuk pemesanan khusus.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6 items-stretch">
                {filteredDishes.map((dish) => (
                  <article
                    key={dish.id}
                    className="group flex flex-col h-full bg-surface-container-lowest rounded-2xl border border-outline-variant overflow-hidden shadow-sm transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-surface-container flex items-center justify-center">
                      {dish.image ? (
                        <img
                          src={dish.image}
                          alt={dish.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-400 group-hover:scale-105"
                        />
                      ) : (
                        <span
                          className="material-symbols-outlined text-5xl text-outline"
                          aria-hidden="true"
                        >
                          restaurant_menu
                        </span>
                      )}
                      <div className="absolute top-3 left-3">
                        <span className="inline-flex items-center px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-medium shadow-sm">
                          {dish.badge}
                        </span>
                      </div>
                    </div>
                    <header className="px-4 lg:px-6 pt-4 lg:pt-6 pb-2 flex flex-col lg:flex-row lg:items-baseline justify-between gap-1">
                      <h3 className="font-headline text-base lg:text-xl font-semibold text-on-surface">
                        {dish.name}
                      </h3>
                      <p className="text-sm lg:text-base font-semibold text-secondary tabular-nums whitespace-nowrap">
                        {formatRupiah(dish.price)}
                      </p>
                    </header>
                    <div className="px-4 lg:px-6 pb-4 flex-1">
                      <p className="text-xs lg:text-sm text-on-surface-variant text-pretty">
                        {dish.stock > 0
                          ? `Tersedia ${dish.stock.toLocaleString('id-ID')} porsi siap dipesan.`
                          : 'Pemesanan pre-order melalui WhatsApp.'}
                      </p>
                    </div>
                    <footer className="px-4 lg:px-6 pb-4 lg:pb-6">
                      <button
                        type="button"
                        onClick={() => addToCart(dish)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-primary text-on-primary text-xs lg:text-sm font-semibold hover:bg-secondary transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-base" aria-hidden="true">
                          add_shopping_cart
                        </span>
                        <span>Pesan</span>
                      </button>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: OUR STORY */}
        <section id="cerita" className="py-12 lg:py-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-outline-variant shadow-sm bg-surface-container">
                <img
                  src={STORY_IMG}
                  alt="Proses mengulek rempah segar di dapur tradisional Pawon Tantia"
                  loading="lazy"
                  decoding="async"
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col items-start gap-5 lg:pl-6">
              <span className="text-xs font-semibold uppercase tracking-widest text-secondary">
                CERITA KAMI
              </span>
              <h2 className="font-headline text-3xl lg:text-[40px] lg:leading-[48px] font-bold text-on-surface text-balance">
                Dari Dapur Tradisional, Untuk Meja Keluarga.
              </h2>
              <p className="text-base lg:text-[17px] text-on-surface-variant text-pretty max-w-prose">
                Berawal dari dapur rumah keluarga di tahun 1988, Pawon Tantia
                lahir dari kerinduan menjaga keaslian masakan Indonesia di
                tengah dunia yang bergerak cepat. Setiap bumbu masih kami ulek
                segar dengan cobek batu setiap pagi.
              </p>
              <p className="text-sm lg:text-base text-on-surface-variant text-pretty max-w-prose">
                Kami bermitra langsung dengan petani rempah lokal dari Sumatera,
                Jawa, hingga Bali agar setiap suapan menghadirkan kehangatan
                rumah dan cerita budaya yang tak lekang oleh waktu.
              </p>
              <a
                href="#galeri"
                className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-surface-container-lowest text-primary border border-primary text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors"
              >
                <span>Kenali Cerita Kami</span>
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  arrow_forward
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* SECTION 4: WHY CHOOSE US */}
        <section className="py-12 lg:py-20 bg-surface-container-low border-y border-outline-variant">
          <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="flex flex-col items-start gap-4 p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant">
              <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  menu_book
                </span>
              </div>
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                Resep Asli Nusantara.
              </h3>
              <p className="text-sm text-on-surface-variant text-pretty">
                Takaran rempah warisan turun-temurun yang dijaga tanpa jalan
                pintas untuk rasa yang benar-benar autentik.
              </p>
            </div>

            <div className="flex flex-col items-start gap-4 p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant">
              <div className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  eco
                </span>
              </div>
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                Bahan Segar Pilihan.
              </h3>
              <p className="text-sm text-on-surface-variant text-pretty">
                Dipetik langsung dari petani lokal terbaik setiap hari, dari
                santan segar hingga rempah aromatik pilihan.
              </p>
            </div>

            <div className="flex flex-col items-start gap-4 p-6 rounded-2xl bg-surface-container-lowest border border-outline-variant">
              <div className="w-12 h-12 rounded-full bg-tertiary-container text-on-tertiary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  volunteer_activism
                </span>
              </div>
              <h3 className="font-headline text-xl font-semibold text-on-surface">
                Dimasak dengan Sepenuh Hati.
              </h3>
              <p className="text-sm text-on-surface-variant text-pretty">
                Setiap hidangan disiapkan perlahan dengan ketelitian dan
                keramahtamahan khas meja makan keluarga Indonesia.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 5: FOOD GALLERY */}
        <section id="galeri" className="py-12 lg:py-20">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-secondary">
                  GALERI KULINER
                </span>
                <h2 className="font-headline text-3xl lg:text-[40px] lg:leading-[48px] font-bold text-on-surface text-balance">
                  Harmoni Rasa, Rempah, dan Suasana
                </h2>
              </div>
              <p className="text-sm lg:text-base text-on-surface-variant max-w-md text-pretty">
                Sekilas kehangatan ruang makan kami, proses meracik rempah, dan
                sajian khas Nusantara yang siap menyambut Anda.
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-12 gap-4 lg:gap-6">
              <button
                type="button"
                onClick={() => setLightbox(GALLERY_IMAGES.interior)}
                className="col-span-2 lg:col-span-5 group relative rounded-2xl overflow-hidden border border-outline-variant bg-surface-container text-left cursor-pointer"
              >
                <img
                  src={GALLERY_IMAGES.interior.src}
                  alt={GALLERY_IMAGES.interior.caption}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-64 lg:h-full lg:min-h-96 object-cover transition-transform duration-400 group-hover:scale-105"
                />
                <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-dark-charcoal/80 text-warm-cream text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  {GALLERY_IMAGES.interior.label}
                </span>
              </button>

              <div className="col-span-2 lg:col-span-7 grid grid-cols-2 gap-4 lg:gap-6">
                <button
                  type="button"
                  onClick={() => setLightbox(GALLERY_IMAGES.sate)}
                  className="col-span-2 group relative rounded-2xl overflow-hidden border border-outline-variant bg-surface-container aspect-[16/9] text-left cursor-pointer"
                >
                  <img
                    src={GALLERY_IMAGES.sate.src}
                    alt={GALLERY_IMAGES.sate.caption}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-400 group-hover:scale-105"
                  />
                  <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-dark-charcoal/80 text-warm-cream text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    {GALLERY_IMAGES.sate.label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightbox(GALLERY_IMAGES.spices)}
                  className="group relative rounded-2xl overflow-hidden border border-outline-variant bg-surface-container aspect-square text-left cursor-pointer"
                >
                  <img
                    src={GALLERY_IMAGES.spices.src}
                    alt={GALLERY_IMAGES.spices.caption}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-400 group-hover:scale-105"
                  />
                  <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-dark-charcoal/80 text-warm-cream text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    {GALLERY_IMAGES.spices.label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setLightbox(GALLERY_IMAGES.betutu)}
                  className="group relative rounded-2xl overflow-hidden border border-outline-variant bg-surface-container aspect-square text-left cursor-pointer"
                >
                  <img
                    src={GALLERY_IMAGES.betutu.src}
                    alt={GALLERY_IMAGES.betutu.caption}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover transition-transform duration-400 group-hover:scale-105"
                  />
                  <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-dark-charcoal/80 text-warm-cream text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                    {GALLERY_IMAGES.betutu.label}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: RESERVATION CTA */}
        <section id="reservasi" className="py-12 lg:py-20 px-6 lg:px-8">
          <div className="max-w-7xl mx-auto relative overflow-hidden rounded-2xl bg-deep-forest-green text-on-primary p-8 lg:p-14">
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none opacity-10 text-golden-yellow"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id="batik-cta"
                  x="0"
                  y="0"
                  width="56"
                  height="56"
                  patternUnits="userSpaceOnUse"
                >
                  <circle cx="28" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="28" cy="44" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="12" cy="28" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="44" cy="28" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="28" cy="28" r="2.5" fill="currentColor" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#batik-cta)" />
            </svg>
            <div className="relative z-10 max-w-2xl mx-auto text-center flex flex-col items-center gap-5 py-4">
              <span className="text-xs font-semibold uppercase tracking-widest text-golden-yellow">
                RESERVASI MEJA
              </span>
              <h2 className="font-headline text-3xl lg:text-[40px] lg:leading-[48px] font-bold text-on-primary text-balance">
                Nikmati Hangatnya Sajian Nusantara.
              </h2>
              <p className="text-base lg:text-lg text-primary-container text-pretty">
                Temukan pengalaman kuliner Indonesia yang autentik bersama
                orang-orang tersayang.
              </p>
              <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={openReservation}
                  className="inline-flex items-center justify-center px-8 py-4 rounded-full bg-golden-yellow text-dark-charcoal text-sm font-semibold hover:bg-warm-cream transition-colors cursor-pointer"
                >
                  Reservasi Sekarang
                </button>
                <a
                  href="https://wa.me/6288290085663"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-primary-container text-on-primary text-sm font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    chat
                  </span>
                  <span>Hubungi WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7B: LOKASI & PETA */}
        <section id="lokasi" className="pb-16 lg:pb-24 px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-2xl bg-surface-container-low border border-outline-variant p-6 lg:p-10">
              <div className="lg:col-span-5 flex flex-col justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-semibold uppercase tracking-widest text-secondary">
                    LOKASI KAMI
                  </span>
                  <h2 className="font-headline text-2xl lg:text-3xl font-bold text-on-surface text-balance">
                    Kunjungi Warung Pawon Tantia
                  </h2>
                  <p className="text-sm lg:text-base text-on-surface-variant text-pretty">
                    Kami siap menyambut Anda dengan hidangan hangat khas Nusantara langsung dari dapur kami.
                  </p>
                </div>

                <div className="flex flex-col gap-4 border-t border-outline-variant pt-5">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">
                      location_on
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-on-surface">Alamat</span>
                      <span className="text-sm text-on-surface-variant">
                        Jl. Keliling RT 07 / RW 03, Kel. Kunden, Kec. Wirosari, Kab. Grobogan
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary mt-0.5" aria-hidden="true">
                      schedule
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-semibold text-on-surface">Jam Buka</span>
                      <span className="text-sm text-on-surface-variant">
                        Setiap Hari : 06.00 – 22.00 WIB
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <a
                    href="https://maps.app.goo.gl/bYf2D6f8cysct94f9?g_st=awb"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors"
                  >
                    <span className="material-symbols-outlined text-base" aria-hidden="true">
                      directions
                    </span>
                    <span>Buka di Google Maps</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-7 min-h-[300px] lg:min-h-[360px] rounded-xl overflow-hidden border border-outline-variant bg-surface">
                <iframe
                  title="Lokasi Warung Pawon Tantia"
                  src="https://www.google.com/maps?q=-7.0797358,111.0813347&z=16&output=embed"
                  className="w-full h-full min-h-[300px] lg:min-h-[360px] border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 8: FOOTER */}
      <footer className="relative z-10 bg-surface-container-low border-t border-outline-variant pt-12 pb-20 lg:pb-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pb-10 border-b border-outline-variant">
            <div className="lg:col-span-4 flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-full bg-primary text-on-primary flex items-center justify-center font-headline text-base font-semibold">
                  PT
                </span>
                <span className="font-headline text-lg font-semibold text-on-surface">
                  WARUNG PAWON TANTIA
                </span>
              </div>
              <p className="text-sm text-on-surface-variant text-pretty">
                Warisan Rasa, Cerita Nusantara. Menyajikan keautentikan masakan
                tradisional Indonesia dengan bahan segar pilihan dan keramahan
                khas keluarga.
              </p>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-on-surface mb-1">
                Navigasi
              </h3>
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm text-on-surface-variant hover:text-secondary"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-on-surface mb-1">
                Alamat &amp; Jam Buka
              </h3>
              <p className="text-sm text-on-surface-variant">
                Jl. Keliling RT 07 / RW 03, Kel. Kunden, Kec. Wirosari, Kab. Grobogan
              </p>
              <p className="text-sm text-on-surface-variant">
                Setiap Hari: 06.00 – 20.00 WIB
              </p>
            </div>

            <div className="lg:col-span-3 flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-on-surface mb-1">
                Kontak &amp; Media Sosial
              </h3>
              <a
                href="https://wa.me/6288290085663"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-on-surface-variant hover:text-secondary tabular-nums"
              >
                WhatsApp: +62 882-9008-5663
              </a>
              <a
                href="https://www.instagram.com/pawon_tantia?lqvp=ZjFwcnRicTByeHl1"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-on-surface-variant hover:text-secondary"
              >
                Instagram: @pawon_tantia
              </a>
              <a
                href="https://www.tiktok.com/@pawon.tantia?_r=1&_t=ZS-9CBZna6alOe"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-on-surface-variant hover:text-secondary"
              >
                TikTok: @pawon.tantia
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-on-surface-variant text-xs">
            <span>© 2026 Warung Pawon Tantia. Seluruh hak cipta dilindungi.</span>
            <span>Warisan Rasa, Cerita Nusantara.</span>
          </div>
        </div>
      </footer>

      {/* Mobile Floating WhatsApp Button */}
      <a
        href="https://wa.me/6288290085663"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi WhatsApp Pawon Tantia"
        className="lg:hidden fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-primary text-on-primary shadow-lg flex items-center justify-center hover:bg-secondary transition-colors"
      >
        <span className="material-symbols-outlined text-2xl" aria-hidden="true">
          chat
        </span>
      </a>

      {/* Desktop Back to Top Button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Kembali ke atas"
          className="hidden lg:flex fixed bottom-6 right-6 z-30 w-12 h-12 rounded-full bg-primary text-on-primary border border-golden-yellow/40 shadow-lg items-center justify-center hover:bg-secondary hover:-translate-y-1 transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-xl" aria-hidden="true">
            arrow_upward
          </span>
        </button>
      )}

      {/* Order Sidebar Drawer */}
      {cartOpen && (
        <>
          <div
            onClick={() => setCartOpen(false)}
            className="fixed inset-0 z-50 bg-dark-charcoal/50"
          />
          <aside
            aria-label="Keranjang Pesanan"
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-surface-container-lowest border-l border-outline-variant shadow-xl flex flex-col"
          >
            <div className="px-6 py-5 border-b border-outline-variant flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-xl text-primary" aria-hidden="true">
                  shopping_bag
                </span>
                <h2 className="font-headline text-xl font-semibold text-on-surface">
                  Pesanan Anda
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Tutup keranjang pesanan"
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={submitOrderToPortal} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                {orderSuccess ? (
                  <div className="py-6 px-4 rounded-2xl bg-primary-container/40 border border-primary/30 text-center flex flex-col items-center gap-3">
                    <span
                      className="material-symbols-outlined text-4xl text-primary"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <h3 className="font-headline text-xl font-bold text-on-surface">
                      Pesanan Berhasil Dikirim!
                    </h3>
                    <p className="text-xs text-on-surface-variant">
                      Kode Pesanan:{' '}
                      <strong className="text-primary font-mono">
                        {orderSuccess.kode_pesanan}
                      </strong>
                    </p>
                    <p className="text-xs text-on-surface-variant text-pretty">
                      Terima kasih, <strong>{orderSuccess.nama_pelanggan}</strong>. Pesanan
                      Anda senilai <strong>{formatRupiah(orderSuccess.total_harga)}</strong>{' '}
                      sudah masuk ke sistem kami dan menunggu konfirmasi.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSuccess(null);
                        setCartOpen(false);
                      }}
                      className="mt-2 px-5 py-2 rounded-full bg-primary text-on-primary text-xs font-semibold hover:bg-secondary transition-colors cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                ) : cart.length === 0 ? (
                  <div className="py-12 text-center flex flex-col items-center gap-3">
                    <span
                      className="material-symbols-outlined text-4xl text-on-surface-variant"
                      aria-hidden="true"
                    >
                      restaurant_menu
                    </span>
                    <p className="text-sm text-on-surface-variant text-pretty">
                      Belum ada menu dipilih. Pilih hidangan favorit Anda untuk
                      mulai memesan.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col gap-3">
                      {cart.map((item) => (
                        <div
                          key={item.id ?? item.name}
                          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface border border-outline-variant"
                        >
                          <div className="flex flex-col">
                            <span className="text-sm font-semibold text-on-surface">
                              {item.name}
                            </span>
                            <span className="text-xs text-secondary tabular-nums">
                              {formatRupiah(item.price)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateQty(item.name, -1)}
                              aria-label="Kurangi jumlah"
                              className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-sm font-semibold text-on-surface tabular-nums min-w-5 text-center">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQty(item.name, 1)}
                              aria-label="Tambah jumlah"
                              className="w-8 h-8 rounded-full bg-surface-container-lowest border border-outline-variant flex items-center justify-center text-on-surface hover:border-primary cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-outline-variant flex flex-col gap-3">
                      <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                        Data Pemesan
                      </p>

                      {orderError && (
                        <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                          {orderError}
                        </div>
                      )}

                      <div className="flex flex-col gap-1">
                        <label htmlFor="order-nama" className="text-xs font-semibold text-on-surface">
                          Nama Lengkap *
                        </label>
                        <input
                          id="order-nama"
                          type="text"
                          required
                          value={orderForm.nama_pelanggan}
                          onChange={(e) =>
                            setOrderForm({ ...orderForm, nama_pelanggan: e.target.value })
                          }
                          placeholder="Contoh: Ibu Dewi"
                          className="rounded-xl border border-outline-variant bg-surface px-3 py-2 text-on-surface text-xs focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="flex flex-col gap-1">
                          <label htmlFor="order-telp" className="text-xs font-semibold text-on-surface">
                            No. WhatsApp / HP *
                          </label>
                          <input
                            id="order-telp"
                            type="tel"
                            required
                            value={orderForm.no_telepon}
                            onChange={(e) =>
                              setOrderForm({ ...orderForm, no_telepon: e.target.value })
                            }
                            placeholder="0812xxxx"
                            className="rounded-xl border border-outline-variant bg-surface px-3 py-2 text-on-surface text-xs focus:border-primary focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <label htmlFor="order-tanggal" className="text-xs font-semibold text-on-surface">
                            Tanggal Acara *
                          </label>
                          <input
                            id="order-tanggal"
                            type="date"
                            required
                            value={orderForm.tanggal_acara}
                            onChange={(e) =>
                              setOrderForm({ ...orderForm, tanggal_acara: e.target.value })
                            }
                            className="rounded-xl border border-outline-variant bg-surface px-3 py-2 text-on-surface text-xs focus:border-primary focus:outline-none"
                          />
                        </div>
                      </div>

                      {tokos.length > 1 && (
                        <div className="flex flex-col gap-1">
                          <label htmlFor="order-toko" className="text-xs font-semibold text-on-surface">
                            Pilih Cabang / Dapur
                          </label>
                          <CustomSelect
                            ariaLabel="Pilih Cabang / Dapur"
                            value={orderForm.toko_id}
                            onChange={(val) =>
                              setOrderForm({ ...orderForm, toko_id: val })
                            }
                            triggerClassName="h-9 rounded-xl border-outline-variant bg-surface text-xs text-on-surface"
                            options={[
                              { value: '', label: 'Otomatis sesuai menu' },
                              ...tokos.map((t) => ({
                                value: String(t.id),
                                label: t.nama_toko,
                              })),
                            ]}
                          />
                        </div>
                      )}

                      <div className="flex flex-col gap-1">
                        <label htmlFor="order-alamat" className="text-xs font-semibold text-on-surface">
                          Alamat Pengiriman
                        </label>
                        <input
                          id="order-alamat"
                          type="text"
                          value={orderForm.alamat_pengiriman}
                          onChange={(e) =>
                            setOrderForm({ ...orderForm, alamat_pengiriman: e.target.value })
                          }
                          placeholder="Alamat lengkap lokasi acara..."
                          className="rounded-xl border border-outline-variant bg-surface px-3 py-2 text-on-surface text-xs focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label htmlFor="cart-notes" className="text-xs font-semibold text-on-surface">
                          Catatan Pesanan (Opsional)
                        </label>
                        <textarea
                          id="cart-notes"
                          rows={2}
                          value={cartNotes}
                          onChange={(e) => setCartNotes(e.target.value)}
                          placeholder="Contoh: Level pedas sedang, tanpa kacang..."
                          className="rounded-xl border border-outline-variant bg-surface px-3 py-2 text-on-surface text-xs focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              {!orderSuccess && (
                <div className="p-6 border-t border-outline-variant bg-surface-container-low flex flex-col gap-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-on-surface-variant">
                      Total Pesanan
                    </span>
                    <span className="font-headline text-xl font-bold text-primary tabular-nums">
                      {formatRupiah(totalPrice)}
                    </span>
                  </div>
                  <button
                    type="submit"
                    disabled={cart.length === 0 || orderSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary disabled:opacity-50 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-base" aria-hidden="true">
                      send
                    </span>
                    <span>{orderSubmitting ? 'Mengirim Pesanan...' : 'Kirim Pesanan'}</span>
                  </button>
                </div>
              )}
            </form>
          </aside>
        </>
      )}

      {/* Reservation Modal */}
      {reservationOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-charcoal/60 p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReservationOpen(false);
          }}
        >
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant max-w-md w-full p-6 lg:p-8 shadow-lg flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <h2
                id="modal-title"
                className="font-headline text-2xl font-semibold text-on-surface"
              >
                Reservasi Meja
              </h2>
              <button
                type="button"
                onClick={() => setReservationOpen(false)}
                aria-label="Tutup dialog"
                className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <form onSubmit={submitReservation} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="res-name"
                  className="text-xs font-semibold text-on-surface"
                >
                  Nama Lengkap
                </label>
                <input
                  id="res-name"
                  type="text"
                  required
                  value={resForm.name}
                  onChange={(e) => setResForm({ ...resForm, name: e.target.value })}
                  placeholder="Contoh: Ratna Anggraini"
                  className="rounded-xl border border-outline-variant bg-surface px-3 py-2.5 text-on-surface text-sm focus:border-primary focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="res-date"
                    className="text-xs font-semibold text-on-surface"
                  >
                    Tanggal
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    required
                    value={resForm.date}
                    onChange={(e) => setResForm({ ...resForm, date: e.target.value })}
                    className="rounded-xl border border-outline-variant bg-surface px-3 py-2.5 text-on-surface text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="res-guests"
                    className="text-xs font-semibold text-on-surface"
                  >
                    Jumlah Tamu
                  </label>
                  <input
                    id="res-guests"
                    type="number"
                    min="1"
                    max="20"
                    required
                    value={resForm.guests}
                    onChange={(e) =>
                      setResForm({ ...resForm, guests: Number(e.target.value) })
                    }
                    className="rounded-xl border border-outline-variant bg-surface px-3 py-2.5 text-on-surface text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full py-3.5 rounded-full bg-primary text-on-primary text-sm font-semibold hover:bg-secondary transition-colors cursor-pointer"
              >
                Konfirmasi Reservasi
              </button>
            </form>

            {reservationSubmitted && (
              <p className="text-sm text-primary bg-primary-container p-4 rounded-xl">
                Terima kasih! Permintaan reservasi Anda telah kami terima. Tim
                kami akan segera menghubungi Anda melalui WhatsApp.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Gallery Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-dark-charcoal/90 p-6 lg:p-8"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-caption"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightbox(null);
          }}
        >
          <div className="relative max-w-3xl w-full flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Tutup galeri"
              className="self-end w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-lg hover:bg-golden-yellow cursor-pointer"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                close
              </span>
            </button>
            <div className="rounded-2xl overflow-hidden border border-golden-yellow/40 bg-deep-forest-green shadow-2xl">
              <img
                src={lightbox.src}
                alt={lightbox.caption}
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
            <p
              id="lightbox-caption"
              className="font-headline text-lg text-warm-cream text-center"
            >
              {lightbox.caption}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

Landing.layout = (page) => page;
