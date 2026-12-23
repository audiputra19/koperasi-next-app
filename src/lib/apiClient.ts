import { redirect, unstable_rethrow } from "next/navigation";

// export const BASE_URL = 'http://localhost:3001';
// export const BASE_URL = 'https://api-koperasi-psi.vercel.app';
export const BASE_URL = 'https://kopsa.sknmedical.co.id';

// browser memanggil lewat server aplikasi ini (app/api/kopsa), yang menambahkan token login
const URL_BROWSER = '/api/kopsa';
// bisa dibaca tanpa login (juga dipakai middleware & halaman login)
const TANPA_LOGIN = ['/get-pengaturan', '/get-logo'];
const HALAMAN_SESI_HABIS = '/login?sesi=habis';

export async function apiFetch<T>(endpoint: string, option?: RequestInit): Promise<T> {
    const diBrowser = typeof window !== 'undefined';
    const defaultHeader: Record<string, string> = {
        'Content-Type': 'application/json',
    };
    if (!diBrowser && !TANPA_LOGIN.includes(endpoint)) {
        const { cookies } = await import('next/headers');
        const token = (await cookies()).get('kopsa-token')?.value;
        if (token) defaultHeader['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${diBrowser ? URL_BROWSER : BASE_URL}${endpoint}`, {
        ...option,
        headers: {
            ...defaultHeader,
            ...option?.headers,
        },
    });

    // sesi berakhir (token habis, password/peran diganti): kembali ke halaman login
    if (response.status === 401) {
        if (diBrowser) window.location.href = HALAMAN_SESI_HABIS;
        else redirect(HALAMAN_SESI_HABIS);
    }

    if(!response.ok) {
        // pesan dari server (mis. "lewat batas ubah") dipakai kalau ada
        const pesan = await response.json().then((r) => r?.message).catch(() => null);
        throw new Error(pesan || `API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
}

// .catch(kalauGagal([])): API gagal → isi pengganti, tetapi sesi yang habis tetap diarahkan ke halaman login
export const kalauGagal = <T>(pengganti: T) => (error: unknown): T => {
    unstable_rethrow(error);
    return pengganti;
};
