import type { Species } from '../engine/types'
import { el } from './dom'
import { photoView } from './photo'

/** Render the photo figure for a species, or null when there is no bundled photo. */
export function renderPhoto(species: Species): HTMLElement | null {
  const view = photoView(species, import.meta.env.BASE_URL)
  if (!view) return null
  return el('figure', { class: 'card__photo' }, [
    el('img', { src: view.src, alt: view.alt, loading: 'lazy', decoding: 'async' }),
    el('figcaption', { class: 'card__attrib' }, [
      el('a', {
        href: view.sourceUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: view.credit,
      }),
    ]),
  ])
}
