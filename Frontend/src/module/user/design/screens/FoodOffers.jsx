import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { BadgePercent, Copy } from "lucide-react"
import { restaurantAPI } from "@food/api"
import offerBanner from "@/assets/offerpagebanner.png"
import { AppBar, Button, EmptyState, SkeletonBanner, SmartImage, toast } from "../index"
import { mapRestaurant, restaurantPath } from "../data/catalog"
import { useDeliveryZone } from "../data/useDeliveryZone"
import { RestaurantRow, rupees } from "./foodCards"

/**
 * Offers: every live coupon, with its code and the restaurants that take it.
 *
 * The page it replaces drew only `groupedByOffer`, which the backend returns
 * empty, so live coupons in `allOffers` showed as a blank page.
 */
const endsOn = (value) => {
  const date = value ? new Date(value) : null
  return date && !Number.isNaN(date.getTime())
    ? `Valid till ${date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}`
    : null
}

async function copyCode(code) {
  try {
    await navigator.clipboard.writeText(code)
    toast.success(`${code} copied`)
  } catch {
    toast.info(`Use code ${code} at checkout`)
  }
}

function OfferCard({ offer, restaurants, onOpen }) {
  const terms = [
    offer.minOrderValue > 0 && `On orders above ${rupees(offer.minOrderValue)}`,
    offer.isFirstOrderOnly && "First order only",
    endsOn(offer.endDate),
  ].filter(Boolean)
  const ids = new Set((offer.restaurantIds || []).map(String))
  const everywhere = offer.restaurantScope !== "selected"
  const takesIt = everywhere ? [] : restaurants.filter((r) => ids.has(r.id))
  return (
    <section className="fof-offer" aria-label={offer.title}>
      <div className="fof-card">
        <span className="fof-card__icon" aria-hidden="true">
          <BadgePercent />
        </span>
        <div className="fof-card__text">
          <h2>{offer.title}</h2>
          {terms.length > 0 && <p>{terms.join(" • ")}</p>}
          {everywhere && <p>Works at every restaurant</p>}
        </div>
        {offer.couponCode && (
          <button type="button" className="fof-code" onClick={() => copyCode(offer.couponCode)} aria-label={`Copy code ${offer.couponCode}`}>
            {offer.couponCode}
            <Copy aria-hidden="true" />
          </button>
        )}
      </div>
      {takesIt.length > 0 && <RestaurantRow restaurants={takesIt} onOpen={onOpen} />}
    </section>
  )
}

export default function FoodOffers() {
  const navigate = useNavigate()
  const { zoneId, zoneReady } = useDeliveryZone()
  const [state, setState] = useState({ status: "loading", offers: [] })
  const [restaurants, setRestaurants] = useState([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setState({ status: "loading", offers: [] })
    restaurantAPI.getPublicOffers().then(
      (res) => alive && setState({ status: "ready", offers: res?.data?.data?.allOffers || [] }),
      () => alive && setState({ status: "error", offers: [] }),
    )
    return () => {
      alive = false
    }
  }, [attempt])

  // The restaurant rows are extra: without them the coupons still show.
  useEffect(() => {
    if (!zoneReady) return undefined
    let alive = true
    restaurantAPI.getRestaurants({ limit: 50, ...(zoneId ? { zoneId } : {}) }).then(
      (res) => alive && setRestaurants((res?.data?.data?.restaurants || []).map(mapRestaurant)),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [zoneId, zoneReady, attempt])

  return (
    <div className="fof">
      <AppBar title="Offers" onBack={() => navigate(-1)} />
      <SmartImage src={offerBanner} alt="Flash offers" className="fof__banner" eager />
      {state.status === "loading" ? (
        <div role="status" aria-label="Loading offers">
          <SkeletonBanner height={96} />
        </div>
      ) : state.offers.length ? (
        state.offers.map((offer) => (
          <OfferCard key={offer.id || offer.couponCode} offer={offer} restaurants={restaurants} onOpen={(r) => navigate(restaurantPath(r))} />
        ))
      ) : (
        <EmptyState
          icon={BadgePercent}
          title={state.status === "error" ? "Offers didn't load" : "No offers right now"}
          subtitle={state.status === "error" ? "Check your connection and try again." : "New offers appear here as soon as they start."}
          action={
            state.status === "error" && (
              <Button size="md" block={false} onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </Button>
            )
          }
        />
      )}
    </div>
  )
}
