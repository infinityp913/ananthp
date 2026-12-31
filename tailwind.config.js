/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // The site's whole palette. CSS files read it with theme("colors.ink").
      colors: {
        page: "#f2f4f7",
        tile: "#ffffff",
        sunken: "#e8ebf0", // chips, code, picture backdrops
        line: "#d5dae2",
        faint: "#9aa3b0", // decoration only, never text
        muted: "#566070",
        body: "#333b47",
        ink: "#12161d",
        // From the photo in the rail, plus the GPU server's glow. Quotes and picture tiles only.
        meadow: "#f3dda0",
        sky: "#c9def5",
        dusk: "#dccff5",
        forest: "#21402f", // the dark one: white text
      },
    },
  },
  plugins: [],
};
