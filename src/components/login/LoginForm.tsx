'use client';

import { login } from "@/src/features/auth/action";
import { AuthState } from "@/src/types/auth";
import { Eye, EyeOff, LockKeyhole, LogIn, ShieldUser } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { Button } from "../ui/Button";
import { useToast } from '@/src/context/ToastContext';
import { useRouter } from 'next/navigation';

export default function LoginForm() {
    const initialState: AuthState = {};
    const [state, formAction, isPending] = useActionState(login, initialState);
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [userId, setUserId] = useState<string>("");
    const [password, setPassword] = useState<string>("");
    const { showToast } = useToast();
    const router = useRouter();

    const handleShowPassword = (e: React.MouseEvent) => {
        e.preventDefault();
        setShowPassword((prev) => !prev);
    }

    // tombol tetap loading sampai halaman tujuan terbuka
    const sedangMasuk = Boolean(state?.success && state?.redirectTo);

    useEffect(() => {
        if (new URLSearchParams(window.location.search).get("pesan") === "habis") {
            showToast("Sesi login berakhir, silakan login ulang.", "warning");
            window.history.replaceState(null, "", "/login");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (state?.success) {
            const pesan = typeof state.success === "string" ? state.success : "Login Berhasil.";
            if (!state.redirectTo) {
                showToast(pesan, "success");
                return;
            }
            router.push(state.redirectTo);
            // toast muncul begitu tampilan dashboard (sidebar/navbar) sudah terlihat, walau isinya masih "Memuat data...", maks. ±15 detik
            let coba = 0;
            const cek = () => {
                const siap = !window.location.pathname.startsWith("/login") && document.getElementById("konten-utama");
                if (siap || ++coba > 100) showToast(pesan, "success");
                else setTimeout(cek, 150);
            };
            setTimeout(cek, 150);
        }
        if (state?.error) {
            showToast(state.error, "error");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [state]);

    return (
        <form action={formAction} className="w-full max-w-[380px]">
            {/* judul + garis aksen (senada dengan panel kiri) */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">Masuk</h1>
                <span className="mt-3 block h-1 w-10 rounded-full bg-primary" />
            </div>

            <div className="mt-8 space-y-5">
                <div className="space-y-1.5">
                    <label htmlFor="userId" className="text-sm font-semibold text-base-content/80">ID User</label>
                    <label className="input h-12 w-full rounded-lg focus-within:border-primary focus-within:outline-none">
                        <ShieldUser size={19} className="shrink-0 text-base-content/40" />
                        <input
                            id="userId"
                            type="text"
                            name="userId"
                            className="grow"
                            placeholder="Masukkan ID user"
                            autoComplete="username"
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                        />
                    </label>
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="password" className="text-sm font-semibold text-base-content/80">Password</label>
                    <label className="input h-12 w-full rounded-lg focus-within:border-primary focus-within:outline-none">
                        <LockKeyhole size={19} className="shrink-0 text-base-content/40" />
                        <input
                            id="password"
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            className="grow"
                            placeholder="Masukkan password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <button
                            type="button"
                            className="shrink-0 cursor-pointer rounded-md p-1 text-base-content/40 hover:text-primary"
                            onClick={handleShowPassword}
                            aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </label>
                </div>
            </div>

            <Button
                type="submit"
                variant="primary"
                className="mt-7 flex h-12 w-full gap-2 rounded-lg text-base"
                isLoading={isPending || sedangMasuk}
            >
                <LogIn size={18} />
                Masuk
            </Button>

            <p className="mt-8 border-t border-base-300 pt-5 text-sm text-base-content/60">
                Lupa password? <span className="font-semibold text-base-content">Hubungi pengurus koperasi.</span>
            </p>
        </form>
    )
}
