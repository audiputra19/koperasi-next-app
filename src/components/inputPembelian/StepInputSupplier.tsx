"use client";

import { usePembelianStore } from "@/src/store/usePembelianStore";
import { DaftarSupplier } from "@/src/types/menu";
import { Button } from "../ui/Button";
import { Autocomplete } from "../ui/AutoComplete";
import { SessionPayload } from "@/src/types/auth";
import moment from "moment-timezone";
import { ArrowRight, CalendarDays, Keyboard, Truck } from "lucide-react";

interface StepInputSupplierProps {
    dataSupplier: DaftarSupplier[];
    session: SessionPayload | null;
    isEditMode?: boolean; // saat edit tidak langsung fokus ke pencarian
}

export function StepInputSupplier({ dataSupplier, session, isEditMode = false }: StepInputSupplierProps) {
    const { listSupplier, setListSupplier, nextStep, datePembelian, setDatePembelian } = usePembelianStore();
    const tanggalValue = moment(datePembelian).tz("Asia/Jakarta").format("YYYY-MM-DD");
    const isAdmin = session?.role === "Admin";

    return (
        <div className="max-w-xl mx-auto rounded-2xl border border-base-300 bg-base-100 p-5 shadow-sm sm:p-6 space-y-5">
            <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Truck size={20} />
                </span>
                <div className="min-w-0">
                    <h3 className="text-lg font-bold">Pilih Supplier</h3>
                    <p className="text-xs text-base-content/60">Setelah dipilih, langsung lanjut ke input barang.</p>
                </div>
            </div>

            {(isAdmin) && (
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
                        const jamSekarang = moment(datePembelian).tz("Asia/Jakarta").format("HH:mm:ss");
                        const tanggalBaru = `${e.target.value} ${jamSekarang}`;
                        setDatePembelian(tanggalBaru);
                    }}
                />
            </div>
            )}

            <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-base-content/60">Cari Supplier</label>
                <Autocomplete
                    options={dataSupplier}
                    placeholder="Ketik nama atau kode supplier..."
                    selectedValue={""}
                    valueKey="kode"
                    labelKey="nama"
                    autoFocus={!isEditMode}
                    onSelect={(Supplier) => {
                        setListSupplier({
                            kodeSupplier: Supplier.kode,
                            namaSupplier: Supplier.nama
                        });
                        // langsung ke langkah input barang
                        nextStep();
                    }}
                />
                <p className="flex items-center gap-1.5 text-[11px] text-base-content/50">
                    <Keyboard size={13} /> Gunakan ↑ ↓ lalu Enter untuk memilih tanpa mouse
                </p>
            </div>

            {listSupplier?.kodeSupplier && (
                <div className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 p-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 font-bold text-primary-content">
                        {String(listSupplier.namaSupplier ?? "?").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">Supplier terpilih</div>
                        <div className="truncate text-sm font-semibold">{listSupplier.namaSupplier}</div>
                        <div className="truncate text-xs text-base-content/50">{listSupplier.kodeSupplier}</div>
                    </div>
                </div>
            )}

            <Button
                variant="primary"
                onClick={nextStep}
                disabled={!listSupplier?.kodeSupplier}
                className="w-full flex gap-2 rounded-xl h-11 disabled:bg-base-300"
            >
                Lanjut ke Input Barang <ArrowRight size={18} />
            </Button>
        </div>
    );
}
