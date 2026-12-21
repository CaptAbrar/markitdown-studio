import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildPreRenderShell, renderSeoHtml } from './seoConfig.js'

const REALISTIC_TEMPLATE_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Default Title</title>
  <meta name="description" content="Default description" />
  <meta name="keywords" content="default" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://markitdown.neosparkx.com/" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://markitdown.neosparkx.com/" />
  <meta property="og:title" content="Default OG Title" />
  <meta property="og:description" content="Default OG Desc" />
  <meta property="og:image" content="https://markitdown.neosparkx.com/og-image.png" />
  <meta property="og:image:alt" content="Default OG Alt" />
  <meta name="twitter:title" content="Default Twitter Title" />
  <meta name="twitter:description" content="Default Twitter Desc" />
  <meta name="twitter:image" content="https://markitdown.neosparkx.com/og-image.png" />
  <meta name="twitter:image:alt" content="Default Twitter Alt" />
  <!-- SEO_JSONLD_START -->
  <script type="application/ld+json" data-seo-managed="true">{"@type":"WebApplication"}</script>
  <!-- SEO_JSONLD_END -->
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>`

describe('renderSeoHtml dollar-sign replacement safety', () => {
  it('preserves literal $$, $`, $\', $&, and $1 tokens across meta tags, JSON-LD, preRenderHtml, and __GROWTH_DATA__ with a single html root', () => {
    const tokens = "$$E=mc^2$$ and $` and $' and $& and $1"
    const preRenderBody = [
      '<h1>Export DeepSeek Math &amp; Code Chats</h1>',
      `<p>Display math: $$E=mc^2$$ and inline shell tokens: $\`, $', $&amp;, $1.</p>`,
      "<pre><code>const expr = `$$\\int_0^1 x^2 dx$$`; // $` $' $&amp; $1</code></pre>",
    ].join('\n')

    const seo = {
      fullTitle: `DeepSeek LaTeX Guide (${tokens}) | MarkItDown`,
      description: `Preserve LaTeX math ${tokens} when exporting DeepSeek chats to Markdown.`,
      keywords: `deepseek latex, ${tokens}`,
      robots: 'index, follow',
      canonical: 'https://markitdown.neosparkx.com/guides/export-deepseek-chats-to-markdown',
      ogType: 'article',
      ogImage: 'https://markitdown.neosparkx.com/og-image.png',
      ogImageAlt: `DeepSeek export preview ${tokens}`,
      schemas: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: [
            {
              '@type': 'Question',
              name: `How does DeepSeek preserve ${tokens}?`,
              acceptedAnswer: {
                '@type': 'Answer',
                text: `MarkItDown keeps ${tokens} intact without corrupting HTML or </script> boundaries.`,
              },
            },
          ],
        },
      ],
      preRenderHtml: buildPreRenderShell(preRenderBody),
      embeddedData: {
        slug: 'export-deepseek-chats-to-markdown',
        sample: tokens,
        snippets: [
          '$$E=mc^2$$',
          "template literal $` and $' and $& and $1",
          '```latex\n$$\\sum_{i=1}^n i$$\n```',
        ],
      },
    }

    const output = renderSeoHtml(REALISTIC_TEMPLATE_HTML, seo)

    // Exactly 1 <!doctype html>, 1 <html root, and 1 </html> closing tag
    assert.equal((output.match(/<!doctype html>/gi) || []).length, 1)
    assert.equal((output.match(/<html\b/gi) || []).length, 1)
    assert.equal((output.match(/<\/html>/gi) || []).length, 1)
    assert.equal((output.match(/<head>/gi) || []).length, 1)
    assert.equal((output.match(/<\/body>/gi) || []).length, 1)

    // Title and meta tags preserve literal dollar sequences (HTML-escaped only for &, <, >, ")
    assert.ok(output.includes(`<title>DeepSeek LaTeX Guide ($$E=mc^2$$ and $\` and $' and $&amp; and $1) | MarkItDown</title>`))
    assert.ok(
      output.includes(
        `<meta name="description" content="Preserve LaTeX math $$E=mc^2$$ and $\` and $' and $&amp; and $1 when exporting DeepSeek chats to Markdown." />`
      )
    )
    assert.ok(
      output.includes(
        `<meta property="og:title" content="DeepSeek LaTeX Guide ($$E=mc^2$$ and $\` and $' and $&amp; and $1) | MarkItDown" />`
      )
    )
    assert.ok(
      output.includes(
        `<meta name="twitter:description" content="Preserve LaTeX math $$E=mc^2$$ and $\` and $' and $&amp; and $1 when exporting DeepSeek chats to Markdown." />`
      )
    )

    // JSON-LD is valid parseable JSON with literal dollar sequences intact
    const jsonLdMatch = output.match(
      /<script type="application\/ld\+json" data-seo-managed="true">([\s\S]*?)<\/script>/
    )
    assert.ok(jsonLdMatch, 'Expected managed JSON-LD script block')
    const parsedJsonLd = JSON.parse(jsonLdMatch[1])
    assert.equal(parsedJsonLd['@type'], 'FAQPage')
    assert.equal(parsedJsonLd.mainEntity[0].name, `How does DeepSeek preserve ${tokens}?`)
    assert.ok(parsedJsonLd.mainEntity[0].acceptedAnswer.text.includes(tokens))

    // __GROWTH_DATA__ is valid parseable JSON with literal dollar sequences intact
    const growthDataMatch = output.match(
      /<script id="__GROWTH_DATA__" type="application\/json">([\s\S]*?)<\/script>/
    )
    assert.ok(growthDataMatch, 'Expected __GROWTH_DATA__ script block')
    const parsedGrowthData = JSON.parse(growthDataMatch[1])
    assert.equal(parsedGrowthData.sample, tokens)
    assert.equal(parsedGrowthData.snippets[0], '$$E=mc^2$$')
    assert.equal(parsedGrowthData.snippets[1], "template literal $` and $' and $& and $1")

    // Pre-rendered HTML inside #root preserves literal dollar-sign tokens
    assert.ok(output.includes('<div id="root"><div class="seo-prerender"'))
    assert.ok(output.includes("Display math: $$E=mc^2$$ and inline shell tokens: $`, $', $&amp;, $1."))
    assert.equal(output.includes('\u2014'), false, 'Output should not contain em dashes')
  })

  it('prevents exponential HTML amplification when repeated $` sequences appear in preRenderHtml and embeddedData', () => {
    const repeatedBacktickDollar = Array.from({ length: 12 }, (_, idx) => `Block ${idx}: $\` $$x_${idx}$$ $' $& $1`).join('\n')
    const output = renderSeoHtml(REALISTIC_TEMPLATE_HTML, {
      fullTitle: 'Repeated Dollar Sequence Stress Test | MarkItDown',
      description: 'Stress test for repeated backtick-dollar sequences.',
      keywords: 'latex, markdown',
      robots: 'index, follow',
      canonical: 'https://markitdown.neosparkx.com/guides/stress-test',
      schemas: [{ '@context': 'https://schema.org', '@type': 'Article', headline: repeatedBacktickDollar }],
      preRenderHtml: `<article><pre>${repeatedBacktickDollar}</pre></article>`,
      embeddedData: { raw: repeatedBacktickDollar },
    })

    assert.equal((output.match(/<html\b/gi) || []).length, 1)
    assert.equal((output.match(/<!doctype html>/gi) || []).length, 1)
    assert.ok(output.length < 10000, `Unexpectedly inflated SSR HTML length: ${output.length}`)
    assert.ok(output.includes("Block 11: $` $$x_11$$ $' $& $1"))
  })
})
