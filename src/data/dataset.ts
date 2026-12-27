import type { Dataset } from '../engine/types'
import { sketches } from './sketches'
import { species } from './species'
import { traits } from './traits'

export const dataset: Dataset = Object.freeze({ traits, sketches, species })
