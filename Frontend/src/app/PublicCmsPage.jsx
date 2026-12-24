import { useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, Loader2, Mail, Phone } from "lucide-react";
import apiClient from "../services/api";

/** Footer link slug -> the API key that serves it. */
const PAGES = {
    privacy: { key: "privacy", title: "Privacy Policy" },
    terms: { key: "terms", title: "Terms of Service" },
    about: { key: "about", title: "About Us" },
    support: { key: "support", title: "Support" },
    "account-deletion": { key: "support", title: "Delete your Ongo account" },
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
const SHARED_PAGES = new Set(["privacy", "terms", "support", "contact", "refund", "shipping", "cancellation"]);
const EMPTY_CONTENT = { title: "", html: "", email: "", mobile: "" };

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
    const deletionPath = "/pages/account-deletion";
    const canonicalSlug = accountDeletion ? "account-deletion" : page?.key;
    const redirect = isSharedPolicy && (vertical === "quick" || slug !== canonicalSlug || searchParams.has("module"));

    const [loading, setLoading] = useState(true);
    const [content, setContent] = useState(EMPTY_CONTENT);

    useEffect(() => {
        if (redirect || !page) { setLoading(false); return; }
        let cancelled = false;

        (async () => {
            setLoading(true);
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
                // A missing or unreachable page falls through to the empty state
                // below rather than an error screen: the page still has to render
                // its title and the contact details, which is most of why someone
                // followed a "Support" link in the first place.
                if (!cancelled) setContent(EMPTY_CONTENT);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => { cancelled = true; };
    }, [page, vertical, module, redirect]);

    if (redirect) return <Navigate replace to={`/pages/${canonicalSlug}`} />;

    if (!page) {
        return (
            <main className="min-h-screen bg-white px-6 py-24">
                <div className="mx-auto max-w-2xl text-center">
                    <FileText className="mx-auto mb-4 h-12 w-12 text-slate-200" aria-hidden="true" />
                    <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
                    <p className="mt-2 text-slate-500">There is no page at this address.</p>
                    <Link to="/" className="mt-6 inline-block text-[#FA0272] hover:underline">
                        Back to home
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-white">
            <div className="mx-auto max-w-3xl px-6 py-16">
                <Link
                    to="/"
                    className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-[#FA0272]"
                >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    Back to home
                </Link>

                <h1 className="mb-8 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                    {accountDeletion ? page.title : content.title || page.title}
                </h1>

                {loading ? (
                    <div className="flex items-center gap-3 py-20 text-slate-400">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        <span>Loading…</span>
                    </div>
                ) : (
                    <>
                        {(content.email || content.mobile) && (
                            <div className="mb-10 flex flex-wrap gap-6 rounded-xl bg-slate-50 p-5 text-sm">
                                {content.email && (
                                    <a href={`mailto:${content.email}${accountDeletion ? "?subject=Ongo%20account%20deletion" : ""}`} className="inline-flex items-center gap-2 text-slate-700 hover:text-[#FA0272]">
                                        <Mail className="h-4 w-4" aria-hidden="true" />
                                        {accountDeletion && <span>Request deletion by email</span>}
                                        {content.email}
                                    </a>
                                )}
                                {content.mobile && (
                                    <a href={`tel:${/^\d{10}$/.test(content.mobile) ? `+91${content.mobile}` : content.mobile}`} className="inline-flex items-center gap-2 text-slate-700 hover:text-[#FA0272]">
                                        <Phone className="h-4 w-4" aria-hidden="true" />
                                        {/^\d{10}$/.test(content.mobile) ? `+91 ${content.mobile.slice(0, 5)} ${content.mobile.slice(5)}` : content.mobile}
                                    </a>
                                )}
                            </div>
                        )}

                        {!accountDeletion && ["privacy", "support"].includes(page.key) && content.html && (
                            <Link to={deletionPath} className="mb-6 inline-block font-medium text-[#FA0272] underline">
                                Request account and data deletion
                            </Link>
                        )}

                        {content.html ? (
                            <div
                                // Styled here rather than with `prose`: the typography
                                // plugin is not installed, so those classes did nothing
                                // and headings and bullets rendered as plain text.
                                className="max-w-none text-slate-600 leading-relaxed [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-slate-900 [&_h3]:mt-9 [&_h3]:mb-3 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-slate-900 [&_p]:mb-4 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-2 [&_strong]:text-slate-800 [&_a]:text-[#FA0272] [&_a]:underline"
                                dangerouslySetInnerHTML={{ __html: content.html }}
                            />
                        ) : (
                            <p className="py-16 text-center text-slate-400">
                                This page has not been published yet.
                            </p>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
