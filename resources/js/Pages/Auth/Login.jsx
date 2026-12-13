import { Head, useForm } from '@inertiajs/react';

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

  return (
    <div className="min-h-screen bg-[#F6FAF8] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <Head title="Masuk" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-[12px] bg-[#E7F3EF] flex items-center justify-center border border-[#D5DDD9]">
            <i className="bi bi-basket-fill text-3xl text-[#00655A]"></i>
          </div>
        </div>
        <h2
          className="mt-5 text-center text-3xl font-bold text-[#181D1B]"
          style={{ fontFamily: "'Red Hat Text', sans-serif" }}
        >
          Pawon Tantia
        </h2>
        <p className="mt-2 text-center text-sm text-[#3E4946]">
          Masuk ke sistem manajemen catering &amp; kasir
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 rounded-[12px] border border-[#D5DDD9] sm:px-10">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#181D1B] mb-1.5">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D5DDD9] rounded-[8px] text-sm text-[#181D1B] placeholder:text-[#6E7976] focus:ring-2 focus:ring-[#00655A]/20 focus:border-[#00655A] focus:outline-none"
                placeholder="nama@contoh.com"
              />
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#181D1B] mb-1.5">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={data.password}
                onChange={(e) => setData('password', e.target.value)}
                className="w-full px-3.5 py-2.5 border border-[#D5DDD9] rounded-[8px] text-sm text-[#181D1B] placeholder:text-[#6E7976] focus:ring-2 focus:ring-[#00655A]/20 focus:border-[#00655A] focus:outline-none"
                placeholder="••••••••"
              />
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>
              )}
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center space-x-2 text-sm text-[#3E4946] cursor-pointer">
                <input
                  type="checkbox"
                  checked={data.remember}
                  onChange={(e) => setData('remember', e.target.checked)}
                  className="rounded border-[#D5DDD9] text-[#00655A] focus:ring-[#00655A]"
                />
                <span>Ingat saya</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={processing}
              className="w-full flex justify-center items-center py-2.5 px-4 border border-transparent rounded-[8px] text-sm font-semibold text-white bg-[#00655A] hover:bg-[#005249] focus:outline-none disabled:opacity-50 transition-colors cursor-pointer"
            >
              {processing ? (
                <>
                  <i className="bi bi-arrow-repeat animate-spin mr-2"></i>
                  Memproses...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right mr-2"></i>
                  Masuk
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

Login.layout = (page) => page;
