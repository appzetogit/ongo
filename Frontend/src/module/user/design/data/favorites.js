import { useCallback, useEffect, useSyncExternalStore } from "react"
import apiClient from "@food/api"
import { isModuleAuthenticated } from "@/lib/utils/auth"
import { useProfile } from "../../context/ProfileContext"
import { toast } from "../components/toast"
import { fetchRestaurant } from "./useRestaurantMenu"

/**
 * Saved restaurants, dishes and Mart products, kept on the customer's account
 * (/user/favorites), the same list the app uses. The website used to keep them
 * in this browser only, so nothing saved in the app showed here or the other
 * way round.
 *
 * A signed-out visitor can still save a restaurant: it waits in the browser
 * and moves to the account at the next sign-in.
 */
const EMPTY = { status: "idle", restaurantIds: [], foodIds: [], restaurants: [], dishes: [], products: [] }
let snap = EMPTY
let loading = null
// Counts taps on hearts, so a slow list that started before one can't undo it.
let edits = 0
const listeners = new Set()
const set = (patch) => {
  snap = { ...snap, ...patch }
  listeners.forEach((fn) => fn())
}
const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
const read = () => snap
const auth = { contextModule: "user" }
const bodyOf = (res) => res?.data?.data ?? {}

if (typeof window !== "undefined") {
  // Signed in or out: the old account's list must not stay on screen.
  window.addEventListener("userAuthChanged", () => {
    loading = null
    set(EMPTY)
  })
}

export function loadFavorites() {
  if (loading) return loading
  const at = edits
  if (snap.status !== "ready") set({ status: "loading" })
  const run = Promise.allSettled([apiClient.get("/food/user/favorites", auth), apiClient.get("/quick/user/favorites", auth)]).then(([food, mart]) => {
    if (loading !== run) return
    loading = null
    if (food.status === "rejected") {
      set({ status: snap.status === "ready" ? "ready" : "error" })
      return
    }
    if (at !== edits) {
      loadFavorites()
      return
    }
    const f = bodyOf(food.value)
    const m = mart.status === "fulfilled" ? bodyOf(mart.value) : {}
    set({
      status: "ready",
      restaurantIds: (f.restaurantIds || []).map(String),
      foodIds: (f.foodIds || []).map(String),
      restaurants: f.restaurants || [],
      dishes: f.foods || [],
      products: m.foods || [],
    })
  })
  loading = run
  return run
}

/** Move restaurants saved in this browser onto the account. */
let moving = false
async function moveLocal(list, removeLocal) {
  if (moving || !list.length) return
  moving = true
  let moved = 0
  for (const item of list) {
    try {
      const id = (await fetchRestaurant(item.slug))?._id
      if (id) {
        await apiClient.post(`/food/user/favorites/restaurants/${id}`, {}, auth)
        moved += 1
      }
      removeLocal(item.slug)
    } catch (err) {
      // The restaurant has left Ongo; anything else is tried again next visit.
      if (err?.response?.status === 404) removeLocal(item.slug)
    }
  }
  moving = false
  if (moved) {
    edits += 1
    loadFavorites()
  }
}

export function useFavorites() {
  const { getFavorites, removeFavorite, addFavorite } = useProfile()
  const state = useSyncExternalStore(subscribe, read)
  const signedIn = isModuleAuthenticated("user")
  const local = getFavorites()

  useEffect(() => {
    if (signedIn && state.status === "idle") loadFavorites()
  }, [signedIn, state.status])

  useEffect(() => {
    if (signedIn && state.status === "ready") moveLocal(local, removeFavorite)
  }, [signedIn, state.status]) // eslint-disable-line react-hooks/exhaustive-deps

  /** kind: restaurant | food. `on` is what it should become. */
  const change = useCallback(async (kind, id, on) => {
    const key = kind === "restaurant" ? "restaurantIds" : "foodIds"
    const put = (want) => {
      edits += 1
      const rest = snap[key].filter((x) => x !== id)
      set({ [key]: want ? [id, ...rest] : rest })
    }
    put(on)
    const url = `/food/user/favorites/${kind === "restaurant" ? "restaurants" : "foods"}/${id}`
    try {
      if (on) await apiClient.post(url, {}, auth)
      else await apiClient.delete(url, auth)
      toast.success(on ? "Saved to favourites" : "Removed from favourites")
      // The lists hold full details, which a new heart doesn't have.
      if (on) loadFavorites()
    } catch {
      put(!on)
      toast.error("Could not update your favourites. Please try again.")
    }
  }, [])

  return { ...state, signedIn, local, addLocal: addFavorite, removeLocal: removeFavorite, change }
}
