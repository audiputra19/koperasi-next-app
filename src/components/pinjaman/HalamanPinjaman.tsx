import { kalauGagal } from "@/src/lib/apiClient";
import { PengaturanService } from "@/src/features/pengaturan/pengaturan.service";
import { PinjamanService } from "@/src/features/pinjaman/pinjaman.service";
import { INFO_JENIS } from "@/src/features/pinjaman/simulasi";
import { bolehAksi } from "@/src/lib/roleAccess";
import { getSession } from "@/src/lib/session";
import { JenisPinjaman } from "@/src/types/pinjaman";
import PinjamanClient from "./PinjamanClient";

// isi halaman Kredit Barang, Kasbon & Sukarela (server). Admin (izin pinjaman.proses) melihat semua pengajuan,
// role lain hanya pengajuannya sendiri.
export default async function HalamanPinjaman({ jenis }: { jenis: JenisPinjaman }) {
    const [session, hakAkses, pengaturan] = await Promise.all([getSession(), PengaturanService.getHakAkses(), PengaturanService.getPengaturan()]);
    const kode = String(session?.userId ?? "-");
    const isPetugas = bolehAksi(session?.role, "pinjaman.proses", hakAkses);

    // milik sendiri (semua jenis); data karyawan (status, divisi, tahun masuk) dari payroll
    const kosong = { statusKaryawan: "", divisi: "", tahunMasuk: "" };
    const [milikSaya, semua, dataPayroll] = await Promise.all([
        PinjamanService.getDaftarPinjaman({ kdPelanggan: kode }).catch(kalauGagal([])),
        isPetugas ? PinjamanService.getDaftarPinjaman({ jenis }).catch(kalauGagal([])) : Promise.resolve([]),
        PinjamanService.getDataKaryawan(kode).catch(kalauGagal(kosong)),
    ]);
    // yang kosong di payroll: isian pengajuan terakhir (pemohon mengisi sendiri)
    const terakhir = milikSaya[0];
    // ditutup sementara di Pengaturan → Aturan Transaksi
    const pesanTutup = pengaturan.data.pinjamanTutup.split(",").includes(jenis)
        ? pengaturan.data.pesanTutupPinjaman || `Pengajuan ${INFO_JENIS[jenis].nama} sedang ditutup sementara.`
        : null;

    return (
        <main className="p-5 w-full flex justify-center">
            <PinjamanClient
                jenis={jenis}
                nama={session?.nama ?? ""}
                kode={kode}
                isPetugas={isPetugas}
                daftarPinjaman={isPetugas ? semua : milikSaya.filter((p) => p.jenis === jenis)}
                pinjamanSaya={milikSaya.filter((p) => p.jenis === jenis)}
                role={session?.role ?? ""}
                pesanTutup={pesanTutup}
                dataPayroll={dataPayroll}
                dataTerakhir={terakhir ? { statusKaryawan: terakhir.statusKaryawan, divisi: terakhir.divisi, tahunMasuk: terakhir.tahunMasuk } : kosong}
            />
        </main>
    );
}
