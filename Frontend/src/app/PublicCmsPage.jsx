import { SUPPORT_EMAIL, SUPPORT_MOBILE } from "@/shared/contact"
import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { FileText, Loader2, Mail, Phone } from "lucide-react";
import apiClient from "../services/api";
import { safeHtml } from "../module/user/design/data/safeHtml";
import { OngoLockup } from "./landing/OngoMark";
import "./landing/brandFonts";
import "./landing/landing.css";
import "./publicPages.css";

/** Footer link slug -> the API key that serves it. */
const PAGES = {
    privacy: { key: "privacy", title: "Privacy Policy" },
    terms: { key: "terms", title: "Terms and Conditions" },
    about: { key: "about", title: "About Us" },
    support: { key: "support", title: "Support" },
    "account-deletion": { key: "account-deletion", title: "Delete your Ongo account" },
    refund: { key: "refund", title: "Refund Policy" },
    shipping: { key: "shipping", title: "Shipping Policy" },
    cancellation: { key: "cancellation", title: "Cancellation Policy" },
    contact: { key: "contact", title: "Contact Us" },
    products: { key: "products", title: "Product Details" },
    // Longer spellings people (and payment-gateway checklists) tend to use.
    "about-us": { key: "about", title: "About Us" },
    "contact-us": { key: "contact", title: "Contact Us" },
    "product-details": { key: "products", title: "Product Details" },
    "privacy-policy": { key: "privacy", title: "Privacy Policy" },
};

const PUBLIC_MODULES = new Set(["USER", "RESTAURANT", "DELIVERY", "ALL"]);
const SHARED_PAGES = new Set(["privacy", "terms", "support", "contact", "refund", "shipping", "cancellation", "account-deletion"]);
const EMPTY_CONTENT = { title: "", html: "", email: "", mobile: "" };

const DELETE_MAIL = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Ongo account deletion")}&body=${encodeURIComponent("Please delete my Ongo account and data.\n\nOngo app I use (Food, Mart, Partner or Delivery): \nMobile number on my account: ")}`;

const LINKS = [
    ["privacy", "Privacy Policy"],
    ["terms", "Terms and Conditions"],
    ["refund", "Refunds"],
    ["cancellation", "Cancellations"],
    ["shipping", "Delivery"],
    ["account-deletion", "Delete account"],
    ["support", "Support"],
];

/**
 * The address given to Google Play for account deletion. Written here, not in
 * Admin, so it opens even when the server is down. Keep it in step with
 * Backend/scripts/publish-ongo-policies.mjs and with what deletion removes.
 */
function AccountDeletion() {
    return (
        <>
            <p>
                You can ask us to delete your account and personal information for Ongo Food, Ongo Mart, Ongo Partner
                or Ongo Delivery. You do not need to sign in or have the app installed.
            </p>
            <a className="pp-button" href={DELETE_MAIL}>
                <Mail size={20} aria-hidden="true" /> Email a deletion request
            </a>
            <h2>Request by email</h2>
            <ol>
                <li>Write to <a href={DELETE_MAIL}>{SUPPORT_EMAIL}</a> with the subject “Ongo account deletion”.</li>
                <li>Tell us which Ongo app you use and the mobile number registered to your account.</li>
                <li>We reply to confirm that the account is yours.</li>
                <li>We delete the account and tell you when it is done, within 30 days of confirming your request.</li>
            </ol>
            <p>Never send us an OTP, a password, an identity document or full card or bank details.</p>
            <h2>Delete it in the app</h2>
            <p>
                Customers can open Profile and choose Delete Account. Partners and riders can use the delete account
                option in their app where it is shown, or email us.
            </p>
            <h2>Before you delete</h2>
            <ul>
                <li>Use or ask about any wallet balance. The wallet is removed with the account.</li>
                <li>Active orders, unsettled payouts and cash to hand in are settled with you first.</li>
                <li>A deleted account cannot be restored.</li>
            </ul>
            <h2>What is deleted</h2>
            <ul>
                <li><strong>Customers:</strong> profile, saved addresses and wallet straight away when you delete in the app. If you ask by email, also favourites, cart, chats and support requests.</li>
                <li><strong>Restaurants and stores:</strong> outlet profile, menu or products, opening hours, verification and bank details, and wallet.</li>
                <li><strong>Riders:</strong> profile, vehicle, verification and bank details, last location, wallet and support tickets.</li>
            </ul>
            <h2>What we keep</h2>
            <p>
                We keep order, payment, refund, payout and tax records for as long as needed for accounting, legal
                duties, disputes and fraud prevention. These can include the name, phone number and delivery address
                used for an order. After that we delete them or remove the details that identify you. Read more in
                our <Link to="/pages/privacy">Privacy Policy</Link>.
            </p>
        </>
    );
}

