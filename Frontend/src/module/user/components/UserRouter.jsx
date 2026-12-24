/**
 * MOUNTED UNDER /food/user, so every child path here is relative.
 *
 * The old app rendered this router at the site root, so its routes were
 * written absolute ('/in-mart'). React Router v6 throws on an absolute child
 * path inside a nested <Routes>, so the leading slash is stripped -- the only
 * change made to this file, and the only one needed to mount it in place.
 */
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom"
import NextLayout from "../design/shell/NextLayout"
import { PageSkeleton } from "../design/components/skeleton"
import { readShellChoice } from "../design/shell/shellFlag"
import { APP_ROUTE_ALIASES, AliasRedirect } from "../design/shell/routeAliases"
import { lazy as lazyRoute, Suspense as RouteSuspense } from "react"
// Phase 1 review page for the Ongo design system. Unlinked, and lazy so it adds nothing to the main bundle.
const DesignKit = lazyRoute(() => import("../design/DesignKit"))
const MartHome = lazyRoute(() => import("../design/screens/MartHome"))
const MartListing = lazyRoute(() => import("../design/screens/MartListing"))
const MartProduct = lazyRoute(() => import("../design/screens/MartProduct"))
const MartSearch = lazyRoute(() => import("../design/screens/MartSearch"))
const InMart = lazyRoute(() => import("../pages/InMart"))
const InMartProductCategory = lazyRoute(() => import("../pages/InMartProductCategory"))
const ProductSectionPage = lazyRoute(() => import("../pages/ProductSectionPage"))
const MartCategories = lazyRoute(() => import("../design/screens/MartCategories"))
// Phase 3: rebuilt screens render only inside the opt-in shell; the classic layout keeps the current ones.
const FoodHome = lazyRoute(() => import("../design/screens/FoodHome"))
const FoodRestaurant = lazyRoute(() => import("../design/screens/FoodRestaurant"))
const FoodSearch = lazyRoute(() => import("../design/screens/FoodSearch"))
const FoodCart = lazyRoute(() => import("../design/screens/FoodCart"))
const FoodTracking = lazyRoute(() => import("../design/screens/FoodTracking"))
const FoodStore99 = lazyRoute(() => import("../design/screens/FoodStore99"))
const FoodOffers = lazyRoute(() => import("../design/screens/FoodOffers"))
const FoodOrders = lazyRoute(() => import("../design/screens/FoodOrders"))
const FoodProfile = lazyRoute(() => import("../design/screens/FoodProfile"))
const FoodEditProfile = lazyRoute(() => import("../design/screens/FoodEditProfile"))
const FoodAddresses = lazyRoute(() => import("../design/screens/FoodAddresses"))
const FoodAddressForm = lazyRoute(() => import("../design/screens/FoodAddressForm"))
const FoodRestaurants = lazyRoute(() => import("../design/screens/FoodRestaurants"))
const FoodFavourites = lazyRoute(() => import("../design/screens/FoodFavourites"))
const FoodWallet = lazyRoute(() => import("../design/screens/FoodWallet"))
const FoodNotifications = lazyRoute(() => import("../design/screens/FoodNotifications"))
const FoodHelp = lazyRoute(() => import("../design/screens/FoodHelp"))
const FoodOrderHelp = lazyRoute(() => import("../design/screens/FoodOrderHelp"))
const FoodSafety = lazyRoute(() => import("../design/screens/FoodSafety"))
const FoodRefer = lazyRoute(() => import("../design/screens/FoodRefer"))
const PolicyPage = lazyRoute(() => import("../design/screens/PolicyPage"))
const NotFound = lazyRoute(() => import("../design/screens/NotFound"))
import ProtectedRoute from "@/components/ProtectedRoute"
import AuthRedirect from "@/components/AuthRedirect"
import UserLayout from "./UserLayout"



// Home & Discovery
const Home = lazyRoute(() => import("../pages/Home"))
const Under250 = lazyRoute(() => import("../pages/Under250"))
const CategoryPage = lazyRoute(() => import("../pages/CategoryPage"))
const Restaurants = lazyRoute(() => import("../pages/restaurants/Restaurants"))
const RestaurantDetails = lazyRoute(() => import("../pages/restaurants/RestaurantDetails"))
const SearchResults = lazyRoute(() => import("../pages/SearchResults"))

// Cart
const Cart = lazyRoute(() => import("../pages/cart/Cart"))

// Orders
const Orders = lazyRoute(() => import("../pages/orders/Orders"))
const OrderTracking = lazyRoute(() => import("../pages/orders/OrderTracking"))
const OrderInvoice = lazyRoute(() => import("../pages/orders/OrderInvoice"))
const UserOrderDetails = lazyRoute(() => import("../pages/orders/UserOrderDetails"))

