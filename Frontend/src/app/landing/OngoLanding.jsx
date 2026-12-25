import { SUPPORT_EMAIL, SUPPORT_PHONE_LABEL } from "@/shared/contact"
import { useEffect, useRef, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import {
  ArrowRight,
  ChevronDown,
  Gift,
  LifeBuoy,
  Mail,
  MapPin,
  Menu,
  Phone,
  TicketPercent,
  Wallet,
  X,
} from "lucide-react"
import apiClient from "../../services/api"
import { OngoLockup, OngoMark, MiniRider } from "./OngoMark"
import { FoodArt, MartArt, StoreArt, StepPayArt, StepPinArt, StepTrackArt } from "./Illustrations"
import "./brandFonts"
import "./landing.css"

/**
 * ongofood.in's front door.
 *
 * The page is a delivery run: the logo assembles itself in the hero, a rider
 * rides the road under the header as you scroll, and parks at the door in the
 * footer. Everything shown is something the app really does today; contact
 * details and legal links come from Admin and are hidden while empty.
 */

const SHOP = "/food/user/"
const MART = "/food/user/in-mart"
const PARTNER_SIGNUP = "/restaurant/signup"
const PARTNER_LOGIN = "/restaurant/login"

/** The model's default -- not a real mailbox until Business Setup is filled in. */
const PLACEHOLDER_EMAILS = new Set(["admin@ongofood.in"])

const LEGAL = [
  { key: "about", label: "About us" },
  { key: "contact", label: "Contact us" },
  { key: "privacy", label: "Privacy policy" },
  { key: "terms", label: "Terms of service" },
  { key: "refund", label: "Refund policy" },
  { key: "cancellation", label: "Cancellation policy" },
]

function useFeatureFlags() {
  const [flags, setFlags] = useState(null)
  useEffect(() => {
    let alive = true
    apiClient
      .get("/food/admin/feature-settings/public")
      .then((res) => {
        const rows = Array.isArray(res?.data?.data) ? res.data.data : []
        const map = {}
        for (const r of rows) if (r?.key) map[r.key] = r.isEnabled !== false
        if (alive) setFlags(map)
      })
      .catch(() => alive && setFlags({}))
    return () => {
      alive = false
    }
  }, [])
  return flags
}

function useBusiness() {
  const [biz, setBiz] = useState(null)
  useEffect(() => {
    let alive = true
    apiClient
      .get("/food/admin/business-settings/public")
      .then((res) => alive && setBiz(res?.data?.data || {}))
      .catch(() => alive && setBiz({}))
    return () => {
      alive = false
    }
  }, [])
  return biz
}

/** Only legal pages that actually have text get a footer link. */
function useLegalPages() {
  const [pages, setPages] = useState([])
  useEffect(() => {
    let alive = true
    Promise.all(
      LEGAL.map((p) =>
        apiClient
          .get(`/food/pages/${p.key}`, { params: { module: "USER" } })
          .then((res) => {
            const payload = res?.data?.data ?? res?.data
            const data = payload && "content" in payload ? payload : payload?.data
            const text = String(payload?.description || data?.content || "").replace(/<[^>]*>/g, "").trim()
            return text ? p : null
          })
          .catch(() => null),
      ),
    ).then((list) => alive && setPages(list.filter(Boolean)))
    return () => {
      alive = false
    }
  }, [])
  return pages
}

function contactFrom(biz) {
  if (!biz) return { email: SUPPORT_EMAIL, phone: SUPPORT_PHONE_LABEL }
  const email = String(biz.email || "").trim()
  const number = String(biz.phone?.number || "").trim()
  const code = String(biz.phone?.countryCode || "").trim()
  const titleCase = (v) => String(v || "").trim().replace(/\b\w/g, (c) => c.toUpperCase())
  const address = [titleCase(biz.address), titleCase(biz.city), titleCase(biz.state), String(biz.pincode || "").trim()]
    .filter(Boolean)
    .join(", ")
  return {
    company: String(biz.companyName || "").trim(),
    email: email && !PLACEHOLDER_EMAILS.has(email.toLowerCase()) ? email : SUPPORT_EMAIL,
    phone: number ? `${code} ${number}`.trim() : SUPPORT_PHONE_LABEL,
    address,
  }
}

function Arc({ className = "ol-kicker-arc" }) {
  return (
    <svg className={className} viewBox="0 0 120 14" aria-hidden="true">
      <path d="M2 12 Q60 -2 118 8 Q60 4 2 12 Z" fill="currentColor" />
    </svg>
  )
}

function Door() {
  return (
    <svg className="ol-arrive-door" viewBox="0 0 74 78" aria-hidden="true">
      <path d="M6 34 L37 8 L68 34 V76 H6 Z" fill="#C70203" />
      <rect x="28" y="46" width="18" height="30" rx="3" fill="#fff" />
      <g className="ol-arrive-pin">
        <path d="M37 30 C29 21 24 15 24 9 A13 13 0 0 1 50 9 C50 15 45 21 37 30 Z" fill="#FCBD04" transform="translate(0 -14)" />
        <circle cx="37" cy="-5" r="4.5" fill="#C70203" />
      </g>
    </svg>
  )
}

export default function OngoLanding() {
  const flags = useFeatureFlags()
  const biz = useBusiness()
  const legal = useLegalPages()
  const contact = contactFrom(biz)

  const rootRef = useRef(null)
  const markRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const martOn = flags ? flags.quick_commerce !== false : true
  const landingOn = flags ? flags.root_landing_and_unregistered_control !== false : true

  // Page title, description, and hand-off from the boot loader in index.html.
  useEffect(() => {
    const prevTitle = document.title
    document.title = "Ongo | Everything. On the go."
    const meta = document.querySelector('meta[name="description"]')
    const prevDesc = meta?.getAttribute("content")
    meta?.setAttribute(
      "content",
      "Order food from restaurants near you, plus groceries and daily essentials from local stores, and track it to your door with Ongo.",
    )
    // Hold the logo's assembly until the loader has gone, so it is actually seen.
    const mark = markRef.current?.querySelector("svg")
    mark?.classList.add("om-wait")
    const boot = document.getElementById("ongo-boot")
    const fonts = document.fonts?.ready || Promise.resolve()
    Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).then(() => {
      if (boot) {
        boot.classList.add("is-done")
        setTimeout(() => boot.remove(), 320)
      }
      document.documentElement.style.background = ""
      setTimeout(() => mark?.classList.remove("om-wait"), boot ? 180 : 0)
    })
    return () => {
      document.title = prevTitle
      if (meta && prevDesc != null) meta.setAttribute("content", prevDesc)
    }
  }, [])

  // Reveal-on-scroll, rider road progress, header shadow, pausing the hero when off screen.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    root.classList.add("ol-js")

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in")
            reveal.unobserve(e.target)
          }
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.12 },
    )
    root.querySelectorAll(".ol-reveal, .ol-arrive").forEach((el) => reveal.observe(el))

    const mark = markRef.current?.querySelector("svg")
    const idleTimer = setTimeout(() => mark?.classList.add("is-idle"), 3400)
    const heroWatch = new IntersectionObserver(([e]) => {
      mark?.classList.toggle("is-paused", !e.isIntersecting)
    })
    if (mark) heroWatch.observe(mark)

    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const max = document.documentElement.scrollHeight - window.innerHeight
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        root.style.setProperty("--ol-progress", p.toFixed(4))
        setScrolled(window.scrollY > 8)
      })
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)

    return () => {
      reveal.disconnect()
      heroWatch.disconnect()
      clearTimeout(idleTimer)
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [landingOn])

  if (!landingOn) return <Navigate to={SHOP} replace />

  const closeMenu = () => setMenuOpen(false)
  const hasContact = contact.email || contact.phone || contact.address
  const year = new Date().getFullYear()

  return (
    <div className="ol" ref={rootRef}>
      <a className="ol-skip" href="#main">
        Skip to content
      </a>

      <header className={`ol-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="ol-wrap ol-header-row">
          <Link to="/" className="ol-lockup-link" aria-label="Ongo home" style={{ textDecoration: "none" }}>
            <OngoLockup />
          </Link>
          <nav id="ol-nav" aria-label="Main" className={`ol-nav ${menuOpen ? "is-open" : ""}`}>
            <a href="#food" onClick={closeMenu}>Food</a>
            {martOn && <a href="#mart" onClick={closeMenu}>Groceries &amp; essentials</a>}
            <a href="#how" onClick={closeMenu}>How it works</a>
            <a href="#partner" onClick={closeMenu}>Sell on Ongo</a>
            <a href="#help" onClick={closeMenu}>Help</a>
          </nav>
          <div className="ol-header-actions">
            <Link to={SHOP} className="ol-btn ol-btn--red ol-btn--sm">
              <span>Order now</span>
            </Link>
            <button
              type="button"
              className="ol-menu-btn"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="ol-nav"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className="ol-road" aria-hidden="true">
          <span className="ol-road-rider">
            <MiniRider />
          </span>
        </div>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="ol-hero" aria-labelledby="ol-hero-title">
          <div className="ol-wrap">
            <div className="ol-hero-grid">
              <div className="ol-hero-copy">
                <h1 id="ol-hero-title">
                  <span className="ol-h1-line">Everything.</span>
                  <span className="ol-h1-line ol-h1-yellow">On the go.</span>
                </h1>
                <p className="ol-hero-lede">
                  Order from restaurants near you{martOn ? ", or get groceries and daily essentials from local stores" : ""}.
                  Pay how you like and follow your order all the way to your door.
                </p>
                <div className="ol-hero-ctas">
                  <Link to={SHOP} className="ol-btn">
                    <span>Start an order</span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                  {martOn && (
                    <Link to={MART} className="ol-btn ol-btn--ghost">
                      <span>Shop groceries</span>
                    </Link>
                  )}
                </div>
              </div>
              <div className="ol-hero-art">
                <span ref={markRef} style={{ display: "block" }}>
                  <OngoMark />
                </span>
              </div>
            </div>

            <nav className="ol-tagrow" aria-label="Services">
              <ul>
                <li><Link to={SHOP}>Food</Link></li>
                {martOn && <li><Link to={MART}>Groceries</Link></li>}
                {martOn && <li><Link to={MART}>Essentials</Link></li>}
              </ul>
            </nav>
          </div>
        </section>

        {/* Services */}
        <section className="ol-section ol-section--cream" aria-labelledby="ol-services-title">
          <div className="ol-wrap">
            <div className="ol-section-head ol-reveal">
              <h2 id="ol-services-title">One app. Two kinds of hungry.</h2>
              <Arc />
              <p>Whether it's dinner tonight or milk for the morning, it comes from somewhere close by.</p>
            </div>

            <div className="ol-services">
              <article id="food" className="ol-service ol-reveal" aria-labelledby="ol-food-title">
                <div className="ol-service-art">
                  <FoodArt />
                </div>
                <div>
                  <h3 id="ol-food-title">Food</h3>
                  <p className="ol-service-line">Meals from restaurants in your area, made when you order.</p>
                  <ul className="ol-ticks">
                    <li>Browse full menus, with a veg-only switch</li>
                    <li>Offers and coupons applied at checkout</li>
                    <li>Live tracking from the kitchen to your door</li>
                  </ul>
                  <Link to={SHOP} className="ol-btn ol-btn--red">
                    <span>Order food</span>
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </div>
              </article>

              {martOn && (
                <article id="mart" className="ol-service is-flipped ol-reveal" aria-labelledby="ol-mart-title">
                  <div className="ol-service-art">
                    <MartArt />
                  </div>
                  <div>
                    <h3 id="ol-mart-title">Groceries &amp; essentials</h3>
                    <p className="ol-service-line">Fruit, vegetables, staples and household basics from stores near you.</p>
                    <ul className="ol-ticks">
                      <li>Shop by category or search for what you need</li>
                      <li>Everything in one cart, one checkout</li>
                      <li>Delivered and tracked like every Ongo order</li>
                    </ul>
                    <Link to={MART} className="ol-btn ol-btn--red">
                      <span>Shop groceries</span>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="ol-section" aria-labelledby="ol-how-title">
          <div className="ol-wrap">
            <div className="ol-section-head ol-reveal">
              <h2 id="ol-how-title">Three stops to your door</h2>
              <Arc />
            </div>
            <ol className="ol-steps">
              <li className="ol-step ol-reveal">
                <div className="ol-step-art"><StepPinArt /></div>
                <h3>Set your address</h3>
                <p>You'll see the restaurants and stores that deliver to you.</p>
              </li>
              <li className="ol-step ol-reveal">
                <div className="ol-step-art"><StepPayArt /></div>
                <h3>Pick and pay</h3>
                <p>Pay online or choose cash on delivery.</p>
              </li>
              <li className="ol-step ol-reveal">
                <div className="ol-step-art"><StepTrackArt /></div>
                <h3>Track it home</h3>
                <p>Follow your rider on the map until they're at your door.</p>
              </li>
            </ol>
          </div>
        </section>

        {/* Account */}
        <section className="ol-section ol-section--cream" aria-labelledby="ol-account-title">
          <div className="ol-wrap ol-account">
            <div className="ol-section-head ol-reveal">
              <h2 id="ol-account-title">One account for all of it</h2>
              <Arc />
              <p>Sign in with your phone number. Your wallet, offers and addresses work for food and groceries alike.</p>
            </div>
            <ul className="ol-perks ol-reveal">
              <li className="ol-perk">
                <span className="ol-perk-icon"><Wallet aria-hidden="true" /></span>
                <span className="ol-perk-text"><strong>Ongo Wallet</strong><span>Refunds and credit, ready for your next order.</span></span>
              </li>
              <li className="ol-perk">
                <span className="ol-perk-icon"><TicketPercent aria-hidden="true" /></span>
                <span className="ol-perk-text"><strong>Offers &amp; coupons</strong><span>See what applies before you pay.</span></span>
              </li>
              <li className="ol-perk">
                <span className="ol-perk-icon"><Gift aria-hidden="true" /></span>
                <span className="ol-perk-text"><strong>Refer &amp; earn</strong><span>Invite friends from your profile.</span></span>
              </li>
              <li className="ol-perk">
                <span className="ol-perk-icon"><MapPin aria-hidden="true" /></span>
                <span className="ol-perk-text"><strong>Saved addresses</strong><span>Home, work, wherever. Pick one and go.</span></span>
              </li>
              <li className="ol-perk">
                <span className="ol-perk-icon"><LifeBuoy aria-hidden="true" /></span>
                <span className="ol-perk-text"><strong>Help on every order</strong><span>Raise an issue from the order itself.</span></span>
              </li>
            </ul>
          </div>
        </section>

        {/* Partner */}
        <section id="partner" className="ol-partner" aria-labelledby="ol-partner-title">
          <div className="ol-wrap ol-partner-grid">
            <div className="ol-reveal">
              <h2 id="ol-partner-title">
                Run a restaurant or a store? <em>Sell on Ongo.</em>
              </h2>
              <p>
                List your menu or products, take orders from customers nearby, and let Ongo riders handle the
                delivery.
              </p>
              <div className="ol-partner-ctas">
                <Link to={PARTNER_SIGNUP} className="ol-btn">
                  <span>Register your business</span>
                  <ArrowRight aria-hidden="true" />
                </Link>
                <Link to={PARTNER_LOGIN} className="ol-btn ol-btn--ghost">
                  <span>Partner login</span>
                </Link>
              </div>
            </div>
            <div className="ol-partner-art ol-reveal" aria-hidden="true">
              <StoreArt />
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="help" className="ol-section" aria-labelledby="ol-faq-title">
          <div className="ol-wrap ol-faq">
            <div className="ol-section-head ol-reveal">
              <h2 id="ol-faq-title">Questions, answered</h2>
              <Arc />
            </div>
            <div className="ol-reveal">
              <details className="ol-qa">
                <summary>Where does Ongo deliver?<ChevronDown aria-hidden="true" /></summary>
                <p>
                  Enter your address in the app and you'll see every restaurant and store that delivers there. If
                  nothing shows up, we're not in your area yet.
                </p>
              </details>
              <details className="ol-qa">
                <summary>How can I pay?<ChevronDown aria-hidden="true" /></summary>
                <p>Online at checkout, or cash on delivery where the restaurant or store offers it.</p>
              </details>
              <details className="ol-qa">
                <summary>Something's wrong with my order. What do I do?<ChevronDown aria-hidden="true" /></summary>
                <p>
                  Open the order in <Link to={`${SHOP}orders`}>your orders</Link> and choose Help. Our team picks it up
                  from there.
                </p>
              </details>
              <details className="ol-qa">
                <summary>How do I list my restaurant or store?<ChevronDown aria-hidden="true" /></summary>
                <p>
                  <Link to={PARTNER_SIGNUP}>Register your business</Link> with your details and documents. We review
                  every listing before it goes live.
                </p>
              </details>
            </div>
          </div>
        </section>
      </main>

      <footer className="ol-footer">
        <div className="ol-arrive" aria-hidden="true">
          <div className="ol-arrive-road" />
          <span className="ol-arrive-rider"><MiniRider /></span>
          <Door />
        </div>
        <div className="ol-wrap">
          <div className="ol-footer-grid">
            <div className="ol-footer-brand">
              <OngoLockup onDark />
              <p className="ol-footer-tag">Everything. On the go.</p>
              {contact.company && contact.company.toLowerCase() !== "ongo" && <p className="ol-footer-company">Operated by {contact.company}</p>}
            </div>
            <div>
              <h3>Ongo</h3>
              <ul>
                <li><Link to={SHOP}>Order food</Link></li>
                {martOn && <li><Link to={MART}>Shop groceries</Link></li>}
                <li><Link to={PARTNER_SIGNUP}>Sell on Ongo</Link></li>
                {legal.map((p) => (
                  <li key={p.key}><Link to={`/pages/${p.key}`}>{p.label}</Link></li>
                ))}
              </ul>
            </div>
            {hasContact && (
              <div>
                <h3>Contact</h3>
                <ul>
                  {contact.email && (
                    <li><a href={`mailto:${contact.email}`}><Mail aria-hidden="true" />{contact.email}</a></li>
                  )}
                  {contact.phone && (
                    <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}><Phone aria-hidden="true" />{contact.phone}</a></li>
                  )}
                  {contact.address && (
                    <li><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`} target="_blank" rel="noreferrer"><MapPin aria-hidden="true" />{contact.address}</a></li>
                  )}
                </ul>
              </div>
            )}
          </div>
          <p className="ol-footer-bottom">© {year} Ongo</p>
        </div>
      </footer>
    </div>
  )
}
