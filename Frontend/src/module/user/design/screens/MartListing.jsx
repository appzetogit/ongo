import { useMemo, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { PackageOpen, Search } from "lucide-react"
import { AppBar, Button, EmptyState, ErrorState, IconButton, SmartImage } from "../index"
import { SECTIONS, savingOf, useMartCart, useMartCatalog, useMartStatus } from "../data/martCatalog"
import { usePageTitle } from "../shell/pageTitle"
import { GridSkeleton, MART, MartFrame, ProductCard, StatusNotice, categoryPath } from "./martParts"

const SORTS = {
  relevance: ["Relevance", null],
  low: ["Price: low to high", (a, b) => a.offers[0].price - b.offers[0].price],
  high: ["Price: high to low", (a, b) => b.offers[0].price - a.offers[0].price],
  saving: ["Biggest savings", (a, b) => savingOf(b.offers[0]) - savingOf(a.offers[0])],
}

/** A category (in-mart/products/:categorySlug) or a home row's "See all" (in-mart/section/:sectionId). */
export default function MartListing() {
  const { categorySlug, sectionId } = useParams()
  const navigate = useNavigate()
  const catalog = useMartCatalog()
  const cart = useMartCart()
  const status = useMartStatus()
  const [sort, setSort] = useState("relevance")

  const view = useMemo(() => {
    if (sectionId) {
      const section = SECTIONS[sectionId]
      return section ? { title: section.title, rootId: null, products: section.pick(catalog.products), children: [] } : null
    }
    const is = (c) => c.slug === categorySlug || String(c.id) === categorySlug
    for (const root of catalog.categories) {
      if (is(root)) return { title: root.name, rootId: root.id, products: root.products, children: root.children, root }
      const child = root.children.find(is)
      if (child) {
        return { title: child.name, rootId: root.id, childId: child.id, products: root.products.filter((p) => p.categoryId === String(child.id)), children: root.children, root }
      }
    }
    return null
  }, [catalog, categorySlug, sectionId])

  const products = useMemo(() => {
    const by = SORTS[sort][1]
    const list = view?.products || []
    return by ? [...list].sort(by) : list
  }, [view, sort])
  const loading = catalog.status === "loading"
  usePageTitle(view?.title || "Mart")

  return (
    <MartFrame cart={cart} className="mt-listing">
      <AppBar
        title={view?.title || (loading ? "" : "Mart")}
        onBack={() => (window.history.length > 1 ? navigate(-1) : navigate(MART))}
        actions={
          <IconButton label="Search Mart" onClick={() => navigate(`${MART}/search`)}>
            <Search />
          </IconButton>
        }
      />
      <div className="mt-browse">
        <nav className="mt-side" aria-label="Mart categories">
          {catalog.categories.map((c) => (
            <Link key={c.id} to={categoryPath(c)} replace aria-current={view?.rootId === c.id ? "page" : undefined}>
              <SmartImage src={c.image} alt="" category="food" className="mt-side__img" />
              <span>{c.name}</span>
            </Link>
          ))}
        </nav>

        <div className="mt-browse__main">
          <StatusNotice status={status} />
          {loading ? (
            <GridSkeleton />
          ) : catalog.status === "error" ? (
            <ErrorState title="Products didn't load" onRetry={catalog.retry} />
          ) : !view || !products.length ? (
            <EmptyState
              icon={PackageOpen}
              title={view ? `No ${view.title.toLowerCase()} right now` : "We couldn't find that category"}
              subtitle="Pick another category, or see everything in Mart."
              action={
                <Button size="md" block={false} onClick={() => navigate(MART)}>
                  Go to Mart
                </Button>
              }
            />
          ) : (
            <>
              {view.children.length > 0 && (
                <div className="mt-subs">
                  <Link to={categoryPath(view.root)} replace className="mt-sub" aria-current={view.childId ? undefined : "page"}>
                    All
                  </Link>
                  {view.children.map((c) => (
                    <Link key={c.id} to={categoryPath(c)} replace className="mt-sub" aria-current={view.childId === c.id ? "page" : undefined}>
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
              <div className="mt-tools">
                <span>
                  {products.length} product{products.length === 1 ? "" : "s"}
                </span>
                <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort products">
                  {Object.entries(SORTS).map(([id, [label]]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-grid">
                {products.map((p) => (
                  <ProductCard key={p.key} product={p} cart={cart} />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </MartFrame>
  )
}
