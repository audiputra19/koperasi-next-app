// Cadangan untuk browser lama (mis. Chrome 101/109 di Windows 7): warna transparan, properti
// translate/scale/rotate, dan satuan dvh (lihat bagian bawah). Browser baru tidak terpengaruh.
//
// Warna transparan:
//
// Tailwind 4 & daisyUI 5 menulis warna transparan (bg-primary/10, text-white/70, badge-soft, dll)
// dengan color-mix() di dalam blok @supports (color:color-mix(...)). Browser yang belum mengenal
// color-mix (Chrome < 111) memakai cadangan WARNA PENUH, sehingga mis. sorotan dropdown jadi biru
// pekat dan teks biru di atasnya hilang.
//
// Plugin ini menyalin isi setiap blok @supports color-mix TEPAT SEBELUM blok itu, dengan color-mix
// diganti hex transparan (#rrggbbaa). Browser baru tetap memakai color-mix (blok @supports ada
// sesudahnya, jadi menang) → tampilan sekarang tidak berubah. Hanya browser lama yang memakai salinan.

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function keRgb(hex) {
    let h = hex.slice(1);
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

const keHex = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, "0");

module.exports = () => ({
    postcssPlugin: "kopsa-warna-lama",
    OnceExit(root, { postcss }) {
        // nilai hex variabel warna tema terang (tema kopsa di :where(:root) diutamakan)
        const warna = {};
        const prioritas = {};
        root.walkDecls(/^--color-/, (decl) => {
            if (!HEX.test(decl.value.trim())) return;
            const rule = decl.parent;
            if (rule.type !== "rule") return;
            const dalamAtRule = rule.parent && rule.parent.type === "atrule" && rule.parent.name !== "layer";
            if (dalamAtRule) return; // lewati tema gelap (@media) & @supports
            const nilai = rule.selector.includes(":where(:root)") ? 2 : rule.selector.includes("data-theme=light") ? 0 : 1;
            if (prioritas[decl.prop] === undefined || nilai > prioritas[decl.prop]) {
                warna[decl.prop] = decl.value.trim();
                prioritas[decl.prop] = nilai;
            }
        });

        // tiap --color-x: #hex (tema terang & gelap) diberi pasangan --kopsa-rgb-x: r g b,
        // agar cadangan transparan ikut tema yang aktif: rgb(var(--kopsa-rgb-x) / 10%)
        const adaRgb = new Set();
        root.walkDecls(/^--color-/, (decl) => {
            if (!HEX.test(decl.value.trim())) return;
            for (let p = decl.parent; p; p = p.parent) if (p.type === "atrule" && p.name === "supports") return;
            const nama = decl.prop.slice("--color-".length);
            decl.cloneAfter({ prop: "--kopsa-rgb-" + nama, value: keRgb(decl.value.trim()).join(" ") });
            adaRgb.add(decl.prop);
        });

        const ambil = (nama) => (warna[nama] ? keRgb(warna[nama]) : null);
        const persen = (p) => Math.min(100, Math.max(0, parseFloat(p))) / 100;

        const ganti = (nilai) => {
            let hasil = nilai;
            // var(--color-x) N%, transparent|#0000 → rgb(var(--kopsa-rgb-x) / N%) (cadangan: #rrggbbaa tema terang)
            hasil = hasil.replace(
                /color-mix\(in [a-z]+,\s*var\((--color-[\w-]+)\)\s*([\d.]+)%\s*,\s*(?:transparent|#0000)\s*\)/gi,
                (asli, nama, p) => {
                    if (adaRgb.has(nama)) return `rgb(var(--kopsa-rgb-${nama.slice("--color-".length)}) / ${persen(p)})`;
                    const rgb = ambil(nama);
                    return rgb ? "#" + rgb.map(keHex).join("") + keHex(persen(p) * 255) : asli;
                },
            );
            // var(--color-x) N%, var(--color-y) → campuran hex
            hasil = hasil.replace(
                /color-mix\(in [a-z]+,\s*var\((--color-[\w-]+)\)\s*([\d.]+)%\s*,\s*var\((--color-[\w-]+)\)\s*\)/gi,
                (asli, a, p, b) => {
                    const ra = ambil(a), rb = ambil(b);
                    if (!ra || !rb) return asli;
                    const t = persen(p);
                    return "#" + ra.map((v, i) => keHex(v * t + rb[i] * (1 - t))).join("");
                },
            );
            // shadow-primary/25: color-mix(in oklab, <warna transparan> var(--tw-shadow-alpha), transparent) → <warna transparan>
            hasil = hasil.replace(
                /color-mix\(in [a-z]+,\s*(#[0-9a-f]{8}|rgb\(var\(--kopsa-rgb-[\w-]+\) \/ [\d.]+\))\s*var\(--tw-shadow-alpha\)\s*,\s*transparent\s*\)/gi,
                "$1",
            );
            return hasil;
        };

        root.walkAtRules("supports", (atRule) => {
            if (!/color-mix/.test(atRule.params) || /not\s*\(/.test(atRule.params)) return;
            const salinan = atRule.clone();
            salinan.walkDecls((decl) => {
                const baru = ganti(decl.value);
                // yang tidak bisa dihitung (warna dari variabel lain) dibuang → tetap cadangan bawaan
                if (/color-mix\(/.test(baru)) decl.remove();
                else decl.value = baru;
            });
            salinan.walkRules((rule) => {
                if (!rule.nodes || rule.nodes.length === 0) rule.remove();
            });
            if (salinan.nodes && salinan.nodes.length > 0) atRule.before(salinan.nodes);
        });

        // badge-soft memakai warna dari variabel (--badge-color) yang tidak bisa dihitung:
        // di browser lama latar dibuat abu muda agar teks berwarna tetap terbaca
        root.walkAtRules("supports", (atRule) => {
            if (!/color-mix/.test(atRule.params)) return;
            atRule.walkRules((rule) => {
                if (rule.selector !== ".badge-soft") return;
                if (!rule.nodes.some((d) => d.prop === "background-color")) return;
                atRule.before({ selector: ".badge-soft", nodes: [{ prop: "background-color", value: "var(--color-base-200)" }] });
            });
        });

        // ---- Properti translate / scale / rotate (Chrome < 104, mis. Chrome 101) ----
        // Tailwind 4 & daisyUI menulis translate-x-full, -translate-y-1/2, scale-95, rotate-180 dll dengan
        // properti CSS terpisah (translate:, scale:, rotate:). Browser lama mengabaikannya → mis. sidebar HP
        // tidak bisa digeser keluar layar (tidak bisa ditutup), ikon di dalam input tidak di tengah.
        // Cadangan: di dalam @supports not (translate: 0) (browser baru melewatinya) tiap aturan diberi
        // transform gabungan dari variabel per elemen (tidak diwariskan), urutan sama dengan spesifikasi CSS:
        // translate → rotate → scale.
        const BLOK_LAMA = "not (translate: 0)";
        const TRANSFORM_GABUNGAN = "var(--kopsa-translate) var(--kopsa-rotate) var(--kopsa-scale)";
        const pisahSpasi = (nilai) => {
            const hasil = [];
            let kedalaman = 0, kata = "";
            for (const c of nilai.trim()) {
                if (c === "(") kedalaman++;
                if (c === ")") kedalaman--;
                if (/\s/.test(c) && kedalaman === 0) {
                    if (kata) hasil.push(kata);
                    kata = "";
                } else kata += c;
            }
            if (kata) hasil.push(kata);
            return hasil;
        };
        // skala persen (Tailwind: --tw-scale-x: 95%) → angka, karena scale() di browser lama belum tentu menerima %
        const skalaAngka = (v) => v.replace(/(-?[\d.]+)%/g, (_, n) => String(parseFloat(n) / 100));
        const skalaVar = (v) => skalaAngka(v).replace(/var\(--tw-scale-([xyz])\)/g, "var(--kopsa-scale-$1)");
        const keFungsi = (prop, nilai) => {
            const t = pisahSpasi(nilai);
            if (t.length === 0) return null;
            if (prop === "translate") {
                if (t[0] === "none") return "translate(0)";
                if (t.length === 1) return `translate(${t[0]})`;
                if (t.length === 2) return `translate(${t[0]}, ${t[1]})`;
                return `translate3d(${t[0]}, ${t[1]}, ${t[2]})`;
            }
            if (prop === "scale") {
                if (t[0] === "none") return "scale(1)";
                const s = t.map(skalaVar);
                if (s.length === 1) return `scale(${s[0]})`;
                if (s.length === 2) return `scale(${s[0]}, ${s[1]})`;
                return `scale3d(${s[0]}, ${s[1]}, ${s[2]})`;
            }
            // rotate: hanya bentuk sudut tunggal (rotate-180, rotate-[30deg])
            if (t[0] === "none") return "rotate(0)";
            return t.length === 1 ? `rotate(${t[0]})` : null;
        };
        // daftar transisi: translate/scale/rotate → transform (tanpa dobel)
        const transisiLama = (nilai) => {
            const bagian = nilai.split(/,(?![^(]*\))/).map((b) => b.trim().replace(/^(translate|scale|rotate)\b/, "transform"));
            return [...new Set(bagian)].join(", ");
        };

        let adaTransformLama = false;
        root.walkRules((rule) => {
            // aturan di dalam @supports not (translate) (buatan plugin ini) dilewati
            for (let p = rule.parent; p; p = p.parent) if (p.type === "atrule" && p.params === BLOK_LAMA) return;
            if (rule.parent && rule.parent.type === "atrule" && /^(keyframes|-webkit-keyframes)$/.test(rule.parent.name)) return;
            const cadangan = [];
            let adaTransform = false;
            rule.each((decl) => {
                if (decl.type !== "decl") return;
                if (/^(translate|scale|rotate)$/.test(decl.prop)) {
                    const fungsi = keFungsi(decl.prop, decl.value);
                    if (!fungsi) return;
                    cadangan.push({ prop: `--kopsa-${decl.prop}`, value: fungsi, important: decl.important });
                    adaTransform = true;
                } else if (/^--tw-scale-[xyz]$/.test(decl.prop)) {
                    cadangan.push({ prop: decl.prop.replace("--tw-", "--kopsa-"), value: skalaAngka(decl.value) });
                } else if ((decl.prop === "transition-property" || decl.prop === "transition") &&
                    /(^|[\s,])(translate|scale|rotate)\b/.test(decl.value) && !/\btransform\b/.test(decl.value)) {
                    cadangan.push({ prop: decl.prop, value: transisiLama(decl.value), important: decl.important });
                }
            });
            if (cadangan.length === 0) return;
            if (adaTransform) {
                cadangan.push({ prop: "transform", value: TRANSFORM_GABUNGAN });
                adaTransformLama = true;
            }
            const blok = postcss.atRule({ name: "supports", params: BLOK_LAMA });
            blok.append(postcss.rule({ selector: rule.selector }).append(cadangan.map((d) => postcss.decl(d))));
            rule.after(blok);
        });
        if (adaTransformLama) {
            // variabel tidak diwariskan ke anak, nilai awal = tanpa perubahan
            const daftar = [
                ["--kopsa-translate", "translate(0)"], ["--kopsa-rotate", "rotate(0)"], ["--kopsa-scale", "scale(1)"],
                ["--kopsa-scale-x", "1"], ["--kopsa-scale-y", "1"], ["--kopsa-scale-z", "1"],
            ];
            root.prepend(daftar.map(([nama, awal]) => postcss.atRule({
                name: "property",
                params: nama,
                nodes: [
                    postcss.decl({ prop: "syntax", value: '"*"' }),
                    postcss.decl({ prop: "inherits", value: "false" }),
                    postcss.decl({ prop: "initial-value", value: awal }),
                ],
            })));
        }

        // ---- Satuan dvh/svh/lvh (Chrome < 108) → cadangan vh ----
        // (cadangan biasa "height:100vh" sebelum dvh dibuang minifier, jadi diletakkan di @supports not)
        const BLOK_DVH = "not (height: 1dvh)";
        root.walkRules((rule) => {
            for (let p = rule.parent; p; p = p.parent) if (p.type === "atrule" && /^(keyframes|-webkit-keyframes)$/.test(p.name)) return;
            if (rule.parent && rule.parent.type === "atrule" && rule.parent.params === BLOK_DVH) return;
            const cadangan = [];
            rule.each((decl) => {
                if (decl.type === "decl" && /\d(dvh|svh|lvh)\b/.test(decl.value)) {
                    cadangan.push({ prop: decl.prop, value: decl.value.replace(/(\d)(dvh|svh|lvh)\b/g, "$1vh"), important: decl.important });
                }
            });
            if (cadangan.length === 0) return;
            const blok = postcss.atRule({ name: "supports", params: BLOK_DVH });
            blok.append(postcss.rule({ selector: rule.selector }).append(cadangan.map((d) => postcss.decl(d))));
            rule.after(blok);
        });
    },
});

module.exports.postcss = true;
