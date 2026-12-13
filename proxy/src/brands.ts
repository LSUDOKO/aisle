// Consumer brand -> listed company (CoinGecko RWA id). Curated by hand; every id was checked
// against the live /rwas/markets?asset_type=stock list on 2026-12-13.
// ponytail: static map, a keyword not listed here is simply "no match". Grow the lists as shops surprise you.

export interface Match {
  stockId: string;
  company: string;
  brand: string;
  confidence: 'high' | 'medium';
}

/** RWA id -> [company display name, brand keywords]. */
export const BRANDS: Record<string, [string, string[]]> = {
  'coca-cola': ['Coca-Cola', ['coca-cola', 'coke', 'diet coke', 'coke zero', 'sprite', 'fanta', 'dasani', 'minute maid', 'schweppes', 'powerade', 'smartwater', 'vitaminwater', 'fuze tea', 'costa coffee', 'thums up', 'maaza', 'limca', 'kinley', 'del valle', 'topo chico', 'fairlife', 'simply orange', 'honest tea', 'appletiser', 'fresca', 'mello yello', 'bonaqua']],
  pepsico: ['PepsiCo', ['pepsi', 'pepsico', 'pepsi max', 'lays', "lay's", 'doritos', 'gatorade', 'quaker', 'tropicana', 'mountain dew', 'mtn dew', '7up', '7 up', 'cheetos', 'ruffles', 'tostitos', 'fritos', 'mirinda', 'aquafina', 'kurkure', 'walkers', 'rockstar energy', 'sodastream', 'sunchips', 'smartfood', 'uncle chipps', 'bubly', "cap'n crunch", 'propel', "stacy's", 'frito-lay']],
  'procter-gamble': ['Procter & Gamble', ['procter & gamble', 'p&g', 'gillette', 'pampers', 'tide', 'ariel', 'oral-b', 'head & shoulders', 'head and shoulders', 'pantene', 'vicks', 'olay', 'always', 'whisper', 'tampax', 'crest', 'downy', 'lenor', 'febreze', 'fairy', 'dawn', 'bounty', 'charmin', 'old spice', 'braun', 'herbal essences', 'swiffer', 'mr clean', 'pepto-bismol', 'metamucil', 'luvs', 'ambi pur', 'safeguard', 'sk-ii', 'nyquil', 'dayquil']],
  apple: ['Apple', ['apple', 'iphone', 'ipad', 'airpods', 'macbook', 'imac', 'apple watch', 'airtag', 'homepod', 'apple tv', 'magsafe', 'apple pencil', 'beats by dre']],
  amazon: ['Amazon', ['amazon', 'kindle', 'echo', 'alexa', 'fire tv', 'amazon basics', 'amazonbasics', 'whole foods', '365 by whole foods', 'eero', 'happy belly', 'solimo', 'amazon fresh', 'audible']],
  microsoft: ['Microsoft', ['microsoft', 'xbox', 'surface', 'windows 11', 'microsoft 365', 'minecraft']],
  'alphabet-class-a': ['Alphabet (Google)', ['google', 'pixel', 'nest', 'youtube', 'chromecast', 'fitbit', 'google home', 'waymo']],
  'meta-platforms': ['Meta Platforms', ['meta', 'facebook', 'instagram', 'whatsapp', 'oculus', 'meta quest', 'ray-ban meta']],
  'mcdonald-s': ["McDonald's", ["mcdonald's", 'mcdonalds', 'big mac', 'mcnuggets', 'happy meal', 'mccafe', 'mcflurry', 'mcmuffin', 'quarter pounder', 'mcchicken', 'filet-o-fish']],
  starbucks: ['Starbucks', ['starbucks', 'frappuccino', 'teavana', "seattle's best", 'pike place']],
  nike: ['Nike', ['nike', 'jordan', 'air jordan', 'converse', 'air max', 'air force 1', 'dri-fit', 'chuck taylor']],
  costco: ['Costco', ['costco', 'kirkland', 'kirkland signature']],
  disney: ['Walt Disney', ['disney', 'marvel', 'pixar', 'star wars', 'lucasfilm', 'espn', 'hulu', 'national geographic', 'mickey mouse']],
  netflix: ['Netflix', ['netflix']],
  toyota: ['Toyota', ['toyota', 'lexus', 'daihatsu', 'prius', 'corolla', 'camry', 'hilux', 'land cruiser', 'rav4']],
  tesla: ['Tesla', ['tesla', 'model 3', 'model y', 'powerwall', 'cybertruck']],
  intel: ['Intel', ['intel', 'intel core', 'core i5', 'core i7', 'xeon', 'celeron', 'pentium']],
  amd: ['AMD', ['amd', 'ryzen', 'radeon', 'epyc', 'threadripper']],
  nvidia: ['Nvidia', ['nvidia', 'geforce', 'geforce rtx', 'nvidia shield']],
  dell: ['Dell', ['dell', 'alienware', 'inspiron', 'dell xps']],
  ibm: ['IBM', ['ibm', 'red hat']],
  nokia: ['Nokia', ['nokia']],
  blackberry: ['BlackBerry', ['blackberry', 'qnx']],
  paypal: ['PayPal', ['paypal', 'venmo', 'xoom', 'braintree']],
  mastercard: ['Mastercard', ['mastercard', 'maestro']],
  visa: ['Visa', ['visa']],
  adobe: ['Adobe', ['adobe', 'photoshop', 'acrobat', 'lightroom', 'premiere pro', 'creative cloud']],
  'novo-nordisk': ['Novo Nordisk', ['novo nordisk', 'ozempic', 'wegovy', 'rybelsus', 'victoza', 'saxenda', 'novorapid']],
  'eli-lilly': ['Eli Lilly', ['eli lilly', 'lilly', 'mounjaro', 'zepbound', 'trulicity', 'humalog']],
  abbott: ['Abbott', ['abbott', 'similac', 'pedialyte', 'ensure', 'pediasure', 'glucerna', 'freestyle libre', 'binaxnow']],
  abbvie: ['AbbVie', ['abbvie', 'botox', 'humira', 'skyrizi', 'rinvoq', 'juvederm']],
  chipotle: ['Chipotle', ['chipotle']],
  sandisk: ['Sandisk', ['sandisk']],
  'western-digital': ['Western Digital', ['western digital', 'wd black', 'wd blue', 'wd red', 'my passport']],
  seagate: ['Seagate', ['seagate', 'lacie', 'barracuda', 'ironwolf']],
  'micron-technology': ['Micron', ['micron', 'crucial']],
  qualcomm: ['Qualcomm', ['qualcomm', 'snapdragon']],
  alibaba: ['Alibaba', ['alibaba', 'aliexpress', 'taobao', 'tmall', 'lazada']],
  gamestop: ['GameStop', ['gamestop']],
  'johnson-johnson': ['Johnson & Johnson', ['johnson & johnson', 'johnson and johnson', 'janssen', 'acuvue']],
  pfizer: ['Pfizer', ['pfizer', 'paxlovid', 'comirnaty', 'prevnar']],
  // Marlboro is Philip Morris International outside the US and Altria inside it; PMI covers more shelves.
  'philip-morris': ['Philip Morris International', ['philip morris', 'marlboro', 'iqos', 'zyn', 'heets', 'chesterfield']],
  altria: ['Altria', ['altria', 'copenhagen snuff', 'skoal', 'njoy', 'black & mild']],
  walmart: ['Walmart', ['walmart', 'great value', 'equate', "sam's club", "member's mark", 'mainstays', "parent's choice", 'marketside']],
  target: ['Target', ['target', 'good & gather', 'up & up', 'market pantry', 'archer farms', 'cat & jack', 'favorite day']],
  'home-depot': ['Home Depot', ['home depot', 'husky tools', 'hampton bay', 'glacier bay']],
  lululemon: ['Lululemon', ['lululemon']],
  'krispy-kreme': ['Krispy Kreme', ['krispy kreme']],
  'domino-s-pizza': ["Domino's Pizza", ["domino's", 'dominos']],
  'wendy-s': ["Wendy's", ["wendy's", 'wendys', 'baconator']],
  gopro: ['GoPro', ['gopro']],
  'ford-motor': ['Ford', ['ford', 'lincoln', 'mustang', 'f-150', 'bronco', 'motorcraft']],
  spotify: ['Spotify', ['spotify']],
  uber: ['Uber', ['uber', 'uber eats']],
  airbnb: ['Airbnb', ['airbnb']],
  roblox: ['Roblox', ['roblox', 'robux']],
  'take-two-interactive-software': ['Take-Two Interactive', ['take-two', 'rockstar games', 'grand theft auto', 'gta', 'nba 2k', 'red dead redemption']],
  'exxon-mobil': ['Exxon Mobil', ['exxon', 'exxonmobil', 'mobil', 'mobil 1', 'esso']],
  chevron: ['Chevron', ['chevron', 'texaco', 'caltex', 'havoline']],
  'berkshire-hathaway': ['Berkshire Hathaway', ['berkshire hathaway', 'duracell', 'dairy queen', 'fruit of the loom', "see's candies", 'geico', 'benjamin moore']],
  comcast: ['Comcast', ['comcast', 'xfinity', 'nbc', 'universal pictures', 'peacock']],
  intuit: ['Intuit', ['intuit', 'turbotax', 'quickbooks', 'mailchimp', 'credit karma']],
  astrazeneca: ['AstraZeneca', ['astrazeneca', 'symbicort', 'farxiga', 'crestor']],
  moderna: ['Moderna', ['moderna', 'spikevax']],
  'american-express': ['American Express', ['american express', 'amex']],
  'pdd-holdings': ['PDD Holdings', ['temu', 'pinduoduo']],
  mercadolibre: ['MercadoLibre', ['mercadolibre', 'mercado libre', 'mercado pago']],
  'hertz-global-holdings': ['Hertz', ['hertz', 'thrifty car rental']],
  corning: ['Corning', ['corning', 'gorilla glass']],
  snap: ['Snap', ['snapchat']],
  'kimberly-clark': ['Kimberly-Clark', ['kimberly-clark', 'kleenex', 'huggies', 'kotex', 'cottonelle', 'andrex', 'pull-ups', 'scott tissue']],
  clorox: ['Clorox', ['clorox', 'kingsford', 'brita', "burt's bees", 'hidden valley', 'pine-sol', 'fresh step', 'glad bags']],
  'diageo-plc': ['Diageo', ['diageo', 'johnnie walker', 'guinness', 'smirnoff', 'baileys', 'tanqueray', 'captain morgan', 'don julio', 'crown royal', 'ketel one']],
  hp: ['HP', ['hp', 'hewlett-packard', 'deskjet', 'laserjet', 'officejet', 'hyperx', 'hp pavilion', 'hp envy']],
  'deckers-outdoor': ['Deckers', ['deckers', 'ugg', 'hoka', 'teva sandals']],
  'peloton-interactive': ['Peloton', ['peloton']],
  'garmin-ltd': ['Garmin', ['garmin']],
  'warner-bros-discovery': ['Warner Bros. Discovery', ['warner bros', 'hbo', 'dc comics', 'cartoon network', 'discovery channel']],
  dexcom: ['Dexcom', ['dexcom']],
};

