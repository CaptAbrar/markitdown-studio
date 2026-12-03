import { useEffect } from 'react'
import {
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_ALT,
  INDEX_ROBOTS,
  SITE_NAME,
  SITE_URL,
  getRouteSEO,
} from '../lib/seoConfig'

export function useSEO({
  title,
  description,
  keywords,
  canonical,
  robots,
  ogType,
  ogImage,
  ogImageAlt,
  schemas,
} = {}) {
  const schemasJson = schemas ? JSON.stringify(schemas) : ''

  useEffect(() => {
    const pathname = window.location.pathname
    const isDynamicSeoPrefix = /^\/(convert|guides|compare)\/[a-z0-9-]+$/i.test(pathname)
    const routeDefaults = getRouteSEO(pathname)
    const resolvedTitle = title ? `${title} | ${SITE_NAME}` : routeDefaults.fullTitle
    const resolvedDesc = description || routeDefaults.description
    const resolvedKeywords = keywords ?? routeDefaults.keywords
    const resolvedCanonical =
      canonical || routeDefaults.canonical || `${SITE_URL}${pathname}`
    const resolvedRobots =
      robots || (isDynamicSeoPrefix ? null : routeDefaults.robots || INDEX_ROBOTS)
    const resolvedOgType = ogType || routeDefaults.ogType || 'website'
    const resolvedOgImage = ogImage || routeDefaults.ogImage || DEFAULT_OG_IMAGE
    const resolvedOgImageAlt = ogImageAlt || routeDefaults.ogImageAlt || DEFAULT_OG_IMAGE_ALT
    const resolvedSchemas = schemasJson ? JSON.parse(schemasJson) : routeDefaults.schemas || []

    document.title = resolvedTitle

    const setMetaTag = (name, content, isProperty = false) => {
      if (content === undefined || content === null) return
      const attr = isProperty ? 'property' : 'name'
      let element = document.querySelector(`meta[${attr}="${name}"]`)
      if (element) {
        element.setAttribute('content', content)
      } else {
        element = document.createElement('meta')
        element.setAttribute(attr, name)
        element.setAttribute('content', content)
        document.head.appendChild(element)
      }
    }

    const setLinkTag = (rel, href) => {
      if (!href) return
      let element = document.querySelector(`link[rel="${rel}"]`)
      if (element) {
        element.setAttribute('href', href)
      } else {
        element = document.createElement('link')
        element.setAttribute('rel', rel)
        element.setAttribute('href', href)
        document.head.appendChild(element)
      }
    }

    setMetaTag('description', resolvedDesc)
    setMetaTag('keywords', resolvedKeywords)
    setMetaTag('robots', resolvedRobots)

    setLinkTag('canonical', resolvedCanonical)

    setMetaTag('og:type', resolvedOgType, true)
    setMetaTag('og:url', resolvedCanonical, true)
    setMetaTag('og:title', resolvedTitle, true)
    setMetaTag('og:description', resolvedDesc, true)
    setMetaTag('og:image', resolvedOgImage, true)
    setMetaTag('og:image:alt', resolvedOgImageAlt, true)

    setMetaTag('twitter:title', resolvedTitle)
    setMetaTag('twitter:description', resolvedDesc)
    setMetaTag('twitter:image', resolvedOgImage)
    setMetaTag('twitter:image:alt', resolvedOgImageAlt)

    // Keep JSON-LD structured data synced on client-side SPA navigation
    const existingManaged = document.querySelectorAll('script[type="application/ld+json"][data-seo-managed="true"]')
    existingManaged.forEach((node) => node.remove())

    for (const schema of resolvedSchemas) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.setAttribute('data-seo-managed', 'true')
      script.textContent = JSON.stringify(schema)
      document.head.appendChild(script)
    }
  }, [title, description, keywords, canonical, robots, ogType, ogImage, ogImageAlt, schemasJson])
}
