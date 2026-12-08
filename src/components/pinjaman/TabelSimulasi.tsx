import { formatPersen, formatRupiah, hitungSimulasi } from "@/src/features/pinjaman/simulasi";
import { JenisPinjaman } from "@/src/types/pinjaman";

interface TabelSimulasiProps {
    jenis: JenisPinjaman;
    jumlah: number;
    lamaAngsuran: number;
    bungaPersen?: number; // pengajuan tersimpan: bunga saat diajukan
}

// ringkasan + jadwal angsuran per bulan sampai lunas
export default function TabelSimulasi({ jenis, jumlah, lamaAngsuran, bungaPersen }: TabelSimulasiProps) {
    const sim = hitungSimulasi(jenis, jumlah, lamaAngsuran, bungaPersen);

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Jumlah Pinjaman</p>
                    <p className="font-bold break-words">{formatRupiah(jumlah)}</p>
                </div>
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Bagi Hasil</p>
                    <p className="font-bold">{formatPersen(sim.bungaPersen)} / bulan</p>
                </div>
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Total Bagi Hasil</p>
                    <p className="font-bold break-words">{formatRupiah(sim.totalBunga)}</p>
                </div>
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Total Bayar</p>
                    <p className="font-bold break-words">{formatRupiah(sim.totalBayar)}</p>
                </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Angsuran per Bulan</p>
                    <p className="text-xs opacity-80">{lamaAngsuran} bulan · pokok {formatRupiah(sim.angsuranPokok)} + bagi hasil {formatRupiah(sim.bungaPerBulan)}</p>
                </div>
                <p className="text-2xl font-black tracking-tight whitespace-nowrap">{formatRupiah(sim.angsuranPerBulan)}</p>
            </div>

            <div className="overflow-hidden rounded-xl border border-base-300">
                <table className="w-full text-sm">
                    <thead className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                        <tr>
                            <th className="px-3 py-2.5 text-center font-semibold whitespace-nowrap">Bulan</th>
                            <th className="hidden px-3 py-2.5 text-right font-semibold whitespace-nowrap sm:table-cell">Pokok</th>
                            <th className="hidden px-3 py-2.5 text-right font-semibold whitespace-nowrap sm:table-cell">Bagi Hasil</th>
                            <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">Angsuran</th>
                            <th className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">Sisa Pinjaman</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                        {sim.jadwal.map((b) => (
                            <tr key={b.bulanKe}>
                                <td className="px-3 py-2 text-center whitespace-nowrap">Ke-{b.bulanKe}</td>
                                <td className="hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell">{b.pokok.toLocaleString("id-ID")}</td>
                                <td className="hidden px-3 py-2 text-right whitespace-nowrap sm:table-cell">{b.bunga.toLocaleString("id-ID")}</td>
                                <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">{b.angsuran.toLocaleString("id-ID")}</td>
                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                    {b.sisa === 0
                                        ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Lunas</span>
                                        : b.sisa.toLocaleString("id-ID")}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                    <tfoot className="border-t border-base-300 bg-base-200/60 font-bold">
                        <tr>
                            <td className="px-3 py-2.5 text-center">Total</td>
                            <td className="hidden px-3 py-2.5 text-right whitespace-nowrap sm:table-cell">{jumlah.toLocaleString("id-ID")}</td>
                            <td className="hidden px-3 py-2.5 text-right whitespace-nowrap sm:table-cell">{sim.totalBunga.toLocaleString("id-ID")}</td>
                            <td className="px-3 py-2.5 text-right whitespace-nowrap">{sim.totalBayar.toLocaleString("id-ID")}</td>
                            <td className="px-3 py-2.5" />
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
