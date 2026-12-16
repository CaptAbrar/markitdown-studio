import { describe, it } from 'node:test'
import assert from 'node:assert/strict'

if (typeof globalThis.DOMMatrix === 'undefined') {
  globalThis.DOMMatrix = class DOMMatrix {}
}

const { dehyphenatePdfLines, isLikelyScannedPdf } = await import('./converter.js')

describe('dehyphenatePdfLines', () => {
  it('strips Unicode soft hyphens mid-line and joins across line wraps', () => {
    assert.equal(
      dehyphenatePdfLines('A com\u00ADpu\u00ADta\u00ADção moderna.'),
      'A computação moderna.'
    )

    assert.equal(
      dehyphenatePdfLines('O docu\u00AD\nmento técnico foi revisado.'),
      'O documento técnico foi revisado.'
    )

    assert.equal(
      dehyphenatePdfLines('com\u00ADpu\u00AD\nta\u00ADção rá\u00ADpida'),
      'computação rápida'
    )

    // Soft hyphen at EOF or before a heading is stripped without merging across structures
    assert.equal(dehyphenatePdfLines('final\u00AD'), 'final')
    assert.equal(
      dehyphenatePdfLines('texto\u00AD\n# Seção'),
      'texto\n# Seção'
    )
  })

  it('rejoins English and Portuguese academic line-wrap hyphenation cleanly', () => {
    assert.equal(
      dehyphenatePdfLines('Este arquivo possui documen-\ntação completa.'),
      'Este arquivo possui documentação completa.'
    )

    assert.equal(
      dehyphenatePdfLines('The proposed algo-\nrithm converges rapidly.'),
      'The proposed algorithm converges rapidly.'
    )

    assert.equal(
      dehyphenatePdfLines('A correta hifeniza-\nção melhora a leitura.'),
      'A correta hifenização melhora a leitura.'
    )

    // Unicode hyphen (U+2010) and trailing spaces before newline
    assert.equal(
      dehyphenatePdfLines('The algo\u2010  \nrithm runs locally.'),
      'The algorithm runs locally.'
    )

    // Chained multi-line hyphenation with cleanly spaced remainder
    assert.equal(
      dehyphenatePdfLines(
        'A docu-\nmen-\ntação das infor-\nmações técnicas.\nPróxima linha.'
      ),
      'A documentação das informações técnicas.\nPróxima linha.'
    )

    // Capitalized sentence-start word split across lines
    assert.equal(
      dehyphenatePdfLines('Documen-\ntação técnica e Compu-\ntação paralela.'),
      'Documentação técnica e Computação paralela.'
    )
  })

  it('supports Unicode lowercase continuation letters across European languages', () => {
    // Starts with ç, ã, é, ü, ñ
    assert.equal(dehyphenatePdfLines('cora-\nção'), 'coração')
    assert.equal(dehyphenatePdfLines('alem-\nães'), 'alemães')
    assert.equal(dehyphenatePdfLines('café-\né'), 'caféé')
    assert.equal(dehyphenatePdfLines('über-\nüblich'), 'überüblich')
    assert.equal(dehyphenatePdfLines('espa-\nñol'), 'español')

    // Apostrophe prefix in French/Italian academic text
    assert.equal(
      dehyphenatePdfLines("Dans l'informa-\ntion scientifique."),
      "Dans l'information scientifique."
    )

    // Leading opening parenthesis or quote on split token
    assert.equal(
      dehyphenatePdfLines('Veja (documen-\ntação) e "hifeniza-\nção".'),
      'Veja (documentação) e "hifenização".'
    )
  })

  it('preserves Markdown tables, headings, comments, rules, lists, blockquotes, and fenced code', () => {
    const markdown = [
      '# Section-',
      'heading continuation',
      '',
      '<!-- Page 1 -->',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| documen- | 10 |',
      '| tação | 20 |',
      '',
      '- item-',
      'continuation',
      '* bullet-',
      'continuation',
      '1. ordered-',
      'continuation',
      '',
      '> quoted-',
      'continuation',
      '',
      '```js',
      'const documen-',
      'tação = "soft\u00ADhyphen"',
      '```',
      '',
      '---',
      '',
      '<!-- Page 2 -->',
      '',
      'Parágrafo normal com compu-',
      'tação científica.',
    ].join('\n')

    const expected = [
      '# Section-',
      'heading continuation',
      '',
      '<!-- Page 1 -->',
      '',
      '| Metric | Value |',
      '| --- | --- |',
      '| documen- | 10 |',
      '| tação | 20 |',
      '',
      '- item-',
      'continuation',
      '* bullet-',
      'continuation',
      '1. ordered-',
      'continuation',
      '',
      '> quoted-',
      'continuation',
      '',
      '```js',
      'const documen-',
      'tação = "soft\u00ADhyphen"',
      '```',
      '',
      '---',
      '',
      '<!-- Page 2 -->',
      '',
      'Parágrafo normal com computação científica.',
    ].join('\n')

    assert.equal(dehyphenatePdfLines(markdown), expected)
  })

  it('never merges prose into protected Markdown blocks or across page comments', () => {
    assert.equal(
      dehyphenatePdfLines('Final da página com documen-\n\n---\n\n<!-- Page 2 -->\n\ntação.'),
      'Final da página com documen-\n\n---\n\n<!-- Page 2 -->\n\ntação.'
    )

    assert.equal(
      dehyphenatePdfLines('Introdução com documen-\n- lista'),
      'Introdução com documen-\n- lista'
    )

    assert.equal(
      dehyphenatePdfLines('Introdução com documen-\n# Título'),
      'Introdução com documen-\n# Título'
    )
  })

  it('preserves URLs, all-caps acronyms, and conservative compound prefixes', () => {
    // URLs
    assert.equal(
      dehyphenatePdfLines('See https://example.com/foo-\nbar for details.'),
      'See https://example.com/foo-\nbar for details.'
    )
    assert.equal(
      dehyphenatePdfLines('Visit www.example.com/docs-\nindex now.'),
      'Visit www.example.com/docs-\nindex now.'
    )

    // All-caps acronyms
    assert.equal(dehyphenatePdfLines('COVID-\n19'), 'COVID-\n19')
    assert.equal(dehyphenatePdfLines('COVID-\nrelated studies'), 'COVID-\nrelated studies')
    assert.equal(dehyphenatePdfLines('PDF-\nbased parser'), 'PDF-\nbased parser')
    assert.equal(dehyphenatePdfLines('LLM-\nready output'), 'LLM-\nready output')

    // Conservative English and Portuguese compound prefixes
    const compounds = [
      'self-\ncontained',
      'Self-\ncontained',
      'pre-\nexisting',
      'Pre-\nexisting',
      'co-\nauthor',
      'non-\nlinear',
      'anti-\npattern',
      'sub-\nmodule',
      'ex-\naluno',
      'auto-\ncomplete',
      'multi-\nlingual',
      'e-\nmail',
      're-\nrender',
      'vice-\npresidente',
      'bem-\nestar',
      'mal-\nestar',
      'pré-\nrequisito',
      'pós-\ngraduação',
    ]

    for (const sample of compounds) {
      assert.equal(dehyphenatePdfLines(sample), sample)
    }

    // Short 2-letter prefixes and non-letter/code tokens
    assert.equal(dehyphenatePdfLines('in-\nmemory cache'), 'in-\nmemory cache')
    assert.equal(dehyphenatePdfLines('on-\npremise deployment'), 'on-\npremise deployment')
    assert.equal(dehyphenatePdfLines('word--\nnext'), 'word--\nnext')
    assert.equal(dehyphenatePdfLines('word -\nnext'), 'word -\nnext')
    assert.equal(dehyphenatePdfLines('iso9001-\ncompliant'), 'iso9001-\ncompliant')
  })

  it('handles edge cases and uppercase/digit continuation lines safely', () => {
    assert.equal(dehyphenatePdfLines(''), '')
    assert.equal(dehyphenatePdfLines(null), '')
    assert.equal(dehyphenatePdfLines('documen-\r\ntação'), 'documentação')
    assert.equal(dehyphenatePdfLines('documen-\nNew sentence.'), 'documen-\nNew sentence.')
    assert.equal(dehyphenatePdfLines('range-\n2026'), 'range-\n2026')
    assert.equal(
      dehyphenatePdfLines('Plain prose without hyphens.\nSecond line stays separate.'),
      'Plain prose without hyphens.\nSecond line stays separate.'
    )
  })
})

describe('isLikelyScannedPdf sanity check', () => {
  it('flags zero-char PDFs as scanned and accepts normal text PDFs', () => {
    assert.equal(isLikelyScannedPdf({ totalPages: 2, totalExtractedChars: 0, pageLines: [] }), true)
    assert.equal(
      isLikelyScannedPdf({
        totalPages: 1,
        totalExtractedChars: 240,
        pageLines: [['This is a normal digital PDF page with real selectable prose content.']],
      }),
      false
    )
  })
})
