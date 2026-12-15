// Product catalog. These are PLACEHOLDER products until the client's real range and photos are ready:
// replace data/products.json (same shape) and the art with real photos (product.images).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const CATEGORIES = [
  { slug: 'rings', art: 'ring', en: 'Rings', tr: 'Yüzükler' },
  { slug: 'necklaces', art: 'necklace', en: 'Necklaces', tr: 'Kolyeler' },
  { slug: 'bracelets', art: 'bracelet', en: 'Bracelets', tr: 'Bileklikler' },
  { slug: 'earrings', art: 'hoops', en: 'Earrings', tr: 'Küpeler' },
  { slug: 'anklets', art: 'anklet', en: 'Anklets', tr: 'Halhallar' },
  { slug: 'mens', art: 'band', en: "Men's Jewelry", tr: 'Erkek Takı' },
  { slug: 'sets', art: 'set', en: 'Gift Sets', tr: 'Hediye Setleri' },
];

export const STONES = ['none', 'zircon', 'pearl', 'mixed'];
export const FINISHES = ['silver', 'gold', 'rose'];
export const RING_SIZES = ['48', '50', '52', '54', '56', '58', '60'];

// [category, art, en name, tr name, price USD, old price, stone, finish, badge, rating, reviews, stock, weight g]
const SEED = [
  ['rings', 'ring-stones', 'Eternity Band Ring', 'Tamtur Yüzük', 39, 52, 'zircon', 'silver', 'bestseller', 4.8, 412, 40, 2.4],
  ['rings', 'ring-solitaire', 'Classic Solitaire Ring', 'Klasik Tektaş Yüzük', 45, null, 'zircon', 'silver', 'hot', 4.9, 688, 25, 2.1],
  ['rings', 'ring', 'Minimal Stacking Ring', 'Minimal Kombin Yüzük', 19, 24, 'none', 'silver', null, 4.6, 233, 80, 1.2],
  ['rings', 'ring-solitaire', 'Rose Solitaire Ring', 'Rose Tektaş Yüzük', 49, null, 'zircon', 'rose', 'new', 4.7, 54, 12, 2.2],
  ['rings', 'ring-pearl', 'Pearl Accent Ring', 'İnci Detaylı Yüzük', 42, 55, 'pearl', 'silver', 'deal', 4.5, 97, 18, 2.6],
  ['rings', 'ring', 'Gold Plated Dome Ring', 'Altın Kaplama Bombe Yüzük', 35, null, 'none', 'gold', null, 4.4, 61, 30, 3.1],
  ['necklaces', 'necklace', 'Solitaire Pendant Necklace', 'Tektaş Kolye', 49, 65, 'zircon', 'silver', 'new', 4.8, 521, 35, 3.0],
  ['necklaces', 'necklace-pearl', 'Single Pearl Necklace', 'Tek İnci Kolye', 39, null, 'pearl', 'silver', 'bestseller', 4.9, 802, 50, 2.6],
  ['necklaces', 'necklace-bar', 'Bar Necklace', 'Bar Kolye', 29, 36, 'none', 'silver', null, 4.5, 140, 60, 2.2],
  ['necklaces', 'necklace', 'Rose Heart Necklace', 'Rose Kalp Kolye', 44, null, 'zircon', 'rose', 'hot', 4.7, 310, 14, 2.8],
  ['necklaces', 'chain', 'Fine Snake Chain 45 cm', 'İnce Yılan Zincir 45 cm', 25, null, 'none', 'silver', null, 4.6, 205, 90, 3.4],
  ['necklaces', 'necklace-bar', 'Gold Plated Name Bar', 'Altın Kaplama İsim Kolye', 55, 69, 'none', 'gold', 'deal', 4.6, 118, 20, 2.9],
  ['bracelets', 'tennis', 'Tennis Bracelet', 'Su Yolu Bileklik', 79, 99, 'zircon', 'silver', 'hot', 4.9, 640, 22, 9.5],
  ['bracelets', 'bracelet', 'Charm Link Bracelet', 'Charm Zincir Bileklik', 45, null, 'none', 'silver', null, 4.5, 176, 40, 6.2],
  ['bracelets', 'cuff', 'Open Cuff Bangle', 'Açık Kelepçe Bilezik', 59, 72, 'none', 'silver', 'bestseller', 4.7, 288, 26, 11.0],
  ['bracelets', 'tennis', 'Rose Tennis Bracelet', 'Rose Su Yolu Bileklik', 85, null, 'zircon', 'rose', 'new', 4.8, 43, 8, 9.8],
  ['bracelets', 'bracelet', 'Pearl Station Bracelet', 'İnci Detaylı Bileklik', 49, null, 'pearl', 'silver', null, 4.4, 75, 30, 4.1],
  ['earrings', 'hoops', 'Chunky Hoop Earrings', 'Kalın Halka Küpe', 35, 45, 'none', 'silver', 'bestseller', 4.8, 930, 70, 4.4],
  ['earrings', 'studs', 'Round Stud Earrings', 'Tektaş Çivili Küpe', 25, null, 'zircon', 'silver', 'hot', 4.9, 1204, 120, 1.3],
  ['earrings', 'drops', 'Pearl Drop Earrings', 'İnci Sallantı Küpe', 39, null, 'pearl', 'silver', 'new', 4.7, 86, 28, 2.7],
  ['earrings', 'hoops', 'Huggie Hoops with Stones', 'Taşlı Huggie Halka Küpe', 32, 40, 'zircon', 'gold', 'deal', 4.6, 211, 33, 2.2],
  ['earrings', 'studs', 'Mini Heart Studs', 'Mini Kalp Küpe', 22, null, 'none', 'rose', null, 4.5, 159, 55, 1.0],
  ['anklets', 'anklet', 'Delicate Chain Anklet', 'İnce Zincir Halhal', 24, 30, 'none', 'silver', 'bestseller', 4.6, 322, 45, 2.3],
  ['anklets', 'anklet', 'Zircon Station Anklet', 'Taşlı Halhal', 29, null, 'zircon', 'silver', 'new', 4.7, 64, 25, 2.5],
  ['anklets', 'anklet', 'Gold Plated Beaded Anklet', 'Altın Kaplama Toplu Halhal', 27, null, 'none', 'gold', null, 4.4, 41, 20, 2.4],
  ['mens', 'band', "Men's Classic Band", 'Erkek Klasik Alyans', 55, 69, 'none', 'silver', 'bestseller', 4.8, 266, 30, 6.5],
  ['mens', 'chain', "Men's Cuban Chain 55 cm", 'Erkek Gurmet Zincir 55 cm', 95, null, 'none', 'silver', 'hot', 4.7, 190, 15, 24.0],
  ['mens', 'bracelet', "Men's Link Bracelet", 'Erkek Zincir Bileklik', 75, 89, 'none', 'silver', null, 4.6, 98, 18, 18.0],
  ['mens', 'band', "Men's Signet Ring", 'Erkek Şövalye Yüzük', 65, null, 'none', 'silver', 'new', 4.5, 37, 12, 8.2],
  ['sets', 'set', 'Pearl Necklace & Earrings Set', 'İnci Kolye ve Küpe Seti', 69, 85, 'pearl', 'silver', 'deal', 4.8, 154, 16, 5.3],
  ['sets', 'set', 'Solitaire Gift Set', 'Tektaş Hediye Seti', 89, 110, 'zircon', 'silver', 'bestseller', 4.9, 377, 20, 5.9],
  ['sets', 'set', 'Rose Heart Gift Set', 'Rose Kalp Hediye Seti', 79, null, 'zircon', 'rose', 'new', 4.7, 29, 10, 5.0],
];

