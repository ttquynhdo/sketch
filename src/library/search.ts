import type { ObjectDef } from '../content/types'

/** Lower case, no diacritics, đ as d, single spaces. Composed and decomposed input give the same result. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd') // đ is a letter of its own: NFD does not split it.
    .replace(/\s+/g, ' ')
    .trim()
}

const NO_MATCH = 4

/** Lower is better. Both arguments are already normalized. */
function rank(query: string, term: string): number {
  if (term === query) return 0
  if (term.startsWith(query)) return 1
  if (term.includes(` ${query}`)) return 2
  if (term.includes(query)) return 3
  return NO_MATCH
}

const byVietnamese = new Intl.Collator('vi')

export function search(query: string, objects: ObjectDef[]): ObjectDef[] {
  const q = normalize(query)
  if (!q) return []
  return objects
    .map(object => {
      const terms = [object.name.vi, object.name.en, ...object.aliases]
      return { object, score: Math.min(...terms.map(term => rank(q, normalize(term)))) }
    })
    .filter(({ score }) => score < NO_MATCH)
    .sort((a, b) => a.score - b.score || byVietnamese.compare(a.object.name.vi, b.object.name.vi))
    .map(({ object }) => object)
}