// Offers
const Offers = lazyRoute(() => import("../pages/Offers"))

// Gourmet
const Gourmet = lazyRoute(() => import("../pages/Gourmet"))

// Top 10
const Top10 = lazyRoute(() => import("../pages/Top10"))

// Collections
const Collections = lazyRoute(() => import("../pages/Collections"))
const CollectionDetail = lazyRoute(() => import("../pages/CollectionDetail"))

// Gift Cards
const GiftCards = lazyRoute(() => import("../pages/GiftCards"))
const GiftCardCheckout = lazyRoute(() => import("../pages/GiftCardCheckout"))

// Profile
const Profile = lazyRoute(() => import("../pages/profile/Profile"))
const EditProfile = lazyRoute(() => import("../pages/profile/EditProfile"))
const Payments = lazyRoute(() => import("../pages/profile/Payments"))
const AddPayment = lazyRoute(() => import("../pages/profile/AddPayment"))
const EditPayment = lazyRoute(() => import("../pages/profile/EditPayment"))
const Favorites = lazyRoute(() => import("../pages/profile/Favorites"))
const Settings = lazyRoute(() => import("../pages/profile/Settings"))
const Coupons = lazyRoute(() => import("../pages/profile/Coupons"))
const RedeemGoldCoupon = lazyRoute(() => import("../pages/profile/RedeemGoldCoupon"))
const About = lazyRoute(() => import("../pages/profile/About"))
const Terms = lazyRoute(() => import("../pages/profile/Terms"))
const Privacy = lazyRoute(() => import("../pages/profile/Privacy"))
const Refund = lazyRoute(() => import("../pages/profile/Refund"))
const Shipping = lazyRoute(() => import("../pages/profile/Shipping"))
const Cancellation = lazyRoute(() => import("../pages/profile/Cancellation"))
const SendFeedback = lazyRoute(() => import("../pages/profile/SendFeedback"))
const ReportSafetyEmergency = lazyRoute(() => import("../pages/profile/ReportSafetyEmergency"))
const Accessibility = lazyRoute(() => import("../pages/profile/Accessibility"))
const Logout = lazyRoute(() => import("../pages/profile/Logout"))

// Auth
const SignIn = lazyRoute(() => import("../pages/auth/SignIn"))
const OTP = lazyRoute(() => import("../pages/auth/OTP"))
const AuthCallback = lazyRoute(() => import("../pages/auth/AuthCallback"))

// Help
const Help = lazyRoute(() => import("../pages/help/Help"))
const OrderHelp = lazyRoute(() => import("../pages/help/OrderHelp"))

// Notifications
const Notifications = lazyRoute(() => import("../pages/Notifications"))

// Wallet
const Wallet = lazyRoute(() => import("../pages/Wallet"))

// Complaints
const SubmitComplaint = lazyRoute(() => import("../pages/complaints/SubmitComplaint"))

const page = (Screen, props) => (
  <RouteSuspense fallback={<PageSkeleton />}>
    <Screen {...props} />
  </RouteSuspense>
)
const signedIn = (element) => (
  <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
    {element}
  </ProtectedRoute>
)

/** Old category pages: search shows the same dishes and restaurants, from live data. */
function CategoryRedirect() {
  const { category = "" } = useParams()
  return <Navigate to={`/food/user/search?q=${encodeURIComponent(category.replace(/-/g, " "))}`} replace />
}

