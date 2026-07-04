/** @type {import('tailwindcss').Config} */
export default {
  // Sin modo oscuro: la app es siempre clara.
  darkMode: false,
  content: ["./index.html", "./src/**/*.{vue,js}"],
  theme: {
    extend: {
      colors: {
        brand: { 50:"#eff6ff",100:"#dbeafe",400:"#38bdf8",500:"#0ea5e9",600:"#0284c7" },
        accent: { 400:"#34d399",500:"#10b981" }
      },
      fontFamily: { sans:["Inter","system-ui","-apple-system","Segoe UI","Roboto","sans-serif"] }
    }
  },
  plugins: []
};
