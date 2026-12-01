import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getLocale, setLocale, loc, t, remaining, possibleMatches } from '../../src/i18n'

let store: Map<string, string>

beforeEach(() => {
  store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  })
  vi.stubGlobal('navigator', { language: 'es-ES' })
})

afterEach(() => vi.unstubAllGlobals())

describe('getLocale()', () => {
  it.each(['es', 'en'])('returns the persisted choice %s over the browser language', (stored) => {
    vi.stubGlobal('navigator', { language: stored === 'es' ? 'en-US' : 'es-ES' })
    store.set('zuhaitz.locale', stored)
    expect(getLocale()).toBe(stored)
  })

  it.each([
    ['es-ES', 'es'],
    ['ES', 'es'],
    ['en-US', 'en'],
    ['pt-ES', 'en'],
    ['', 'es'],
  ])('detects %j from the browser when nothing valid is stored', (language, expected) => {
    store.set('zuhaitz.locale', 'fr')
    vi.stubGlobal('navigator', { language })
    expect(getLocale()).toBe(expected)
  })

  it('defaults to Spanish without a navigator', () => {
    vi.stubGlobal('navigator', undefined)
    expect(getLocale()).toBe('es')
  })

  it('falls back to detection when storage throws', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('denied')
      },
    })
    vi.stubGlobal('navigator', { language: 'en-GB' })
    expect(getLocale()).toBe('en')
  })
})

describe('setLocale()', () => {
  it('persists the choice so getLocale() returns it', () => {
    setLocale('en')
    expect(store.get('zuhaitz.locale')).toBe('en')
    expect(getLocale()).toBe('en')
  })

  it('ignores storage failures', () => {
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('denied')
      },
    })
    expect(() => setLocale('en')).not.toThrow()
  })
})

describe('locale-aware helpers', () => {
  const cases = [
    ['es', 'Empezar', 'Quedan 5', 'Posibles coincidencias (5):'],
    ['en', 'Start', '5 left', 'Possible matches (5):'],
  ] as const

  it.each(cases)('%s: explicit locale', (locale, start, left, matches) => {
    expect(t('home.start', locale)).toBe(start)
    expect(remaining(5, locale)).toBe(left)
    expect(possibleMatches(5, locale)).toBe(matches)
    expect(loc({ es: 'Bellota', en: 'Acorn' }, locale)).toBe(locale === 'es' ? 'Bellota' : 'Acorn')
  })

  it.each(cases)('%s: defaults to the persisted locale', (locale, start, left, matches) => {
    setLocale(locale)
    expect(t('home.start')).toBe(start)
    expect(remaining(5)).toBe(left)
    expect(possibleMatches(5)).toBe(matches)
    expect(loc({ es: 'Bellota', en: 'Acorn' })).toBe(locale === 'es' ? 'Bellota' : 'Acorn')
  })

  it('loc() passes a bare string through for any locale', () => {
    expect(loc('Encina', 'es')).toBe('Encina')
    expect(loc('Encina', 'en')).toBe('Encina')
  })
})
