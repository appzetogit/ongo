import { useState, useEffect } from "react"
import { toast } from "sonner"
import api from "@food/api"
import { API_ENDPOINTS } from "@food/api/config"
import { Textarea } from "@food/components/ui/textarea"
import { legalHtmlToPlainText, plainTextToLegalHtml } from "@food/utils/legalContentFormat"
const debugError = (...args) => {}
const SUPPORT_EMAIL_REGEX = /^(?!.*\.\.)([A-Za-z0-9]+[._%+-]?)*[A-Za-z0-9]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}$/
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/

const hasSuspiciousEmailTld = (emailValue) => {
  const email = String(emailValue || "").trim().toLowerCase()
  const domain = email.split("@")[1] || ""
  const tld = domain.split(".").pop() || ""
  if (!tld) return true
  if (/^com+$/i.test(tld) && tld !== "com") return true
  if (/(.)\1{2,}/.test(tld)) return true
  return false
}

export default function SupportCMS({ contactPage = false }) {
  const pageTitle = contactPage ? "Contact Us" : "Help & Support"
  const endpoint = contactPage ? "/food/admin/pages-social-media/contact" : API_ENDPOINTS.ADMIN.SUPPORT
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [viewMode, setViewMode] = useState("edit") // "edit" | "preview"
  const [supportData, setSupportData] = useState({
    title: pageTitle,
    content: '',
    email: '',
    mobile: ''
  })

  useEffect(() => {
    fetchSupportData()
  }, [endpoint])

  const fetchSupportData = async () => {
    try {
      setLoading(true)
      const response = await api.get(endpoint, { contextModule: "admin" })
      if (response.data.success && response.data.data) {
        // Convert HTML to plain text for textarea
        const content = response.data.data.content || ''
        const textContent = legalHtmlToPlainText(content)
        setSupportData({
          ...response.data.data,
          content: textContent
        })
      } else {
        setSupportData({
          title: pageTitle,
          content: '',
          email: '',
          mobile: ''
        })
      }
    } catch (error) {
      debugError('Error fetching support data:', error)
      if (error.response?.status === 404) {
        setSupportData({
          title: pageTitle,
          content: '',
          email: '',
          mobile: ''
        })
      } else {
        toast.error('Failed to load support content')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const email = String(supportData.email || "").trim().toLowerCase()
    const mobile = String(supportData.mobile || "").trim()
    if (email && (!SUPPORT_EMAIL_REGEX.test(email) || hasSuspiciousEmailTld(email))) {
      toast.error("Please enter a valid support email address")
      return
    }
    if (mobile && !INDIAN_MOBILE_REGEX.test(mobile)) {
      toast.error("Please enter a valid 10-digit Indian mobile number")
      return
    }
    try {
      setSaving(true)
      // Convert plain text/markdown to HTML for storage + user rendering
      const htmlContent = plainTextToLegalHtml(supportData.content)
      
      const response = await api.put(
        endpoint,
        { 
          title: supportData.title, 
          content: htmlContent,
          email,
          mobile,
        },
        { contextModule: "admin" }
      )
      if (response.data.success) {
        toast.success('Support content updated successfully')
        // Convert HTML to plain text for display in textarea
        const content = response.data.data.content || ''
        const textContent = legalHtmlToPlainText(content)
        setSupportData({
          ...response.data.data,
          content: textContent
        })
      }
    } catch (error) {
      debugError('Error saving support:', error)
      toast.error(error.response?.data?.message || 'Failed to save support content')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="h-full overflow-y-auto bg-slate-50 p-4 lg:p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto bg-slate-50 p-4 lg:p-6">
      <div className="max-w-6xl mx-auto">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{pageTitle}</h1>
            <p className="text-sm text-slate-600 mt-1">Shared across the customer, rider and partner apps</p>
          </div>
          
        </div>
        {/* Contact Info Inputs */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Contact Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="support-email" className="text-sm font-medium text-slate-700">Support Email</label>
              <input
                id="support-email"
                type="email"
                value={supportData.email || ""}
                onChange={(e) => setSupportData(prev => ({ ...prev, email: e.target.value }))}
                placeholder="support@example.com"
                className="bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 outline-none"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="support-mobile" className="text-sm font-medium text-slate-700">Support Mobile</label>
              <input
                id="support-mobile"
                type="text"
                value={supportData.mobile || ""}
                onChange={(e) =>
                  setSupportData((prev) => ({
                    ...prev,
                    mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                  }))
                }
                maxLength={10}
                placeholder="+91 00000 00000"
                className="bg-white border border-slate-300 text-slate-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Text Area */}
        <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <div className="text-sm text-slate-600">
              Editing Support Content
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode("edit")}
                className={`px-3 py-1.5 text-sm font-medium ${viewMode === "edit" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setViewMode("preview")}
                className={`px-3 py-1.5 text-sm font-medium ${viewMode === "preview" ? "bg-slate-900 text-white" : "bg-white text-slate-700 hover:bg-slate-50"}`}
              >
                Preview
              </button>
            </div>
          </div>

          {viewMode === "edit" ? (
            <Textarea
              value={supportData.content}
              onChange={(e) => setSupportData(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Enter help & support content…"
              className="min-h-[600px] w-full text-sm text-slate-700 leading-relaxed resize-y"
              dir="ltr"
              style={{
                direction: 'ltr',
                textAlign: 'left',
                unicodeBidi: 'bidi-override',
                width: '100%',
                maxWidth: '100%'
              }}
            />
          ) : (
            <div className="min-h-[600px] w-full rounded-md border border-slate-200 bg-white p-4">
              <div
                className="prose prose-slate max-w-none
                  prose-headings:text-slate-900
                  prose-p:text-slate-700
                  prose-strong:text-slate-900
                  prose-ul:text-slate-700
                  prose-li:my-1
                  leading-relaxed"
                dangerouslySetInnerHTML={{ __html: plainTextToLegalHtml(supportData.content) }}
              />
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end mt-6">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={saving}
            className="px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Saving...' : 'Save Support Content'}
          </button>
        </div>
      </div>
    </div>
  )
}
