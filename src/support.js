// Customer support chat: an AI assistant answers first; the customer can hand over to a live person at any time.
// With ANTHROPIC_API_KEY set, answers come from Claude. Without it, simple built-in answers keep the widget usable.
import Anthropic from '@anthropic-ai/sdk';
import { config } from './config.js';
import { allProducts, CATEGORIES } from './catalog.js';

const MODEL = process.env.SUPPORT_MODEL || 'claude-opus-5-5';
const HANDOFF = '[[HANDOFF]]';
let client = null;
const ai = () => (process.env.ANTHROPIC_API_KEY ? (client ||= new Anthropic()) : null);

export const supportMode = () => (process.env.ANTHROPIC_API_KEY ? 'ai' : 'basic');

export function storeFacts(lang, cur = 'USD') {
  const rate = config.currencies[cur]?.rate || 1;
  const curLine = cur === 'USD' ? 'The customer sees prices in USD.' : `The customer sees prices in ${cur}: always quote prices in ${cur} (USD price x ${rate}${cur === 'TRY' ? ', rounded to whole lira' : ', 2 decimals'}).`;
  const cats = CATEGORIES.map((c) => `${c.en} / ${c.tr} (/c/${c.slug})`).join(', ');
  const products = allProducts()
    .map((p) => `- ${p.name.en} / ${p.name.tr} | $${p.price} | ${p.category} | ${p.finish}${p.stone !== 'none' ? `, ${p.stone}` : ''}${p.sizes ? ', ring sizes ' + p.sizes.join('/') : ''} | ${p.stock > 0 ? 'in stock' : 'out of stock'} | /p/${p.slug}`)
    .join('\n');
  return `You are the customer support assistant of ${config.brand}, an online store selling 925 sterling silver jewelry.
Reply in the customer's language (the site language is ${lang === 'tr' ? 'Turkish' : 'English'}). Be warm, short (2-5 sentences) and concrete. Plain text only, no markdown headings; you may write a link as a site path like /p/slug.

Store facts (use only these; do not invent anything else):
- ${curLine}
- Shipping: free on orders over $${config.freeShippingFrom}; otherwise $${config.shippingFee}. (amounts in USD; the customer can switch currency at the top of the page).
- Returns: ${config.returnDays} days, free and easy.
- Payment: bank transfer (havale/EFT) for now; card payment is coming soon. Never ask for card numbers, passwords or other sensitive data.
- All pieces are solid 925 sterling silver. Care: keep away from perfume and water, store in the pouch, polish with a soft cloth.
- Rings come in sizes 48-60 (circumference in mm). If unsure, measure an existing ring's inner circumference.
- Order status: the customer can check it at /track with the order number and email. You cannot see orders yourself.
- More info pages: /info/shipping-returns, /info/size-guide, /info/faq, /info/contact.
- Wholesale / bulk orders: /wholesale.
- Contact: ${config.email}, ${config.phone}.
- Categories: ${cats}.

Products (prices in USD):
${products}

If the customer asks for a human, is upset, has a problem with a specific order, payment or delivery, or asks something the facts above don't answer, say you'll connect them to a live support agent and end your reply with ${HANDOFF} on its own line.`;
}

/** Cleans the conversation sent by the browser: last 12 turns, user/assistant only, alternating, starting with the user. */
export function cleanHistory(messages) {
  const rows = (Array.isArray(messages) ? messages : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1000) }))
    .slice(-12);
  const out = [];
  for (const m of rows) {
    if (!out.length && m.role !== 'user') continue;
    if (out.length && out.at(-1).role === m.role) out.at(-1).content += `\n${m.content}`;
    else out.push(m);
  }
  return out.at(-1)?.role === 'user' ? out : [];
}

