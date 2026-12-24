import { Link, useNavigate } from "react-router-dom"
import { Clock3, MapPinOff } from "lucide-react"
import { BottomSheet, Button, FloatingCartBar, QuantityStepper, SkeletonBox, SmartImage, useIsLaptop } from "../index"
import { savingOf } from "../data/martCatalog"
import CartPanel from "./CartPanel"
import "./mart.css"

/** Pieces every Mart screen shares: product cards, rows, and the frame that holds the cart. */
export const MART = "/food/user/in-mart"
export const rupees = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
export const productPath = (product) => `/food/user/product/${encodeURIComponent(product.offers[0].id)}`
export const categoryPath = (cat) => `${MART}/products/${encodeURIComponent(cat.slug || cat.id)}`

export function MartStepper({ product, cart }) {
  const qty = cart.quantityOf(product)
  return (
    <QuantityStepper
      quantity={qty}
      name={product.name}
      onAdd={() => cart.addProduct(product)}
      onIncrement={() => cart.setQuantity(product, qty + 1)}
      onDecrement={() => cart.setQuantity(product, qty - 1)}
    />
  )
}

export function Price({ offer }) {
  return (
    <span className="mt-price">
      <b>{rupees(offer.price)}</b>
      {offer.mrp > offer.price && (
        <s>
          <span className="mt-sr">MRP </span>
          {rupees(offer.mrp)}
        </s>
      )}
    </span>
  )
}

export function ProductCard({ product, cart }) {
  const offer = cart.offerOf(product)
  const saving = savingOf(offer)
  return (
    <article className="mt-card">
      <div className="mt-card__media">
        <Link to={productPath(product)} className="mt-card__img" tabIndex={-1} aria-hidden="true">
          <SmartImage src={product.images[0]} alt="" category="food" />
        </Link>
        {saving > 0 && <span className="mt-card__off">{saving}% off</span>}
        <div className="mt-card__add">
          <MartStepper product={product} cart={cart} />
        </div>
      </div>
      <Price offer={offer} />
      <Link to={productPath(product)} className="mt-card__name">
        {product.name}
      </Link>
      {product.packSize && <span className="mt-card__pack">{product.packSize}</span>}
    </article>
  )
}

export function ProductRow({ title, products, to, cart }) {
  if (!products.length) return null
  return (
    <section className="mt-row">
      <header className="mt-row__head">
        <h2>{title}</h2>
        {to && (
          <Link to={to} aria-label={`See all: ${title}`}>
            See all
          </Link>
        )}
      </header>
      <div className="mt-row__list">
        {products.slice(0, 10).map((p) => (
          <ProductCard key={p.key} product={p} cart={cart} />
        ))}
      </div>
    </section>
  )
}

export function GridSkeleton({ count = 8 }) {
  return (
    <div className="mt-grid" role="status" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="mt-card">
          <SkeletonBox height={0} radius={16} style={{ aspectRatio: "1" }} />
          <SkeletonBox width="50%" height={14} />
          <SkeletonBox width="85%" height={12} />
        </div>
      ))}
    </div>
  )
}

export function StatusNotice({ status }) {
  if (!status) return null
  const Icon = status.kind === "away" ? MapPinOff : Clock3
  return (
    <p className="mt-notice" role="status">
      <Icon aria-hidden="true" />
      <span>
        <b>{status.title}</b>
        {status.text}
      </span>
    </p>
  )
}

/** Page | cart on laptops; page with a floating cart bar on phones and tablets. */
export function MartFrame({ cart, children, barOffset = 24, className = "" }) {
  const navigate = useNavigate()
  const laptop = useIsLaptop()
  const toCart = () => navigate("/food/user/cart")
  return (
    <div className={`mt ${className}`}>
      <div className="mt-main">{children}</div>
      {laptop ? (
        <CartPanel cart={cart} onCheckout={toCart} emptyHint="Add something and it shows up here." />
      ) : (
        <FloatingCartBar
          itemCount={cart.itemCount || 0}
          subtotal={cart.total || 0}
          images={(cart.cart || []).map((l) => l.image || l.imageUrl)}
          bumpKey={cart.itemCount}
          onOpen={toCart}
          onRemove={cart.clearCart}
          bottomOffset={barOffset}
        />
      )}
      <BottomSheet open={Boolean(cart.pending)} onClose={cart.cancelReplace} title="Start a new cart?">
        <p className="mv-body-medium">
          Your cart has items from {cart.cartRestaurantName}. Adding {cart.pending?.name} will clear it.
        </p>
        <div className="mt-sheet-actions">
          <Button onClick={cart.confirmReplace}>Start new cart</Button>
          <Button variant="outline" onClick={cart.cancelReplace}>
            Keep current cart
          </Button>
        </div>
      </BottomSheet>
    </div>
  )
}
