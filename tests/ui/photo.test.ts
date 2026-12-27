import { describe, expect, it } from 'vitest'
import { photos } from '../../src/data/photos.generated'
import { photoSlug, photoView } from '../../src/ui/photo'

describe('photoSlug()', () => {
  it.each([['--Pinus  sylvestris--', 'pinus-sylvestris']])(
    'collapses non-alphanumerics and trims both edges: %s',
    (input, slug) => {
      expect(photoSlug(input)).toBe(slug)
    },
  )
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
