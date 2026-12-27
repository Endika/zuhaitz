import type { Species } from '../../engine/types'
import { coniferSpecies } from './conifers'
import { mediterraneanSpecies } from './mediterranean'
import { quercusSpecies } from './quercus'
import { riparianSpecies } from './riparian'
import { rosaceaeSpecies } from './rosaceae'
import { seedSpecies } from './seed'
import { urbanSpecies } from './urban-ornamentals'

// Assembled species list. Each group file is authored independently and dropped
// in here without conflicts. Keep this list and the spread below in sync.
export const species: Species[] = [
  ...seedSpecies,
  ...quercusSpecies,
  ...coniferSpecies,
  ...urbanSpecies,
  ...rosaceaeSpecies,
  ...riparianSpecies,
  ...mediterraneanSpecies,
]