// Everyday words that are also brands. They only count in the brand / owner fields,
// never in a product name ("apple juice", "fairy cake", "target weight").
const BRAND_FIELD_ONLY = new Set(
  ['apple', 'amazon', 'echo', 'surface', 'pixel', 'nest', 'meta', 'jordan', 'tide', 'ariel', 'always', 'whisper', 'crest', 'fairy', 'dawn', 'bounty', 'ensure', 'visa', 'maestro', 'target', 'equate', 'mainstays', 'ford', 'lincoln', 'mustang', 'bronco', 'mobil', 'lilly', 'crucial', 'barracuda', 'braun', 'safeguard', 'propel', 'walkers', 'quaker', 'sprite', 'hp', 'nbc', 'peacock', 'gta', 'uber', 'intel', 'marvel', 'disney', 'converse', 'kinley', 'venmo', 'acrobat', 'corning', 'chevron'],
);

/** Lowercase, strip accents and punctuation, collapse spaces. "Coca-Cola®" -> "coca cola". */
export function normalise(s: string | null | undefined): string {
  return (s ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

interface Entry {
  key: string;
  brand: string;
  stockId: string;
  company: string;
  fieldOnly: boolean;
}

// Longest keyword first, so "apple watch" beats "apple" and "pepsi max" beats "pepsi".
const INDEX: Entry[] = Object.entries(BRANDS)
  .flatMap(([stockId, [company, words]]) => words.map((brand) => ({ key: normalise(brand), brand, stockId, company, fieldOnly: BRAND_FIELD_ONLY.has(brand) })))
  .sort((a, b) => b.key.length - a.key.length);

export const KEYWORD_COUNT = INDEX.length;

const find = (text: string, inName: boolean, allowed?: (stockId: string) => boolean): Entry | undefined => {
  const hay = ` ${normalise(text)} `;
  return INDEX.find((e) => !(inName && e.fieldOnly) && hay.includes(` ${e.key} `) && (!allowed || allowed(e.stockId)));
};

/**
 * Whole-word brand match. A hit in `brands` / `owner` is "high"; a hit only in the product name is "medium".
 * `allowed` lets the caller drop companies that have no token to show.
 */
export function matchBrand(input: { brands?: string | null; owner?: string | null; name?: string | null }, allowed?: (stockId: string) => boolean): Match | null {
  const high = find(`${input.brands ?? ''} | ${input.owner ?? ''}`, false, allowed);
  const hit = high ?? find(input.name ?? '', true, allowed);
  return hit ? { stockId: hit.stockId, company: hit.company, brand: hit.brand, confidence: high ? 'high' : 'medium' } : null;
}