const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function buildSeed() {
  return SEED.map(([category, art, en, tr, price, oldPrice, stone, finish, badge, rating, reviews, stock, weight], i) => ({
    id: i + 1,
    sku: `AG-${String(1001 + i)}`,
    slug: slugify(en),
    category,
    art,
    name: { en, tr },
    description: {
      en: `${en} in solid 925 sterling silver${finish !== 'silver' ? ` with ${finish === 'gold' ? 'gold' : 'rose gold'} plating` : ''}${stone !== 'none' ? `, set with ${stone === 'pearl' ? 'a freshwater pearl' : 'brilliant zircon stones'}` : ''}. Nickel-free, hallmarked and polished by hand. Comes in a gift box.`,
      tr: `${tr}: masif 925 ayar gümüş${finish !== 'silver' ? `, ${finish === 'gold' ? 'altın' : 'rose'} kaplama` : ''}${stone !== 'none' ? `, ${stone === 'pearl' ? 'tatlı su incisi' : 'parlak zirkon taşlar'}` : ''}. Nikel içermez, damgalıdır ve elde parlatılmıştır. Hediye kutusunda gönderilir.`,
    },
    price,
    oldPrice,
    stone,
    finish,
    badge,
    rating,
    reviews,
    stock,
    weight,
    sizes: category === 'rings' || (category === 'mens' && art === 'band') ? RING_SIZES : null,
    images: [], // real photo URLs go here; until then the drawn art is shown
    created: 30 - (i % 30),
    sold: Math.round(reviews * 2.4),
  }));
}

