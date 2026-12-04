'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from "@/src/lib/cn";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    className?: string;
    // opsional: ikon di kotak biru kiri judul & keterangan kecil di bawah judul
    icon?: React.ReactNode;
    subtitle?: string;
}

export default function Modal({ isOpen, onClose, title, children, className, icon, subtitle }: ModalProps) {
    // Esc menutup popup, halaman di belakang tidak ikut ter-scroll
    useEffect(() => {
        if (!isOpen) return;
        const tekanEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        const overflowLama = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", tekanEsc);
        return () => {
            document.body.style.overflow = overflowLama;
            document.removeEventListener("keydown", tekanEsc);
        };
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={onClose}
                    // HP: muncul dari bawah (bottom sheet). sm ke atas: di tengah layar
                    className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
                >
                    <motion.div
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 40 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label={title}
                        className={cn(
                            "flex max-h-[92dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-t-2xl border border-base-300 bg-base-100 shadow-2xl",
                            "sm:max-h-[88vh] sm:rounded-2xl",
                            className
                        )}
                    >
                        <div className="h-1.5 shrink-0 bg-linear-to-r from-primary to-blue-400" />
                        {/* pegangan bottom sheet (hanya HP) */}
                        <div className="flex shrink-0 justify-center pt-2 sm:hidden">
                            <span className="h-1 w-10 rounded-full bg-base-300" />
                        </div>

                        {/* Header */}
                        <div className="flex shrink-0 items-center gap-3 border-b border-base-300 px-5 py-3.5 sm:py-4">
                            {icon && (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                    {icon}
                                </span>
                            )}
                            <div className="min-w-0 flex-1">
                                <h3 className="truncate text-base font-bold text-base-content sm:text-lg">{title}</h3>
                                {subtitle && <p className="truncate text-xs text-base-content/60">{subtitle}</p>}
                            </div>
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Tutup"
                                className="shrink-0 cursor-pointer rounded-full p-2 text-base-content/60 transition-colors hover:bg-base-200 hover:text-base-content"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Body */}
                        <div className="min-h-0 flex-1 overflow-y-auto p-5">
                            {children}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
