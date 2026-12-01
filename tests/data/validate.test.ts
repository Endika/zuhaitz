import { describe, it, expect } from 'vitest'
import { validateDataset } from '../../src/data/validate'
import type { Dataset } from '../../src/engine/types'

const base: Dataset = {
  traits: [
    {
      id: 'leaf',
      question: 'Leaf?',
      options: [{ id: 'simple', label: 'Simple', sketchId: 'leaf-simple' }],
    },
  ],
  sketches: { 'leaf-simple': '<svg/>' },
  species: [
    {
      commonName: 'Roble',
      scientificName: 'Quercus',
      traits: { leaf: ['simple'] },
      distinctiveNotes: 'x',
    },
  ],
}

// Dataset shaped to exercise the conifer/palm invariant and required-key rules:
// it has the three leaf-bearing traits plus the broadleaf-only margin/leafShape.
const naBase: Dataset = {
  traits: [
    {
      id: 'leaf',
      question: 'Leaf?',
      options: [
        { id: 'simple', label: 'Simple', sketchId: 'na' },
        { id: 'needle', label: 'Needle', sketchId: 'na' },
      ],
    },
    {
      id: 'habit',
      question: 'Habit?',
      options: [
        { id: 'rounded', label: 'Rounded', sketchId: 'na' },
        { id: 'palm', label: 'Palm', sketchId: 'na' },
      ],
    },
    {
      id: 'margin',
      question: 'Margin?',
      options: [
        { id: 'entire', label: 'Entire', sketchId: 'na' },
        { id: 'n-a', label: 'N/A', sketchId: 'na' },
      ],
    },
    {
      id: 'leafShape',
      question: 'Shape?',
      options: [
        { id: 'palmate', label: 'Palmate', sketchId: 'na' },
        { id: 'n-a', label: 'N/A', sketchId: 'na' },
      ],
    },
  ],
  sketches: { na: '<svg/>' },
  species: [
    {
      commonName: 'Pino',
      scientificName: 'Pinus',
      traits: {
        leaf: ['needle'],
        habit: ['rounded'],
        margin: ['n-a'],
        leafShape: ['n-a'],
      },
      distinctiveNotes: 'x',
    },
  ],
}

describe('validateDataset', () => {
  it('passes a well-formed dataset', () => {
    expect(validateDataset(base).errors).toEqual([])
  })
  it('flags an option referencing a missing sketch', () => {
    const bad = { ...base, sketches: {} }
    expect(validateDataset(bad).errors.join()).toMatch(/sketch.*leaf-simple/i)
  })
  it('flags a species referencing an unknown trait', () => {
    const bad = { ...base, species: [{ ...base.species[0]!, traits: { bark: ['rough'] } }] }
    expect(validateDataset(bad).errors.join()).toMatch(/trait.*bark/i)
  })
  it('flags a species value not in the trait options', () => {
    const bad = { ...base, species: [{ ...base.species[0]!, traits: { leaf: ['compound'] } }] }
    expect(validateDataset(bad).errors.join()).toMatch(/value.*compound/i)
  })
  it('warns on two indistinguishable species (identical answer-set)', () => {
    const dup = {
      ...base,
      species: [base.species[0]!, { ...base.species[0]!, commonName: 'Roble2' }],
    }
    expect(validateDataset(dup).warnings.join()).toMatch(/indistinguishable/i)
  })

  it('accepts a needle/palm species that uses n-a for margin and leafShape', () => {
    expect(validateDataset(naBase).errors).toEqual([])
  })

  it('flags a palm whose leafShape is not n-a (conifer/palm invariant)', () => {
    const bad = {
      ...naBase,
      species: [
        {
          ...naBase.species[0]!,
          traits: {
            leaf: ['simple'],
            habit: ['palm'],
            margin: ['n-a'],
            leafShape: ['palmate'],
          },
        },
      ],
    }
    expect(validateDataset(bad).errors.join()).toMatch(/needle\/scale\/palm must use margin/i)
  })

  it('flags a needle species whose margin is not n-a (conifer/palm invariant)', () => {
    const bad = {
      ...naBase,
      species: [
        {
          ...naBase.species[0]!,
          traits: {
            leaf: ['needle'],
            habit: ['rounded'],
            margin: ['entire'],
            leafShape: ['n-a'],
          },
        },
      ],
    }
    expect(validateDataset(bad).errors.join()).toMatch(/needle\/scale\/palm must use margin/i)
  })

  it('flags a species missing a required trait key', () => {
    const bad = {
      ...naBase,
      species: [
        {
          ...naBase.species[0]!,
          traits: {
            leaf: ['needle'],
            habit: ['rounded'],
            margin: ['n-a'], // leafShape omitted
          },
        },
      ],
    }
    expect(validateDataset(bad).errors.join()).toMatch(/missing required trait leafShape/i)
  })
})

