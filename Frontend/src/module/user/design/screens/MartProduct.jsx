import { useEffect, useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { Heart, PackageX, Search, Star, Store } from "lucide-react"
import { AppBar, Button, EmptyState, ErrorState, IconButton, SkeletonBox, SmartImage } from "../index"
import { useFavorites } from "../data/favorites"
import { usePageTitle } from "../shell/pageTitle"
import { savingOf, useMartCart, useMartCatalog, useMartStatus } from "../data/martCatalog"
import { MART, MartFrame, MartStepper, Price, ProductRow, StatusNotice, categoryPath, rupees } from "./martParts"

/** One Mart product (product/:id, where :id is any store's listing of it). */
export default function MartProduct() {
  const { id } = useParams()
  const navigate = useNavigate()
  const catalog = useMartCatalog()
  const cart = useMartCart()
  const status = useMartStatus()
  const favorites = useFavorites()
  const [shown, setShown] = useState(0)
  useEffect(() => setShown(0), [id])

  const product = catalog.byId.get(id)
  usePageTitle(product?.name || "Mart")
  const category = product && catalog.categories.find((c) => c.products.includes(product))
  const similar = useMemo(() => (category ? category.products.filter((p) => p !== product) : []), [category, product])
  const offer = product && cart.offerOf(product)
  const saving = offer ? savingOf(offer) : 0
  const inCart = product ? cart.quantityOf(product) : 0
  // The same product from another store counts as saved too.
  const savedIds = product ? product.offers.map((o) => o.id).filter((x) => favorites.foodIds.includes(x)) : []
  const toggleSaved = () => {
    if (!favorites.signedIn) navigate("/food/user/auth/sign-in", { state: { from: `/food/user/product/${id}` } })
    else if (savedIds.length) savedIds.forEach((x) => favorites.change("food", x, false))
    else favorites.change("food", offer.id, true)
  }
  const others = product ? product.offers.filter((o) => o !== offer) : []

  const bar = (
    <AppBar
      title={category?.name || ""}
      onBack={() => (window.history.length > 1 ? navigate(-1) : navigate(MART))}
      actions={
        <>
          {product && (
            <IconButton label={savedIds.length ? `Remove ${product.name} from favourites` : `Save ${product.name} to favourites`} aria-pressed={savedIds.length > 0} onClick={toggleSaved}>
              <Heart fill={savedIds.length ? "currentColor" : "none"} color={savedIds.length ? "#e04444" : "currentColor"} />
            </IconButton>
          )}
          <IconButton label="Search Mart" onClick={() => navigate(`${MART}/search`)}>
            <Search />
          </IconButton>
        </>
      }
    />
  )

  if (!product) {
    return (
      <MartFrame cart={cart}>
        {bar}
        {catalog.status === "loading" ? (
          <div className="mt-product" role="status" aria-label="Loading product">
            <SkeletonBox height={0} radius={24} style={{ aspectRatio: "1" }} />
            <div className="mt-product__info">
              <SkeletonBox width="70%" height={26} />
              <SkeletonBox width="30%" height={18} />
              <SkeletonBox width="40%" height={30} />
            </div>
          </div>
        ) : catalog.status === "error" ? (
          <ErrorState title="This product didn't load" onRetry={catalog.retry} />
        ) : (
          <EmptyState
            icon={PackageX}
            title="This product isn't available"
            subtitle="It may be sold out, or not sold near your address."
            action={
              <Button size="md" block={false} onClick={() => navigate(MART)}>
                Go to Mart
              </Button>
            }
          />
        )}
      </MartFrame>
    )
  }

  return (
    <MartFrame cart={cart}>
      {bar}
      <StatusNotice status={status} />
      <article className="mt-product">
        <div className="mt-product__media">
          <div className="mt-product__img">
            <SmartImage src={product.images[shown] || product.images[0]} alt={product.name} category="food" eager />
            {saving > 0 && <span className="mt-card__off">{saving}% off</span>}
          </div>
          {product.images.length > 1 && (
            <div className="mt-product__thumbs">
              {product.images.map((src, i) => (
                <button key={src} type="button" aria-pressed={i === shown} aria-label={`Photo ${i + 1} of ${product.images.length}`} onClick={() => setShown(i)}>
                  <SmartImage src={src} alt="" category="food" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="mt-product__info">
          {product.brand && <p className="mt-product__brand">{product.brand}</p>}
          <h1>{product.name}</h1>
          <p className="mt-product__meta">
            {product.packSize && <span>{product.packSize}</span>}
            {product.rating > 0 && product.ratings > 0 && (
              <span>
                <Star aria-hidden="true" />
                {product.rating.toFixed(1)} ({product.ratings})
              </span>
            )}
          </p>
          <div className="mt-product__buy">
            <Price offer={offer} />
            {inCart > 0 ? (
              <MartStepper product={product} cart={cart} />
            ) : (
              <Button size="md" block={false} onClick={() => cart.addProduct(product)}>
                Add to cart
              </Button>
            )}
          </div>
          <p className="mt-product__seller">
            <Store aria-hidden="true" />
            <span>
              Sold by <b>{offer.sellerName || "Ongo Mart"}</b>
              {others.length > 0 && <small>Also at {others.map((o) => `${o.sellerName} (${rupees(o.price)})`).join(", ")}</small>}
            </span>
          </p>
          {product.description && (
            <section>
              <h2>About this product</h2>
              <p>{product.description}</p>
            </section>
          )}
          {category && (
            <Link to={categoryPath(category)} className="mt-product__cat">
              More in {category.name}
            </Link>
          )}
        </div>
      </article>
      <ProductRow title="You might also like" products={similar} to={category && categoryPath(category)} cart={cart} />
    </MartFrame>
  )
}