export default function UserRouter() {
  // ?shell=next opts this browser into the app-style shell (Phase 2 beta);
  // everyone else keeps the classic layout on the same URLs.
  const location = useLocation()
  const nextShell = readShellChoice(location.search) === "next"
  return (
    <Routes>
      <Route element={nextShell ? <NextLayout /> : <UserLayout />}>
        {/* Home & Discovery: open to visitors. Sign-in is asked for at the
            cart, orders and profile, which are protected below. */}
        <Route
          path=""
          element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodHome /></RouteSuspense> : <Home />}
        />
        <Route path="in-mart" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartHome /> : <InMart />}</RouteSuspense>} />
        <Route path="in-mart/categories" element={<RouteSuspense fallback={<PageSkeleton />}><MartCategories /></RouteSuspense>} />

        <Route path="in-mart/search" element={<RouteSuspense fallback={<PageSkeleton />}><MartSearch /></RouteSuspense>} />
        <Route path="in-mart/products/:categorySlug" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartListing /> : <InMartProductCategory />}</RouteSuspense>} />
        <Route path="in-mart/section/:sectionId" element={<RouteSuspense fallback={<PageSkeleton />}>{nextShell ? <MartListing /> : <ProductSectionPage />}</RouteSuspense>} />
        {/* Old demo pages (made-up shops and prices): their links go to the real Mart. */}
        <Route path="in-mart/*" element={<Navigate to="/food/user/in-mart" replace />} />
        <Route path="under-250" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodStore99 /></RouteSuspense> : <Under250 />} />
        <Route path="category/:category" element={nextShell ? <CategoryRedirect /> : <CategoryPage />} />
        <Route path="restaurants" element={nextShell ? page(FoodRestaurants) : <Restaurants />} />
        <Route path="restaurants/:slug" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodRestaurant /></RouteSuspense> : <RestaurantDetails />} />
        {import.meta.env.DEV && <Route path="design-kit" element={<RouteSuspense fallback={<PageSkeleton />}><DesignKit /></RouteSuspense>} />}
        {/* Local development only (stripped from production builds): the cart without sign-in, to check its layout. */}
        {import.meta.env.DEV && <Route path="dev/cart" element={<RouteSuspense fallback={<PageSkeleton />}><FoodCart /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/order/:orderId" element={<RouteSuspense fallback={<PageSkeleton />}><FoodTracking /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/orders" element={<RouteSuspense fallback={<PageSkeleton />}><FoodOrders demo /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/home" element={<RouteSuspense fallback={<PageSkeleton />}><FoodHome /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/profile" element={<RouteSuspense fallback={<PageSkeleton />}><FoodProfile /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/profile/edit" element={<RouteSuspense fallback={<PageSkeleton />}><FoodEditProfile /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/addresses" element={<RouteSuspense fallback={<PageSkeleton />}><FoodAddresses /></RouteSuspense>} />}
        {import.meta.env.DEV && <Route path="dev/addresses/new" element={<RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense>} />}
        <Route path="search" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodSearch /></RouteSuspense> : <SearchResults />} />
        <Route path="product/:id" element={<RouteSuspense fallback={<PageSkeleton />}><MartProduct /></RouteSuspense>} />

        {/* Cart - Protected */}
        <Route
          path="cart"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodCart /></RouteSuspense> : <Cart />}
            </ProtectedRoute>
          }
        />
        {/* The old checkout page was a template that faked orders (setTimeout, local-only, prices x83). */}
        {/* The real checkout is the cart page, so old links land there. */}
        <Route path="cart/checkout" element={<Navigate to="/food/user/cart" replace />} />

        {/* Orders - Protected */}
        <Route
          path="orders"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodOrders /></RouteSuspense> : <Orders />}
            </ProtectedRoute>
          }
        />
        <Route
          path="orders/:orderId"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodTracking /></RouteSuspense> : <OrderTracking />}
            </ProtectedRoute>
          }
        />
        <Route path="orders/:orderId/invoice" element={nextShell ? <AliasRedirect to="orders/:orderId" /> : signedIn(<OrderInvoice />)} />
        <Route path="orders/:orderId/details" element={nextShell ? <AliasRedirect to="orders/:orderId" /> : signedIn(<UserOrderDetails />)} />

        {/* Offers */}
        <Route path="offers" element={nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodOffers /></RouteSuspense> : <Offers />} />

        {/* Gourmet */}
        <Route path="gourmet" element={nextShell ? page(FoodRestaurants, { list: "gourmet" }) : <Gourmet />} />

        {/* Top 10 */}
        <Route path="top-10" element={nextShell ? page(FoodRestaurants, { list: "top10" }) : <Top10 />} />

        {/* Collections: the old ones lived only in this browser; saved places are Favourites now. */}
        <Route path="collections" element={nextShell ? <AliasRedirect to="profile/favorites" /> : <Collections />} />
        <Route path="collections/:id" element={nextShell ? <AliasRedirect to="profile/favorites" /> : signedIn(<CollectionDetail />)} />

        {/* Gift cards were a mock-up: the server has none to sell or redeem. */}
        <Route path="gift-card" element={nextShell ? <AliasRedirect to="offers" /> : <GiftCards />} />
        <Route path="gift-card/checkout" element={nextShell ? <AliasRedirect to="offers" /> : signedIn(<GiftCardCheckout />)} />

        {/* Profile - Protected */}
        <Route
          path="profile"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodProfile /></RouteSuspense> : <Profile />}
            </ProtectedRoute>
          }
        />
        {/* Delivery addresses: rebuilt screens in the new shell; the classic site had none. */}
        <Route path="addresses" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddresses /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route path="addresses/new" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route path="addresses/:addressId/edit" element={nextShell ? <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in"><RouteSuspense fallback={<PageSkeleton />}><FoodAddressForm /></RouteSuspense></ProtectedRoute> : <Navigate to="/food/user/profile" replace />} />
        <Route
          path="profile/edit"
          element={
            <ProtectedRoute requiredRole="user" loginPath="/food/user/auth/sign-in">
              {nextShell ? <RouteSuspense fallback={<PageSkeleton />}><FoodEditProfile /></RouteSuspense> : <EditProfile />}
            </ProtectedRoute>
          }
        />
        <Route path="profile/payments" element={nextShell ? <AliasRedirect to="wallet" /> : signedIn(<Payments />)} />
        <Route path="profile/payments/new" element={nextShell ? <AliasRedirect to="wallet" /> : signedIn(<AddPayment />)} />
        <Route path="profile/payments/:id/edit" element={nextShell ? <AliasRedirect to="wallet" /> : signedIn(<EditPayment />)} />
        <Route path="profile/favorites" element={nextShell ? signedIn(page(FoodFavourites)) : signedIn(<Favorites />)} />
        <Route path="profile/settings" element={nextShell ? <AliasRedirect to="profile" /> : signedIn(<Settings />)} />
        <Route path="profile/coupons" element={nextShell ? page(FoodOffers, { coupons: true }) : signedIn(<Coupons />)} />
        <Route path="profile/redeem-gold-coupon" element={nextShell ? <AliasRedirect to="profile/coupons" /> : signedIn(<RedeemGoldCoupon />)} />
        <Route path="profile/about" element={nextShell ? page(PolicyPage, { page: "about" }) : signedIn(<About />)} />
        <Route path="profile/terms" element={nextShell ? page(PolicyPage, { page: "terms" }) : signedIn(<Terms />)} />
        <Route path="profile/privacy" element={nextShell ? page(PolicyPage, { page: "privacy" }) : signedIn(<Privacy />)} />
        <Route path="profile/refund" element={nextShell ? page(PolicyPage, { page: "refund" }) : signedIn(<Refund />)} />
        <Route path="profile/shipping" element={nextShell ? page(PolicyPage, { page: "shipping" }) : signedIn(<Shipping />)} />
        <Route path="profile/cancellation" element={nextShell ? page(PolicyPage, { page: "cancellation" }) : signedIn(<Cancellation />)} />
        <Route path="profile/send-feedback" element={nextShell ? <AliasRedirect to="help" /> : signedIn(<SendFeedback />)} />
        <Route path="profile/report-safety-emergency" element={nextShell ? signedIn(page(FoodSafety)) : signedIn(<ReportSafetyEmergency />)} />
        <Route path="profile/accessibility" element={nextShell ? <AliasRedirect to="profile" /> : signedIn(<Accessibility />)} />
        <Route path="profile/logout" element={nextShell ? <AliasRedirect to="profile" /> : signedIn(<Logout />)} />

        {/* Auth */}
        <Route path="auth/sign-in" element={<AuthRedirect module="user"><SignIn /></AuthRedirect>} />
        <Route path="auth/otp" element={<AuthRedirect module="user"><OTP /></AuthRedirect>} />
        <Route path="auth/callback" element={<AuthRedirect module="user"><AuthCallback /></AuthRedirect>} />

        {/* Help */}
        <Route path="help" element={nextShell ? page(FoodHelp) : <Help />} />
        <Route path="help/orders/:orderId" element={nextShell ? signedIn(page(FoodOrderHelp)) : <OrderHelp />} />
        <Route path="refer" element={nextShell ? signedIn(page(FoodRefer)) : <Navigate to="/food/user/profile" replace />} />

        {/* Notifications - Protected */}
        <Route path="notifications" element={nextShell ? signedIn(page(FoodNotifications)) : signedIn(<Notifications />)} />

        {/* Wallet - Protected */}
        <Route path="wallet" element={nextShell ? signedIn(page(FoodWallet)) : signedIn(<Wallet />)} />

        {/* Complaints - Protected */}
        <Route path="complaints/submit/:orderId" element={nextShell ? <AliasRedirect to="help/orders/:orderId" /> : signedIn(<SubmitComplaint />)} />

        {/* The app's own paths (share links, notification deep links) -> the website's screens. */}
        {APP_ROUTE_ALIASES.map(([from, to]) => (
          <Route key={from} path={from} element={<AliasRedirect to={to} />} />
        ))}
        <Route path="*" element={nextShell ? page(NotFound) : <Navigate to="/food/user" replace />} />
      </Route>
    </Routes>
  )
}

