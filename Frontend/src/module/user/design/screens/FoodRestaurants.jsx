import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { UtensilsCrossed } from "lucide-react"
import apiClient, { restaurantAPI } from "@food/api"
import { useProfile } from "../../context/ProfileContext"
import { Chip, EmptyState, ErrorState, RestaurantCard, SkeletonRestaurantCard } from "../index"
import { mapRestaurant, restaurantPath } from "../data/catalog"
import { useDeliveryZone } from "../data/useDeliveryZone"
import { AccountPage } from "./accountParts"
import "./home.css"

/**
 * Restaurant lists: everything nearby (restaurants), the ten best rated
 * (top-10) and the ones the Ongo team picked in admin (gourmet).
 */
const LISTS = {
  all: { title: "Restaurants" },
  top10: { title: "Top 10" },
  gourmet: { title: "Gourmet" },
}
const minutesOf = (r) => Number(String(r.deliveryTime).match(/\d+/)?.[0]) || 999
const SORTS = [
  ["best", "Recommended"],
  ["rating", "Top rated", (a, b) => b.rating - a.rating],
  ["fast", "Fastest", (a, b) => minutesOf(a) - minutesOf(b)],
  ["price", "Lowest price", (a, b) => (a.priceForOne || 1e9) - (b.priceForOne || 1e9)],
]

export default function FoodRestaurants({ list = "all" }) {
  const navigate = useNavigate()
  const { vegMode, setVegMode } = useProfile()
  const { lat, lng, zoneId, zoneReady } = useDeliveryZone()
  const [state, setState] = useState({ status: "loading", items: [] })
  const [sort, setSort] = useState("best")
  const [openNow, setOpenNow] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // About 100 m, so small GPS movements don't reload the list.
  const rLat = Number.isFinite(lat) ? Math.round(lat * 1000) / 1000 : null
  const rLng = Number.isFinite(lng) ? Math.round(lng * 1000) / 1000 : null

  useEffect(() => {
    if (!zoneReady) return undefined
    let alive = true
    setState((s) => ({ ...s, status: "loading" }))
    const params = { limit: 100, ...(rLat != null && rLng != null ? { lat: rLat, lng: rLng } : {}), ...(zoneId ? { zoneId } : {}) }
    const request = list === "gourmet" ? apiClient.get("/food/hero-banners/gourmet/public", { contextModule: "user" }) : restaurantAPI.getRestaurants(params)
    request.then(
      (res) => {
        const body = res?.data?.data
        const items = (Array.isArray(body) ? body : body?.restaurants || []).map(mapRestaurant).filter((r) => r.id && r.name)
        if (alive) setState({ status: "ready", items })
      },
      () => alive && setState({ status: "error", items: [] }),
    )
    return () => {
      alive = false
    }
  }, [list, rLat, rLng, zoneId, zoneReady, attempt])

  const shown = useMemo(() => {
    let items = state.items.filter((r) => (!vegMode || r.isPureVeg) && (!openNow || r.isOpen))
    if (list === "top10") return items.filter((r) => r.rating > 0).sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 10)
    const by = SORTS.find(([id]) => id === sort)?.[2]
    if (by) items = [...items].sort(by)
    return items
  }, [state.items, vegMode, openNow, sort, list])

  const filtered = vegMode || openNow

  return (
    <AccountPage title={LISTS[list].title} backTo="/food/user" wide>
      <div className="ac-chips" role="toolbar" aria-label="Sort and filter">
        <Chip selected={Boolean(vegMode)} onClick={() => setVegMode(!vegMode)}>
          Pure veg
        </Chip>
        <Chip selected={openNow} onClick={() => setOpenNow(!openNow)}>
          Open now
        </Chip>
        {list !== "top10" &&
          SORTS.map(([id, label]) => (
            <Chip key={id} selected={sort === id} onClick={() => setSort(id)}>
              {label}
            </Chip>
          ))}
      </div>
      {state.status === "loading" ? (
        <div className="fh-list" role="status" aria-label="Loading restaurants">
          <SkeletonRestaurantCard />
          <SkeletonRestaurantCard />
          <SkeletonRestaurantCard />
        </div>
      ) : state.status === "error" ? (
        <ErrorState title="Restaurants didn't load" onRetry={() => setAttempt((n) => n + 1)} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={filtered ? "No restaurants match" : "No restaurants here yet"}
          subtitle={filtered ? "Try switching off a filter." : "Try another delivery address, or check back soon."}
        />
      ) : (
        <div className="fh-list">
          {shown.map((r, i) => (
            <RestaurantCard
              key={r.id}
              index={i}
              name={r.name}
              images={[...r.menuImages, ...r.coverImages, r.imageUrl].filter(Boolean).slice(0, 5)}
              rating={r.rating}
              deliveryTime={r.deliveryTime}
              priceForOne={r.priceForOne}
              offer={r.offerBadges[0]}
              cuisines={r.tags.slice(0, 3)}
              isPureVeg={r.isPureVeg}
              mustTry={r.featuredDishName ? { name: r.featuredDishName, price: r.priceForOne } : null}
              isOpen={r.isOpen}
              onOpen={() => navigate(restaurantPath(r))}
            />
          ))}
        </div>
      )}
    </AccountPage>
  )
}
