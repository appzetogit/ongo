import { useCallback, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { UtensilsCrossed } from "lucide-react"
import { restaurantAPI } from "@food/api"
import { useProfile } from "../../context/ProfileContext"
import { AppBar, BottomSheet, Button, EmptyState, FloatingCartBar, SkeletonBanner } from "../index"
import { mapFood, restaurantPath, toCartItem } from "../data/catalog"
import { useCartActions } from "../data/useCartActions"
import { useDeliveryZone } from "../data/useDeliveryZone"
import { DishCard } from "./foodCards"

/**
 * 99 Store: every dish at ₹99 or less in the customer's zone.
 *
 * Uses the same dish list and price rule as Home's 99 STORE section, so "View
 * All" always shows at least what Home did. The page it replaces asked the
 * banner endpoint for restaurants and so was always empty.
 */
const MAX_PRICE = 99
const ALL = "All"

export default function FoodStore99() {
  const navigate = useNavigate()
  const { vegMode, setVegMode } = useProfile()
  const cart = useCartActions()
  const { zoneId, zoneReady } = useDeliveryZone()
  const [state, setState] = useState({ status: "loading", foods: [] })
  const [category, setCategory] = useState(ALL)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!zoneReady) return undefined
    let alive = true
    setState((s) => ({ ...s, status: "loading" }))
    restaurantAPI.getPublicFoods(zoneId ? { zoneId } : {}).then(
      (res) => {
        const list = res?.data?.data?.foods
        const foods = (Array.isArray(list) ? list : []).map((f) => mapFood(f)).filter((f) => f.price > 0 && f.price <= MAX_PRICE)
        if (alive) setState({ status: "ready", foods })
      },
      () => alive && setState({ status: "error", foods: [] }),
    )
    return () => {
      alive = false
    }
  }, [zoneId, zoneReady, attempt])

  const available = useMemo(() => (vegMode ? state.foods.filter((f) => f.isVeg) : state.foods), [state.foods, vegMode])
  const categories = useMemo(() => [ALL, ...new Set(available.map((f) => f.categoryName).filter(Boolean))], [available])
  // The chosen category can vanish when veg mode is switched on.
  const active = categories.includes(category) ? category : ALL
  const foods = active === ALL ? available : available.filter((f) => f.categoryName === active)

  const openFood = useCallback((food) => navigate(restaurantPath({ slug: "", id: food.restaurantId })), [navigate])

  return (
    <div className="f99">
      <AppBar title="99 Store" onBack={() => navigate(-1)} />
      <p className="f99__sub">Dishes at ₹99 or less from restaurants near you</p>

      {state.status === "ready" && state.foods.length > 0 && (
        <div className="fh-scroll fh-pills f99__filters" role="toolbar" aria-label="Filter dishes">
          <button type="button" className="fh-pill" aria-pressed={Boolean(vegMode)} onClick={() => setVegMode(!vegMode)}>
            <b>Veg only</b>
          </button>
          {categories.map((name) => (
            <button key={name} type="button" className="fh-pill fh-pill--choice" aria-pressed={name === active} onClick={() => setCategory(name)}>
              <span>{name}</span>
            </button>
          ))}
        </div>
      )}

      {state.status === "loading" ? (
        <div role="status" aria-label="Loading dishes">
          <SkeletonBanner height={320} />
        </div>
      ) : foods.length ? (
        <div className="f99__grid">
          {foods.map((food) => (
            <DishCard
              key={food.id}
              food={food}
              showRestaurant
              quantity={cart.quantityOf(food.id)}
              onAdd={(f) => cart.add(toCartItem(f))}
              onChange={(f, next) => cart.change(f.id, next)}
              onOpen={openFood}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={UtensilsCrossed}
          title={state.status === "error" ? "Dishes didn't load" : vegMode ? "No veg dishes under ₹99 right now" : "No dishes under ₹99 right now"}
          subtitle={state.status === "error" ? "Check your connection and try again." : "New dishes are added often, so check back soon."}
          action={
            state.status === "error" && (
              <Button size="md" block={false} onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </Button>
            )
          }
        />
      )}

      <FloatingCartBar
        itemCount={cart.itemCount || 0}
        subtotal={cart.total || 0}
        images={(cart.cart || []).map((i) => i.image || i.imageUrl)}
        bumpKey={cart.lastAddEvent}
        bottomOffset={96}
        onOpen={() => navigate("/food/user/cart")}
        onRemove={cart.clearCart}
      />

      <BottomSheet open={Boolean(cart.pending)} onClose={cart.cancelReplace} title="Start a new cart?">
        <p className="mv-body-medium">
          Your cart has items from {cart.cartRestaurantName}. Adding {cart.pending?.name} will clear it.
        </p>
        <div className="fh-sheet-actions">
          <Button onClick={cart.confirmReplace}>Start new cart</Button>
          <Button variant="outline" onClick={cart.cancelReplace}>
            Keep current cart
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
