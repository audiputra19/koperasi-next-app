import { kalauGagal } from "@/src/lib/apiClient";
import { BonKoperasiService } from "@/src/features/bonKoperasi/bonKoperasi.service";
import { hitungRekapTagihan } from "@/src/features/laporan/rekapTagihan";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { BarisBonKoperasi } from "@/src/types/bonKoperasi";
import moment from "moment-timezone";
import BonKoperasiClient from "./BonKoperasiClient";

interface PageProps {
    searchParams: Promise<{ bulan?: string }>;
}

// Bon Koperasi: total potongan koperasi per karyawan per bulan (= NET Rekap Tagihan) → dikirim ke payroll untuk slip gaji.
// Menggantikan upload CSV di sistem lama. Kirim/hapus = izin bon.kirim.
export default async function BonKoperasiPage({ searchParams }: PageProps) {
    const params = await searchParams;
    const pengaturan = await PengaturanService.getPengaturan();

    // bawaan: periode terakhir yang sudah selesai (tanggal reset 21: mulai tanggal 21 → bulan ini, sebelumnya → bulan lalu)
    const sekarang = moment().tz("Asia/Jakarta");
    const tglReset = Number(pengaturan.data.tanggalResetLimit) || 21;
    const bulanBawaan = (tglReset > 1 && sekarang.date() >= tglReset ? sekarang : sekarang.clone().subtract(1, "month")).format("YYYY-MM");
    const bulan = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.bulan ?? "") ? String(params.bulan) : bulanBawaan;

    const [rekap, payroll] = await Promise.all([
        hitungRekapTagihan(bulan, pengaturan.data),
        BonKoperasiService.getBonPayroll(bulan).catch(kalauGagal(null)),
    ]);
    // pengaturan gagal dibaca = simpanan wajib jadi 0
    const gagal = pengaturan.terakhirDiubah ? rekap.gagal : ["pengaturan", ...rekap.gagal];

    const peta = new Map<string, BarisBonKoperasi>();
    for (const b of rekap.data.baris) {
        if (!b.karyawan) continue; // pelanggan umum tidak digaji
        peta.set(b.kode, {
            kode: b.kode,
            nama: b.nama,
            rincian: [
                { nama: "Bon", nilai: b.bon },
                { nama: "Pulsa", nilai: b.pulsa },
                { nama: "Kasbon", nilai: b.kasbon },
                { nama: "Pinjaman Sukarela", nilai: b.pinjamanSukarela },
                { nama: "Kredit Barang", nilai: b.kbAngsuran },
                ...Object.entries(b.titipan).map(([nama, nilai]) => ({ nama, nilai })),
                { nama: "Simpanan Sukarela", nilai: b.sukarela },
                { nama: "Wajib", nilai: b.wajib },
            ].filter((r) => r.nilai > 0),
            kopsa: Math.round(b.net),
            payroll: null,
            payrollLalu: null,
        });
    }
    for (const p of payroll?.data ?? []) {
        const b = peta.get(p.kode) ?? { kode: p.kode, nama: p.nama || p.kode, rincian: [], kopsa: 0, payroll: null, payrollLalu: null };
        peta.set(p.kode, { ...b, payroll: p.jumlah, payrollLalu: p.jumlahLalu });
    }
    const baris = [...peta.values()].sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));

    return (
        <main className="p-5 w-full flex justify-center">
            <BonKoperasiClient
                key={`${bulan}-${baris.map((b) => b.payroll ?? "").join(",")}`}
                bulan={bulan}
                bulanBawaan={bulanBawaan}
                belanjaDari={rekap.data.belanjaDari}
                belanjaSampai={rekap.data.belanjaSampai}
                periodeSelesai={sekarang.format("YYYY-MM-DD") > rekap.data.belanjaSampai}
                baris={baris}
                payrollTerbaca={!!payroll}
                gagal={gagal}
            />
        </main>
    );
}
