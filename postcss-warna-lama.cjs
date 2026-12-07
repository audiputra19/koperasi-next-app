// Cadangan warna transparan untuk browser lama (mis. Chrome 109 di Windows 7).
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
    OnceExit(root) {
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
    },
});

module.exports.postcss = true;
