/**
 * ESC/POS Thermal Printer helper using Browser Web Bluetooth (BLE)
 * with paired device metadata persisted in localStorage.
 */

const ESC = 0x1b;
const GS = 0x1d;
export const BLE_STORAGE_KEY = 'pawon_ble_printer';

function encodeText(str) {
  return new TextEncoder().encode(str);
}

function concatBytes(arrays) {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.length;
  }
  return out;
}

function formatRupiah(num) {
  return 'Rp ' + Number(num ?? 0).toLocaleString('id-ID');
}

function padLine(left, right, width = 32) {
  const l = String(left);
  const r = String(right);
  const space = Math.max(1, width - l.length - r.length);
  return encodeText(l + ' '.repeat(space) + r + '\n');
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildEscPosReceipt(receipt) {
  const chunks = [];
  chunks.push(new Uint8Array([ESC, 0x40])); // Init
  chunks.push(new Uint8Array([ESC, 0x61, 0x01])); // Center
  chunks.push(new Uint8Array([ESC, 0x45, 0x01])); // Bold on
  chunks.push(encodeText((receipt.toko_nama || 'Pawon Tantia') + '\n'));
  chunks.push(new Uint8Array([ESC, 0x45, 0x00])); // Bold off
  if (receipt.toko_alamat) {
    chunks.push(encodeText(receipt.toko_alamat + '\n'));
  }
  if (receipt.toko_nomor) {
    chunks.push(encodeText(`Telp/WA: ${receipt.toko_nomor}\n`));
  }
  chunks.push(encodeText('================================\n'));

  chunks.push(new Uint8Array([ESC, 0x61, 0x00])); // Left
  chunks.push(padLine('No. Nota', receipt.kode_transaksi || '-'));
  chunks.push(padLine('Tanggal', receipt.created_at || '-'));
  chunks.push(padLine('Kasir', receipt.kasir_nama || 'Kasir'));
  chunks.push(padLine('Pelanggan', receipt.nama_pelanggan || 'Umum'));
  chunks.push(padLine('Metode', receipt.metode_pembayaran || 'Tunai'));
  chunks.push(encodeText('--------------------------------\n'));
  chunks.push(padLine('MENU / QTY x HARGA', 'SUBTOTAL'));
  chunks.push(encodeText('--------------------------------\n'));

  for (const it of receipt.items || []) {
    chunks.push(encodeText(`${it.nama_barang}\n`));
    chunks.push(padLine(`  ${it.qty} x ${formatRupiah(it.harga)}`, formatRupiah(it.subtotal)));
  }

  chunks.push(encodeText('--------------------------------\n'));
  chunks.push(padLine('Subtotal', formatRupiah(receipt.subtotal ?? receipt.grand_total)));
  if (Number(receipt.diskon) > 0) {
    chunks.push(padLine('Diskon', `-${formatRupiah(receipt.diskon)}`));
  }
  if (Number(receipt.ongkir) > 0) {
    chunks.push(padLine('Ongkir', `+${formatRupiah(receipt.ongkir)}`));
  }
  chunks.push(new Uint8Array([ESC, 0x45, 0x01]));
  chunks.push(padLine('TOTAL BAYAR', formatRupiah(receipt.grand_total)));
  chunks.push(new Uint8Array([ESC, 0x45, 0x00]));
  chunks.push(padLine('Dibayar', formatRupiah(receipt.uang_customer)));
  chunks.push(padLine('Kembali', formatRupiah(receipt.kembalian)));

  chunks.push(encodeText('================================\n'));
  chunks.push(new Uint8Array([ESC, 0x61, 0x01]));
  chunks.push(encodeText('Terima kasih telah memesan\n'));
  chunks.push(encodeText('di Pawon Tantia\n\n\n\n'));
  chunks.push(new Uint8Array([GS, 0x56, 0x42, 0x00]));

  return concatBytes(chunks);
}

const BLE_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
];

