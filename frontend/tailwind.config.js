// /** @type {import('tailwindcss').Config} */
// module.exports = {
//   // NOTE: Update this to include the paths to all files that contain Nativewind classes.
//     content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],

//   presets: [require("nativewind/preset")],
//   theme: {
//     extend: {},
//   },
//   plugins: [],
//   darkMode: "class", // Add this line!
// }

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        // ── Brand / accent ──────────────────────────────────────────────────
        brand: {
          DEFAULT: "#10b981", // emerald-500
          dark:    "#059669", // emerald-600
          light:   "#6ee7b7", // emerald-300
        },

        // ── Dark-mode surface overrides (warm zinc, NOT cold slate) ─────────
        // These replace the generic AI-looking dark blue palette.
        // Use them wherever you previously used slate-900 / slate-950 in dark mode.
        surface: {
          DEFAULT: "#27272a", // zinc-800  — cards, modals
          deep:    "#18181b", // zinc-900  — page background
          base:    "#1c1c1f", // between 800/900 — nav bars, headers
          border:  "#3f3f46", // zinc-700  — dividers
          muted:   "#52525b", // zinc-600  — placeholder backgrounds
        },
      },
    },
  },
  plugins: [],
  darkMode: "class",
};
