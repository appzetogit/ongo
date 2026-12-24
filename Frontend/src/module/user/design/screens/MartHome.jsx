import { useEffect, useMemo, useState } from "react"
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom"
import { ChevronDown, MapPin, Search, ShoppingBasket } from "lucide-react"
import { getBanners } from "@/lib/api/inmartAPI"
import { useProfile } from "../../context/ProfileContext"
import { useLocationSelector } from "../../components/UserLayout"
import { useLocation as useUserLocation } from "../../hooks/useLocation"
import { EmptyState, ErrorState, PromoCarousel, SkeletonBox, SmartImage } from "../index"
import { SECTIONS, useMartCart, useMartCatalog, useMartStatus } from "../data/martCatalog"
import { GridSkeleton, MART, MartFrame, ProductRow, StatusNotice, categoryPath } from "./martParts"

const HOME_SECTIONS = ["sale", "best-sellers", "newly-launched"]

/** Banners come from Admin; with none set, the section is simply not there. */
function useBanners() {
  const [banners, setBanners] = useState([])
  useEffect(() => {
    let alive = true
    getBanners()
      .then((res) => {
        const list = (res?.data?.banners || []).map((b) => ({ id: b._id || b.id, imageUrl: b.imageUrl || b.image, alt: b.title || "", link: b.linkUrl || b.ctaLink || "" }))
        if (alive) setBanners(list.filter((b) => b.imageUrl))
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  return banners
}

export default function MartHome() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { openLocationSelector } = useLocationSelector()
  const { getDefaultAddress } = useProfile()
  const { location } = useUserLocation()
  const catalog = useMartCatalog()
  const cart = useMartCart()
  const status = useMartStatus()
  const banners = useBanners()

  const rows = useMemo(() => HOME_SECTIONS.map((id) => ({ id, title: SECTIONS[id].title, products: SECTIONS[id].pick(catalog.products) })), [catalog.products])

  // Older links and the previous header opened search with ?search=1.
  if (params.get("search")) return <Navigate to={`${MART}/search`} replace />

  const saved = getDefaultAddress?.()
  // With nothing chosen, the location hook answers "Select location" as if it were a place.
  const real = (v) => (v && !/^select location$/i.test(String(v).trim()) ? String(v) : "")
  const place = real(location?.area) || real(location?.city) || saved?.city || ""
  const detail = real(location?.formattedAddress) || real(location?.address) || saved?.street || ""

  return (
    <MartFrame cart={cart} barOffset={100} className="mt-home">
      <h1 className="mt-sr">Ongo Mart</h1>
      <header className="mt-top">
        <button type="button" className="mt-loc" onClick={openLocationSelector} aria-label={place ? `Delivering to ${place}. Change delivery address` : "Choose a delivery address"}>
          <MapPin aria-hidden="true" />
          <span>
            <b>
              {place || "Choose your address"}
              <ChevronDown aria-hidden="true" />
            </b>
            <small>{detail || "To see what can reach you"}</small>
          </span>
        </button>
      </header>
      <div className="mt-searchbar">
        <Link to={`${MART}/search`} className="mt-searchlink">
          <Search aria-hidden="true" />
          Search groceries and essentials
        </Link>
      </div>

      <StatusNotice status={status} />

      {catalog.status === "loading" ? (
        <>
          <div className="mt-cats" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <SkeletonBox key={i} height={0} radius={18} style={{ aspectRatio: "1" }} />
            ))}
          </div>
          <GridSkeleton />
        </>
      ) : catalog.status === "error" ? (
        <ErrorState title="Mart didn't load" onRetry={catalog.retry} />
      ) : !catalog.products.length ? (
        <EmptyState icon={ShoppingBasket} title="Nothing in Mart yet" subtitle="Products appear here once stores add them." />
      ) : (
        <>
          <nav className="mt-cats" aria-label="Mart categories">
            {catalog.categories.map((c) => (
              <Link key={c.id} to={categoryPath(c)}>
                <SmartImage src={c.image} alt="" category="food" className="mt-cats__img" />
                <span>{c.name}</span>
              </Link>
            ))}
          </nav>
          <PromoCarousel
            banners={banners}
            onSelect={(b) => {
              if (/^https?:/i.test(b.link)) window.location.assign(b.link)
              else if (b.link) navigate(b.link)
            }}
          />
          {rows.map((r) => (
            <ProductRow key={r.id} title={r.title} products={r.products} to={`${MART}/section/${r.id}`} cart={cart} />
          ))}
          {catalog.categories.map((c) => (
            <ProductRow key={c.id} title={c.name} products={c.products} to={categoryPath(c)} cart={cart} />
          ))}
        </>
      )}
    </MartFrame>
  )
}
