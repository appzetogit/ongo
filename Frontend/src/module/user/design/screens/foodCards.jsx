import { Minus, Plus, Star, Timer } from "lucide-react"
import { SmartImage } from "../index"
import "./home.css"

/** Small food cards shared by Home, 99 Store and Offers. */

export const rupees = (n) => `₹${Math.round(Number(n) || 0)}`

function MiniQty({ quantity, onAdd, onIncrement, onDecrement, name }) {
  if (quantity <= 0) {
    return (
      <span className="fh-miniqty">
        <button type="button" onClick={onAdd} aria-label={`Add ${name}`}>
          <Plus aria-hidden="true" />
        </button>
      </span>
    )
  }
  return (
    <span className="fh-miniqty fh-miniqty--active" role="group" aria-label={`${name} quantity`}>
      <button type="button" onClick={onDecrement} aria-label={`Remove one ${name}`}>
        <Minus aria-hidden="true" />
      </button>
      <output key={quantity} aria-live="polite">
        {quantity}
      </output>
      <button type="button" onClick={onIncrement} aria-label={`Add one more ${name}`}>
        <Plus aria-hidden="true" />
      </button>
    </span>
  )
}

export function DishCard({ food, quantity, onAdd, onChange, onOpen, showRestaurant = false }) {
  return (
    <article className="fh-99card">
      <span onClick={() => onOpen(food)}>
        <SmartImage src={food.image} alt={food.name} category="food" className="fh-99card__img" />
      </span>
      {food.rating > 0 && (
        <span className="fh-99card__rating">
          <Star aria-hidden="true" />
          {food.rating.toFixed(1)}
        </span>
      )}
      <span className="fh-99card__add">
        <MiniQty
          name={food.name}
          quantity={quantity}
          onAdd={() => onAdd(food)}
          onIncrement={() => onChange(food, quantity + 1)}
          onDecrement={() => onChange(food, quantity - 1)}
        />
      </span>
      <div className="fh-99card__body">
        <h3 className="fh-99card__name">{food.name}</h3>
        {showRestaurant && food.restaurantName && (
          <button type="button" className="fh-99card__from" onClick={() => onOpen(food)}>
            {food.restaurantName}
          </button>
        )}
        <div className="fh-99card__meta">
          <span className="fh-99card__price">{rupees(food.price)}</span>
          {food.prepTime && (
            <span className="fh-99card__time">
              <Timer aria-hidden="true" />
              {/\d$/.test(food.prepTime) ? `${food.prepTime} min` : food.prepTime}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

export function RestaurantRow({ restaurants, onOpen }) {
  return (
    <div className="fh-scroll fh-near">
      {restaurants.map((r) => {
        const info = [
          r.priceForOne > 0 && `${rupees(r.priceForOne)} for one`,
          r.isFreeDelivery || r.deliveryFee === 0 ? "Free Delivery" : r.deliveryFee > 0 ? `${rupees(r.deliveryFee)} Delivery` : null,
          r.tags[0],
        ]
          .filter(Boolean)
          .join(" • ")
        return (
          <button key={r.id} type="button" className="fh-near__card" onClick={() => onOpen(r)}>
            <span className="fh-near__media">
              <SmartImage src={r.imageUrl} alt="" />
              {r.deliveryTime && <span className="fh-near__time">{r.deliveryTime}</span>}
              <span className="fh-near__logo">
                <SmartImage src={r.imageUrl} alt="" />
              </span>
            </span>
            <span className="fh-near__row">
              <span className="fh-near__name">{r.name}</span>
              {r.rating > 0 && (
                <span className="fh-near__rating">
                  <Star aria-hidden="true" />
                  {r.rating.toFixed(1)}
                </span>
              )}
            </span>
            {info && <span className="fh-near__info">{info}</span>}
          </button>
        )
      })}
    </div>
  )
}
