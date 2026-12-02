/** GST tax invoice PDF for a paid order, featuring CTA and recommended other services. */
import type { Payment, User } from '@/lib/db/schema';
import type { SellerSettings } from '@/lib/admin/settings';
import { esc, monogram } from '@/lib/pdf/svg';
import { baseCss } from '@/lib/pdf/template';
import { DEFAULT_BRANDING, THEMES, type Branding } from '@/lib/pdf/themes';
import { renderSheetPdf } from '@/lib/pdf/render';
import { DEFAULT_SERVICES } from '@/lib/billing/services';
import { DEFAULT_PLANS } from '@/lib/billing/plans';
import { contactQrs, EXTRAS_CONTACT } from '@/lib/report/guide-cta';
import { formatMoney, serviceUsd, type Currency } from './currency';

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const two = (n: number) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const three = (n: number) => (n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${two(n % 100)}` : ''}` : two(n));

/** Indian numbering system: 2,49,900 → "Two Lakh Forty Nine Thousand Nine Hundred". */
export function rupeesInWords(paise: number): string {
  let n = Math.floor(paise / 100);
  const p = paise % 100;
  if (n === 0 && p === 0) return 'Zero Rupees Only';
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(`${three(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (n) parts.push(three(n));
  return `${parts.join(' ') || 'Zero'} Rupees${p ? ` and ${two(p)} Paise` : ''} Only`;
}

/** Western numbering for USD invoices: 1,234.50 → "One Thousand Two Hundred Thirty Four US Dollars and Fifty Cents Only". */
export function dollarsInWords(cents: number): string {
  let n = Math.floor(cents / 100);
  const c = cents % 100;
  const parts: string[] = [];
  for (const [v, w] of [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']] as const) { const q = Math.floor(n / v); if (q) { parts.push(`${three(q)} ${w}`); n %= v; } }
  if (n) parts.push(three(n));
  return `${parts.join(' ') || 'Zero'} US Dollars${c ? ` and ${two(c)} Cents` : ''} Only`;
}

interface PromoCard {
  code: string;
  name: string;
  blurb: string;
  tag: string;
  pricePaise: number;
  usdCents?: number;
  href: string;
}

const OTHER_BLURBS: Record<string, string> = {
  SVC_PERSONAL_REPORT: 'Full life chart, Lo Shu grid, 3-year forecast & 3 personal questions.',
  SVC_SIGNATURE: '11-point signature analysis, name alignment & 21-day practice guide.',
  SVC_MOBILE_NUMBER: 'Full digit-pair audit, best lucky totals & shortlist comparison.',
  SVC_NAME_CORRECTION: '3 lucky Chaldean & Pythagorean spelling options for documents.',
  SVC_BABY_NAME: '7 auspicious baby names + nicknames matched to birth chart.',
  SVC_BUSINESS_COMPLETE: 'Business name, partners, launch dates, brand colours & 9-yr cycle.',
  SVC_LOSHU: 'Repeated/missing numbers, Raj Yog & zero-cost home remedies.',
  SVC_COUPLE: 'Joint Lo Shu harmony, timing windows & relationship remedies.',
};

function otherServiceCards(boughtCode: string, baseUrl: string): PromoCard[] {
  const annual = DEFAULT_PLANS.find((p) => p.code === 'MEMBER_ANNUAL');
  const cards: PromoCard[] = [];
  if (annual && boughtCode !== 'MEMBER_ANNUAL') {
    cards.push({
      code: annual.code,
      name: 'Sankalp 365 · Annual Suite',
      blurb: '365-Day Good/Bad Calendar, AI Assistant, Manifestation & 12 Q&As.',
      tag: '365 Days Pass',
      pricePaise: annual.pricePaise,
      usdCents: annual.features.usdCents ?? undefined,
      href: `${baseUrl}/annual-numerology-package`,
    });
  }
  const order = ['SVC_PERSONAL_REPORT', 'SVC_SIGNATURE', 'SVC_MOBILE_NUMBER', 'SVC_NAME_CORRECTION', 'SVC_BABY_NAME', 'SVC_BUSINESS_COMPLETE', 'SVC_LOSHU', 'SVC_COUPLE'];
  for (const code of order) {
    if (cards.length >= 6) break;
    if (code === boughtCode) continue;
    const svc = DEFAULT_SERVICES.find((s) => s.code === code);
    if (!svc) continue;
    cards.push({
      code: svc.code,
      name: svc.en.name,
      blurb: OTHER_BLURBS[code] ?? svc.en.short,
      tag: svc.featured ? 'Popular' : 'Within 3 hrs',
      pricePaise: svc.pricePaise,
      usdCents: serviceUsd({ code: svc.code, usdCents: null, usdMrpCents: null }).usd ?? undefined,
      href: `${baseUrl}/services`,
    });
  }
  return cards.slice(0, 6);
}

export interface InvoiceQrOptions {
  qrTelegram?: string;
  qrWebsite?: string;
}

export function buildInvoiceHtml(
  p: Payment,
  user: Pick<User, 'name' | 'email' | 'phone'>,
  planName: string,
  seller: SellerSettings,
  brand: Branding,
  qrs?: InvoiceQrOptions,
) {
  const b: Branding = { ...DEFAULT_BRANDING, ...(brand ?? {}) } as Branding;
  const cur: Currency = p.currency === 'USD' ? 'USD' : 'INR';
  const fmt = (m: number) => formatMoney(m, cur);
  const t = THEMES['royal-gold-maroon'];
  const date = (p.paidAt ?? p.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });
  const baseUrl = (b.website || EXTRAS_CONTACT.website || 'https://www.mynumerologist.com').replace(/\/$/, '');
  const siteUrl = /^https?:\/\//.test(baseUrl) ? baseUrl : `https://${baseUrl}`;
  const siteHost = siteUrl.replace(/^https?:\/\//, '');
  const tgHandle = EXTRAS_CONTACT.telegram || '@MYNUMEROLOGIST8';
  const tgUrl = `https://t.me/${tgHandle.replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '')}`;

  const gstTotal = (p.cgstPaise || 0) + (p.sgstPaise || 0) + (p.igstPaise || 0);
  const hasTaxSplit = (p.taxablePaise || 0) > 0 && gstTotal > 0;
  const hasTaxInvoice = !!(seller.gstin && seller.gstin.trim());
  const promo = otherServiceCards(p.planCode, siteUrl);

  const logoHtml = b.logoDataUrl
    ? `<img src="${esc(b.logoDataUrl)}" alt="" style="width:11mm;height:11mm;border-radius:2mm;object-fit:contain;border:.6px solid ${t.accent}88;background:#fff;padding:.8mm">`
    : monogram(b.brandName, t, 40);

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss(t, 'en')}
    @page{size:A4;margin:11mm 12mm}
    body{font-size:9pt;line-height:1.45}
    .inv-wrap{position:relative}
    .inv-top{display:flex;justify-content:space-between;align-items:flex-start;gap:5mm;padding-bottom:3.5mm;border-bottom:1.4px solid ${t.accent};margin-bottom:3.5mm}
    .inv-brand{display:flex;align-items:center;gap:3mm}
    .inv-badge{display:inline-block;padding:.5mm 2.2mm;border-radius:2mm;background:${t.primary};color:#fff;font-size:6.8pt;font-weight:700;letter-spacing:.14em;text-transform:uppercase;margin-bottom:.8mm}
    .inv-title{font-family:'Playfair Display',Georgia,serif;font-size:17pt;color:${t.primary};line-height:1.1;margin:0}
    .inv-sub{font-size:7.8pt;color:${t.muted};margin-top:.5mm}
    .inv-meta{min-width:60mm;background:${t.soft};border:1px solid ${t.accent}99;border-radius:2.5mm;padding:2.4mm 3.4mm;font-size:8pt;line-height:1.5;text-align:right}
    .inv-no{font-family:'Playfair Display',Georgia,serif;font-size:11.5pt;font-weight:700;color:${t.primary}}
    .inv-paid{display:inline-block;margin-left:1.5mm;padding:.2mm 1.8mm;border-radius:2mm;background:${t.good};color:#fff;font-size:6.6pt;font-weight:700;letter-spacing:.08em;vertical-align:1px}
    .inv-parties{display:grid;grid-template-columns:1fr 1fr;gap:3.5mm;margin-bottom:3.5mm}
    .inv-card{border:1px solid ${t.accent}66;border-radius:2.5mm;padding:2.6mm 3.4mm;background:#fffcf6;font-size:8.2pt;line-height:1.45}
    .inv-card h3{font-family:'Poppins',sans-serif;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:${t.accent};margin:0 0 1mm;font-weight:700}
    .inv-tbl{width:100%;border-collapse:collapse;border:1px solid ${t.accent}77;border-radius:2.5mm;overflow:hidden;background:#fff}
    .inv-tbl thead th{background:${t.primary};color:#fff;font-size:8pt;font-weight:600;padding:2mm 2.8mm;border:0;letter-spacing:.04em}
    .inv-tbl tbody td{padding:2.2mm 2.8mm;font-size:8.4pt;border-bottom:.5px solid ${t.border}55}
    .inv-tbl tr.sub td{background:#fffcf6;font-size:8pt;color:${t.muted};padding:1.4mm 2.8mm}
    .inv-tbl tr.tot td{background:${t.soft};font-size:9.6pt;color:${t.primary};font-weight:700;border-top:1.2px solid ${t.accent};border-bottom:0;padding:2.3mm 2.8mm}
    .inv-words{margin:2.4mm 0 0;padding:1.8mm 3mm;background:${t.soft}88;border-left:1.2mm solid ${t.accent};font-size:8pt;border-radius:0 2mm 2mm 0;text-align:left}
    .inv-cta{display:grid;grid-template-columns:1fr auto;gap:4mm;align-items:center;margin-top:4mm;padding:3.2mm 4.2mm;border-radius:3mm;background:linear-gradient(135deg,${t.primary} 0%,#53111c 100%);color:#fff;border:1px solid ${t.accent}}
    .inv-cta h2{font-family:'Playfair Display',Georgia,serif;font-size:11.5pt;color:#FBEFD9;margin:0 0 .8mm}
    .inv-cta p{font-size:7.8pt;color:#F3E6CF;margin:0 0 2mm;text-align:left;line-height:1.4}
    .inv-btns{display:flex;flex-wrap:wrap;gap:1.8mm}
    .inv-btn{display:inline-block;padding:1.1mm 2.6mm;border-radius:2mm;font-size:7.6pt;font-weight:600;text-decoration:none}
    .inv-btn.gold{background:#E2B85A;color:#2A1A1F}
    .inv-btn.ghost{background:rgba(255,255,255,.12);color:#fff;border:.7px solid #E2B85A99}
    .inv-qr{background:#fff;border-radius:2mm;padding:1.2mm;width:19mm;text-align:center}
    .inv-qr svg{width:16.5mm;height:16.5mm;display:block;margin:0 auto}
    .inv-qr span{display:block;font-size:5.8pt;color:${t.ink};font-weight:600;margin-top:.6mm;line-height:1.15}
    .inv-sec-h{display:flex;justify-content:space-between;align-items:baseline;margin:3.8mm 0 2mm}
    .inv-sec-h h2{font-family:'Playfair Display',Georgia,serif;font-size:11pt;color:${t.primary};margin:0}
    .inv-sec-h a{font-size:7.6pt;color:${t.primary};font-weight:600;text-decoration:none}
    .inv-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2.2mm}
    .inv-sv{display:flex;flex-direction:column;justify-content:space-between;border:.8px solid ${t.accent}77;border-radius:2.2mm;padding:2.2mm 2.6mm;background:#fffdf8}
    .inv-sv-tag{display:inline-block;padding:.2mm 1.5mm;border-radius:1.5mm;background:${t.soft};color:${t.primary};font-size:6pt;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:.7mm}
    .inv-sv h4{margin:0 0 .6mm;font-size:8.2pt;line-height:1.25;color:${t.primary};font-weight:700}
    .inv-sv p{margin:0 0 1.4mm;font-size:7.1pt;line-height:1.35;color:${t.muted};text-align:left}
    .inv-sv-ft{display:flex;justify-content:space-between;align-items:center;border-top:.5px dashed ${t.accent}66;padding-top:1mm;font-size:7.4pt}
    .inv-sv-pr{font-weight:700;color:${t.ink}}
    .inv-sv-lk{font-weight:700;color:${t.primary};text-decoration:none}
    .inv-foot{margin-top:3mm;padding-top:1.8mm;border-top:.6px solid ${t.border}66;display:flex;justify-content:space-between;align-items:center;font-size:7pt;color:${t.muted}}
  </style></head><body><div class="inv-wrap">
    <div class="inv-top">
      <div class="inv-brand">
        ${logoHtml}
        <div>
          <span class="inv-badge">${hasTaxInvoice ? 'Tax Invoice' : 'Invoice Receipt'}</span>
          <h1 class="inv-title">${esc(b.brandName)}</h1>
          <div class="inv-sub">${esc(b.expertTitle || 'Acharya Nandram · Numerology & Vastu Consultation')} · ${esc(siteHost)}</div>
        </div>
      </div>
      <div class="inv-meta">
        <div><span class="inv-no">${esc(p.invoiceNumber ?? 'DRAFT')}</span><span class="inv-paid">PAID</span></div>
        <div><b>Date:</b> ${esc(date)} · <b>Currency:</b> ${cur}</div>
        <div><b>Order:</b> ${esc(p.gatewayOrderId)}</div>
        <div><b>Payment:</b> ${esc(p.gatewayPaymentId ?? '—')}</div>
      </div>
    </div>

    <div class="inv-parties">
      <div class="inv-card">
        <h3>Issued By</h3>
        <b>${esc(seller.legalName)}</b><br>
        ${seller.address ? `${esc(seller.address)}<br>` : ''}
        ${esc(seller.state)}${seller.stateCode ? ` (${esc(seller.stateCode)})` : ''}
        ${seller.gstin ? `<br>GSTIN: <b>${esc(seller.gstin)}</b>` : ''}
        ${seller.sac ? ` · SAC: <b>${esc(seller.sac)}</b>` : ''}
        ${seller.email || seller.phone ? `<br>${esc([seller.email, seller.phone].filter(Boolean).join(' · '))}` : ''}
      </div>
      <div class="inv-card">
        <h3>Billed To</h3>
        <b>${esc(p.billingName || user.name || 'Valued Client')}</b><br>
        ${esc(user.email ?? user.phone ?? '—')}
        ${p.billingState ? `<br>Place of Supply: <b>${esc(p.billingState)}</b>` : ''}
        ${p.gstin ? `<br>Buyer GSTIN: <b>${esc(p.gstin)}</b>` : ''}
      </div>
    </div>

    <table class="inv-tbl">
      <thead><tr><th>Description</th><th style="text-align:right">SAC</th><th style="text-align:right">Qty</th><th style="text-align:right">Amount</th></tr></thead>
      <tbody>
        <tr>
          <td>
            <b>${esc(planName)}</b> – numerology report &amp; consultation service
            ${p.discountPaise ? `<div class="small muted">List price ${fmt(p.listPricePaise)} · Discount ${fmt(p.discountPaise)}${p.couponCode ? ` (${esc(p.couponCode)})` : ''}</div>` : ''}
          </td>
          <td style="text-align:right">${esc(seller.sac || '999799')}</td>
          <td style="text-align:right">1</td>
          <td style="text-align:right">${fmt(hasTaxSplit ? p.taxablePaise : p.amountPaise)}</td>
        </tr>
        ${hasTaxSplit ? `
          ${p.cgstPaise ? `<tr class="sub"><td colspan="3" style="text-align:right">CGST (9%)</td><td style="text-align:right">${fmt(p.cgstPaise)}</td></tr>` : ''}
          ${p.sgstPaise ? `<tr class="sub"><td colspan="3" style="text-align:right">SGST (9%)</td><td style="text-align:right">${fmt(p.sgstPaise)}</td></tr>` : ''}
          ${p.igstPaise ? `<tr class="sub"><td colspan="3" style="text-align:right">IGST (18%)</td><td style="text-align:right">${fmt(p.igstPaise)}</td></tr>` : ''}
        ` : ''}
        <tr class="tot"><td colspan="3" style="text-align:right">Total Paid (${cur})</td><td style="text-align:right">${fmt(p.amountPaise)}</td></tr>
      </tbody>
    </table>

    <div class="inv-words">
      <b>Amount in words:</b> ${esc(cur === 'USD' ? dollarsInWords(p.amountPaise) : rupeesInWords(p.amountPaise))}
      ${cur === 'USD' ? `<span class="muted"> · Export of service (USD, client located outside India).</span>` : ''}
    </div>

    <div class="inv-cta">
      <div>
        <h2>Continue Your Numerology Journey</h2>
        <p>Explore tailored reports for your family, name, business, signature &amp; annual guidance with Acharya Nandram.</p>
        <div class="inv-btns">
          <a class="inv-btn gold" href="${esc(siteUrl)}/services">Book Next Service →</a>
          <a class="inv-btn ghost" href="${esc(siteUrl)}/annual-numerology-package">Sankalp 365 (Annual Suite) →</a>
          <a class="inv-btn ghost" href="${esc(tgUrl)}">Telegram ${esc(tgHandle)} →</a>
        </div>
      </div>
      ${qrs?.qrWebsite ? `<div class="inv-qr">${qrs.qrWebsite}<span>Scan for Services</span></div>` : ''}
    </div>

    <div class="inv-sec-h">
      <h2>Other Services You May Like</h2>
      <a href="${esc(siteUrl)}/services">See all at ${esc(siteHost)}/services →</a>
    </div>
    <div class="inv-grid">
      ${promo.map((s) => {
        const priceLabel = cur === 'INR'
          ? formatMoney(s.pricePaise, 'INR')
          : s.usdCents ? formatMoney(s.usdCents, 'USD') : 'Online Delivery';
        return `<div class="inv-sv">
          <div>
            <span class="inv-sv-tag">${esc(s.tag)}</span>
            <h4>${esc(s.name)}</h4>
            <p>${esc(s.blurb)}</p>
          </div>
          <div class="inv-sv-ft">
            <span class="inv-sv-pr">${esc(priceLabel)}</span>
            <a class="inv-sv-lk" href="${esc(s.href)}">Explore →</a>
          </div>
        </div>`;
      }).join('')}
    </div>

    <div class="inv-foot">
      <span>Computer-generated receipt · No physical signature required · Paid via Cashfree Payments.</span>
      <span>${esc(siteHost)} · ${esc(tgHandle)}</span>
    </div>
  </div></body></html>`;
}

export async function renderInvoicePdf(p: Payment, user: Pick<User, 'name' | 'email' | 'phone'>, planName: string, seller: SellerSettings) {
  const branding = { ...DEFAULT_BRANDING } as Branding;
  const t = THEMES['royal-gold-maroon'];
  const qrs = await contactQrs().catch(() => undefined);
  return renderSheetPdf({
    html: buildInvoiceHtml(p, user, planName, seller, branding, qrs),
    header: '<span></span>',
    footer: `<div style="width:100%;font-size:7px;color:${t.muted};text-align:center;margin-bottom:8mm;font-family:Georgia,serif">${esc(seller.legalName)} · ${esc(p.invoiceNumber ?? '')} · ${esc(branding.brandName)}</div>`,
    theme: t,
    branding,
    title: `Invoice ${p.invoiceNumber}`,
    subject: 'Invoice',
    isoDate: (p.paidAt ?? p.createdAt).toISOString().slice(0, 10),
    language: 'en',
  });
}
