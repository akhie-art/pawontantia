import { useEffect } from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, Loader2, Lock, Mail, Sparkles } from 'lucide-react';

export default function Login() {
  const { data, setData, post, processing, errors } = useForm({
    email: '',
    password: '',
    remember: false,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    post('/login');
  };

  useEffect(() => {
    document.documentElement.classList.add('portal-root');
    return () => document.documentElement.classList.remove('portal-root');
  }, []);

  return (
    <div className="portal-root min-h-screen bg-[#F7F4EE] flex">
      <Head title="Masuk — Warung Pawon Tantia" />

      {/* Left Editorial Brand Showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-[#173D32] text-[#F7F4EE] p-12 flex-col justify-between">
        <img
          src="/images/hero-banner.webp"
          alt="Hidangan Pawon Tantia"
          className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F2A22] via-[#173D32]/85 to-[#173D32]/70" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#C8943A] to-[#B85C38] flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <p
              className="text-xl font-bold text-white leading-none"
              style={{ fontFamily: "'Playfair', Georgia, serif" }}
            >
              Warung Pawon Tantia
            </p>
            <p className="text-xs text-[#C8943A] font-medium mt-1">
              Culinary Studio &amp; Warung Portal
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-4">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold uppercase tracking-[0.14em] text-[#C8943A]">
            Warisan Rasa Nusantara
          </span>
          <h1
            className="text-4xl font-bold leading-tight text-white"
            style={{ fontFamily: "'Playfair', Georgia, serif" }}
          >
            Kelola dapur, pesanan warung, dan kasir dalam satu ruang kerja.
          </h1>
          <p className="text-sm text-[#D4E2DC] leading-relaxed">
            Pantau jadwal acara, kuota porsi menu, transaksi harian, hingga laporan keuangan secara real-time untuk seluruh tim Pawon Tantia.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#88A99B]">
          © 2026 Warung Pawon Tantia • Wirosari, Jawa Tengah
        </p>
      </div>

      {/* Right Login Form */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center justify-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#C8943A] to-[#B85C38] flex items-center justify-center text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                className="text-2xl font-bold text-[#1E1B18] leading-none"
                style={{ fontFamily: "'Playfair', Georgia, serif" }}
              >
                Warung Pawon Tantia
              </h2>
              <p className="text-xs text-[#B85C38] font-medium mt-0.5">
                Warung &amp; POS Portal
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5DFD3] shadow-[0_8px_30px_rgba(30,27,24,0.06)] p-7 sm:p-9">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#B85C38]">
                Akses Portal Staf
              </p>
              <h2
                className="text-2xl font-bold text-[#1E1B18] mt-1"
                style={{ fontFamily: "'Playfair', Georgia, serif" }}
              >
                Selamat Datang Kembali
              </h2>
              <p className="text-sm text-[#5C554C] mt-1">
                Masukkan akun Anda untuk melanjutkan ke portal.
              </p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                  Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#5C554C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    className="w-full h-11 pl-10 pr-3.5 border border-[#E5DFD3] bg-[#FAF7F2]/60 rounded-xl text-sm text-[#1E1B18] placeholder:text-[#5C554C] focus:bg-white focus:ring-2 focus:ring-[#173D32]/15 focus:border-[#173D32] focus:outline-none transition-colors"
                    placeholder="nama@pawontantia.id"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554C] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#5C554C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    className="w-full h-11 pl-10 pr-3.5 border border-[#E5DFD3] bg-[#FAF7F2]/60 rounded-xl text-sm text-[#1E1B18] placeholder:text-[#5C554C] focus:bg-white focus:ring-2 focus:ring-[#173D32]/15 focus:border-[#173D32] focus:outline-none transition-colors"
                    placeholder="••••••••"
                  />
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-[#B91C1C]">{errors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-sm text-[#5C554C] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.remember}
                    onChange={(e) => setData('remember', e.target.checked)}
                    className="rounded border-[#E5DFD3] text-[#173D32] focus:ring-[#173D32]"
                  />
                  <span>Ingat sesi saya</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full h-11 flex justify-center items-center gap-2 px-4 rounded-xl text-sm font-semibold text-white bg-[#173D32] hover:bg-[#1F5143] focus:outline-none disabled:opacity-50 transition-colors cursor-pointer shadow-sm"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <span>Masuk ke Portal</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

Login.layout = (page) => page;
