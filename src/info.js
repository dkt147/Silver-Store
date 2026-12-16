// Information and legal pages. Legal texts are drafts with the company details filled from config;
// they must be reviewed by the client's lawyer / accountant before going live.
import { config } from './config.js';

const c = config;
const ringRows = [['48', '15.3'], ['50', '15.9'], ['52', '16.6'], ['54', '17.2'], ['56', '17.8'], ['58', '18.5'], ['60', '19.1']]
  .map(([s, d]) => `<tr><td>${s}</td><td>${s} mm</td><td>${d} mm</td></tr>`).join('');
const seller = () => `<ul class="plain"><li><b>${c.company}</b></li><li>${c.address}</li><li>Vergi Dairesi / No: ${c.taxOffice} / ${c.taxNo}</li><li>MERSİS: ${c.mersis}</li><li>${c.email} · ${c.phone}</li></ul>`;

export const INFO = [
  {
    slug: 'shipping-returns', key: 'shippingReturns',
    en: () => `
<h2>Shipping</h2>
<ul><li>Orders ship within 1-3 business days after payment is confirmed.</li>
<li>Shipping is <b>free on orders over $${c.freeShippingFrom}</b>; below that it is $${c.shippingFee}.</li>
<li>Every piece is sent in a gift box, insured and with a tracking number.</li></ul>
<h2>Returns and exchanges</h2>
<ul><li>You can return or exchange any item within <b>${c.returnDays} days</b> of delivery, free of charge.</li>
<li>Items must be unworn, in their original box and with the label.</li>
<li>Earrings cannot be returned for hygiene reasons unless they are faulty.</li>
<li>Refunds go back to the original payment method within 7 business days after we receive the item.</li></ul>
<p>To start a return, write to <b>${c.email}</b> or use the support chat with your order number.</p>`,
    tr: () => `
<h2>Kargo</h2>
<ul><li>Siparişler ödeme onayından sonra 1-3 iş günü içinde kargoya verilir.</li>
<li><b>${c.freeShippingFrom}$ ve üzeri siparişlerde kargo ücretsiz</b>, altında ${c.shippingFee}$.</li>
<li>Her ürün hediye kutusunda, sigortalı ve takip numarasıyla gönderilir.</li></ul>
<h2>İade ve değişim</h2>
<ul><li>Teslimattan itibaren <b>${c.returnDays} gün</b> içinde ücretsiz iade veya değişim yapabilirsiniz.</li>
<li>Ürünün kullanılmamış, orijinal kutusunda ve etiketli olması gerekir.</li>
<li>Küpeler hijyen nedeniyle, kusurlu olmadıkça iade alınmaz.</li>
<li>İade bedeli, ürün bize ulaştıktan sonra 7 iş günü içinde ödeme yaptığınız yönteme iade edilir.</li></ul>
<p>İade başlatmak için <b>${c.email}</b> adresine yazabilir veya sipariş numaranızla destek sohbetini kullanabilirsiniz.</p>`,
  },
  {
    slug: 'size-guide', key: 'sizeGuide',
    en: () => `
<h2>Ring sizes</h2>
<p>Our ring sizes are the inner circumference in millimetres. Wrap a thin strip of paper around your finger, mark where it meets and measure it, or measure the inside diameter of a ring that fits you.</p>
<table class="specs"><tr><th>Size</th><th>Inner circumference</th><th>Inner diameter</th></tr>${ringRows}</table>
<p class="muted">Between two sizes? Choose the larger one. Fingers are slightly bigger in the evening and in warm weather.</p>
<h2>Necklaces and bracelets</h2>
<ul><li>Necklaces: 40 cm sits at the base of the neck, 45 cm on the collarbone, 50 cm just below it.</li>
<li>Bracelets: measure your wrist and add 1.5-2 cm for a comfortable fit.</li></ul>`,
    tr: () => `
<h2>Yüzük ölçüleri</h2>
<p>Yüzük ölçülerimiz milimetre cinsinden iç çevredir. Parmağınıza ince bir kağıt şerit sarın, birleştiği yeri işaretleyip ölçün; ya da size olan bir yüzüğün iç çapını ölçün.</p>
<table class="specs"><tr><th>Ölçü</th><th>İç çevre</th><th>İç çap</th></tr>${ringRows}</table>
<p class="muted">İki ölçü arasında kaldıysanız büyük olanı seçin. Parmaklar akşamları ve sıcak havada biraz genişler.</p>
<h2>Kolye ve bileklikler</h2>
<ul><li>Kolye: 40 cm boyun dibinde, 45 cm köprücük kemiğinde, 50 cm hemen altında durur.</li>
<li>Bileklik: bileğinizi ölçüp rahat kullanım için 1,5-2 cm ekleyin.</li></ul>`,
  },
  {
    slug: 'faq', key: 'faq',
    en: () => `
<h3>Is your jewelry real silver?</h3><p>Yes. Every piece is solid 925 sterling silver, hallmarked and nickel-free. Gold and rose pieces are silver with gold plating.</p>
<h3>Will it tarnish?</h3><p>Silver can darken over time with air, perfume and water. Store it in its pouch and polish it with a soft cloth to keep it bright.</p>
<h3>How do I pay?</h3><p>By bank transfer at the moment. Card payment with installments is coming soon.</p>
<h3>How do I track my order?</h3><p>Open <a href="/track">Order tracking</a> and enter your order number and email.</p>
<h3>Do you sell wholesale?</h3><p>Yes. Send us your details on the <a href="/wholesale">wholesale page</a>.</p>
<h3>Can I return an item?</h3><p>Yes, within ${c.returnDays} days. See <a href="/info/shipping-returns">shipping and returns</a>.</p>`,
    tr: () => `
<h3>Ürünleriniz gerçek gümüş mü?</h3><p>Evet. Tüm ürünler masif 925 ayar gümüştür, damgalıdır ve nikel içermez. Altın ve rose renkli ürünler altın kaplamalı gümüştür.</p>
<h3>Kararma yapar mı?</h3><p>Gümüş zamanla hava, parfüm ve su ile kararabilir. Kesesinde saklayıp yumuşak bir bezle silerseniz parlaklığını korur.</p>
<h3>Nasıl ödeme yapabilirim?</h3><p>Şu an havale/EFT ile. Taksitli kartla ödeme çok yakında.</p>
<h3>Siparişimi nasıl takip ederim?</h3><p><a href="/track">Sipariş takibi</a> sayfasından sipariş numaranız ve e-postanızla görebilirsiniz.</p>
<h3>Toptan satış yapıyor musunuz?</h3><p>Evet. <a href="/wholesale">Toptan satış sayfasından</a> bilgilerinizi gönderebilirsiniz.</p>
<h3>Ürünü iade edebilir miyim?</h3><p>Evet, ${c.returnDays} gün içinde. Ayrıntılar için <a href="/info/shipping-returns">kargo ve iade</a>.</p>`,
  },
  {
    slug: 'contact', key: 'contact',
    en: () => `<p>We usually answer within one business day. For quick questions, use the support chat at the bottom right.</p>${seller()}`,
    tr: () => `<p>Genellikle bir iş günü içinde yanıt veriyoruz. Hızlı sorularınız için sağ alttaki destek sohbetini kullanabilirsiniz.</p>${seller()}`,
  },
  {
    slug: 'privacy', key: 'privacy', legal: true,
    en: () => `
<p>This notice explains how ${c.company} ("we") processes personal data under the Turkish Personal Data Protection Law No. 6698 (KVKK).</p>
<h2>Data we collect</h2><p>Name, email, phone, delivery address, order details, and messages you send us (including support chats). Card details are entered on the payment provider's secure page and never reach us.</p>
<h2>Why</h2><p>To deliver orders, answer requests, meet legal obligations (invoicing, accounting) and, only with your consent, send newsletters.</p>
<h2>Who we share it with</h2><p>Cargo companies, the payment provider, our hosting and email providers, and authorities when the law requires.</p>
<h2>Your rights</h2><p>Under Article 11 of KVKK you can ask what data we hold, request correction or deletion, and object to processing. Write to ${c.email}.</p>
<h2>Data controller</h2>${seller()}`,
    tr: () => `
<p>Bu metin, ${c.company} ("biz") tarafından kişisel verilerin 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) kapsamında nasıl işlendiğini açıklar.</p>
<h2>Topladığımız veriler</h2><p>Ad soyad, e-posta, telefon, teslimat adresi, sipariş bilgileri ve bize gönderdiğiniz mesajlar (destek sohbetleri dahil). Kart bilgileri ödeme firmasının güvenli sayfasında girilir, bize ulaşmaz.</p>
<h2>İşleme amaçları</h2><p>Siparişlerin teslimi, taleplerin yanıtlanması, yasal yükümlülükler (fatura, muhasebe) ve yalnızca onayınız varsa bülten gönderimi.</p>
<h2>Aktarılan taraflar</h2><p>Kargo firmaları, ödeme kuruluşu, barındırma ve e-posta hizmet sağlayıcılarımız ile kanunen yetkili kurumlar.</p>
<h2>Haklarınız</h2><p>KVKK 11. madde kapsamında verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme ve işlemeye itiraz etme haklarına sahipsiniz. Başvuru: ${c.email}</p>
<h2>Veri sorumlusu</h2>${seller()}`,
  },
  {
    slug: 'distance-sales', key: 'termsPage', legal: true,
    en: () => `
<p>This distance sales contract is made under Turkish Consumer Protection Law No. 6502 and the Distance Contracts Regulation.</p>
<h2>1. Seller</h2>${seller()}
<h2>2. Buyer</h2><p>The person whose details are given at checkout.</p>
<h2>3. Subject</h2><p>The sale and delivery of the products in the order, at the prices and with the shipping fee shown at checkout, taxes included.</p>
<h2>4. Delivery</h2><p>Products are delivered to the address given by the buyer within 30 days at the latest, usually within 1-3 business days after payment.</p>
<h2>5. Right of withdrawal</h2><p>The buyer may withdraw within 14 days of delivery without giving a reason (our store policy extends this to ${c.returnDays} days). Exceptions under the regulation apply, e.g. items made to the buyer's personal request and earrings for hygiene reasons.</p>
<h2>6. Disputes</h2><p>Consumer arbitration committees and consumer courts are competent within the limits set by law.</p>`,
    tr: () => `
<p>İşbu mesafeli satış sözleşmesi 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca düzenlenmiştir.</p>
<h2>1. Satıcı</h2>${seller()}
<h2>2. Alıcı</h2><p>Sipariş sırasında bilgileri girilen kişi.</p>
<h2>3. Konu</h2><p>Siparişteki ürünlerin, ödeme sayfasında gösterilen vergiler dahil fiyatlar ve kargo ücretiyle satışı ve teslimi.</p>
<h2>4. Teslimat</h2><p>Ürünler alıcının belirttiği adrese en geç 30 gün içinde, genellikle ödemeden sonra 1-3 iş günü içinde teslim edilir.</p>
<h2>5. Cayma hakkı</h2><p>Alıcı, teslimattan itibaren 14 gün içinde gerekçe göstermeden cayma hakkına sahiptir (mağaza politikamızla bu süre ${c.returnDays} gündür). Yönetmelikteki istisnalar geçerlidir; örneğin kişiye özel üretilen ürünler ve hijyen nedeniyle küpeler.</p>
<h2>6. Uyuşmazlıklar</h2><p>Kanunda belirtilen parasal sınırlar dahilinde tüketici hakem heyetleri ve tüketici mahkemeleri yetkilidir.</p>`,
  },
];

export const infoPage = (slug) => INFO.find((p) => p.slug === slug) || null;
