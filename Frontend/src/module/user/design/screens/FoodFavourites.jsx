import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Heart } from "lucide-react"
import { Button, EmptyState, ErrorState, IconButton, RatingPill, SegmentedControl, SkeletonBox, SmartImage, VegMark } from "../index"
import { mapFood, mapRestaurant, restaurantPath } from "../data/catalog"
import { loadFavorites, useFavorites } from "../data/favorites"
import { useAppMode } from "../shell/AppModeProvider"
import { useMartEnabled } from "../shell/featureFlags"
import { AccountPage, money } from "./accountParts"

/** Favourites (profile/favorites): restaurants, dishes and Mart products saved on the account. */
function FavCard({ image, category, name, note, meta, onOpen, onRemove }) {
  return (
    <article className="ac-fav">
      <button type="button" className="ac-fav__main" onClick={onOpen}>
        <SmartImage src={image} alt="" category={category} className="ac-fav__img" />
        <span className="ac-fav__text">
          <b>{name}</b>
          {note && <small>{note}</small>}
          <span className="ac-fav__meta">{meta}</span>
        </span>
      </button>
      <IconButton label={`Remove ${name} from favourites`} onClick={onRemove}>
        <Heart />
      </IconButton>
    </article>
  )
}

const EMPTY = {
  restaurants: ["No favourite restaurants yet", "Tap the heart on a restaurant to keep it here.", "Find restaurants", "/food/user/restaurants"],
  dishes: ["No favourite dishes yet", "Dishes you save in the Ongo app show here too.", "Browse food", "/food/user"],
  products: ["No favourite products yet", "Tap the heart on a Mart product to keep it here.", "Go to Mart", "/food/user/in-mart"],
}

export default function FoodFavourites() {
  const navigate = useNavigate()
  const { mode } = useAppMode()
  const martEnabled = useMartEnabled()
  const fav = useFavorites()
  const [picked, setPicked] = useState(null)
  const tab = picked || (mode === "mart" ? "products" : "restaurants")

  const restaurants = fav.restaurants.map(mapRestaurant).filter((r) => fav.restaurantIds.includes(r.id))
  const dishes = fav.dishes.map((f) => mapFood(f)).filter((f) => fav.foodIds.includes(f.id))
  const products = fav.products.map((f) => mapFood(f)).filter((f) => fav.foodIds.includes(f.id))
  const count = (label, list) => (list.length ? `${label} (${list.length})` : label)
  const [title, subtitle, action, to] = EMPTY[tab]
  const shown = { restaurants, dishes, products }[tab]

  const foodCard = (f, onOpen) => (
    <FavCard
      key={f.id}
      image={f.image}
      category="food"
      name={f.name}
      note={f.isAvailable ? f.description : "Not available right now"}
      meta={
        <>
          {tab === "dishes" && <VegMark veg={f.isVeg} />}
          {money(f.price)}
        </>
      }
      onOpen={onOpen}
      onRemove={() => fav.change("food", f.id, false)}
    />
  )

  return (
    <AccountPage title="Favourites" wide>
      <SegmentedControl
        label="Show"
        value={tab}
        onChange={setPicked}
        options={[
          { value: "restaurants", label: count("Restaurants", restaurants) },
          { value: "dishes", label: count("Dishes", dishes) },
          ...(martEnabled || mode === "mart" ? [{ value: "products", label: count("Mart", products) }] : []),
        ]}
      />
      {fav.status === "loading" || fav.status === "idle" ? (
        <div className="ac-cards" role="status" aria-label="Loading your favourites">
          {[0, 1, 2].map((i) => (
            <SkeletonBox key={i} height={98} radius={18} />
          ))}
        </div>
      ) : fav.status === "error" ? (
        <ErrorState title="Your favourites didn't load" onRetry={loadFavorites} />
      ) : shown.length === 0 ? (
        <EmptyState
          icon={Heart}
          title={title}
          subtitle={subtitle}
          action={
            <Button size="md" block={false} onClick={() => navigate(to)}>
              {action}
            </Button>
          }
        />
      ) : (
        <div className="ac-cards">
          {tab === "restaurants" &&
            restaurants.map((r) => (
              <FavCard
                key={r.id}
                image={r.imageUrl}
                name={r.name}
                note={r.tags.join(", ")}
                meta={
                  <>
                    <RatingPill value={r.rating} />
                    {r.isOpen ? r.deliveryTime : "Closed now"}
                  </>
                }
                onOpen={() => navigate(restaurantPath(r))}
                onRemove={() => fav.change("restaurant", r.id, false)}
              />
            ))}
          {tab === "dishes" && dishes.map((f) => foodCard(f, () => navigate(restaurantPath({ slug: "", id: f.restaurantId }))))}
          {tab === "products" && products.map((f) => foodCard(f, () => navigate(`/food/user/product/${encodeURIComponent(f.id)}`)))}
        </div>
      )}
    </AccountPage>
  )
}
