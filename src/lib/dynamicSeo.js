import {
  DEFAULT_OG_IMAGE,
  EXTENSION_SCHEMA,
  FORMAT_PAGE_LIST,
  INDEX_ROBOTS,
  NOINDEX_ROUTE_META,
  ORG_SCHEMA,
  REDIRECT_ROUTES,
  SITE_NAME,
  SITE_URL,
  WEB_APP_SCHEMA,
  WINDOWS_APP_SCHEMA,
  breadcrumbSchema,
  buildPreRenderShell,
  escapeHtml,
  faqSchema,
  howToSchema,
} from './seoConfig.js'

export const DYNAMIC_CATEGORIES = new Set(['convert', 'guides', 'compare'])

export const BROWSER_SUPPORTED_EXTENSIONS = new Set([
  '.pdf',
  '.docx',
  '.pptx',
  '.xlsx',
  '.xls',
  '.csv',
  '.epub',
  '.html',
  '.htm',
  '.json',
  '.xml',
  '.txt',
  '.md',
])

export const DESKTOP_ONLY_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
  '.mp3',
  '.wav',
  '.m4a',
  '.zip',
  '.msg',
])

export const RESERVED_STATIC_PATHS = new Set([
  '/',
  '/resources',
  '/pdf-to-markdown',
  '/docx-to-markdown',
  '/pptx-to-markdown',
  '/xlsx-to-markdown',
  '/epub-to-markdown',
  '/html-to-markdown',
  '/ai-chat-export',
  '/download',
  '/download/windows',
  '/docs',
  '/docs/getting-started',
  '/docs/supported-formats',
  '/docs/windows-app',
  '/docs/api-reference',
  '/docs/security',
  '/docs/extensions',
  '/privacy',
  '/terms',
  '/admin/growth',
  ...Object.keys(REDIRECT_ROUTES),
  ...Object.keys(NOINDEX_ROUTE_META),
])

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const VALID_STATUSES = new Set(['published', 'draft', 'archived'])
const VALID_FUNNELS = new Set(['web', 'extension', 'windows'])

function cleanStr(val) {
  return typeof val === 'string' ? val.trim() : ''
}

function normalizeKeyword(kw) {
  return cleanStr(kw).toLowerCase().replace(/\s+/g, ' ')
}

