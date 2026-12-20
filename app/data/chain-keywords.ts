import { sort } from 'radashi'

export const hotelChainKeywords: Record<string, string[]> = {
  accor: [
    '25hours', 'adagio', 'angsana', 'art series', 'banyan tree', 'cassia', 'dhawa', 'emblems', 'fairmont', 'grand mercure', 'greet', 'ibis', 'hotel f1', 'jo&joe', 'mama shelter', 'mantra', 'mercure', 'mgallery', 'movenpick', 'novotel', 'onefinestay', 'orient express', 'peppers', 'pullman', 'raffles', 'rixos', 'sofitel', 'swissotel', 'tribe'
  ],
  'best-western': ['aiden', 'best western', 'executive residency', 'glo', 'sadie', 'surestay', 'vib', 'worldhotels'],
  hilton: [
    'canopy', 'conrad', 'curio', 'doubletree', 'embassy suites', 'graduate by hilton', 'hampton', 'hilton', 'home2 suites', 'homewood', 'lxr', 'motto', 'signia', 'spark', 'tapestry', 'tru', 'waldorf astoria'
  ],
  hyatt: [
    'alila', 'andaz', 'breathless', 'caption', 'destination', 'dreams', 'exhale', 'grand hyatt', 'hyatt', 'impression', 'jdv', 'miraval', 'park hyatt', 'secrets', 'sunscape', 'thompson', 'unbound', 'urcove', 'zoetry'
  ],
  ihg: [
    'atwell', 'avid', 'candlewood', 'crowne plaza', 'even', 'garner', 'holiday inn', 'intercontinental', 'indigo', 'kimpton', 'regent', 'six senses', 'staybridge', 'voco', 'vignette'
  ],
  marriott: [
    'ac hotel', 'aloft', 'autograph', 'bulgari', 'bvlgari', 'city express', 'courtyard', 'delta', 'design hotels', 'edition', 'element', 'fairfield', 'four points', 'gaylord', 'jw marriott', 'le meridien', 'luxury collection', 'marriott all inclusive', 'marriott vacation', 'marriott', 'moxy', 'protea', 'renaissance', 'residence inn', 'ritz carlton', 'sheraton', 'sonder', 'springhill', 'st regis', 'towneplace', 'tribute', 'w', 'westin'
  ],
  minor: ['anantara', 'avani', 'elewana', 'nh', 'nh collection', 'nhow', 'oaks', 'tivoli'],
  radisson: [
    'art otel', 'artotel', 'country inn', 'park inn', 'park plaza', 'prizeotel', 'radisson blu', 'radisson collection', 'radisson individuals', 'radisson red', 'radisson'
  ],
  wyndham: [
    'americinn', 'baymont', 'days inn', 'dazzler', 'dolce', 'esplendor', 'hawthorn', 'hoseasons', 'howard johnson', 'knights inn', 'landal', 'la quinta', 'microtel', 'ramada', 'registry', 'super 8', 'travelodge', 'trademark', 'tryp', 'vienna house', 'wingate', 'wyndham grand', 'wyndham'
  ],
  'bb-hotels': ['b&b hotel', 'b&b hotels'],
  'premier-inn': ['premier inn'],
  'motel-one': ['motel one'],
  choice: [
    'choice hotel', 'comfort inn', 'comfort suites', 'comfort hotel', 'quality inn', 'quality suites', 'quality hotel', 'sleep inn', 'clarion', 'cambria', 'ascend', 'everhome', 'mainstay', 'suburban suites', 'woodspring', 'econo lodge', 'rodeway inn'
  ]
}

function normalizeHotelName(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const chainKeywordEntries = sort(
  Object.entries(hotelChainKeywords).flatMap(([chain, keywords]) =>
    keywords.map((keyword) => ({ keyword: normalizeHotelName(keyword), chain }))
  ),
  (entry) => entry.keyword.length,
  'desc'
)

export function hotelChainFromName(name: string): string | null {
  const haystack = ` ${normalizeHotelName(name)} `
  const match = chainKeywordEntries.find(({ keyword }) => haystack.includes(` ${keyword} `))
  return match?.chain ?? null
}

export function hotelChainLogo(name: string): string | null {
  const chain = hotelChainFromName(name)
  return chain ? `/logos/${chain}.png` : null
}

export function hotelChainPartnerLogo(slug: string): string {
  return `/logos/partners/${slug}.svg`
}
