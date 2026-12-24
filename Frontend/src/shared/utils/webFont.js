/**
 * Loads a Google font the first time something needs it. Poppins comes with the
 * page (index.html); every other font is only for the screens that ask for it.
 */
const FAMILIES = {
  Outfit: "Outfit:wght@400;500;600;700;800",
  Inter: "Inter:wght@400;500;600;700",
  Roboto: "Roboto:wght@400;500;700",
  Montserrat: "Montserrat:wght@400;500;600;700",
  Nunito: "Nunito:wght@400;600;700",
  "Open Sans": "Open+Sans:wght@400;600;700",
  Lato: "Lato:wght@400;700",
  Manrope: "Manrope:wght@400;500;600;700",
  Raleway: "Raleway:wght@400;500;600;700",
  Merriweather: "Merriweather:wght@400;700",
  "Playfair Display": "Playfair+Display:wght@400;600;700",
  Ubuntu: "Ubuntu:wght@400;500;700",
  Rubik: "Rubik:wght@400;500;700",
  "Work Sans": "Work+Sans:wght@400;500;600;700",
  // The landing page's heading and body fonts.
  Archivo: "Archivo:ital,wdth,wght@1,100..125,700..900",
  Hind: "Hind:wght@400;500;600;700",
}
const loaded = new Set()

export function loadWebFont(...names) {
  if (typeof document === "undefined") return
  const wanted = names.filter((name) => Object.hasOwn(FAMILIES, name) && !loaded.has(name))
  if (!wanted.length) return
  wanted.forEach((name) => loaded.add(name))
  const link = document.createElement("link")
  link.rel = "stylesheet"
  link.href = `https://fonts.googleapis.com/css2?${wanted.map((name) => `family=${FAMILIES[name]}`).join("&")}&display=swap`
  document.head.appendChild(link)
}
