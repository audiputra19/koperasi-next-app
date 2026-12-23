import { JWTPayload, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { SessionPayload, UserData } from "../types/auth";
import { bolehAksi } from "./roleAccess";
import { PengaturanService } from "../features/pengaturan/pengaturan.service";

// token login dari backend (httpOnly, tidak bisa dibaca JavaScript di browser), dikirim di tiap permintaan ke API
export const COOKIE_TOKEN = "kopsa-token";

const secretKey = process.env.SESSION_SECRET;
const encodedKey = new TextEncoder().encode(secretKey);

export async function encrypt(payload: JWTPayload) {
    return new SignJWT(payload)
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("1d")
        .sign(encodedKey);
}

export async function decrypt(session: string | undefined = ""): Promise<SessionPayload | null> {
    try {
        const { payload } = await jwtVerify(session, encodedKey, {
            algorithms: ["HS256"],
        });       
        return payload as SessionPayload;
    } catch (error) {
        return null
    }
}

export async function createSession(userId: string, userInfo: Omit<UserData, 'id' | 'password'>, token?: string) {
    const expiresAt = new Date(Date.now() + 1 * 24 * 60 * 60 * 1000);
    const session = await encrypt({ 
        userId, 
        nama: userInfo.nama,
        role: userInfo.role,
        expiresAt 
    });

    const cookieStore = await cookies();
    const opsi = {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        expires: expiresAt,
        sameSite: "lax" as const,
        path: "/",
    };
    cookieStore.set("session", session, opsi);
    if (token) cookieStore.set(COOKIE_TOKEN, token, opsi);
    else cookieStore.delete(COOKIE_TOKEN);
}

export async function getSession(): Promise<SessionPayload | null> {
    const cookieStore = await cookies();
    const token = cookieStore.get("session")?.value;

    if(!token) return null;

    return await decrypt(token);
}

export async function deleteSession() {
    const cookieStore = await cookies();
    cookieStore.delete("session");
    cookieStore.delete(COOKIE_TOKEN);
}
// header login: token (dicek backend) + identitas pengguna untuk log aktivitas (Pengaturan → Log Aktivitas)
export async function headerPengguna(session?: SessionPayload | null): Promise<Record<string, string>> {
    const s = session ?? await getSession();
    const token = (await cookies()).get(COOKIE_TOKEN)?.value;
    return {
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        ...(s ? { "X-Pengguna": encodeURIComponent(s.nama ?? ""), "X-Role": s.role } : {}),
    };
}

// sesi yang punya izin aksi (Pengaturan → Hak Akses), atau null
export async function getSesiBoleh(aksi: string): Promise<SessionPayload | null> {
    const session = await getSession();
    if (!session) return null;
    return bolehAksi(session.role, aksi, await PengaturanService.getHakAkses()) ? session : null;
}
