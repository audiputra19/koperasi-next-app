'use client';

import { Button } from "@/src/components/ui/Button";
import { useHakAkses } from "@/src/context/HakAksesContext";
import { useToast } from "@/src/context/ToastContext";
import { gantiPassword } from "@/src/features/auth/action";
import { cn } from "@/src/lib/cn";
import { DAFTAR_AKSI, DAFTAR_MENU, ROLE_DIATUR, punyaMenuAksi } from "@/src/lib/roleAccess";
import { AuthState, SessionPayload } from "@/src/types/auth";
import { RoleDiatur } from "@/src/types/pengaturan";
import { DaftarPelanggan } from "@/src/types/menu";
import { BadgeCheck, CreditCard, Eye, EyeOff, KeyRound, ShieldCheck, Wallet } from "lucide-react";
import PilihTema from "@/src/components/common/PilihTema";
import { useActionState, useEffect, useRef, useState } from "react";

interface AkunSayaProps {
    session: SessionPayload | null;
    akunSaya: DaftarPelanggan | null;
}

// hak akses per peran, mengikuti Pengaturan → Hak Akses (menu & izin aksi yang sedang berlaku)
export function useKeteranganPeran() {
    const hakAkses = useHakAkses();
    return (peran: string) => {
        if (peran === "Admin") return { menu: "Semua menu, termasuk Dashboard, Rugi Laba, dan Pengaturan.", aksi: "Semua aksi." };
        if (!ROLE_DIATUR.includes(peran as RoleDiatur)) return { menu: "-", aksi: "-" };
        const akses = hakAkses[peran as RoleDiatur];
        const menu = DAFTAR_MENU.filter((m) => akses.menu.includes(m.path)).map((m) => m.nama);
        const aksi = DAFTAR_AKSI.filter((a) => akses.aksi.includes(a.id) && punyaMenuAksi(akses.menu, a)).map((a) => a.nama);
        return {
            menu: menu.length ? menu.join(", ") + "." : "Tidak ada menu.",
            aksi: aksi.length ? aksi.join(", ") + "." : "Hanya melihat data.",
        };
    };
}

function KolomPassword({ name, label, autoComplete }: { name: string; label: string; autoComplete: string }) {
    const [tampil, setTampil] = useState(false);
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-base-content/80">{label}</label>
            <label className="input h-11 w-full rounded-xl">
                <input
                    type={tampil ? "text" : "password"}
                    name={name}
                    required
                    className="grow"
                    autoComplete={autoComplete}
                    placeholder="••••••••"
                />
                <button
                    type="button"
                    onClick={() => setTampil((v) => !v)}
                    className="-mr-1 rounded-md p-1 text-base-content/40 transition-colors cursor-pointer hover:text-base-content"
                    aria-label={tampil ? "Sembunyikan password" : "Tampilkan password"}
                >
                    {tampil ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
            </label>
        </div>
    );
}

export default function AkunSaya({ session, akunSaya }: AkunSayaProps) {
    const initialState: AuthState = {};
    const [state, formAction, isPending] = useActionState(gantiPassword, initialState);
    const formRef = useRef<HTMLFormElement>(null);
    const { showToast } = useToast();
    const keteranganPeran = useKeteranganPeran();

    useEffect(() => {
        if (state?.success) {
            showToast(typeof state.success === "string" ? state.success : "Password berhasil diganti.", "success");
            formRef.current?.reset();
        }
        if (state?.error) showToast(state.error, "error");
    }, [state]);

    const nama = session?.nama ?? akunSaya?.nama ?? "-";
    const peran = session?.role ?? "Anggota";
    const limit = Number(akunSaya?.limitBelanja ?? 0);
    const bolehKredit = Number(akunSaya?.kredit) === 1;
    const hakAksesSaya = keteranganPeran(peran);

    return (
        <div className="grid grid-cols-1 gap-3 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @4xl:items-start">
            {/* profil */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex items-center gap-4 p-5">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-primary to-blue-400 text-2xl font-bold text-primary-content shadow-md shadow-primary/25">
                        {nama.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate text-lg font-bold leading-tight">{nama}</p>
                        <p className="truncate font-mono text-xs text-base-content/50">ID {session?.userId}</p>
                        <span className="badge badge-sm badge-soft badge-primary mt-1.5">{peran}</span>
                    </div>
                </div>
                <div className="divide-y divide-base-200 border-t border-base-200 text-sm">
                    <div className="flex items-start gap-3 px-5 py-3">
                        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-base-content/40" />
                        <div className="min-w-0">
                            <p className="text-xs text-base-content/50">Hak akses</p>
                            <p className="font-medium">{hakAksesSaya.menu}</p>
                            <p className="mt-2 text-xs text-base-content/50">Izin aksi</p>
                            <p className="font-medium">{hakAksesSaya.aksi}</p>
                        </div>
                    </div>
                    {akunSaya && (
                        <>
                            <div className="flex items-center gap-3 px-5 py-3">
                                <BadgeCheck size={16} className="shrink-0 text-base-content/40" />
                                <p className="flex-1 text-base-content/60">Status</p>
                                <p className="font-medium">{Number(akunSaya.idKategori) === 1 ? "Anggota Koperasi" : "Non Anggota"}</p>
                            </div>
                            <div className="flex items-center gap-3 px-5 py-3">
                                <Wallet size={16} className="shrink-0 text-base-content/40" />
                                <p className="flex-1 text-base-content/60">Limit belanja</p>
                                <p className="whitespace-nowrap font-medium">{limit > 0 ? `Rp ${limit.toLocaleString("id-ID")}` : "Tanpa limit"}</p>
                            </div>
                            <div className="flex items-center gap-3 px-5 py-3">
                                <CreditCard size={16} className="shrink-0 text-base-content/40" />
                                <p className="flex-1 text-base-content/60">Pembayaran kredit</p>
                                <p className="font-medium">{bolehKredit ? "Diizinkan" : "Tidak"}</p>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3">
            <PilihTema />

            {/* keamanan */}
            <div className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-sm">
                <div className="flex items-center gap-3 border-b border-base-200 px-5 py-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <KeyRound size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-bold">Ganti Password</h2>
                        <p className="text-xs text-base-content/60">Masukkan password lama untuk memastikan ini benar Anda.</p>
                    </div>
                </div>
                <form ref={formRef} action={formAction} className="space-y-4 p-5">
                    <KolomPassword name="passwordLama" label="Password Lama" autoComplete="current-password" />
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <KolomPassword name="passwordBaru" label="Password Baru" autoComplete="new-password" />
                        <KolomPassword name="ulangiPassword" label="Ulangi Password Baru" autoComplete="new-password" />
                    </div>
                    <p className={cn("text-xs text-base-content/50")}>Minimal 6 karakter. Setelah diganti, gunakan password baru saat login berikutnya.</p>
                    <div className="flex justify-end">
                        <Button type="submit" variant="primary" isLoading={isPending} className="h-11 w-full gap-2 rounded-xl sm:w-auto">
                            <KeyRound size={16} /> Simpan Password
                        </Button>
                    </div>
                </form>
            </div>
            </div>
        </div>
    );
}
