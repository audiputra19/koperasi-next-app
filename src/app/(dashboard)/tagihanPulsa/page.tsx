import { kalauGagal } from "@/src/lib/apiClient";
import { MenuService } from "@/src/features/menu/menu.service";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { TitipanDanaService } from "@/src/features/titipanDana/titipanDana.service";
import { getSession } from "@/src/lib/session";
import { bolehAksi } from "@/src/lib/roleAccess";
import { PENGATURAN_BAWAAN } from "@/src/types/pengaturan";
import moment from "moment-timezone";
import TagihanPulsaClient from "./TagihanPulsaClient";

interface PageProps {
    searchParams: Promise<{ bulan?: string }>;
}

// tagihan pulsa potong gaji, dicatat per transaksi. Simpan/ubah/hapus = izin pulsa.kelola.
export default async function TagihanPulsaPage({ searchParams }: PageProps) {
    const params = await searchParams;
    const [session, hakAkses, pengaturan] = await Promise.all([
        getSession(),
        PengaturanService.getHakAkses(),
        PengaturanService.getPengaturan(),
    ]);

    // bawaan: bulan potongan gaji berjalan (sama dengan Ringkasan): mulai tanggal reset limit → bulan berikutnya
    const sekarang = moment().tz("Asia/Jakarta");
    const tglReset = Number(pengaturan.data.tanggalResetLimit) || 21;
    const bulanBawaan = (tglReset > 1 && sekarang.date() >= tglReset ? sekarang.clone().add(1, "month") : sekarang).format("YYYY-MM");
    const bulan = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.bulan ?? "") ? String(params.bulan) : bulanBawaan;
    const bolehKelola = bolehAksi(session?.role, "pulsa.kelola", hakAkses);

    const [isi, pelanggan] = await Promise.all([
        TitipanDanaService.getTagihanPulsa(bulan).catch(kalauGagal(null)),
        // daftar anggota untuk mencatat transaksi (hanya yang boleh mengelola)
        bolehKelola ? MenuService.getDaftarPelanggan().catch(kalauGagal([])) : Promise.resolve([]),
    ]);

    return (
        <main className="p-5 w-full flex justify-center">
            <TagihanPulsaClient
                key={bulan}
                bulan={bulan}
                bulanBawaan={bulanBawaan}
                tglReset={tglReset}
                isi={isi}
                pelanggan={pelanggan}
                jenisPulsa={(pengaturan.data.jenisPulsa || PENGATURAN_BAWAAN.jenisPulsa).split(",").map((x) => x.trim()).filter(Boolean)}
            />
        </main>
    );
}