/** Shared policy links resolve to /pages/:slug. About and product details stay scoped to their storefront. */
export default function PublicCmsPage({ vertical = "food" }) {
    const { slug } = useParams();
    const [searchParams] = useSearchParams();
    const normalizedSlug = String(slug || "").toLowerCase();
    const page = Object.hasOwn(PAGES, normalizedSlug) ? PAGES[normalizedSlug] : undefined;
    const accountDeletion = normalizedSlug === "account-deletion";
    const requestedModule = searchParams.get("module")?.toUpperCase();
    const isSharedPolicy = SHARED_PAGES.has(page?.key);
    const module = isSharedPolicy ? "ALL" : PUBLIC_MODULES.has(requestedModule) ? requestedModule : "USER";
    const canonicalSlug = accountDeletion ? "account-deletion" : page?.key;
    const redirect = isSharedPolicy && (vertical === "quick" || slug !== canonicalSlug || searchParams.has("module"));

    const [loading, setLoading] = useState(true);
    const [content, setContent] = useState(EMPTY_CONTENT);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const heading = (!accountDeletion && content.title) || page?.title || "Page not found";

    useEffect(() => {
        const previous = document.title;
        document.title = `${heading} | Ongo`;
        return () => { document.title = previous; };
    }, [heading]);

    useEffect(() => {
        if (redirect || !page || accountDeletion) { setLoading(false); return; }
        let cancelled = false;

        (async () => {
            setLoading(true);
            setFailed(false);
            setContent(EMPTY_CONTENT);
            try {
                const endpoint = `/${vertical === "quick" ? "quick" : "food"}/pages/${page.key}`;
                const fetchPage = async (selectedModule) => {
                    const response = await apiClient.get(endpoint, { params: { module: selectedModule } });
                    return response.data?.data;
                };
                let payload = await fetchPage(module);
                if (!payload && module === "ALL") payload = await fetchPage("USER");

                if (cancelled) return;
                if (page.key === "about") {
                    // `about` has its own shape -- description rather than content.
                    setContent({
                        title: payload?.appName || page.title,
                        html: payload?.description || "",
                        email: "",
                        mobile: "",
                    });
                } else {
                    setContent({
                        title: payload?.title || page.title,
                        html: payload?.content || "",
                        email: payload?.email || "",
                        mobile: payload?.mobile || "",
                    });
                }
            } catch {
                if (!cancelled) { setContent(EMPTY_CONTENT); setFailed(true); }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [page, vertical, module, redirect, accountDeletion, attempt]);

    if (redirect) return <Navigate replace to={`/pages/${canonicalSlug}`} />;

    const email = content.email || SUPPORT_EMAIL;
    const mobile = content.mobile || SUPPORT_MOBILE;
    const isPlainMobile = /^\d{10}$/.test(mobile);

    return (
        <div className="ol pp">
            <header className="pp-head">
                <Link to="/" aria-label="Ongo home"><OngoLockup /></Link>
            </header>
            <main className="pp-main">
                <h1>{heading}</h1>
                {!page ? (
                    <div className="pp-empty">
                        <FileText size={40} aria-hidden="true" />
                        <p>There is no page at this address.</p>
                        <Link to="/">Back to home</Link>
                    </div>
                ) : accountDeletion ? (
                    <div className="pp-text"><AccountDeletion /></div>
                ) : loading ? (
                    <p className="pp-empty" role="status">
                        <Loader2 className="animate-spin" size={24} aria-hidden="true" /> Loading…
                    </p>
                ) : content.html ? (
                    <div className="pp-text" dangerouslySetInnerHTML={{ __html: safeHtml(content.html) }} />
                ) : (
                    <div className="pp-empty">
                        <p>{failed ? "This page didn't load." : "This page has not been published yet."}</p>
                        {failed && (
                            <button type="button" className="pp-button" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
                        )}
                    </div>
                )}
            </main>
            <footer className="pp-foot">
                <nav aria-label="Policies and help">
                    {LINKS.map(([to, label]) => (
                        <Link key={to} to={`/pages/${to}`} aria-current={to === canonicalSlug ? "page" : undefined}>{label}</Link>
                    ))}
                </nav>
                <p className="pp-contact">
                    <a href={`mailto:${email}`}><Mail size={18} aria-hidden="true" /> {email}</a>
                    <a href={`tel:${isPlainMobile ? "+91" : ""}${mobile}`}>
                        <Phone size={18} aria-hidden="true" /> {isPlainMobile ? `+91 ${mobile.slice(0, 5)} ${mobile.slice(5)}` : mobile}
                    </a>
                </p>
            </footer>
        </div>
    );
}