function parseAcceptExtensions(accept = '') {
  return String(accept || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
}

export function validateGrowthPageDoc(rawDoc, existingIndexPages = []) {
  const errors = []
  if (!rawDoc || typeof rawDoc !== 'object' || Array.isArray(rawDoc)) {
    return { valid: false, errors: ['Page document must be a JSON object.'], normalizedDoc: null }
  }

  const category = cleanStr(rawDoc.category).toLowerCase()
  const slug = cleanStr(rawDoc.slug).toLowerCase()
  const path = `/${category}/${slug}`
  const status = cleanStr(rawDoc.status || 'published').toLowerCase()
  const funnelTarget = cleanStr(rawDoc.funnelTarget || 'web').toLowerCase()

  if (!DYNAMIC_CATEGORIES.has(category)) {
    errors.push(`Invalid category "${category}". Must be convert, guides, or compare.`)
  }
  if (!SLUG_RE.test(slug) || slug.length < 4 || slug.length > 90) {
    errors.push('slug must be lowercase kebab-case (4-90 chars, a-z, 0-9, hyphens).')
  }
  if (rawDoc.path && cleanStr(rawDoc.path) !== path) {
    errors.push(`path "${rawDoc.path}" does not match "/${category}/${slug}".`)
  }
  if (RESERVED_STATIC_PATHS.has(path)) {
    errors.push(`path "${path}" conflicts with a reserved static route.`)
  }
  if (!VALID_STATUSES.has(status)) {
    errors.push(`Invalid status "${status}". Must be published, draft, or archived.`)
  }
  if (!VALID_FUNNELS.has(funnelTarget)) {
    errors.push(`Invalid funnelTarget "${funnelTarget}". Must be web, extension, or windows.`)
  }

  const title = cleanStr(rawDoc.title)
  const description = cleanStr(rawDoc.description)
  const keywords = cleanStr(rawDoc.keywords)
  const h1 = cleanStr(rawDoc.h1)
  const subtitle = cleanStr(rawDoc.subtitle)
  const badge = cleanStr(rawDoc.badge)
  const shortLabel = cleanStr(rawDoc.shortLabel)
  const targetKeyword = cleanStr(rawDoc.targetKeyword)

  if (title.length < 20 || title.length > 75) {
    errors.push(`title must be 20-75 characters (got ${title.length}).`)
  }
  if (description.length < 70 || description.length > 175) {
    errors.push(`description must be 70-175 characters (got ${description.length}).`)
  }
  if (h1.length < 15 || h1.length > 100) {
    errors.push(`h1 must be 15-100 characters (got ${h1.length}).`)
  }
  if (subtitle.length < 30 || subtitle.length > 260) {
    errors.push(`subtitle must be 30-260 characters (got ${subtitle.length}).`)
  }
  if (!badge) errors.push('badge is required.')
  if (!shortLabel) errors.push('shortLabel is required.')
  if (!targetKeyword) errors.push('targetKeyword is required.')

  const faqText = Array.isArray(rawDoc.faqs)
    ? rawDoc.faqs.map((f) => `${f?.q || ''} ${f?.a || ''}`).join(' ')
    : ''
  if (
    /\b(no\s+sign[- ]?up|zero\s+login|no\s+login|without\s+(signing\s+up|login|an?\s+account))\b/i.test(
      `${title} ${description} ${h1} ${subtitle} ${faqText}`
    )
  ) {
    errors.push(
      'Capability truthfulness failure: all MarkItDown converters require account authentication — never claim no-signup or zero-login.'
    )
  }

  // Anti-cannibalization check
  const normalizedTargetKw = normalizeKeyword(targetKeyword)
  if (normalizedTargetKw && Array.isArray(existingIndexPages)) {
    const conflict = existingIndexPages.find(
      (p) =>
        p &&
        p.path !== path &&
        p.status !== 'archived' &&
        normalizeKeyword(p.targetKeyword) === normalizedTargetKw
    )
    if (conflict) {
      errors.push(
        `Keyword cannibalization: targetKeyword "${targetKeyword}" is already owned by ${conflict.path}.`
      )
    }
  }

  // FAQs check
  const faqs = Array.isArray(rawDoc.faqs)
    ? rawDoc.faqs
        .map((f) => ({ q: cleanStr(f?.q), a: cleanStr(f?.a) }))
        .filter((f) => f.q.length >= 10 && f.a.length >= 25)
    : []
  if (faqs.length < 4) {
    errors.push(`At least 4 substantive FAQ pairs (q >= 10 chars, a >= 25 chars) are required (got ${faqs.length}).`)
  }

  // Category-specific checks
  if (category === 'convert') {
    const formatName = cleanStr(rawDoc.formatName)
    const accept = cleanStr(rawDoc.accept)
    const converterSupportedInBrowser = Boolean(rawDoc.converterSupportedInBrowser)
    const engineDetail = cleanStr(rawDoc.engineDetail)
    const tokenWhy = cleanStr(rawDoc.tokenWhy)
    const sampleInputName = cleanStr(rawDoc.sampleInputName)
    const sampleMarkdown = cleanStr(rawDoc.sampleMarkdown)
    const highlights = Array.isArray(rawDoc.highlights)
      ? rawDoc.highlights
          .map((h) => ({ title: cleanStr(h?.title), body: cleanStr(h?.body) }))
          .filter((h) => h.title && h.body.length >= 25)
      : []
    const steps = Array.isArray(rawDoc.steps)
      ? rawDoc.steps
          .map((s) => ({ name: cleanStr(s?.name), text: cleanStr(s?.text) }))
          .filter((s) => s.name && s.text.length >= 15)
      : []

    if (!formatName) errors.push('convert page requires formatName.')
    const exts = parseAcceptExtensions(accept)
    if (exts.length === 0) {
      errors.push('convert page requires accept extension list (e.g. ".pdf" or ".png,.jpg").')
    } else if (converterSupportedInBrowser) {
      const unsupported = exts.filter((ext) => !BROWSER_SUPPORTED_EXTENSIONS.has(ext))
      if (unsupported.length > 0) {
        errors.push(
          `Capability truthfulness failure: extensions [${unsupported.join(', ')}] are NOT supported in the browser converter. Set converterSupportedInBrowser: false and funnelTarget: "windows".`
        )
      }
      if (/browser\s+scanned\s+ocr|ocr\s+in\s+browser/i.test(`${title} ${h1}`)) {
        errors.push('Capability truthfulness failure: browser converter does not perform scanned OCR (use Windows Desktop app).')
      }
    } else {
      const allKnown = exts.every(
        (ext) => BROWSER_SUPPORTED_EXTENSIONS.has(ext) || DESKTOP_ONLY_EXTENSIONS.has(ext)
      )
      if (!allKnown) {
        errors.push(`Unknown file extension(s) in accept: ${accept}.`)
      }
    }

    if (engineDetail.length < 100) {
      errors.push(`convert page engineDetail must be >= 100 chars (got ${engineDetail.length}).`)
    }
    if (tokenWhy.length < 80) {
      errors.push(`convert page tokenWhy must be >= 80 chars (got ${tokenWhy.length}).`)
    }
    if (!sampleInputName) errors.push('convert page requires sampleInputName.')
    if (sampleMarkdown.length < 60) {
      errors.push(`convert page sampleMarkdown must be >= 60 chars (got ${sampleMarkdown.length}).`)
    }
    if (highlights.length < 3 || highlights.length > 6) {
      errors.push(`convert page requires 3-6 highlights (got ${highlights.length}).`)
    }
    if (steps.length < 3 || steps.length > 5) {
      errors.push(`convert page requires 3-5 steps (got ${steps.length}).`)
    }
  } else if (category === 'guides') {
    const tldr = cleanStr(rawDoc.tldr)
    const keyTakeaways = Array.isArray(rawDoc.keyTakeaways)
      ? rawDoc.keyTakeaways.map(cleanStr).filter((t) => t.length >= 15)
      : []
    const sections = Array.isArray(rawDoc.sections) ? rawDoc.sections : []
    const validSections = sections.filter(
      (s) => cleanStr(s?.heading) && cleanStr(s?.body).length >= 120
    )
    const totalProse = validSections.reduce((acc, s) => acc + cleanStr(s.body).length, 0)

    if (tldr.length < 60) {
      errors.push(`guides page tldr must be >= 60 chars (got ${tldr.length}).`)
    }
    if (keyTakeaways.length < 3 || keyTakeaways.length > 6) {
      errors.push(`guides page requires 3-6 keyTakeaways (got ${keyTakeaways.length}).`)
    }
    if (validSections.length < 3) {
      errors.push(`guides page requires >= 3 substantive sections (got ${validSections.length}).`)
    }
    if (totalProse < 1200) {
      errors.push(`guides page total section prose must be >= 1200 chars to avoid thin content (got ${totalProse}).`)
    }
  } else if (category === 'compare') {
    const competitorName = cleanStr(rawDoc.competitorName)
    const verdictSummary = cleanStr(rawDoc.verdictSummary)
    const whenToChooseMarkItDown = Array.isArray(rawDoc.whenToChooseMarkItDown)
      ? rawDoc.whenToChooseMarkItDown.map(cleanStr).filter((x) => x.length >= 15)
      : []
    const whenToChooseCompetitor = Array.isArray(rawDoc.whenToChooseCompetitor)
      ? rawDoc.whenToChooseCompetitor.map(cleanStr).filter((x) => x.length >= 15)
      : []
    const comparisonRows = Array.isArray(rawDoc.comparisonRows)
      ? rawDoc.comparisonRows.filter(
          (r) => cleanStr(r?.feature) && cleanStr(r?.markitdown) && cleanStr(r?.competitor)
        )
      : []
    const deepDiveSections = Array.isArray(rawDoc.deepDiveSections)
      ? rawDoc.deepDiveSections.filter(
          (s) => cleanStr(s?.heading) && cleanStr(s?.body).length >= 120
        )
      : []

    if (!competitorName) errors.push('compare page requires competitorName.')
    if (verdictSummary.length < 80) {
      errors.push(`compare page verdictSummary must be >= 80 chars (got ${verdictSummary.length}).`)
    }
    if (whenToChooseMarkItDown.length < 3) {
      errors.push(`compare page requires >= 3 whenToChooseMarkItDown bullets (got ${whenToChooseMarkItDown.length}).`)
    }
    if (whenToChooseCompetitor.length < 2) {
      errors.push(`compare page requires >= 2 honest whenToChooseCompetitor bullets (got ${whenToChooseCompetitor.length}).`)
    }
    if (comparisonRows.length < 5) {
      errors.push(`compare page requires >= 5 comparisonRows (got ${comparisonRows.length}).`)
    }
    if (deepDiveSections.length < 2) {
      errors.push(`compare page requires >= 2 deepDiveSections (got ${deepDiveSections.length}).`)
    }
  }

  const nowIso = new Date().toISOString()
  const normalizedDoc = {
    ...rawDoc,
    category,
    slug,
    path,
    status,
    funnelTarget,
    title,
    description,
    keywords: keywords || `${targetKeyword}, markitdown, markdown converter`,
    h1,
    subtitle,
    badge,
    shortLabel,
    targetKeyword,
    faqs,
    relatedPaths: Array.isArray(rawDoc.relatedPaths)
      ? rawDoc.relatedPaths.map(cleanStr).filter((p) => p.startsWith('/'))
      : [],
    createdAt: cleanStr(rawDoc.createdAt) || nowIso,
    updatedAt: nowIso,
    version: Number.isInteger(rawDoc.version) && rawDoc.version >= 1 ? rawDoc.version : 1,
    agentMeta: rawDoc.agentMeta && typeof rawDoc.agentMeta === 'object' ? rawDoc.agentMeta : {},
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedDoc,
  }
}

export function buildIndexEntry(doc) {
  return {
    path: doc.path,
    category: doc.category,
    slug: doc.slug,
    shortLabel: doc.shortLabel,
    title: doc.title,
    description: doc.description,
    badge: doc.badge,
    targetKeyword: doc.targetKeyword,
    funnelTarget: doc.funnelTarget,
    status: doc.status,
    version: doc.version || 1,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  }
}

function renderRelatedLinksHtml(doc, indexPages = []) {
  const candidates = (indexPages || []).filter(
    (p) => p && p.status === 'published' && p.path !== doc.path
  )
  const prioritized = []
  const seen = new Set()

  for (const rel of doc.relatedPaths || []) {
    const match = candidates.find((p) => p.path === rel)
    if (match && !seen.has(match.path)) {
      prioritized.push(match)
      seen.add(match.path)
    }
  }
  for (const p of candidates) {
    if (prioritized.length >= 6) break
    if (!seen.has(p.path)) {
      prioritized.push(p)
      seen.add(p.path)
    }
  }

  const coreLinks = FORMAT_PAGE_LIST.slice(0, 4).map(
    (f) => `<li><a href="${f.slug}">${escapeHtml(f.shortLabel)}</a></li>`
  )
  const dynLinks = prioritized.map(
    (p) => `<li><a href="${escapeHtml(p.path)}">${escapeHtml(p.shortLabel)}</a> — ${escapeHtml(p.description)}</li>`
  )

  return `<section>
    <h2>Related Converters &amp; Guides</h2>
    <ul>${[...dynLinks, ...coreLinks].join('')}<li><a href="/resources">Browse All Resources</a></li></ul>
  </section>`
}

export function buildDynamicRouteSEO(doc, indexPages = []) {
  const canonical = `${SITE_URL}${doc.path}`
  const fullTitle = `${doc.title} | ${SITE_NAME}`
  const categoryLabel =
    doc.category === 'convert' ? 'Converters' : doc.category === 'guides' ? 'Guides' : 'Comparisons'

  const crumbs = breadcrumbSchema([
    { name: 'Home', url: `${SITE_URL}/` },
    { name: 'Resources', url: `${SITE_URL}/resources` },
    { name: doc.shortLabel || doc.title, url: canonical },
  ])

  const related = (indexPages || [])
    .filter((p) => p && p.status === 'published' && p.path !== doc.path)
    .slice(0, 6)

  let schemas
  let bodyHtml

  if (doc.category === 'convert') {
    const isBrowser = Boolean(doc.converterSupportedInBrowser)
    const appSchema = isBrowser
      ? {
          ...WEB_APP_SCHEMA,
          name: `MarkItDown ${doc.shortLabel}`,
          url: canonical,
          description: doc.description,
        }
      : {
          ...WINDOWS_APP_SCHEMA,
          name: `MarkItDown ${doc.shortLabel}`,
          url: canonical,
          description: doc.description,
        }

    schemas = [
      appSchema,
      howToSchema(`How to Convert ${doc.formatName} to Markdown`, doc.subtitle, doc.steps || []),
      faqSchema(doc.faqs || []),
      crumbs,
    ]

    bodyHtml = `
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/resources">Resources</a> / <span>${escapeHtml(doc.shortLabel)}</span></nav>
      <h1>${escapeHtml(doc.h1)}</h1>
      <p>${escapeHtml(doc.subtitle)}</p>
      <section>
        <h2>How ${escapeHtml(doc.formatName)} Conversion Works</h2>
        <p>${escapeHtml(doc.engineDetail)}</p>
        <p>${escapeHtml(doc.tokenWhy)}</p>
      </section>
      <section>
        <h2>Key Benefits</h2>
        <ul>${(doc.highlights || [])
          .map((h) => `<li><strong>${escapeHtml(h.title)}:</strong> ${escapeHtml(h.body)}</li>`)
          .join('')}</ul>
      </section>
      <section>
        <h2>Conversion Steps</h2>
        <ol>${(doc.steps || [])
          .map((s) => `<li><strong>${escapeHtml(s.name)}:</strong> ${escapeHtml(s.text)}</li>`)
          .join('')}</ol>
      </section>
      <section>
        <h2>Sample Markdown Output (${escapeHtml(doc.sampleInputName)})</h2>
        <pre><code>${escapeHtml(doc.sampleMarkdown)}</code></pre>
      </section>
      <section>
        <h2>Desktop OCR &amp; Browser Extension Options</h2>
        <p>${escapeHtml(doc.desktopNote || 'Need offline OCR for scanned documents or live AI chat export?')} <a href="/download/windows">Download MarkItDown for Windows</a> or <a href="/ai-chat-export">install MarkItDown Companion</a>.</p>
      </section>
      <section><h2>Frequently Asked Questions</h2>${(doc.faqs || [])
        .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
        .join('')}</section>
      ${renderRelatedLinksHtml(doc, indexPages)}
    `
  } else if (doc.category === 'guides') {
    schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: doc.h1,
        description: doc.description,
        url: canonical,
        datePublished: doc.createdAt,
        dateModified: doc.updatedAt,
        author: ORG_SCHEMA,
        publisher: ORG_SCHEMA,
      },
      ...(Array.isArray(doc.steps) && doc.steps.length >= 2
        ? [howToSchema(doc.h1, doc.subtitle, doc.steps)]
        : []),
      faqSchema(doc.faqs || []),
      crumbs,
    ]

    bodyHtml = `
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/resources">Resources</a> / <span>${escapeHtml(categoryLabel)}</span></nav>
      <h1>${escapeHtml(doc.h1)}</h1>
      <p>${escapeHtml(doc.subtitle)}</p>
      <section>
        <h2>TL;DR</h2>
        <p>${escapeHtml(doc.tldr)}</p>
        <ul>${(doc.keyTakeaways || []).map((k) => `<li>${escapeHtml(k)}</li>`).join('')}</ul>
      </section>
      ${(doc.sections || [])
        .map(
          (sec) => `<section>
            <h2>${escapeHtml(sec.heading)}</h2>
            <p>${escapeHtml(sec.body)}</p>
            ${sec.code ? `<pre><code>${escapeHtml(sec.code)}</code></pre>` : ''}
          </section>`
        )
        .join('')}
      <section>
        <h2>Try MarkItDown Tools</h2>
        <p>Convert files 100% locally in your browser via <a href="/pdf-to-markdown">PDF to Markdown</a>, capture AI threads with <a href="/ai-chat-export">MarkItDown Companion</a>, or run offline OCR with <a href="/download/windows">MarkItDown for Windows</a>.</p>
      </section>
      <section><h2>Frequently Asked Questions</h2>${(doc.faqs || [])
        .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
        .join('')}</section>
      ${renderRelatedLinksHtml(doc, indexPages)}
    `
  } else {
    schemas = [
      {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: doc.h1,
        description: doc.description,
        url: canonical,
        datePublished: doc.createdAt,
        dateModified: doc.updatedAt,
        author: ORG_SCHEMA,
        publisher: ORG_SCHEMA,
      },
      EXTENSION_SCHEMA,
      faqSchema(doc.faqs || []),
      crumbs,
    ]

    bodyHtml = `
      <nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/resources">Resources</a> / <span>${escapeHtml(categoryLabel)}</span></nav>
      <h1>${escapeHtml(doc.h1)}</h1>
      <p>${escapeHtml(doc.subtitle)}</p>
      <section>
        <h2>Quick Verdict</h2>
        <p>${escapeHtml(doc.verdictSummary)}</p>
      </section>
      <section>
        <h2>Feature Comparison: MarkItDown vs ${escapeHtml(doc.competitorName)}</h2>
        <table>
          <thead><tr><th>Feature</th><th>MarkItDown</th><th>${escapeHtml(doc.competitorName)}</th></tr></thead>
          <tbody>
            ${(doc.comparisonRows || [])
              .map(
                (r) =>
                  `<tr><td>${escapeHtml(r.feature)}</td><td>${escapeHtml(r.markitdown)}</td><td>${escapeHtml(r.competitor)}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </section>
      <section>
        <h2>When to Choose MarkItDown vs ${escapeHtml(doc.competitorName)}</h2>
        <h3>Choose MarkItDown When:</h3>
        <ul>${(doc.whenToChooseMarkItDown || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
        <h3>Choose ${escapeHtml(doc.competitorName)} When:</h3>
        <ul>${(doc.whenToChooseCompetitor || []).map((x) => `<li>${escapeHtml(x)}</li>`).join('')}</ul>
      </section>
      ${(doc.deepDiveSections || [])
        .map((s) => `<section><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p></section>`)
        .join('')}
      <section><h2>Frequently Asked Questions</h2>${(doc.faqs || [])
        .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
        .join('')}</section>
      ${renderRelatedLinksHtml(doc, indexPages)}
    `
  }

  return {
    status: 200,
    title: doc.title,
    fullTitle,
    description: doc.description,
    keywords: doc.keywords,
    canonical,
    robots: INDEX_ROBOTS,
    ogType: doc.category === 'convert' ? 'website' : 'article',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: `${doc.shortLabel || doc.title} — ${SITE_NAME}`,
    schemas,
    preRenderHtml: buildPreRenderShell(bodyHtml),
    embeddedData: {
      kind: 'dynamic-page',
      page: doc,
      related,
    },
  }
}

export function buildResourcesHubSEO(indexPages = []) {
  const published = (indexPages || []).filter((p) => p && p.status === 'published')
  const converts = published.filter((p) => p.category === 'convert')
  const guides = published.filter((p) => p.category === 'guides')
  const comparisons = published.filter((p) => p.category === 'compare')

  const title = 'Markdown Converters, AI Workflow Guides & Tool Comparisons'
  const fullTitle = `${title} | ${SITE_NAME}`
  const description =
    'Explore browser-local document converters, LLM token optimization guides, RAG pipelines, and honest comparisons for MarkItDown Web, Desktop OCR, and Companion Extension.'
  const canonical = `${SITE_URL}/resources`

  const renderList = (items) =>
    items.length > 0
      ? `<ul>${items
          .map(
            (p) =>
              `<li><a href="${escapeHtml(p.path)}">${escapeHtml(p.shortLabel)}</a> — ${escapeHtml(p.description)}</li>`
          )
          .join('')}</ul>`
      : '<p>New workflow resources are published daily by the MarkItDown team.</p>'

  const preRenderHtml = buildPreRenderShell(`
    <nav aria-label="Breadcrumb"><a href="/">Home</a> / <span>Resources</span></nav>
    <h1>MarkItDown Resources: Converters, Guides &amp; Comparisons</h1>
    <p>${escapeHtml(description)}</p>
    <section>
      <h2>Core Browser-Local Converters</h2>
      <ul>${FORMAT_PAGE_LIST.map(
        (f) => `<li><a href="${f.slug}">${escapeHtml(f.shortLabel)}</a> — ${escapeHtml(f.description)}</li>`
      ).join('')}<li><a href="/ai-chat-export">AI Chat Export Extension</a></li><li><a href="/download/windows">Windows Desktop App with Local OCR</a></li></ul>
    </section>
    <section>
      <h2>Workflow &amp; Use-Case Converters</h2>
      ${renderList(converts)}
    </section>
    <section>
      <h2>LLM &amp; RAG Playbooks</h2>
      ${renderList(guides)}
    </section>
    <section>
      <h2>Honest Tool Comparisons</h2>
      ${renderList(comparisons)}
    </section>
  `)

  return {
    status: 200,
    title,
    fullTitle,
    description,
    keywords:
      'markitdown resources, markdown guides, llm token optimization, pdf to markdown workflows, markitdown comparisons',
    canonical,
    robots: INDEX_ROBOTS,
    ogType: 'website',
    ogImage: DEFAULT_OG_IMAGE,
    ogImageAlt: `MarkItDown Resources Hub — ${SITE_NAME}`,
    schemas: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        url: canonical,
        description,
      },
      breadcrumbSchema([
        { name: 'Home', url: `${SITE_URL}/` },
        { name: 'Resources', url: canonical },
      ]),
    ],
    preRenderHtml,
    embeddedData: {
      kind: 'resources-index',
      pages: published,
    },
  }
}

export function buildSitemapXml(indexPages = []) {
  const today = new Date().toISOString().slice(0, 10)
  const staticEntries = [
    { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/resources`, lastmod: today, changefreq: 'daily', priority: '0.9' },
    ...FORMAT_PAGE_LIST.map((f) => ({
      loc: `${SITE_URL}${f.slug}`,
      lastmod: today,
      changefreq: 'weekly',
      priority: f.slug === '/epub-to-markdown' || f.slug === '/html-to-markdown' ? '0.8' : '0.9',
    })),
    { loc: `${SITE_URL}/ai-chat-export`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/download/windows`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/docs`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/docs/supported-formats`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/docs/windows-app`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/docs/api-reference`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/docs/security`, lastmod: today, changefreq: 'monthly', priority: '0.7' },
    { loc: `${SITE_URL}/docs/extensions`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
    { loc: `${SITE_URL}/privacy`, lastmod: today, changefreq: 'monthly', priority: '0.4' },
    { loc: `${SITE_URL}/terms`, lastmod: today, changefreq: 'monthly', priority: '0.4' },
  ]

  const dynamicEntries = (indexPages || [])
    .filter((p) => p && p.status === 'published' && p.path)
    .map((p) => ({
      loc: `${SITE_URL}${p.path}`,
      lastmod: (p.updatedAt || p.createdAt || today).slice(0, 10),
      changefreq: 'weekly',
      priority: p.category === 'convert' ? '0.8' : '0.7',
    }))

  const urlsXml = [...staticEntries, ...dynamicEntries]
    .map(
      (u) => `  <url>
    <loc>${escapeHtml(u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
    <changefreq>${escapeHtml(u.changefreq)}</changefreq>
    <priority>${escapeHtml(u.priority)}</priority>
  </url>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlsXml}
</urlset>`
}

export function buildDynamicLlmsSection(indexPages = []) {
  const published = (indexPages || []).filter((p) => p && p.status === 'published')
  if (published.length === 0) return ''
  const lines = [
    '',
    '## Workflow Converters, Guides & Comparisons',
    '- [All MarkItDown Resources](https://markitdown.neosparkx.com/resources): Directory of long-tail converters, LLM workflow guides, and tool comparisons.',
    ...published.map(
      (p) => `- [${p.shortLabel || p.title}](${SITE_URL}${p.path}): ${p.description}`
    ),
  ]
  return lines.join('\n')
}
