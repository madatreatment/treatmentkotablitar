import { ArrowRight, MapPin } from 'lucide-react';
import { DeliverySettings, PageId } from '../types';
import { formatRupiah } from '../lib/format';
import { SafeImage } from './SafeImage';

interface HomecareViewProps {
  settings: DeliverySettings;
  onNavigate: (page: PageId) => void;
}

const STEPS = [
  {
    num: '01',
    title: 'Pilih Treatment & Jadwal',
    desc: 'Tentukan layanan satuan atau paket hemat, lalu pilih tanggal serta jam kunjungan yang masih tersedia.',
  },
  {
    num: '02',
    title: 'Tulis Alamat Lengkap',
    desc: 'Cukup masukkan alamat rumah lengkap beserta RT/RW dan patokan terdekat agar terapis mudah menemukan lokasi Anda.',
  },
  {
    num: '03',
    title: 'Cek Referral & Rincian',
    desc: 'Masukkan kode referral jika ada untuk potongan harga. Ongkir kunjungan akan dikonfirmasi melalui WhatsApp sesuai alamat.',
  },
  {
    num: '04',
    title: 'Konfirmasi & Nikmati Sesi',
    desc: 'Simpan kode booking unik lalu teruskan ringkasan jadwal ke WhatsApp resmi area layanan Anda.',
  },
];

export function HomecareView({ settings, onNavigate }: HomecareViewProps) {
  return (
    <div className="editorial-fade-in max-w-7xl mx-auto px-6 sm:px-8 py-14 lg:py-20 space-y-20">
      {/* Split Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
            Layanan Homecare
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#4B2B1E] leading-[1.06]">
            Pengalaman Perawatan Tenang di Rumah Anda
          </h1>
          <p className="text-[15.5px] leading-[1.75] text-[#4B2B1E]/80">
            Tidak perlu menghadapi macet atau menunggu antrean. Cukup jadwalkan kunjungan dari HP,
            periksa jarak rute dari titik layanan area Blitar dan sekitarnya,
            dan nikmati waktu istirahat terbaik di ruang favorit Anda.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('booking')}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 text-sm font-semibold text-white bg-[#B6382B] hover:bg-[#962C21] rounded-full transition-colors cursor-pointer"
            >
              <span>Booking Now</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-[28px] overflow-hidden bg-[#F4E1D1]">
            <SafeImage
              src="/src/assets/images/treatment_massage_kepala_1798099511496.jpg"
              alt="Persiapan layanan homecare MADA TREATMENT di rumah"
              className="w-full h-full object-cover"
              fallbackLabel="Homecare Service"
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="pt-14 border-t border-[#D8B84E]/40">
        <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E] mb-10">
          Cara Kerja Layanan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {STEPS.map((s) => (
            <div key={s.num} className="space-y-2.5 pt-4 border-t border-[#4B2B1E]/15">
              <p className="font-mono text-xs font-semibold text-[#B6382B]">{s.num}.</p>
              <h3 className="font-serif text-2xl font-medium text-[#4B2B1E]">{s.title}</h3>
              <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Coverage & Pricing Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-4">
          <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#765546]">
            Area Jangkauan &amp; Ongkir
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#4B2B1E]">
            Tarif Transparan Berdasarkan Jarak Rute
          </h2>
          <p className="text-sm text-[#4B2B1E]/75 leading-relaxed">
            Area pelayanan mencakup <span className="font-medium">{settings.serviceAreas.join(', ')}</span>.
            Ongkir kunjungan dihitung transparan berdasarkan jarak dari titik layanan ke alamat Anda.
          </p>
          <div className="pt-2 flex items-start gap-2.5 text-xs text-[#765546]">
            <MapPin className="w-4 h-4 text-[#B6382B] shrink-0 mt-0.5" aria-hidden="true" />
            <span>{settings.originAddress}</span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#D8B84E]/45 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D8B84E]/40 bg-[#FFF8F1] text-xs font-semibold uppercase tracking-wider text-[#765546]">
                <th className="py-4 px-6">Rentang Jarak</th>
                <th className="py-4 px-6 text-right">Ongkir Kunjungan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#4B2B1E]/8 text-sm">
              {settings.tiers.map((tier) => (
                <tr key={tier.id}>
                  <td className="py-4 px-6 font-medium text-[#4B2B1E]">{tier.label}</td>
                  <td className="py-4 px-6 text-right font-mono tabular-nums text-[#4B2B1E]">
                    {tier.fee === 0 ? 'Gratis' : formatRupiah(tier.fee)}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#FFF8F1]/60">
                <td className="py-4 px-6 font-medium text-[#B6382B]">
                  Di atas {settings.maxDistanceKm} km
                </td>
                <td className="py-4 px-6 text-right text-xs font-semibold text-[#B6382B]">
                  Di luar jangkauan (Konfirmasi WA)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
