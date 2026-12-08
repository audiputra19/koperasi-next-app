import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import { JenisPinjaman } from "@/src/types/pinjaman";
import PinjamanClient from "./PinjamanClient";

// isi halaman Simpan Pinjam & Kredit Barang (server). Admin (izin pinjaman.proses) melihat semua pengajuan,
// role lain hanya pengajuannya sendiri.
export default async function HalamanPinjaman({ jenis }: { jenis: JenisPinjaman }) {
    const [session, hakAkses] = await Promise.all([getSession(), PengaturanService.getHakAkses()]);
    const kode = String(session?.userId ?? "-");
    const isPetugas = bolehAksi(session?.role, "pinjaman.proses", hakAkses);

    // milik sendiri (semua jenis) untuk mengisi data pemohon dari pengajuan terakhir
    const [milikSaya, semua] = await Promise.all([
        PinjamanService.getDaftarPinjaman({ kdPelanggan: kode }).catch(() => []),
        isPetugas ? PinjamanService.getDaftarPinjaman({ jenis }).catch(() => []) : Promise.resolve([]),
    ]);
    const terakhir = milikSaya[0];

    return (
        <main className="p-5 w-full flex justify-center">
            <PinjamanClient
                jenis={jenis}
                nama={session?.nama ?? ""}
                kode={kode}
                isPetugas={isPetugas}
                daftarPinjaman={isPetugas ? semua : milikSaya.filter((p) => p.jenis === jenis)}
                dataTerakhir={terakhir ? { statusKaryawan: terakhir.statusKaryawan, divisi: terakhir.divisi, tahunMasuk: terakhir.tahunMasuk } : null}
            />
        </main>
    );
}
