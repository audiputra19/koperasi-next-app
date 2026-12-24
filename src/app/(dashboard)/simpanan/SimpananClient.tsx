'use client';

import DaftarSaldoSimpananTable from "@/src/components/simpanan/DaftarSaldoSimpananTable";
import DaftarSimpananRutinTable from "@/src/components/simpanan/DaftarSimpananRutinTable";
import DaftarSimpananTable from "@/src/components/simpanan/DaftarSimpananTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { useBoleh } from "@/src/context/HakAksesContext";
import { cn } from "@/src/lib/cn";
import { DaftarPelanggan } from "@/src/types/menu";
import { BulanSimpananRutin, SaldoSimpanan, Simpanan } from "@/src/types/simpanan";
import { CalendarClock, History, PiggyBank, Plus, SquarePen, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormSimpanan from "./FormSimpanan";
import FormUbahSimpanan from "./FormUbahSimpanan";
import RiwayatAnggota from "./RiwayatAnggota";

interface SimpananClientProps {
    tab: "saldo" | "rutin" | "riwayat";
    saldo: SaldoSimpanan[];
    riwayat: Simpanan[];
    rutin: BulanSimpananRutin;
    pelanggan: DaftarPelanggan[];
    tglDari: string;
    tglSampai: string;
    wajibBulanan: number;
}

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

export default function SimpananClient({ tab, saldo, riwayat, rutin, pelanggan, tglDari, tglSampai, wajibBulanan }: SimpananClientProps) {
    const router = useRouter();
    // izin dari Pengaturan → Hak Akses (Admin selalu boleh)
    const bolehKelola = useBoleh()("simpanan.kelola");
    const [formInput, setFormInput] = useState(false);
    const [ubah, setUbah] = useState<Simpanan | null>(null);
    const [lihat, setLihat] = useState<SaldoSimpanan | null>(null);

    const jumlah = (kunci: "pokok" | "wajib" | "sukarela" | "total") => saldo.reduce((s, x) => s + x[kunci], 0);
    const ringkasan = [
        { judul: "Simpanan Pokok", nilai: jumlah("pokok") },
        { judul: "Simpanan Wajib", nilai: jumlah("wajib") },
        { judul: "Simpanan Sukarela", nilai: jumlah("sukarela") },
        { judul: "Total Simpanan", nilai: jumlah("total"), utama: true },
    ];

    const kelasTab = (aktif: boolean) => cn(
        "flex min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:flex-none sm:gap-2 sm:px-4 sm:text-sm",
        aktif
            ? "bg-linear-to-r from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25"
            : "text-base-content/60 hover:bg-base-100 hover:text-base-content"
    );

    const tombolInput = bolehKelola ? (
        <Button className="flex gap-2 whitespace-nowrap" variant="primary" size="sm" onClick={() => setFormInput(true)}>
            <Plus size={18} />
            Input Simpanan
        </Button>
    ) : undefined;

    // bulanRutin: setoran rutin baru → langsung buka daftar bulan mulainya
    const selesai = (bulanRutin?: string) => {
        setFormInput(false);
        setUbah(null);
        if (bulanRutin) router.push(`/simpanan?tab=rutin&bulan=${bulanRutin}`);
        router.refresh();
    };

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:p-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-4 min-w-0">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                                <PiggyBank size={24} />
                            </span>
                            <div className="min-w-0">
                                <h1 className="text-xl font-bold">Simpanan Anggota</h1>
                                <p className="text-sm text-base-content/60">
                                    {saldo.length} anggota · saldo pokok, wajib & sukarela
                                </p>
                            </div>
                        </div>
                        <div role="tablist" className="flex w-full min-w-0 gap-1 rounded-xl bg-base-200 p-1 sm:w-fit sm:shrink-0">
                            <Link href="/simpanan" role="tab" className={kelasTab(tab === "saldo")}>
                                <Wallet size={16} className="max-sm:hidden" /> <span>Saldo<span className="max-sm:hidden"> Anggota</span></span>
                            </Link>
                            <Link href="/simpanan?tab=rutin" role="tab" className={kelasTab(tab === "rutin")}>
                                <CalendarClock size={16} className="max-sm:hidden" /> <span><span className="max-sm:hidden">Setoran </span>Rutin</span>
                            </Link>
                            <Link href="/simpanan?tab=riwayat" role="tab" className={kelasTab(tab === "riwayat")}>
                                <History size={16} className="max-sm:hidden" /> <span>Riwayat<span className="hidden xl:inline"> Transaksi</span></span>
                            </Link>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
                        {ringkasan.map((r) => (
                            <div key={r.judul} className={cn("min-w-0 rounded-xl px-3 py-2.5", r.utama ? "bg-primary/10" : "bg-base-200/60")}>
                                <p className="truncate text-xs text-base-content/60">{r.judul}</p>
                                <p className={cn("truncate text-sm font-bold sm:text-base", r.utama && "text-primary")}>{rupiah(r.nilai)}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {tab === "saldo" ? (
                <DaftarSaldoSimpananTable dataAwal={saldo} onLihat={setLihat} tombolAtas={tombolInput} />
            ) : tab === "rutin" ? (
                <DaftarSimpananRutinTable key={rutin.bulan} dataAwal={rutin.data} bulan={rutin.bulan} onUbah={setUbah} tombolAtas={tombolInput} />
            ) : (
                <DaftarSimpananTable
                    dataAwal={riwayat}
                    tglDari={tglDari}
                    tglSampai={tglSampai}
                    onUbah={setUbah}
                    tombolAtas={tombolInput}
                />
            )}

            <Modal
                isOpen={formInput}
                onClose={() => setFormInput(false)}
                title="Input Simpanan"
                subtitle="Setor atau tarik simpanan, satu atau banyak anggota sekaligus"
                icon={<PiggyBank size={20} />}
                className="max-w-[760px]"
            >
                {formInput && (
                    <FormSimpanan pelanggan={pelanggan} saldo={saldo} wajibBulanan={wajibBulanan} rutinAktif={rutin.aktif} onSuccess={selesai} />
                )}
            </Modal>

            <Modal
                isOpen={!!ubah}
                onClose={() => setUbah(null)}
                title="Ubah Simpanan"
                subtitle={ubah ? `${ubah.noSimpanan} · ${ubah.nama || ubah.kdPelanggan}` : undefined}
                icon={<SquarePen size={20} />}
                className="max-w-[520px]"
            >
                {ubah && <FormUbahSimpanan data={ubah} onSuccess={() => selesai()} />}
            </Modal>

            <Modal
                isOpen={!!lihat}
                onClose={() => setLihat(null)}
                title={lihat?.nama || lihat?.kdPelanggan || "Riwayat"}
                subtitle={lihat ? `ID ${lihat.kdPelanggan} · riwayat simpanan` : undefined}
                icon={<History size={20} />}
                className="max-w-[760px]"
            >
                {lihat && <RiwayatAnggota saldo={lihat} />}
            </Modal>
        </div>
    );
}
