import { toast } from "../components/toast"
import { useFavorites } from "./favorites"

/**
 * The heart on the restaurant page: on the account when signed in, in this
 * browser until then (see favorites.js).
 */
export function useRestaurantFavorite(restaurant, raw) {
  const { signedIn, restaurantIds, local, addLocal, removeLocal, change } = useFavorites()
  const slug = restaurant?.slug || ""
  const id = restaurant?.id || ""
  const isFavorite = signedIn ? Boolean(id) && restaurantIds.includes(id) : local.some((f) => f.slug === slug)

  const toggle = () => {
    if (signedIn) {
      if (id) change("restaurant", id, !isFavorite)
      return
    }
    if (!slug) return
    if (isFavorite) {
      removeLocal(slug)
      toast.success("Removed from favourites")
      return
    }
    addLocal({
      slug,
      name: restaurant.name,
      cuisine: restaurant.tags.join(", ") || raw?.cuisine || "",
      rating: restaurant.rating,
      deliveryTime: restaurant.deliveryTime,
      distance: raw?.distance || "",
      priceRange: raw?.priceRange || "",
      image: restaurant.imageUrl,
    })
    toast.success("Saved. Sign in to keep it on every device.")
  }

  return { isFavorite, toggle }
}
