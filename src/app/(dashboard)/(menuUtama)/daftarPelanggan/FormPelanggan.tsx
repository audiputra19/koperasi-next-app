'use client';

import { useBoleh } from "@/src/context/HakAksesContext";
import { Button } from '@/src/components/ui/Button';
import { useToast } from '@/src/context/ToastContext';
import { editPelanggan } from '@/src/features/menu/pelanggan/action';
import { SessionPayload } from '@/src/types/auth';
import { DaftarPelanggan, MenuState } from '@/src/types/menu';
import { cn } from "@/src/lib/cn";
import { CircleAlert, CircleCheck, Eye, EyeOff, Save } from 'lucide-react';
import { useActionState, useEffect, useState } from 'react';

const MIN_PASSWORD = 6;

interface FormPelangganProps {
    onClose: () => void;
    initialData: DaftarPelanggan | null;
    session: SessionPayload | null;
}

export default function FormPelanggan({ onClose, initialData, session }: FormPelangganProps) {
    const initialState: MenuState = {}
    const [state, formAction, isPending] = useActionState(editPelanggan, initialState);
    const isAnggota = session?.role === "Anggota";
    const isKasir = session?.role === "Kasir";
    // form lengkap (group, role, kredit, limit) sesuai izin Pengaturan → Hak Akses
    const formLengkap = useBoleh()("pelanggan.kelola");
    const { showToast } = useToast();
    // password baru harus diketik 2x (konfirmasi). Anggota wajib mengisi; petugas boleh kosong (password tidak diubah)
    const [password, setPassword] = useState("");
    const [konfirmasi, setKonfirmasi] = useState("");
    const [lihat, setLihat] = useState(false);
    const wajibPassword = !formLengkap;
    const cukupPanjang = password.length >= MIN_PASSWORD;
    const cocok = password !== "" && password === konfirmasi;
    const passwordValid = password === "" ? !wajibPassword : cukupPanjang && cocok;

    useEffect(() => {
        if (state?.success) {
            showToast(typeof state.success === "string" ? state.success : "Berhasil disimpan.", "success");
            onClose();
        }
        if (state?.error) {
            showToast(state.error, "error");
        }
    }, [state]);

    return (
        <form action={formAction} className="space-y-4">
            {formLengkap && (
                <>
                    {/* identitas (tidak bisa diubah) */}
                    <div className="flex items-center gap-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                            {String(initialData?.nama ?? "?").charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">{initialData?.nama}</p>
                            <p className="truncate font-mono text-xs text-base-content/50">ID {initialData?.kode}</p>
                        </div>
                    </div>
                    <input type="hidden" name="id_pelanggan" defaultValue={initialData?.kode} />
                    <input type="hidden" name="nama_pelanggan" defaultValue={initialData?.nama} />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Group Pelanggan</label>
                            <select
                                name="id_kategori"
                                className="select h-11 w-full rounded-xl"
                                defaultValue={initialData?.idKategori}
                            >
                                <option value={1}>Anggota</option>
                                <option value={2}>Non Anggota</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Role</label>
                            <select
                                className="select h-11 w-full rounded-xl"
                                name="role"
                                defaultValue={initialData?.role}
                            >
                                <option value="Anggota">Anggota</option>
                                <option value="Admin">Admin</option>
                                <option value="Kasir">Kasir</option>
                                <option value="Pengawas">Pengawas</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Bisa Kredit?</label>
                            <select
                                className="select h-11 w-full rounded-xl"
                                name="kredit"
                                defaultValue={initialData?.kredit}
                            >
                                <option value={0}>Tidak</option>
                                <option value={1}>Ya</option>
                            </select>
                        </div>
                        {/* limit belanja hanya diatur admin */}
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-base-content/80">Limit Belanja</label>
                            <label className="input h-11 w-full rounded-xl">
                                <span className="text-xs font-semibold text-base-content/40">Rp</span>
                                <input
                                    type="number"
                                    name="limit_belanja"
                                    className="grow"
                                    placeholder="0"
                                    defaultValue={initialData?.limitBelanja ?? 0}
                                />
                            </label>
                            <p className="mt-1 text-[11px] text-base-content/50">0 = tanpa limit</p>
                        </div>
                    </div>
                </>
            )}
            {/* kasir: hanya limit belanja + password (perilaku lama) */}
            {!formLengkap && isKasir && (
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-base-content/80">Limit Belanja</label>
                    <label className="input h-11 w-full rounded-xl">
                        <span className="text-xs font-semibold text-base-content/40">Rp</span>
                        <input
                            type="number"
                            name="limit_belanja"
                            className="grow"
                            placeholder="0"
                            defaultValue={initialData?.limitBelanja ?? 0}
                        />
                    </label>
                </div>
            )}

            <div className="flex flex-col gap-3">
                {formLengkap && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-base-content/60">
                        Password {initialData?.hasPassword ? "· kosongkan jika tidak diubah" : ""}
                    </p>
                )}
                <div>
                    <label htmlFor="password-baru" className="mb-1.5 block text-sm font-medium text-base-content/80">Password baru</label>
                    <div className="relative">
                        <input
                            id="password-baru"
                            type={lihat ? "text" : "password"}
                            name="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="input h-11 w-full rounded-xl pr-11"
                            placeholder={`Minimal ${MIN_PASSWORD} karakter`}
                            autoComplete="new-password"
                            autoFocus={!formLengkap}
                        />
                        <button
                            type="button"
                            onClick={() => setLihat((v) => !v)}
                            aria-label={lihat ? "Sembunyikan password" : "Lihat password"}
                            className="absolute right-1.5 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-base-content/50 hover:bg-base-200 cursor-pointer"
                        >
                            {lihat ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                    {password !== "" && !cukupPanjang && (
                        <p className="mt-1 text-[11px] text-error">Minimal {MIN_PASSWORD} karakter ({password.length}/{MIN_PASSWORD}).</p>
                    )}
                </div>
                <div>
                    <label htmlFor="konfirmasi-password" className="mb-1.5 block text-sm font-medium text-base-content/80">Ulangi password baru</label>
                    <input
                        id="konfirmasi-password"
                        type={lihat ? "text" : "password"}
                        name="konfirmasi_password"
                        value={konfirmasi}
                        onChange={(e) => setKonfirmasi(e.target.value)}
                        className={cn("input h-11 w-full rounded-xl", konfirmasi !== "" && !cocok && "border-error")}
                        placeholder="Ketik ulang password baru"
                        autoComplete="new-password"
                    />
                    {konfirmasi !== "" && (
                        <p className={cn("mt-1 flex items-center gap-1 text-[11px]", cocok ? "text-primary" : "text-error")}>
                            {cocok ? <CircleCheck size={12} /> : <CircleAlert size={12} />}
                            {cocok ? "Password cocok" : "Password tidak sama"}
                        </p>
                    )}
                </div>
            </div>

            {/* tombol menempel di bawah popup */}
            <div className="sticky -bottom-5 -mx-5 -mb-5 flex justify-end gap-2 border-t border-base-300 bg-base-100 px-5 py-4">
                <Button type="button" onClick={onClose} variant="outline" className="h-11 rounded-xl">
                    Batal
                </Button>
                <Button type="submit" variant="primary" isLoading={isPending} disabled={!passwordValid || isPending} className="h-11 gap-2 rounded-xl">
                    <Save size={16} /> {isAnggota ? "Simpan Password" : "Simpan Perubahan"}
                </Button>
            </div>
        </form>
    );
}
