import type { Locale, PhotoMeta, Species } from '../engine/types'
import { photos } from '../data/photos.generated'
import { loc } from '../i18n'

/** Stable filename-safe key for a species, derived from its scientific name. */
export function photoSlug(scientificName: string): string {
  return scientificName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Look up a species' photo metadata; undefined means "no photo, fall back to sketches". */
export function photoFor(
  scientificName: string,
  table: Record<string, PhotoMeta> = photos,
): PhotoMeta | undefined {
  return table[photoSlug(scientificName)]
}

export interface PhotoView {
  src: string
  alt: string
  sourceUrl: string
  /** Mandatory attribution line, always shown with the image. */
  credit: string
}

/** What to show for a species' photo, or null when there is no bundled photo. */
export function photoView(species: Species, baseUrl: string, locale?: Locale): PhotoView | null {
  const meta = photoFor(species.scientificName)
  if (!meta) return null
  return {
    src: `${baseUrl}photos/${meta.file}`,
    alt: loc(species.commonName, locale),
    sourceUrl: meta.sourceUrl,
    credit: `${meta.author} · ${meta.license}`,
  }
}
