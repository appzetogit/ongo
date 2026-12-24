import { useCallback, useEffect, useMemo, useState } from "react"
import apiClient from "@food/api/axios"
import { getNavCategories, getStoreStatus } from "@/lib/api/inmartAPI"
import { useDeliveryZone } from "./useDeliveryZone"
import { isMartLine, useCartActions } from "./useCartActions"
import { groupProducts, pickOffer, savingOf } from "./martProducts"

export { savingOf, searchProducts } from "./martProducts"

/**
 * The Mart catalogue: one entry per product, with every store that sells it.
 *
 * Several stores list the same product at slightly different prices. Showing
 * the cheapest of each would spread a basket over many stores, and every store
 * is its own delivery (and checkout allows only a few). So a product shows the
 * price of a store already in the cart when one sells it, else the cheapest.
 *
 * ponytail: the whole catalogue is loaded once and filtered in the browser
 * (the API returns at most 1000). Past that, move search and category listing
 * to the server's `search` and `category` parameters.
 */
const TTL_MS = 60000
const cache = new Map()

/** Rows the home page shows and "See all" opens; each is worked out from real catalogue data. */
export const SECTIONS = {
  sale: { title: "Biggest savings", pick: (list) => list.filter((p) => savingOf(p.offers[0]) > 0).sort((a, b) => savingOf(b.offers[0]) - savingOf(a.offers[0])) },
  "best-sellers": { title: "Popular right now", pick: (list) => list.filter((p) => p.ratings > 0).sort((a, b) => b.ratings - a.ratings) },
  "newly-launched": { title: "New in store", pick: (list) => [...list].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) },
  trending: { title: "Top rated", pick: (list) => list.filter((p) => p.rating > 0).sort((a, b) => b.rating - a.rating || b.ratings - a.ratings) },
}

const load = (zoneId) => {
  const key = zoneId || "all"
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < TTL_MS) return hit.promise
  const promise = Promise.all([
    apiClient.get("/quick/restaurant/public/foods", { params: { limit: 1000, ...(zoneId ? { zoneId } : {}) }, contextModule: "user" }),
    getNavCategories(),
  ]).then(([foods, nav]) => {
    const body = foods?.data?.data ?? foods?.data ?? {}
    const products = groupProducts(Array.isArray(body) ? body : body.foods || [])
    const byId = new Map(products.flatMap((p) => p.offers.map((o) => [o.id, p])))
    const categories = (nav?.data?.navigation || [])
      .filter((c) => c.isActive)
      .map((c) => {
        // A category without children carries a copy of itself as its only child.
        const children = (c.subCategories || []).filter((s) => String(s.id) !== String(c.id))
        const ids = new Set([c.id, ...children.map((s) => s.id)].map(String))
        return { id: String(c.id), slug: c.slug, name: c.name, image: c.image, children, products: products.filter((p) => ids.has(p.categoryId)) }
      })
    return { products, byId, categories }
  })
  cache.set(key, { at: Date.now(), promise })
  promise.catch(() => cache.delete(key))
  return promise
}

export function useMartCatalog({ enabled = true } = {}) {
  const { zoneId, zoneReady } = useDeliveryZone()
  const [state, setState] = useState({ status: "loading", products: [], byId: new Map(), categories: [] })
  const [nonce, setNonce] = useState(0)
  useEffect(() => {
    if (!enabled || !zoneReady) return undefined
    let alive = true
    setState((s) => (s.status === "error" ? { ...s, status: "loading" } : s))
    load(zoneId)
      .then((data) => alive && setState({ status: "ready", ...data }))
      .catch(() => alive && setState((s) => (s.products.length ? s : { ...s, status: "error" })))
    return () => {
      alive = false
    }
  }, [zoneId, zoneReady, enabled, nonce])
  const retry = useCallback(() => setNonce((n) => n + 1), [])
  return { ...state, retry }
}

/** The cart as Mart screens use it: quantities and adding, by product rather than by store listing. */
export function useMartCart() {
  const cart = useCartActions()
  const lines = useMemo(() => (cart.cart || []).filter(isMartLine), [cart.cart])
  const offerOf = (product) => pickOffer(product, lines)
  const lineOf = (product) => lines.find((l) => product.offers.some((o) => o.id === l.id))
  const quantityOf = (product) => lineOf(product)?.quantity || 0
  const add = (product, offer = offerOf(product)) =>
    cart.add({
      id: offer.id,
      name: product.name,
      price: offer.price,
      image: product.images[0] || "",
      packSize: product.packSize,
      isVeg: product.isVeg,
      sellerId: offer.sellerId,
      sellerName: offer.sellerName,
      // The cart uses these two to tell a Mart basket from a food one.
      restaurantId: "hibermart-id",
      restaurant: "Hibermart",
    })
  const setQuantity = (product, next) => {
    const line = lineOf(product)
    if (line) cart.change(line.id, next)
  }
  return { ...cart, lines, offerOf, quantityOf, addProduct: add, setQuantity }
}

/** Whether Mart stores serve the chosen spot and are open; rechecked each minute. */
export function useMartStatus() {
  const { lat, lng } = useDeliveryZone()
  const known = Number.isFinite(lat) && Number.isFinite(lng)
  const [status, setStatus] = useState(null)
  useEffect(() => {
    let alive = true
    const check = () => getStoreStatus(known ? { lat, lng } : {}).then((s) => alive && setStatus(s))
    check()
    const t = setInterval(check, 60000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [known, lat, lng])
  if (!status) return null
  if (known && status.hasStores === false) return { kind: "away", title: "Mart doesn't deliver here yet", text: "Choose another address to order." }
  if (status.hasStores !== false && status.isOpen === false) {
    return {
      kind: "closed",
      title: "Stores are closed right now",
      text: status.opensAt ? `Fill your cart now and order from ${status.opensAt}.` : status.hours ? `Open ${status.hours}.` : "Please come back later.",
    }
  }
  return null
}
