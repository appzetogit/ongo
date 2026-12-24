import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { BadgePercent, Copy } from "lucide-react"
import apiClient, { restaurantAPI } from "@food/api"
import offerBanner from "@/assets/offerpagebanner.png"
import { AppBar, EmptyState, ErrorState, SkeletonBanner, SmartImage, toast } from "../index"
import { mapRestaurant, restaurantPath } from "../data/catalog"
import { useBack } from "./accountParts"
import { useDeliveryZone } from "../data/useDeliveryZone"
import { useAppMode } from "../shell/AppModeProvider"
import { RestaurantRow, rupees } from "./foodCards"

/**
 * Offers: every live coupon, with its code and the restaurants that take it.
 *
 * The page it replaces drew only `groupedByOffer`, which the backend returns
 * empty, so live coupons in `allOffers` showed as a blank page.
 *
 * `coupons` is the same list opened from Profile. Profile is shared by Food and
 * Mart, so there it lists the coupons of whichever one the customer is in.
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

function OfferCard({ offer, restaurants, mart, onOpen }) {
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
          <p>{everywhere ? `Works at every ${mart ? "store" : "restaurant"}` : `Works at selected ${mart ? "stores" : "restaurants"}`}</p>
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

export default function FoodOffers({ coupons = false }) {
  const navigate = useNavigate()
  const back = useBack(coupons ? "/food/user/profile" : "/food/user")
  const { mode } = useAppMode()
  const mart = coupons && mode === "mart"
  const { zoneId, zoneReady } = useDeliveryZone()
  const [state, setState] = useState({ status: "loading", offers: [] })
  const [restaurants, setRestaurants] = useState([])
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    setState({ status: "loading", offers: [] })
    ;(mart ? apiClient.get("/quick/restaurant/offers", { contextModule: "user" }) : restaurantAPI.getPublicOffers()).then(
      (res) => alive && setState({ status: "ready", offers: res?.data?.data?.allOffers || [] }),
      () => alive && setState({ status: "error", offers: [] }),
    )
    return () => {
      alive = false
    }
  }, [attempt, mart])

  // The restaurant rows are extra: without them the coupons still show.
  useEffect(() => {
    if (!zoneReady || mart) return undefined
    let alive = true
    restaurantAPI.getRestaurants({ limit: 50, ...(zoneId ? { zoneId } : {}) }).then(
      (res) => alive && setRestaurants((res?.data?.data?.restaurants || []).map(mapRestaurant)),
      () => {},
    )
    return () => {
      alive = false
    }
  }, [zoneId, zoneReady, attempt, mart])

  return (
    <div className="fof">
      <AppBar title={coupons ? "Coupons" : "Offers"} onBack={back} />
      {!coupons && <SmartImage src={offerBanner} alt="Flash offers" className="fof__banner" eager />}
      {state.status === "loading" ? (
        <div role="status" aria-label="Loading offers">
          <SkeletonBanner height={96} />
        </div>
      ) : state.offers.length ? (
        state.offers.map((offer) => (
          <OfferCard key={offer.id || offer.couponCode} offer={offer} restaurants={mart ? [] : restaurants} mart={mart} onOpen={(r) => navigate(restaurantPath(r))} />
        ))
      ) : state.status === "error" ? (
        <ErrorState title="Offers didn't load" onRetry={() => setAttempt((n) => n + 1)} />
      ) : (
        <EmptyState icon={BadgePercent} title="No offers right now" subtitle="New offers appear here as soon as they start." />
      )}
    </div>
  )
}
