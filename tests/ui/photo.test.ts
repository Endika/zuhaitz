import { describe, it, expect } from 'vitest'
import { photoSlug, photoFor, photoView } from '../../src/ui/photo'
import { photos } from '../../src/data/photos.generated'
import type { PhotoMeta } from '../../src/engine/types'

describe('photoSlug()', () => {
  it('lowercases and hyphenates a binomial', () => {
    expect(photoSlug('Pinus sylvestris')).toBe('pinus-sylvestris')
  })

  it.each([
    ['Pinus nigra subsp. salzmannii', 'pinus-nigra-subsp-salzmannii'],
    ['--Pinus  sylvestris--', 'pinus-sylvestris'],
  ])('collapses non-alphanumerics and trims both edges: %s', (input, slug) => {
    expect(photoSlug(input)).toBe(slug)
  })
})

describe('photoFor()', () => {
  const table: Record<string, PhotoMeta> = {
    'pinus-sylvestris': {
      file: 'pinus-sylvestris.webp',
      author: 'Jane Doe',
      license: 'CC BY-SA 3.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pinus.jpg',
    },
  }

  it('returns the meta for a known species', () => {
    expect(photoFor('Pinus sylvestris', table)?.file).toBe('pinus-sylvestris.webp')
  })
})

describe('photoView()', () => {
  const species = (scientificName: string) => ({
    commonName: { es: 'Abeto', en: 'Fir' },
    scientificName,
    traits: {},
    distinctiveNotes: '',
  })

  it('carries the mandatory attribution (author, licence, source link) with the image', () => {
    const meta = photos['abies-alba']!
    expect(photoView(species('Abies alba'), '/zuhaitz/', 'en')).toEqual({
      src: '/zuhaitz/photos/abies-alba.webp',
      alt: 'Fir',
      sourceUrl: meta.sourceUrl,
      credit: `${meta.author} · ${meta.license}`,
    })
  })

  it('is null when the species has no bundled photo', () => {
    expect(photoView(species('Nonexistent tree'), '/', 'es')).toBeNull()
  })
})