let products = null;
export function allProducts() {
  if (products) return products;
  const file = path.join(here, '..', 'data', 'products.json');
  products = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : buildSeed();
  return products;
}

export const bySlug = (slug) => allProducts().find((p) => p.slug === slug) || null;
export const byId = (id) => allProducts().find((p) => p.id === Number(id)) || null;
export const category = (slug) => CATEGORIES.find((c) => c.slug === slug) || null;

const norm = (s) => String(s || '').toLocaleLowerCase('tr').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i');

/** Filter, search and sort. Returns { items, total, counts } where counts feed the filter sidebar. */
export function query({ cat = '', q = '', stone = [], finish = [], min = null, max = null, sort = 'popular', tag = '' } = {}) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  const base = allProducts().filter((p) => {
    if (cat && p.category !== cat) return false;
    if (tag === 'new' && p.badge !== 'new' && p.created < 25) return false;
    if (tag === 'bestsellers' && p.badge !== 'bestseller' && p.sold < 1000) return false;
    if (tag === 'deals' && !p.oldPrice) return false;
    if (words.length) {
      const c = category(p.category);
      const hay = norm(`${p.name.en} ${p.name.tr} ${c?.en} ${c?.tr} ${p.stone} ${p.finish} ${p.sku}`);
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });
  // Counts are taken before the stone/finish/price filters so the sidebar shows what is available.
  const counts = { stone: {}, finish: {}, category: {} };
  for (const p of base) {
    counts.stone[p.stone] = (counts.stone[p.stone] || 0) + 1;
    counts.finish[p.finish] = (counts.finish[p.finish] || 0) + 1;
    counts.category[p.category] = (counts.category[p.category] || 0) + 1;
  }
  let items = base.filter((p) => (!stone.length || stone.includes(p.stone))
    && (!finish.length || finish.includes(p.finish))
    && (min === null || p.price >= min)
    && (max === null || p.price <= max));
  const sorters = {
    popular: (a, b) => b.sold - a.sold,
    new: (a, b) => b.created - a.created || b.id - a.id,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
  };
  items = [...items].sort(sorters[sort] || sorters.popular);
  return { items, total: items.length, counts };
}

export function similar(p, n = 5) {
  return allProducts().filter((x) => x.id !== p.id && (x.category === p.category || x.stone === p.stone)).sort((a, b) => (b.category === p.category) - (a.category === p.category) || b.sold - a.sold).slice(0, n);
}

export const discountPct = (p) => (p.oldPrice ? Math.round((1 - p.price / p.oldPrice) * 100) : 0);
