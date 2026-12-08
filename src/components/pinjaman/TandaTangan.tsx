'use client';

import { Eraser, PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface TandaTanganProps {
    label: string;
    onChange: (dataUrl: string) => void; // "" = kosong
    disabled?: boolean;
}

// lebar gambar yang disimpan (dikecilkan agar ringan dikirim & disimpan)
const LEBAR_SIMPAN = 420;

// tanda tangan digital: coret di kotak dengan jari/mouse/pen. Latar putih & tinta hitam (sama saat dicetak).
export default function TandaTangan({ label, onChange, disabled }: TandaTanganProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const menggambar = useRef(false);
    const titikAkhir = useRef<{ x: number; y: number } | null>(null);
    const [kosong, setKosong] = useState(true);

    // ukuran piksel kanvas mengikuti lebar tampilan (tajam di layar HP); ukuran berubah = kanvas dikosongkan
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        let lebarSebelum = 0;
        const atur = () => {
            const lebar = canvas.offsetWidth;
            if (!lebar || lebar === lebarSebelum) return;
            lebarSebelum = lebar;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = lebar * dpr;
            canvas.height = canvas.offsetHeight * dpr;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            ctx.scale(dpr, dpr);
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = "#111111";
            setKosong(true);
            onChange("");
        };
        atur();
        const ro = new ResizeObserver(atur);
        ro.observe(canvas);
        return () => ro.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const posisi = (e: React.PointerEvent<HTMLCanvasElement>) => {
        const r = e.currentTarget.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const mulai = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (disabled) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        menggambar.current = true;
        const p = posisi(e);
        titikAkhir.current = p;
        const ctx = e.currentTarget.getContext("2d");
        // titik (ketukan tanpa geser) tetap terlihat
        ctx?.beginPath();
        ctx?.arc(p.x, p.y, 1.1, 0, Math.PI * 2);
        ctx?.fill();
    };

    const gerak = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!menggambar.current || !titikAkhir.current) return;
        const ctx = e.currentTarget.getContext("2d");
        if (!ctx) return;
        const p = posisi(e);
        ctx.beginPath();
        ctx.moveTo(titikAkhir.current.x, titikAkhir.current.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        titikAkhir.current = p;
    };

    const selesai = () => {
        if (!menggambar.current) return;
        menggambar.current = false;
        titikAkhir.current = null;
        const canvas = canvasRef.current;
        if (!canvas) return;
        // salinan kecil berlatar transparan → PNG ringan
        const kecil = document.createElement("canvas");
        kecil.width = LEBAR_SIMPAN;
        kecil.height = Math.round(LEBAR_SIMPAN * canvas.height / canvas.width);
        kecil.getContext("2d")?.drawImage(canvas, 0, 0, kecil.width, kecil.height);
        setKosong(false);
        onChange(kecil.toDataURL("image/png"));
    };

    const hapus = () => {
        const canvas = canvasRef.current;
        canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
        setKosong(true);
        onChange("");
    };

    return (
        <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-base-content/80">{label}</span>
                <button
                    type="button"
                    onClick={hapus}
                    disabled={disabled || kosong}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-base-content/60 hover:bg-base-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                    <Eraser size={14} /> Hapus
                </button>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-dashed border-base-300 bg-white">
                <canvas
                    ref={canvasRef}
                    className="block h-[150px] w-full touch-none cursor-crosshair"
                    onPointerDown={mulai}
                    onPointerMove={gerak}
                    onPointerUp={selesai}
                    onPointerCancel={selesai}
                    aria-label={label}
                />
                {kosong && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-sm text-gray-400">
                        <PenLine size={16} /> Tanda tangan di sini
                    </span>
                )}
                <span className="pointer-events-none absolute right-4 bottom-7 left-4 border-b border-gray-200" />
            </div>
        </div>
    );
}
