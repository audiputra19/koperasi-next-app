"use client";

import { useBoleh } from "@/src/context/HakAksesContext";
import { useKasirStore } from "@/src/store/useKasirStore";
import { DaftarPelanggan } from "@/src/types/menu";
import { Button } from "../ui/Button";
import { Autocomplete } from "../ui/AutoComplete";
import moment from "moment-timezone";
import { SessionPayload } from "@/src/types/auth";
import { ArrowRight, CalendarDays, Keyboard, UserRound } from "lucide-react";

interface StepInputPelangganProps {
    dataPelanggan: DaftarPelanggan[];
    session: SessionPayload | null;
    isEditMode?: boolean; // saat edit tidak langsung fokus ke pencarian
}

export function StepInputPelanggan({ dataPelanggan, isEditMode = false }: StepInputPelangganProps) {
    const { listPelanggan, setListPelanggan, nextStep, dateKasir, setDateKasir } = useKasirStore();

    const tanggalValue = moment(dateKasir).tz("Asia/Jakarta").format("YYYY-MM-DD");
    // ubah tanggal transaksi sesuai izin (Pengaturan → Hak Akses), Admin selalu boleh
    const bolehUbahTanggal = useBoleh()("kasir.ubahTanggal");

    return (
        <div className="max-w-xl mx-auto rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <UserRound size={20} />
                </span>
                <div className="min-w-0">
                    <h3 className="text-lg font-bold">Pilih Pelanggan</h3>
                    <p className="text-xs text-base-content/60">Setelah dipilih, langsung lanjut ke input barang.</p>
                </div>
            </div>

            {bolehUbahTanggal && (
            <div className="flex flex-col gap-1.5">
                <label className="flex items-center gap-1.5 text-sm font-medium text-base-content/60">
                    <CalendarDays size={15} /> Tanggal Transaksi
                </label>
                <input
                    type="date"
                    className="input w-full rounded-lg"
                    value={tanggalValue}
                    onChange={(e) => {
                        if (!e.target.value) return;
                        // pertahankan jam saat ini, hanya ganti tanggalnya
                        const jamSekarang = moment(dateKasir).tz("Asia/Jakarta").format("HH:mm:ss");
                        const tanggalBaru = `${e.target.value} ${jamSekarang}`;
                        setDateKasir(tanggalBaru);
                    }}
                />
            </div>
            )}

            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-base-content/60">Cari Pelanggan</label>
                <Autocomplete
                    options={dataPelanggan}
                    placeholder="Ketik nama atau kode pelanggan..."
                    selectedValue={""}
                    valueKey="kode"
                    labelKey="nama"
                    autoFocus={!isEditMode}
                    onSelect={(pelanggan) => {
                        setListPelanggan({
                            kodePelanggan: pelanggan.kode,
                            namaPelanggan: pelanggan.nama,
                            sumberPelanggan: pelanggan.sumber
                        });
                        // langsung ke langkah input barang
                        nextStep();
                    }}
                />
                <p className="flex items-center gap-1.5 text-[11px] text-base-content/50">
                    <Keyboard size={13} /> Gunakan ↑ ↓ lalu Enter untuk memilih tanpa mouse
                </p>
            </div>

            {listPelanggan?.kodePelanggan && (
                <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 font-bold text-primary-content">
                        {String(listPelanggan.namaPelanggan ?? "?").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Pelanggan terpilih</div>
                        <div className="truncate text-sm font-semibold">{listPelanggan.namaPelanggan}</div>
                        <div className="truncate text-xs text-base-content/50">{listPelanggan.kodePelanggan}</div>
                    </div>
                </div>
            )}

            <Button
                variant="primary"
                onClick={nextStep}
                disabled={!listPelanggan?.kodePelanggan}
                className="w-full flex gap-2 rounded-xl h-11 disabled:bg-base-300"
            >
                Lanjut ke Input Barang <ArrowRight size={18} />
            </Button>
        </div>
    );
}
