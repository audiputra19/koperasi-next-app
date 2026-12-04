// export const BASE_URL = 'http://localhost:3001';
// export const BASE_URL = 'https://api-koperasi-psi.vercel.app';
export const BASE_URL = 'https://kopsa.sknmedical.co.id';

export async function apiFetch<T>(endpoint: string, option?: RequestInit): Promise<T> {
    const defaultHeader = {
        'Content-Type': 'application/json',
    };

    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...option,
        headers: {
            ...defaultHeader,
            ...option?.headers,
        },
    });

    if(!response.ok) {
        // pesan dari server (mis. "lewat batas ubah") dipakai kalau ada
        const pesan = await response.json().then((r) => r?.message).catch(() => null);
        throw new Error(pesan || `API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
}