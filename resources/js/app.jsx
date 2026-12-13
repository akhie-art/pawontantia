import './bootstrap';
import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import PwaInstallButton from './Components/PwaInstallButton';

const AppLayout = lazy(() => import('./Layouts/AppLayout'));
const appName = import.meta.env.VITE_APP_NAME || 'Warung Pawon Tantia';

createInertiaApp({
  title: (title) => (title ? `${title} - ${appName}` : appName),
  resolve: async (name) => {
    const page = await resolvePageComponent(
      `./Pages/${name}.jsx`,
      import.meta.glob('./Pages/**/*.jsx')
    );
    page.default.layout =
      page.default.layout ||
      ((el) => (
        <Suspense fallback={<div className="min-h-screen bg-[#F7F4EE]" />}>
          <AppLayout>{el}</AppLayout>
        </Suspense>
      ));
    return page;
  },
  setup({ el, App, props }) {
    createRoot(el).render(
      <>
        <App {...props} />
        <PwaInstallButton />
      </>
    );
  },
  progress: {
    color: '#173D32',
  },
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
