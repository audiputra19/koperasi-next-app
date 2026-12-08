import { bulanPertamaAngsuran, formatPersen, formatRupiah, hitungSimulasi, namaBulanAngsuran } from "@/src/features/pinjaman/simulasi";
import { cn } from "@/src/lib/cn";
import { JenisPinjaman } from "@/src/types/pinjaman";

interface TabelSimulasiProps {
    jenis: JenisPinjaman;
    jumlah: number;
    lamaAngsuran: number;
    bungaPersen?: number; // pengajuan tersimpan: bagi hasil saat diajukan
    // tanggal acc (atau hari ini untuk perkiraan) → nama bulan tiap angsuran
    tanggalAcuan?: string | Date;
    perkiraan?: boolean; // belum disetujui: bulan masih perkiraan
    terbayar?: number; // jumlah angsuran yang sudah terbayar
    // top up: sisa pokok pinjaman lama dipotong dari pencairan
    potongan?: { noPinjaman: string; sisaPokok: number } | null;
}

// ringkasan + jadwal angsuran per bulan sampai lunas
export default function TabelSimulasi({ jenis, jumlah, lamaAngsuran, bungaPersen, tanggalAcuan, perkiraan, terbayar = 0, potongan }: TabelSimulasiProps) {
    const sim = hitungSimulasi(jenis, jumlah, lamaAngsuran, bungaPersen);
    const bulanPertama = tanggalAcuan ? bulanPertamaAngsuran(tanggalAcuan) : null;

    return (
        <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Jumlah Pinjaman</p>
                    <p className="font-bold break-words">{formatRupiah(jumlah)}</p>
                </div>
                <div className="rounded-xl border border-base-300 p-3">
                    <p className="text-xs text-base-content/60">Bagi Hasil</p>
                    <p className="font-bold">{sim.bungaPersen ? `${formatPersen(sim.bungaPersen)} / bulan` : "Tanpa bagi hasil"}</p>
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

            {potongan && (
                <div className="space-y-1.5 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                    <div className="flex justify-between gap-3">
                        <span className="text-base-content/70">Sisa pokok {potongan.noPinjaman} (dipotong)</span>
                        <span className="shrink-0 font-semibold whitespace-nowrap">− {formatRupiah(potongan.sisaPokok)}</span>
                    </div>
                    <div className="flex justify-between gap-3 border-t border-primary/20 pt-1.5">
                        <span className="font-semibold">Dana Diterima</span>
                        <span className="shrink-0 font-bold whitespace-nowrap text-primary">{formatRupiah(jumlah - potongan.sisaPokok)}</span>
                    </div>
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl bg-linear-to-br from-primary to-blue-400 p-4 text-primary-content shadow-md shadow-primary/25">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider opacity-80">Angsuran per Bulan</p>
                    <p className="text-xs opacity-80">{lamaAngsuran} bulan · pokok {formatRupiah(sim.angsuranPokok)} + bagi hasil {formatRupiah(sim.bungaPerBulan)}</p>
                </div>
                <p className="text-2xl font-black tracking-tight whitespace-nowrap">{formatRupiah(sim.angsuranPerBulan)}</p>
            </div>

            {bulanPertama && (
                <p className="-mb-2 text-xs text-base-content/60">
                    {perkiraan ? "Perkiraan jika disetujui hari ini: angsuran" : "Angsuran"} pertama <b>{namaBulanAngsuran(bulanPertama, 1)}</b>, lunas <b>{namaBulanAngsuran(bulanPertama, lamaAngsuran)}</b>
                    {" "}(acc tgl 1–20 mulai bulan itu, tgl 21 ke atas mulai bulan berikutnya).
                </p>
            )}

            <div className="overflow-x-auto rounded-xl border border-base-300">
                <table className="w-full text-[13px] sm:text-sm">
                    <thead className="bg-base-200 text-[11px] uppercase tracking-wide text-base-content/60">
                        <tr>
                            <th className="px-2 py-2.5 sm:px-3 text-left font-semibold whitespace-nowrap">Bulan</th>
                            <th className="hidden px-2 py-2.5 sm:px-3 text-right font-semibold whitespace-nowrap sm:table-cell">Pokok</th>
                            <th className="hidden px-2 py-2.5 sm:px-3 text-right font-semibold whitespace-nowrap sm:table-cell">Bagi Hasil</th>
                            <th className="px-2 py-2.5 sm:px-3 text-right font-semibold whitespace-nowrap">Angsuran</th>
                            <th className="px-2 py-2.5 sm:px-3 text-right font-semibold whitespace-nowrap">Sisa Pinjaman</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-base-200">
                        {sim.jadwal.map((b) => {
                            const sudah = b.bulanKe <= terbayar;
                            return (
                                <tr key={b.bulanKe} className={cn(sudah && "bg-base-200/50 text-base-content/50")}>
                                    <td className="px-2 py-2 sm:px-3 whitespace-nowrap">
                                        <span className="font-medium">{bulanPertama ? namaBulanAngsuran(bulanPertama, b.bulanKe) : `Ke-${b.bulanKe}`}</span>
                                        {sudah && <span className="ml-1.5 hidden rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary sm:inline">Terbayar</span>}
                                    </td>
                                    <td className="hidden px-2 py-2 sm:px-3 text-right whitespace-nowrap sm:table-cell">{b.pokok.toLocaleString("id-ID")}</td>
                                    <td className="hidden px-2 py-2 sm:px-3 text-right whitespace-nowrap sm:table-cell">{b.bunga.toLocaleString("id-ID")}</td>
                                    <td className="px-2 py-2 sm:px-3 text-right font-semibold whitespace-nowrap">{b.angsuran.toLocaleString("id-ID")}</td>
                                    <td className="px-2 py-2 sm:px-3 text-right whitespace-nowrap">
                                        {b.sisa === 0
                                            ? <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">Lunas</span>
                                            : b.sisa.toLocaleString("id-ID")}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot className="border-t border-base-300 bg-base-200/60 font-bold">
                        <tr>
                            <td className="px-2 py-2.5 sm:px-3">Total</td>
                            <td className="hidden px-2 py-2.5 sm:px-3 text-right whitespace-nowrap sm:table-cell">{jumlah.toLocaleString("id-ID")}</td>
                            <td className="hidden px-2 py-2.5 sm:px-3 text-right whitespace-nowrap sm:table-cell">{sim.totalBunga.toLocaleString("id-ID")}</td>
                            <td className="px-2 py-2.5 sm:px-3 text-right whitespace-nowrap">{sim.totalBayar.toLocaleString("id-ID")}</td>
                            <td className="px-2 py-2.5 sm:px-3" />
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
