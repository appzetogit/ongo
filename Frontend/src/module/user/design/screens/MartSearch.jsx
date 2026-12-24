import { useEffect, useMemo, useRef } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeft, Clock3, Mic, Search, SearchX, X } from "lucide-react"
import { EmptyState, ErrorState, IconButton } from "../index"
import { SECTIONS, searchProducts, useMartCart, useMartCatalog } from "../data/martCatalog"
import { useRecentSearches } from "../data/useFoodSearch"
import { useVoiceSearch } from "../data/useVoiceSearch"
import { GridSkeleton, MART, MartFrame, ProductCard, ProductRow, categoryPath } from "./martParts"

/** Search over the whole Mart catalogue: product, brand, category and pack size. The query lives in ?q=. */
export default function MartSearch() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const query = params.get("q") || ""
  const setQuery = (q) => setParams(q ? { q } : {}, { replace: true })
  const input = useRef(null)
  const catalog = useMartCatalog()
  const cart = useMartCart()
  const recent = useRecentSearches("mv.recentMartSearches")
  const voice = useVoiceSearch((heard) => {
    setQuery(heard)
    recent.save(heard)
  })
  useEffect(() => input.current?.focus(), [])

  const results = useMemo(() => searchProducts(catalog.products, query), [catalog.products, query])
  const popular = useMemo(() => SECTIONS["best-sellers"].pick(catalog.products), [catalog.products])
  const typed = Boolean(query.trim())

  return (
    <MartFrame cart={cart} className="mt-search">
      <h1 className="mt-sr">Search Mart</h1>
      <form
        className="mt-searchbar mt-searchbar--field"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          recent.save(query)
          input.current?.blur()
        }}
      >
        <IconButton label="Back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(MART))}>
          <ArrowLeft />
        </IconButton>
        <label className="mt-field">
          <Search aria-hidden="true" />
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => results.length > 0 && recent.save(query)}
            placeholder="Search groceries and essentials"
            aria-label="Search Mart"
          />
          {typed && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("")
                input.current?.focus()
              }}
            >
              <X aria-hidden="true" />
            </button>
          )}
          {!typed && voice.supported && (
            <button type="button" aria-label="Search by voice" aria-pressed={voice.listening} onClick={voice.start}>
              <Mic aria-hidden="true" />
            </button>
          )}
        </label>
      </form>

      {catalog.status === "loading" ? (
        <GridSkeleton />
      ) : catalog.status === "error" ? (
        <ErrorState title="Mart didn't load" onRetry={catalog.retry} />
      ) : typed ? (
        results.length ? (
          <>
            <p className="mt-count" role="status">
              {results.length} result{results.length === 1 ? "" : "s"} for “{query.trim()}”
            </p>
            <div className="mt-grid">
              {results.map((p) => (
                <ProductCard key={p.key} product={p} cart={cart} />
              ))}
            </div>
          </>
        ) : (
          <EmptyState icon={SearchX} title={`Nothing found for “${query.trim()}”`} subtitle="Check the spelling, or try a shorter word." />
        )
      ) : (
        <>
          {recent.items.length > 0 && (
            <section className="mt-row">
              <header className="mt-row__head">
                <h2>Recent searches</h2>
                <button type="button" onClick={recent.clear}>
                  Clear
                </button>
              </header>
              <div className="mt-subs mt-subs--wrap">
                {recent.items.map((r) => (
                  <button key={r} type="button" className="mt-sub" onClick={() => setQuery(r)}>
                    <Clock3 aria-hidden="true" />
                    {r}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="mt-row">
            <header className="mt-row__head">
              <h2>Browse categories</h2>
            </header>
            <div className="mt-subs mt-subs--wrap">
              {catalog.categories.map((c) => (
                <Link key={c.id} to={categoryPath(c)} className="mt-sub">
                  {c.name}
                </Link>
              ))}
            </div>
          </section>
          <ProductRow title="Popular right now" products={popular} cart={cart} />
        </>
      )}
    </MartFrame>
  )
}
