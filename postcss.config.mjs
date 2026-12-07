import path from "node:path";

const config = {
  plugins: {
    "@tailwindcss/postcss": {},
    // cadangan warna transparan untuk browser lama (Chrome 109 / Windows 7), browser baru tidak terpengaruh
    [path.join(process.cwd(), "postcss-warna-lama.cjs")]: {},
  },
};

export default config;
