'use client';

import DaftarForkisTable from "@/src/components/forkis/DaftarForkisTable";
import { Button } from "@/src/components/ui/Button";
import Modal from "@/src/components/ui/Modal";
import { useBoleh } from "@/src/context/HakAksesContext";
import { Forkis } from "@/src/types/forkis";
import { CircleAlert, HandHeart, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import FormForkis from "./FormForkis";

interface ForkisClientProps {
    data: Forkis[];
    gagal: boolean;
    karyawan: { kode: string; nama: string }[];
}

export default function ForkisClient({ data, gagal, karyawan }: ForkisClientProps) {
    const router = useRouter();
    const bolehKelola = useBoleh()("forkis.kelola");
    // "baru" = tambah, Forkis = ubah nominal
    const [form, setForm] = useState<Forkis | "baru" | null>(null);
    const total = data.reduce((s, d) => s + d.jumlah, 0);

    return (
        <div className="flex flex-col gap-3 w-full max-w-[1440px]">
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="h-1.5 bg-linear-to-r from-primary to-blue-400" />
                <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="flex min-w-0 items-center gap-4">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-blue-400 text-primary-content shadow-md shadow-primary/25">
                            <HandHeart size={24} />
                        </span>
                        <div className="min-w-0">
                            <h1 className="text-xl font-bold">Potongan Forkis</h1>
                            <p className="text-sm text-base-content/60">Infaq tetap yang dipotong dari gaji setiap bulan</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:shrink-0">
                        <div className="min-w-0 rounded-xl bg-base-200/60 px-3 py-2.5 sm:min-w-[120px]">
                            <p className="text-xs text-base-content/60">Karyawan</p>
                            <p className="text-sm font-bold sm:text-base">{data.length} orang</p>
                        </div>
                        <div className="min-w-0 rounded-xl bg-primary/10 px-3 py-2.5 sm:min-w-[150px]">
                            <p className="text-xs text-base-content/60">Total per Bulan</p>
                            <p className="truncate text-sm font-bold text-primary sm:text-base">Rp {total.toLocaleString("id-ID")}</p>
                        </div>
                    </div>
                </div>
            </div>

            {gagal && (
                <div className="flex items-start gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                    <CircleAlert size={18} className="mt-0.5 shrink-0 text-primary" />
                    Data Forkis gagal dimuat dari payroll. Muat ulang halaman, atau pastikan backend sudah diperbarui.
                </div>
            )}

            <DaftarForkisTable
                dataAwal={data}
                onUbah={setForm}
                tombolAtas={bolehKelola && !gagal ? (
                    <Button className="flex gap-2 whitespace-nowrap" variant="primary" size="sm" onClick={() => setForm("baru")}>
                        <Plus size={18} />
                        Tambah Forkis
                    </Button>
                ) : undefined}
            />

            <Modal
                isOpen={!!form}
                onClose={() => setForm(null)}
                title={form === "baru" ? "Tambah Potongan Forkis" : "Ubah Potongan Forkis"}
                subtitle="Berlaku untuk slip gaji setiap bulan"
                icon={<HandHeart size={20} />}
                className="max-w-[480px]"
            >
                {form && (
                    <FormForkis
                        data={form === "baru" ? null : form}
                        karyawan={karyawan.filter((k) => !data.some((d) => d.kode === k.kode))}
                        onSuccess={() => {
                            setForm(null);
                            router.refresh();
                        }}
                    />
                )}
            </Modal>
        </div>
    );
}
