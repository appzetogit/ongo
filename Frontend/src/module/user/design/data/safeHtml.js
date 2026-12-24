/**
 * Text written in admin's page editor, cut down to plain formatting before it
 * is put on a customer page: no scripts, styles, event handlers or odd links.
 */
const TAGS = new Set(["A", "B", "BLOCKQUOTE", "BR", "DIV", "EM", "H1", "H2", "H3", "H4", "HR", "I", "LI", "OL", "P", "SPAN", "STRONG", "TABLE", "TBODY", "TD", "TH", "THEAD", "TR", "U", "UL"])
const DROP = "script,style,iframe,object,embed,form,input,button,textarea,select,link,meta,base,svg,math,template,noscript"

export function safeHtml(html) {
  const doc = new DOMParser().parseFromString(String(html || ""), "text/html")
  doc.querySelectorAll(DROP).forEach((el) => el.remove())
  for (const el of [...doc.body.querySelectorAll("*")]) {
    if (!TAGS.has(el.tagName)) {
      el.replaceWith(...el.childNodes)
      continue
    }
    const href = el.tagName === "A" ? el.getAttribute("href") || "" : ""
    for (const { name } of [...el.attributes]) el.removeAttribute(name)
    if (/^(https?:|mailto:|tel:|\/(?!\/))/i.test(href.trim())) {
      el.setAttribute("href", href.trim())
      if (/^http/i.test(href.trim())) el.setAttribute("rel", "noopener noreferrer")
    }
  }
  return doc.body.innerHTML.trim()
}
