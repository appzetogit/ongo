const num = (v) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}
const text = (v) => String(v || "").trim()
const keyOf = (f) => `${text(f.name).toLowerCase()}|${text(f.packSize).toLowerCase()}`

export function groupProducts(foods) {
  const byKey = new Map()
  for (const f of foods) {
    const id = text(f._id || f.id)
    const sellerId = text(f.restaurantId?._id || f.restaurantId)
    if (!id || !sellerId || f.isAvailable === false) continue
    const price = num(f.price)
    const offer = { id, sellerId, sellerName: text(f.restaurantName), price, mrp: Math.max(num(f.otherPrice), num(f.mrp)) }
    const existing = byKey.get(keyOf(f))
    if (existing) {
      existing.offers.push(offer)
      continue
    }
    byKey.set(keyOf(f), {
      key: keyOf(f),
      name: text(f.name),
      packSize: text(f.packSize),
      brand: text(f.brand),
      description: text(f.description),
      images: [...new Set([f.image, ...(Array.isArray(f.images) ? f.images : [])].filter(Boolean))],
      categoryId: text(f.categoryId),
      categoryName: text(f.categoryName),
      isVeg: f.foodType !== "Non-Veg",
      rating: num(f.rating),
      ratings: num(f.totalRatings),
      createdAt: f.createdAt || "",
      offers: [offer],
    })
  }
  for (const p of byKey.values()) p.offers.sort((a, b) => a.price - b.price)
  return [...byKey.values()]
}

/** The store to buy from: the one already in the cart, else a cart store, else the cheapest. */
export function pickOffer(product, lines = []) {
  const inCart = product.offers.find((o) => lines.some((l) => l.id === o.id))
  if (inCart) return inCart
  const sellers = new Set(lines.map((l) => l.sellerId).filter(Boolean))
  return product.offers.find((o) => sellers.has(o.sellerId)) || product.offers[0]
}

export const savingOf = (offer) => (offer.mrp > offer.price ? Math.round(((offer.mrp - offer.price) / offer.mrp) * 100) : 0)

export function searchProducts(products, query) {
  const words = text(query).toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const scored = []
  for (const p of products) {
    const name = p.name.toLowerCase()
    const all = `${name} ${p.brand} ${p.categoryName} ${p.packSize}`.toLowerCase()
    // "eggs" should find "Egg Tray" too.
    if (!words.every((w) => all.includes(w) || (w.length > 3 && w.endsWith("s") && all.includes(w.slice(0, -1))))) continue
    scored.push([name.startsWith(words[0]) ? 0 : name.includes(words[0]) ? 1 : 2, p])
  }
  return scored.sort((a, b) => a[0] - b[0]).map(([, p]) => p)
}
