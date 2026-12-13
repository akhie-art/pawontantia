import Dashboard from './Pages/Dashboard';
import Barang from './Pages/Barang';
import Penjualan from './Pages/Penjualan';
import LaporanPenjualan from './Pages/LaporanPenjualan';
import LaporanFakturPenjualan from './Pages/LaporanFakturPenjualan';

export const routes = [
  { name: 'Dashboard', component: Dashboard },
  { name: 'Barang', component: Barang },
  { name: 'Penjualan', component: Penjualan },
  { name: 'LaporanPenjualan', component: LaporanPenjualan },
  { name: 'LaporanFakturPenjualan', component: LaporanFakturPenjualan },
];