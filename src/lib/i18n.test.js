import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  COUNTRY_TO_LOCALE,
  SUPPORTED_LANGUAGES,
  SUPPORTED_LOCALE_CODES,
  TRANSLATIONS,
  localeFromCountry,
  normalizeLocaleCode,
  translateKey,
} from './i18n.js'

function collectLeafEntries(obj, prefix = '') {
  const entries = []
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      entries.push(...collectLeafEntries(value, path))
    } else {
      entries.push([path, value])
    }
  }
  return entries.sort(([a], [b]) => a.localeCompare(b))
}

describe('i18n locales, key parity, and resolution', () => {
  it('registers all 10 supported languages including ru, de, and pl', () => {
    const codes = SUPPORTED_LANGUAGES.map((lang) => lang.code)
    assert.deepEqual(codes, ['en', 'es', 'pt', 'ko', 'vi', 'id', 'it', 'ru', 'de', 'pl'])
    assert.equal(SUPPORTED_LOCALE_CODES.size, 10)

    const ru = SUPPORTED_LANGUAGES.find((l) => l.code === 'ru')
    const de = SUPPORTED_LANGUAGES.find((l) => l.code === 'de')
    const pl = SUPPORTED_LANGUAGES.find((l) => l.code === 'pl')

    assert.deepEqual(ru, { code: 'ru', short: 'RU', nativeName: 'Русский', label: 'Russian' })
    assert.deepEqual(de, { code: 'de', short: 'DE', nativeName: 'Deutsch', label: 'German' })
    assert.deepEqual(pl, { code: 'pl', short: 'PL', nativeName: 'Polski', label: 'Polish' })
  })

  it('maintains 100% recursive leaf-key parity against en across all 10 locales with zero empty strings and zero em dashes', () => {
    const enEntries = collectLeafEntries(TRANSLATIONS.en)
    const enKeys = enEntries.map(([key]) => key)
    assert.ok(enKeys.length > 100, `Expected >100 leaf keys in en, got ${enKeys.length}`)

    for (const lang of SUPPORTED_LANGUAGES) {
      const dict = TRANSLATIONS[lang.code]
      assert.ok(dict, `Missing TRANSLATIONS dictionary for locale '${lang.code}'`)

      const localeEntries = collectLeafEntries(dict)
      const localeKeys = localeEntries.map(([key]) => key)

      assert.deepEqual(
        localeKeys,
        enKeys,
        `Leaf-key mismatch between 'en' and '${lang.code}'`
      )

      for (const [key, value] of localeEntries) {
        assert.equal(typeof value, 'string', `Expected string at ${lang.code}.${key}`)
        assert.ok(value.trim().length > 0, `Empty translation string at ${lang.code}.${key}`)
        assert.equal(
          value.includes('\u2014'),
          false,
          `Em dash (U+2014) found in ${lang.code}.${key}`
        )
        assert.equal(translateKey(lang.code, key), value)
      }

      // Verify dynamic {lang} placeholders stay intact
      assert.ok(
        translateKey(lang.code, 'converter.emptyDiagnosticBody').includes('{lang}'),
        `Missing {lang} placeholder in ${lang.code}.converter.emptyDiagnosticBody`
      )
      assert.ok(
        translateKey(lang.code, 'converter.emptyDiagnosticOcrRanHint').includes('{lang}'),
        `Missing {lang} placeholder in ${lang.code}.converter.emptyDiagnosticOcrRanHint`
      )
    }
  })

  it('resolves normalizeLocaleCode() accurately for ru, de, pl, existing locales, and unknown codes', () => {
    assert.equal(normalizeLocaleCode('ru'), 'ru')
    assert.equal(normalizeLocaleCode('ru-RU'), 'ru')
    assert.equal(normalizeLocaleCode('RU_by'), 'ru')
    assert.equal(normalizeLocaleCode('de'), 'de')
    assert.equal(normalizeLocaleCode('de-DE'), 'de')
    assert.equal(normalizeLocaleCode('de-AT'), 'de')
    assert.equal(normalizeLocaleCode('de_CH'), 'de')
    assert.equal(normalizeLocaleCode('pl'), 'pl')
    assert.equal(normalizeLocaleCode('pl-PL'), 'pl')
    assert.equal(normalizeLocaleCode('  PL_pl  '), 'pl')
    assert.equal(normalizeLocaleCode('en-US'), 'en')
    assert.equal(normalizeLocaleCode('es-MX'), 'es')
    assert.equal(normalizeLocaleCode('pt-BR'), 'pt')
    assert.equal(normalizeLocaleCode('ko-KR'), 'ko')
    assert.equal(normalizeLocaleCode('vi-VN'), 'vi')
    assert.equal(normalizeLocaleCode('id-ID'), 'id')
    assert.equal(normalizeLocaleCode('it-IT'), 'it')
    assert.equal(normalizeLocaleCode('fr-FR'), '')
    assert.equal(normalizeLocaleCode(''), '')
    assert.equal(normalizeLocaleCode(null), '')
  })

  it('resolves localeFromCountry() accurately for RU/BY/KZ/KG, DE/AT/CH/LI, PL, and existing countries', () => {
    for (const code of ['RU', 'BY', 'KZ', 'KG', 'ru', ' kz ']) {
      assert.equal(localeFromCountry(code), 'ru', `Expected 'ru' for ${code}`)
    }
    for (const code of ['DE', 'AT', 'CH', 'LI', 'de', ' at ']) {
      assert.equal(localeFromCountry(code), 'de', `Expected 'de' for ${code}`)
    }
    for (const code of ['PL', 'pl', ' pl ']) {
      assert.equal(localeFromCountry(code), 'pl', `Expected 'pl' for ${code}`)
    }

    assert.equal(COUNTRY_TO_LOCALE.RU, 'ru')
    assert.equal(COUNTRY_TO_LOCALE.BY, 'ru')
    assert.equal(COUNTRY_TO_LOCALE.KZ, 'ru')
    assert.equal(COUNTRY_TO_LOCALE.KG, 'ru')
    assert.equal(COUNTRY_TO_LOCALE.DE, 'de')
    assert.equal(COUNTRY_TO_LOCALE.AT, 'de')
    assert.equal(COUNTRY_TO_LOCALE.CH, 'de')
    assert.equal(COUNTRY_TO_LOCALE.LI, 'de')
    assert.equal(COUNTRY_TO_LOCALE.PL, 'pl')

    assert.equal(localeFromCountry('ES'), 'es')
    assert.equal(localeFromCountry('BR'), 'pt')
    assert.equal(localeFromCountry('KR'), 'ko')
    assert.equal(localeFromCountry('VN'), 'vi')
    assert.equal(localeFromCountry('ID'), 'id')
    assert.equal(localeFromCountry('IT'), 'it')
    assert.equal(localeFromCountry('US'), '')
    assert.equal(localeFromCountry(''), '')
  })

  it('falls back to English and raw key safely in translateKey()', () => {
    assert.equal(translateKey('xx', 'nav.converter'), TRANSLATIONS.en.nav.converter)
    assert.equal(translateKey('ru', 'nonexistent.key.path'), 'nonexistent.key.path')
  })
})
