'use client';

import Modal from "@/src/components/ui/Modal";
import { useToast } from "@/src/context/ToastContext";
import { simpanPengguna } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { SessionPayload } from "@/src/types/auth";
import { DaftarPelanggan } from "@/src/types/menu";
import { KeyRound, Search, ShieldCheck, ShieldOff, UserCog, UserPlus, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useKeteranganPeran } from "./AkunSaya";
import FormPengguna from "./FormPengguna";

interface PenggunaPeranProps {
    session: SessionPayload | null;
    daftarKaryawan: DaftarPelanggan[];
}

export const PERAN_PETUGAS = ["Admin", "Kasir", "Pengawas"] as const;

export default function PenggunaPeran({ session, daftarKaryawan }: PenggunaPeranProps) {
    const router = useRouter();
    const { showToast, konfirmasi } = useToast();
    const keteranganPeran = useKeteranganPeran();
    const [cari, setCari] = useState("");
    const [form, setForm] = useState<{ mode: "tambah" | "ubah"; data: DaftarPelanggan | null } | null>(null);
    const [prosesKode, setProsesKode] = useState<string | null>(null);

    const daftarPengguna = useMemo(
        () => daftarKaryawan
            .filter((k) => PERAN_PETUGAS.includes(k.role as typeof PERAN_PETUGAS[number]))
            .sort((a, b) => PERAN_PETUGAS.indexOf(a.role as typeof PERAN_PETUGAS[number]) - PERAN_PETUGAS.indexOf(b.role as typeof PERAN_PETUGAS[number]) || a.nama.localeCompare(b.nama, "id")),
        [daftarKaryawan]
    );
    const kandidat = useMemo(
        () => daftarKaryawan.filter((k) => !PERAN_PETUGAS.includes(k.role as typeof PERAN_PETUGAS[number])),
        [daftarKaryawan]
    );
    const tampil = useMemo(() => {
        const q = cari.trim().toLowerCase();
        if (!q) return daftarPengguna;
        return daftarPengguna.filter((p) => p.nama.toLowerCase().includes(q) || String(p.kode).toLowerCase().includes(q));
    }, [cari, daftarPengguna]);

    const jumlah = (peran: string) => daftarPengguna.filter((p) => p.role === peran).length;

    const cabutAkses = async (p: DaftarPelanggan) => {
        const ok = await konfirmasi({
            judul: "Cabut akses petugas?",
            pesan: `${p.nama} akan kembali menjadi Anggota dan tidak bisa membuka menu ${p.role} lagi. Akunnya tetap bisa dipakai untuk belanja.`,
            teksYa: "Cabut Akses",
            bahaya: true,
        });
        if (!ok) return;
        setProsesKode(String(p.kode));
        try {
            const hasil = await simpanPengguna({ kode: String(p.kode), role: "Anggota" });
            if (hasil.error) {
                showToast(hasil.error, "error");
            } else {
                showToast(`Akses ${p.nama} sudah dicabut.`, "success");
                router.refresh();
            }
        } catch {
            showToast("Gagal terhubung ke server. Periksa koneksi lalu coba lagi.", "error");
        } finally {
            setProsesKode(null);
        }
    };

    return (
        <div className="flex flex-col gap-3">
            {/* ringkasan peran */}
            <div className="grid grid-cols-3 gap-2 @3xl:gap-3">
                {PERAN_PETUGAS.map((peran) => (
                    <div key={peran} className="flex min-w-0 items-start gap-3 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm @3xl:p-4">
                        <span className="hidden h-10 w-10 shrink-0 @3xl:flex items-center justify-center rounded-xl bg-primary/10 text-primary">
                            <ShieldCheck size={20} />
                        </span>
                        <div className="min-w-0">
                            <p className="flex flex-col @3xl:flex-row @3xl:items-baseline @3xl:gap-2">
                                <span className="truncate text-xs font-semibold text-base-content/60 @3xl:text-base @3xl:font-bold @3xl:text-base-content">{peran}</span>
                                <span className="text-lg font-bold @3xl:text-xs @3xl:font-normal @3xl:text-base-content/50">{jumlah(peran)}<span className="hidden @3xl:inline"> orang</span></span>
                            </p>
                            <p className="hidden text-xs text-base-content/60 @3xl:block">{keteranganPeran(peran).menu}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* daftar pengguna */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex flex-col gap-3 border-b border-base-200 p-4 @xl:flex-row @xl:items-center @xl:justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <UsersRound size={18} />
                        </span>
                        <div className="min-w-0">
                            <h2 className="font-bold">Pengguna Aplikasi</h2>
                            <p className="text-xs text-base-content/60">{daftarPengguna.length} petugas · anggota lain cukup diatur di Daftar Pelanggan</p>
                        </div>
                    </div>
                    <div className="flex w-full gap-2 @xl:w-auto">
                        <label className="input h-10 min-w-0 flex-1 rounded-xl @xl:w-60 @xl:flex-none">
                            <Search size={16} className="shrink-0 text-base-content/40" />
                            <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama / ID" className="grow" />
                        </label>
                        <button
                            type="button"
                            onClick={() => setForm({ mode: "tambah", data: null })}
                            className="btn btn-primary h-10 shrink-0 gap-1.5 rounded-xl px-3 sm:px-4"
                        >
                            <UserPlus size={16} /> <span className="hidden min-[400px]:inline">Tambah</span>
                        </button>
                    </div>
                </div>

                {tampil.length === 0 ? (
                    <p className="p-8 text-center text-sm text-base-content/50">
                        {cari ? "Tidak ada pengguna yang cocok." : "Belum ada petugas."}
                    </p>
                ) : (
                    <ul className="divide-y divide-base-200">
                        {tampil.map((p) => {
                            const diriSendiri = String(p.kode) === String(session?.userId);
                            const punyaPassword = Number(p.hasPassword) === 1 || String(p.hasPassword) === "true";
                            return (
                                <li key={p.kode} className="flex items-center gap-3 px-4 py-3">
                                    <div className="flex min-w-0 flex-1 items-center gap-3">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                                            {p.nama.charAt(0).toUpperCase()}
                                        </span>
                                        <div className="min-w-0">
                                            <p className="flex min-w-0 items-center gap-1.5">
                                                <span className="truncate text-sm font-semibold">{p.nama}</span>
                                                {diriSendiri && <span className="shrink-0 rounded-md bg-base-200 px-1.5 py-px text-[10px] font-semibold text-base-content/60">Anda</span>}
                                            </p>
                                            <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-base-content/50">
                                                <span className={cn("badge badge-xs badge-soft shrink-0 sm:hidden", p.role === "Admin" ? "badge-primary" : "badge-ghost")}>{p.role}</span>
                                                <span className="shrink-0 font-mono">ID {p.kode}</span>
                                                {!punyaPassword && <span className="truncate text-warning">· belum ada password</span>}
                                            </p>
                                        </div>
                                    </div>
                                    <span className={cn("badge badge-sm badge-soft hidden shrink-0 sm:inline-flex", p.role === "Admin" ? "badge-primary" : "badge-ghost")}>{p.role}</span>
                                    <div className="flex shrink-0 gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setForm({ mode: "ubah", data: p })}
                                            title="Ubah peran / reset password"
                                            className="btn btn-ghost btn-sm h-9 min-w-9 gap-1.5 rounded-lg px-2 text-xs sm:px-2.5"
                                        >
                                            <UserCog size={15} /> <span className="hidden sm:inline">Ubah</span>
                                        </button>
                                        {!diriSendiri && (
                                            <button
                                                type="button"
                                                onClick={() => cabutAkses(p)}
                                                disabled={prosesKode === String(p.kode)}
                                                title="Cabut akses petugas"
                                                className="btn btn-ghost btn-sm h-9 min-w-9 gap-1.5 rounded-lg px-2 text-xs text-error hover:bg-error/5 sm:px-2.5"
                                            >
                                                <ShieldOff size={15} /> <span className="hidden sm:inline">Cabut</span>
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <Modal
                isOpen={form !== null}
                onClose={() => setForm(null)}
                title={form?.mode === "tambah" ? "Tambah Pengguna" : "Ubah Pengguna"}
                subtitle={form?.mode === "tambah" ? "Beri karyawan akses sebagai petugas" : "Ubah peran atau reset password"}
                icon={form?.mode === "tambah" ? <UserPlus size={20} /> : <KeyRound size={20} />}
                className="max-w-[560px]"
            >
                {form && (
                    <FormPengguna
                        key={`${form.mode}-${form.data?.kode ?? ""}`}
                        mode={form.mode}
                        data={form.data}
                        kandidat={kandidat}
                        session={session}
                        onClose={() => setForm(null)}
                    />
                )}
            </Modal>
        </div>
    );
}