async function resolveWritableCharacteristic(device) {
  const server = device.gatt.connected ? device.gatt : await device.gatt.connect();
  const services = await server.getPrimaryServices();

  const sorted = [...services].sort((a, b) => {
    const ai = BLE_SERVICE_UUIDS.indexOf(a.uuid);
    const bi = BLE_SERVICE_UUIDS.indexOf(b.uuid);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });

  for (const service of sorted) {
    const chars = await service.getCharacteristics();
    const preferred =
      chars.find((c) => c.properties.write) ||
      chars.find((c) => c.properties.writeWithoutResponse);
    if (preferred) {
      return { device, characteristic: preferred };
    }
  }
  throw new Error('Karakteristik cetak tidak ditemukan pada perangkat Bluetooth ini.');
}

export function getSavedBluetoothPrinter() {
  try {
    const raw = localStorage.getItem(BLE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveBluetoothPrinter(device) {
  const data = {
    id: device.id,
    name: device.name || 'Printer Thermal Bluetooth',
    pairedAt: new Date().toISOString(),
  };
  localStorage.setItem(BLE_STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function clearSavedBluetoothPrinter() {
  localStorage.removeItem(BLE_STORAGE_KEY);
}

export async function connectBluetoothPrinter(preferredName = null) {
  if (!('bluetooth' in navigator)) {
    throw new Error('Browser tidak mendukung Web Bluetooth. Gunakan Chrome/Edge di desktop atau Android.');
  }
  const options =
    preferredName && preferredName !== 'Printer Thermal Bluetooth'
      ? { filters: [{ name: preferredName }], optionalServices: BLE_SERVICE_UUIDS }
      : { acceptAllDevices: true, optionalServices: BLE_SERVICE_UUIDS };

  let device;
  try {
    device = await navigator.bluetooth.requestDevice(options);
  } catch (err) {
    // If filtered request fails or user wants any device, retry without filter if not cancelled
    if (options.filters && err.name !== 'NotFoundError') {
      device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: BLE_SERVICE_UUIDS,
      });
    } else {
      throw err;
    }
  }

  const connection = await resolveWritableCharacteristic(device);
  const saved = saveBluetoothPrinter(device);
  return { ...connection, saved };
}

export async function reconnectSavedBluetoothPrinter(saved) {
  if (!saved?.id || !('bluetooth' in navigator) || typeof navigator.bluetooth.getDevices !== 'function') {
    return null;
  }
  const devices = await navigator.bluetooth.getDevices();
  const match =
    devices.find((d) => d.id === saved.id) ||
    devices.find((d) => saved.name && d.name === saved.name);
  if (!match) return null;

  try {
    return await resolveWritableCharacteristic(match);
  } catch {
    // Some OSes require a brief advertisement scan before gatt.connect() after reload
    if (typeof match.watchAdvertisements === 'function') {
      try {
        const abort = new AbortController();
        await new Promise((resolve) => {
          const timer = setTimeout(() => {
            abort.abort();
            resolve();
          }, 2500);
          match.addEventListener(
            'advertisementreceived',
            () => {
              clearTimeout(timer);
              abort.abort();
              resolve();
            },
            { once: true }
          );
          match.watchAdvertisements({ signal: abort.signal }).catch(() => resolve());
        });
        return await resolveWritableCharacteristic(match);
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function writeEscPosToBluetooth(connOrChar, receipt) {
  let characteristic = connOrChar?.characteristic || connOrChar;
  const device = connOrChar?.device;

  if (device && !device.gatt.connected) {
    const reconnected = await resolveWritableCharacteristic(device);
    characteristic = reconnected.characteristic;
  }

  if (!characteristic) {
    throw new Error('Printer Bluetooth belum terhubung.');
  }

  const bytes = buildEscPosReceipt(receipt);
  const chunkSize = 20;
  const useAckWrite = Boolean(characteristic.properties.write);
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.slice(i, i + chunkSize);
    if (useAckWrite) {
      await characteristic.writeValue(slice);
      await sleep(20);
    } else {
      await characteristic.writeValueWithoutResponse(slice);
      await sleep(55);
    }
  }
}