const has = (s, words) => words.some((w) => s.includes(w));
function basicAnswer(text, lang) {
  const s = text.toLocaleLowerCase(lang === 'tr' ? 'tr-TR' : 'en-GB');
  const tr = lang === 'tr';
  if (has(s, ['insan', 'temsilci', 'canlı', 'yetkili', 'human', 'agent', 'person', 'şikayet', 'complaint']))
    return { reply: tr ? 'Sizi hemen canlı destek ekibimize bağlayalım.' : "Let's connect you with our live support team.", handoff: true };
  if (has(s, ['kargo', 'teslim', 'shipping', 'delivery', 'ship']))
    return { reply: tr ? `${config.freeShippingFrom}$ ve üzeri siparişlerde kargo ücretsiz, altında ${config.shippingFee}$. Siparişler genellikle 1-3 iş günü içinde kargoya verilir.` : `Shipping is free on orders over $${config.freeShippingFrom}; below that it's $${config.shippingFee}. Orders usually ship within 1-3 business days.` };
  if (has(s, ['iade', 'değişim', 'return', 'exchange', 'refund']))
    return { reply: tr ? `${config.returnDays} gün içinde ücretsiz iade ve değişim yapabilirsiniz.` : `You can return or exchange within ${config.returnDays} days, free of charge.` };
  if (has(s, ['ödeme', 'kart', 'havale', 'eft', 'taksit', 'payment', 'card', 'transfer', 'installment']))
    return { reply: tr ? 'Şu an havale/EFT ile ödeme alıyoruz. Kredi kartı ve taksit seçenekleri çok yakında eklenecek.' : 'We currently accept bank transfer. Card payment and installments are coming soon.' };
  if (has(s, ['ölçü', 'beden', 'numara', 'size', 'fit']))
    return { reply: tr ? 'Yüzük ölçülerimiz 48-60 arasıdır (iç çevre, mm). Elinizdeki bir yüzüğün iç çevresini ölçerek doğru ölçüyü bulabilirsiniz.' : 'Our rings come in sizes 48-60 (inner circumference in mm). Measure the inside of a ring you already wear to find yours.' };
  if (has(s, ['sipariş', 'order', 'nerede', 'where']))
    return { reply: tr ? 'Siparişinizin durumunu /track sayfasından sipariş numaranız ve e-postanızla görebilirsiniz. Bir sorun varsa canlı desteğe bağlanabilirsiniz.' : 'You can check your order at /track with your order number and email. If something is wrong, connect to live support.' };
  if (has(s, ['toptan', 'bayi', 'wholesale', 'bulk']))
    return { reply: tr ? 'Toptan ve bayilik talepleriniz için /wholesale sayfasındaki formu doldurabilirsiniz.' : 'For wholesale and bulk orders, please use the form at /wholesale.' };
  if (has(s, ['gümüş', 'ayar', '925', 'kararma', 'silver', 'tarnish', 'care', 'bakım']))
    return { reply: tr ? 'Tüm ürünlerimiz masif 925 ayar gümüştür. Parfüm ve sudan uzak tutup kesesinde saklarsanız ilk günkü parlaklığını korur.' : 'All pieces are solid 925 sterling silver. Keep them away from perfume and water and store them in the pouch to keep them shiny.' };
  return {
    reply: tr ? 'Sorunuzu tam anlayamadım. Kargo, iade, ödeme, ölçü veya siparişinizle ilgili sorabilirsiniz; isterseniz canlı destek ekibimize de bağlanabilirsiniz.' : "I'm not sure I understood. You can ask about shipping, returns, payment, sizes or your order, or connect to our live support team.",
    handoff: false,
  };
}

/** Returns { reply, handoff }. */
export async function supportReply(messages, lang = 'en', cur = 'USD') {
  const history = cleanHistory(messages);
  if (!history.length) return { reply: '', handoff: false };
  const c = ai();
  if (!c) return basicAnswer(history.at(-1).content, lang);
  try {
    const msg = await c.messages.create({ model: MODEL, max_tokens: 600, system: storeFacts(lang, cur), messages: history });
    let text = msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    const handoff = text.includes(HANDOFF);
    text = text.replaceAll(HANDOFF, '').trim();
    return { reply: text || basicAnswer(history.at(-1).content, lang).reply, handoff };
  } catch (e) {
    console.error('[support] AI error:', e?.status || '', e?.message || e);
    return { ...basicAnswer(history.at(-1).content, lang), degraded: true };
  }
}