describe('validateDataset: species names', () => {
  const named = (commonName: unknown, scientificName: string) => ({
    ...base,
    species: [{ ...base.species[0]!, commonName, scientificName } as Dataset['species'][number]],
  })

  it('accepts a localized common name with both languages filled', () => {
    expect(validateDataset(named({ es: 'Roble', en: 'Oak' }, 'Quercus')).errors).toEqual([])
  })

  it.each([
    ['empty string', '', 'Quercus', 'Quercus'],
    ['empty en', { es: 'Roble', en: '' }, 'Quercus', 'Quercus'],
    ['empty es', { es: '', en: 'Oak' }, 'Quercus', 'Quercus'],
    ['undefined', undefined, 'Quercus', 'Quercus'],
    ['null', null, 'Quercus', 'Quercus'],
    ['no scientific name, string common name', 'Roble', '', 'Roble'],
    ['no scientific name, localized common name', { es: 'Roble', en: '' }, '', 'Roble'],
    ['no name at all', undefined, '', '?'],
  ])('flags a missing name: %s', (_case, commonName, scientificName, label) => {
    expect(validateDataset(named(commonName, scientificName)).errors).toContain(
      `species ${label} missing a name`,
    )
  })

  it('flags a missing scientific name even with a valid common name', () => {
    expect(validateDataset(named('Roble', '')).errors).toContain('species Roble missing a name')
  })
})

describe('validateDataset: conifer/palm invariant', () => {
  const withTraits = (traits: Record<string, string[]>) => ({
    ...naBase,
    species: [{ ...naBase.species[0]!, traits }],
  })
  const needsNaError = /needle\/scale\/palm must use margin/

  it.each([
    ['margin omitted', { leaf: ['needle'], habit: ['rounded'], leafShape: ['n-a'] }],
    [
      'margin has more than n-a',
      { leaf: ['needle'], margin: ['n-a', 'entire'], leafShape: ['n-a'] },
    ],
    ['scale leaf', { leaf: ['scale'], margin: ['entire'], leafShape: ['n-a'] }],
    [
      'palm habit without a leaf trait',
      { habit: ['palm'], margin: ['entire'], leafShape: ['n-a'] },
    ],
  ])('flags %s', (_case, traits) => {
    expect(validateDataset(withTraits(traits)).errors.join()).toMatch(needsNaError)
  })

  it('does not apply to a species with neither leaf nor habit', () => {
    expect(validateDataset(withTraits({ margin: ['entire'] })).errors.join()).not.toMatch(
      needsNaError,
    )
  })
})

describe('validateDataset: indistinguishable species', () => {
  const twoTraits: Dataset = {
    traits: ['t1', 't2'].map((id) => ({
      id,
      question: id,
      options: ['a', 'b', 'c', 'ab', 'bc'].map((o) => ({ id: o, label: o, sketchId: 'na' })),
    })),
    sketches: { na: '<svg/>' },
    species: [],
  }
  const pair = (a: Record<string, string[]>, b: Record<string, string[]>): Dataset => ({
    ...twoTraits,
    species: [a, b].map((traits, i) => ({
      commonName: `S${i}`,
      scientificName: `S${i}`,
      traits,
      distinctiveNotes: '',
    })),
  })

  it('ignores the order of values within a trait and leaves the dataset untouched', () => {
    const ds = pair({ t1: ['b', 'a'], t2: ['c'] }, { t1: ['a', 'b'], t2: ['c'] })
    expect(validateDataset(ds).warnings).toEqual(['indistinguishable species: S0 and S1'])
    expect(ds.species[0]!.traits.t1).toEqual(['b', 'a'])
  })

  it.each([
    ['values of one trait', { t1: ['a', 'b'], t2: ['c'] }, { t1: ['ab'], t2: ['c'] }],
    ['values split across traits', { t1: ['a'], t2: ['bc'] }, { t1: ['ab'], t2: ['c'] }],
    ['values moved between traits', { t1: ['a', 'b'], t2: ['c'] }, { t1: ['a'], t2: ['b', 'c'] }],
  ])('does not conflate species differing in %s', (_case, a, b) => {
    expect(validateDataset(pair(a, b)).warnings).toEqual([])
  })

  it('treats an absent trait like an empty one', () => {
    expect(validateDataset(pair({ t1: ['a'] }, { t1: ['a'], t2: [] })).warnings).toHaveLength(1)
  })
})
