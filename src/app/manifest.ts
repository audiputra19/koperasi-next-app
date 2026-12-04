import type { MetadataRoute } from "next";

// nama & ikon aplikasi saat di-install dari browser (Android / Chrome)
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Koperasi Karyawan",
        short_name: "Koperasi Karyawan",
        description: "Aplikasi Koperasi Karyawan Sarandi",
        start_url: "/",
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#ffffff",
        icons: [
            { src: "/icon.png", sizes: "306x309", type: "image/png" },
            { src: "/apple-icon.png", sizes: "306x309", type: "image/png", purpose: "any" },
        ],
    };
}
