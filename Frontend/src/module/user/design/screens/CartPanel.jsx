import { Minus, Plus, ShoppingBag } from "lucide-react"
import { Button } from "../index"
import "./restaurant.css"

const rupees = (n) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`

/** Laptop and up: the cart stays beside the page instead of in a bar over it. */
export default function CartPanel({ cart, onCheckout, emptyHint = "Add a dish and it shows up here." }) {
  const lines = cart.cart || []
  if (!lines.length) {
    return (
      <aside className="fr-cart fr-cart--empty" aria-label="Your cart">
        <ShoppingBag aria-hidden="true" />
        <h2>Your cart is empty</h2>
        <p>{emptyHint}</p>
      </aside>
    )
  }
  const count = cart.itemCount || 0
  const from = lines[0].restaurantId === "hibermart-id" ? "Ongo Mart" : lines[0].restaurant
  return (
    <aside className="fr-cart" aria-label="Your cart">
      <div className="fr-cart__head">
        <h2>Your cart</h2>
        <span>
          {count} item{count === 1 ? "" : "s"}
        </span>
        {from && <p>From {from}</p>}
      </div>
      <ul className="fr-cart__lines">
        {lines.map((line) => {
          const qty = Number(line.quantity || 1)
          const size = line.variantName && !String(line.name).includes(line.variantName) ? line.variantName : null
          return (
            <li key={line.id}>
              <span className="fr-cart__name">
                {line.name}
                {size && <small>{size}</small>}
              </span>
              <span className="fr-cart__qty" role="group" aria-label={`${line.name} quantity`}>
                <button type="button" onClick={() => cart.change(line.id, qty - 1)} aria-label={qty === 1 ? `Remove ${line.name}` : `Remove one ${line.name}`}>
                  <Minus aria-hidden="true" />
                </button>
                <output aria-live="polite">{qty}</output>
                <button type="button" onClick={() => cart.change(line.id, qty + 1)} aria-label={`Add one more ${line.name}`}>
                  <Plus aria-hidden="true" />
                </button>
              </span>
              <span className="fr-cart__price">{rupees(Number(line.price || 0) * qty)}</span>
            </li>
          )
        })}
      </ul>
      <div className="fr-cart__foot">
        <div className="fr-cart__total">
          <span>Subtotal</span>
          <b>{rupees(cart.total || 0)}</b>
        </div>
        <p>Delivery fee and taxes are shown at checkout.</p>
        <Button onClick={onCheckout}>Go to checkout</Button>
      </div>
    </aside>
  )
}
