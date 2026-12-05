/**
 * Print HTML for the reports that admin generators print in the browser (Destiny Matrix, Pythagorean birth chart,
 * Complete Business, Business compatibility). Pure string builders shared by the admin screens (Print / Save PDF)
 * and by the server, which turns the same HTML into the PDF delivered automatically to the client's report area.
 */
import { SITE_NAME } from '@/lib/seo/site';
import { blockHtml, escHtml, fmtDob, type Blk, type WrittenReport } from '@/lib/report/blocks';
import { contentsAndGuide, endCta, extrasCss, type CoverWithExtras } from '@/lib/report/print-extras';
import { fmtDate, type Blk as BizBlk, type BizSection, type CompleteBizData } from '@/lib/business/complete';
import { verdictOf, type BizAnalytics } from '@/lib/business/engine';
import type { BizReport } from '@/lib/business/agent';
import { tr } from '@/lib/i18n/hi-terms';
import { qaHtml, qaTitle, type QA } from '@/lib/report/client-questions';

type Lang = 'en' | 'hi';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
void escHtml;

/** Body of the /api/admin/report-cover request (title, facts …) for a report. */
export interface CoverRequest { extras: 'destiny' | 'psychomatrix' | 'business' | 'compat'; title: string; subtitle?: string; clientName: string; preparedBy: string; lang: Lang; facts: [string, string][] }

/* ---------- Destiny Matrix / Pythagorean birth chart ---------- */
export type ChartKind = 'destiny' | 'psychomatrix';
export interface ChartResult { kind: ChartKind; name: string; dob: string; report: { en: WrittenReport; hi: WrittenReport }; generatedAt: string }
export const CHART_BRAND: Record<ChartKind, { en: string; hi: string }> = { destiny: { en: 'Destiny Matrix', hi: 'डेस्टिनी मैट्रिक्स' }, psychomatrix: { en: 'Pythagorean numerology', hi: 'पाइथागोरस अंक ज्योतिष' } };

const longDate = (iso: string, lang: Lang) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export function chartCoverRequest(r: ChartResult, lang: Lang, by: string): CoverRequest {
  const R = r.report[lang], hi = lang === 'hi';
  const tiles = R.sections[0]?.blocks.find((b): b is Extract<Blk, { k: 'tiles' }> => b.k === 'tiles')?.items ?? [];
  return { extras: r.kind, title: R.title.slice(0, 80), subtitle: R.subtitle.slice(0, 120), clientName: r.name, preparedBy: by, lang,
    facts: [[hi ? 'जन्म तिथि' : 'Date of birth', fmtDob(r.dob, lang)], ...tiles.slice(0, 2).map((t) => [t.label.slice(0, 40), t.value.slice(0, 120)] as [string, string]), [hi ? 'रिपोर्ट तिथि' : 'Report date', longDate(r.generatedAt, lang)]] };
}

export function chartReportHtml(r: ChartResult, lang: Lang, by: string, cover: CoverWithExtras | null, qa: QA[] = []): string {
  const R = r.report[lang], hi = lang === 'hi', m = { brand: CHART_BRAND[r.kind] };
  const date = longDate(r.generatedAt, lang);
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(R.title)} – ${esc(r.name)}</title><style>
@page{size:A4;margin:16mm 14mm}${cover ? '@page:first{margin:0}' : ''}body{font-family:Georgia,'Noto Serif Devanagari',serif;color:#2a1a10;margin:0;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}.doc{max-width:860px;margin:0 auto;padding:0 18px}
h1{color:#7a1f2b;margin:0;font-size:28px}h2{color:#7a1f2b;border-bottom:2px solid #c9a227;padding-bottom:4px;margin-top:26px;font-size:20px;break-after:avoid}h3{color:#8a6d12;font-size:15px;margin:14px 0 4px;break-after:avoid}
.head{border:3px double #c9a227;border-radius:14px;padding:22px 26px;margin:18px 0 8px;background:linear-gradient(135deg,#fffaf0,#fbf1d9)}.brand{letter-spacing:.3em;text-transform:uppercase;font-size:11px;color:#8a6d12;margin:0 0 6px}
.k{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:12px 0}.k div{border:1px solid #e5d3a1;border-radius:8px;padding:8px;text-align:center;background:#fff;font-size:11px}.k b{display:block;font-size:20px;color:#7a1f2b}
table{border-collapse:collapse;width:100%;font-size:12.5px;margin:8px 0}td,th{border:1px solid #e5d3a1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#fbf1d9}tr{break-inside:avoid}tr.hl td{background:#f6e2a8;font-weight:700}
.tip{border-left:4px solid #c9a227;background:#fbf1d9;padding:8px 12px;border-radius:6px}.chart{margin:10px auto;max-width:520px;text-align:center;break-inside:avoid}.chart figcaption{font-size:12px;color:#7a6a55}
.foot{margin-top:30px;border-top:1px solid #e5d3a1;padding-top:8px;font-size:11px;color:#7a6a55}
${extrasCss(cover?.extras)}${cover?.css ?? ''}</style></head><body>${cover?.html ?? ''}<main class="doc">
<div class="head"><p class="brand">${esc(SITE_NAME)} · ${esc(m.brand[lang])}</p><h1>${esc(R.title)}</h1><p style="margin:6px 0 0"><b style="font-size:18px">${esc(r.name)}</b> · ${esc(R.subtitle)}<br><small>${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${date}</small></p></div>
${contentsAndGuide([...R.sections.map((s) => s.title), ...(qa.length ? [qaTitle(lang)] : [])], lang, cover?.extras)}
${R.sections.map((s, i) => `<section><h2>${i + 1}. ${esc(s.title)}</h2>${s.blocks.map(blockHtml).join('')}</section>`).join('')}
${qa.length ? qaHtml(qa, lang, { newPage: true }) : ''}
${endCta(cover?.extras)}
<p class="foot">${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${esc(SITE_NAME)}. ${hi ? 'अंक ज्योतिष पारंपरिक मार्गदर्शन है; यह चिकित्सा, वित्तीय, कानूनी या पेशेवर सलाह का विकल्प नहीं है।' : 'Numerology is traditional guidance; it does not replace medical, financial, legal or professional advice.'}</p></main></body></html>`;
  return html;
}

/* ---------- Complete Business Numerology Report ---------- */
export type BizWritten = { title: string; subtitle: string; summary: string; sections: BizSection[] };
export interface BizReportResult { data: CompleteBizData; report: { en: BizWritten; hi: BizWritten }; generatedAt: string }

export function bizBlockHtml(b: BizBlk): string {
  switch (b.k) {
    case 'p': return `<p>${esc(b.t)}</p>`;
    case 'tip': return `<p class="tip">${esc(b.t)}</p>`;
    case 'list': return `<ul>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    case 'tiles': return `<div class="k">${b.items.map((x) => `<div>${esc(x.label)}<b>${esc(x.value)}</b></div>`).join('')}</div>`;
    case 'bars': return b.items.map((x) => `<div class="bar"><span>${esc(x.label)}</span><b>${x.value}</b><i style="width:${Math.max(2, Math.min(100, x.value))}%"></i></div>`).join('');
    case 'table': return `<table><thead><tr>${b.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    case 'image': return b.src.startsWith('data:image/') ? `<div style="margin:10px 0;text-align:center"><img src="${esc(b.src)}" alt="${esc(b.alt)}" style="max-height:110px;max-width:260px;object-fit:contain;border:1px solid #e5d3a1;border-radius:8px;padding:6px;background:#fff" /></div>` : '';
  }
}

export function bizCoverRequest(r: BizReportResult, lang: Lang, by: string): CoverRequest {
  const R = r.report[lang], d = r.data, hi = lang === 'hi';
  return { extras: 'business', title: R.title.slice(0, 80), subtitle: R.subtitle.slice(0, 120), clientName: d.owner.name, preparedBy: by, lang,
    facts: [[hi ? 'जन्म तिथि' : 'Date of birth', fmtDate(d.owner.dob, lang)], [hi ? 'व्यवसाय' : 'Business', d.best.text.slice(0, 120)], [hi ? 'समग्र स्कोर' : 'Overall score', `${d.overall}/100`], [hi ? 'रिपोर्ट तिथि' : 'Report date', longDate(r.generatedAt, lang)]] };
}

export function bizReportHtml(r: BizReportResult, lang: Lang, by: string, cover: CoverWithExtras | null, qa: QA[] = []): string {
  const R = r.report[lang], d = r.data, hi = lang === 'hi';
  const date = longDate(r.generatedAt, lang);
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(R.title)} – ${esc(d.owner.name)}</title><style>
@page{size:A4;margin:16mm 14mm}${cover ? '@page:first{margin:0}' : ''}body{font-family:Georgia,'Noto Serif Devanagari',serif;color:#2a1a10;margin:0;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}.doc{max-width:860px;margin:0 auto;padding:0 18px}
h1{color:#7a1f2b;margin:0;font-size:28px}h2{color:#7a1f2b;border-bottom:2px solid #c9a227;padding-bottom:4px;margin-top:26px;font-size:20px;break-after:avoid}
.head{border:3px double #c9a227;border-radius:14px;padding:22px 26px;margin:18px 0 8px;background:linear-gradient(135deg,#fffaf0,#fbf1d9)}.brand{letter-spacing:.3em;text-transform:uppercase;font-size:11px;color:#8a6d12;margin:0 0 6px}
.k{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:12px 0}.k div{border:1px solid #e5d3a1;border-radius:8px;padding:8px;text-align:center;background:#fff;font-size:11px}.k b{display:block;font-size:20px;color:#7a1f2b}
.bar{position:relative;display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #eee;padding:5px 0;font-size:13px}.bar i{position:absolute;left:0;bottom:-1px;height:3px;background:#c9a227}
table{border-collapse:collapse;width:100%;font-size:12.5px;margin:8px 0}td,th{border:1px solid #e5d3a1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#fbf1d9}tr{break-inside:avoid}
.tip{border-left:4px solid #c9a227;background:#fbf1d9;padding:8px 12px;border-radius:6px}section{break-inside:auto}.pb{break-before:page}.foot{margin-top:30px;border-top:1px solid #e5d3a1;padding-top:8px;font-size:11px;color:#7a6a55}
${extrasCss(cover?.extras)}${cover?.css ?? ''}</style></head><body>${cover?.html ?? ''}<main class="doc">
<div class="head"><p class="brand">${esc(SITE_NAME)} · ${hi ? 'व्यवसाय अंक ज्योतिष' : 'Business numerology'}</p><h1>${esc(R.title)}</h1><p style="margin:6px 0 0"><b style="font-size:18px">${esc(d.owner.name)}</b> · ${esc(d.names.map((n) => n.text).join(' · '))}<br><small>${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${date}</small></p></div>
${contentsAndGuide([...R.sections.map((s) => s.title), ...(qa.length ? [qaTitle(lang)] : [])], lang, cover?.extras)}
${R.sections.map((s, i) => `<section${i === 6 ? ' class="pb"' : ''}><h2>${i + 1}. ${esc(s.title)}</h2>${s.blocks.map(bizBlockHtml).join('')}</section>`).join('')}
${qa.length ? qaHtml(qa, lang, { newPage: true }) : ''}
${endCta(cover?.extras)}
<p class="foot">${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${esc(SITE_NAME)}. ${hi ? 'अंक ज्योतिष पारंपरिक मार्गदर्शन है; यह वित्तीय, कानूनी या पेशेवर सलाह का विकल्प नहीं है।' : 'Numerology is traditional guidance; it does not replace financial, legal or professional advice.'}</p></main></body></html>`;
  return html;
}

/* ---------- Business compatibility (1000+ categories) ---------- */
export const LOSHU = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
export const fmt = (n: number) => n.toLocaleString('en-IN');
export const escText = esc;
export function label(d: BizAnalytics, id: string) { return d.all.find((x) => x.id === id)?.label ?? id; }
export function score(d: BizAnalytics, id: string) { return d.all.find((x) => x.id === id)?.score ?? 0; }
export const VERDICT_CSS: Record<string, string> = { excellent: '#1f7a46', good: '#8a6d12', moderate: '#b5651d', weak: '#9b2335' };
/** Print labels for the Business compatibility report (category and business names stay as written). */
export const PL = {
  en: { preparing: 'Preparing the report…', title: 'Business Compatibility Report', subtitle: 'Business & career numerology', brandLine: 'Business Numerology', dob: 'Date of birth', place: 'Birth place', bizName: 'Business name', reportDate: 'Report date', by: 'Prepared by',
    analysed: (n: string) => `${n} categories analysed`, appendix: (n: string) => `Appendix – Top Compatible Categories (${n} with Score 80+)`, appendixNote: (name: string) => `Business and profession categories scoring 80 or above for ${name} (out of all analysed categories). Only top-tier compatible categories (80+) are listed.`,
    category: 'Category', group: 'Group', sector: 'Sector', score: 'Score', moolank: 'Moolank', bhagyank: 'Bhagyank', nameNo: 'Name no.', py: 'Personal year', bestSector: 'Best sector', bestMatch: 'Best match', loshu: 'Lo Shu grid', missing: 'Missing', none: 'none',
    friendlyH: 'Friendly & difficult numbers', friendlyTo: (b: number) => `Friendly to Bhagyank ${b}`, difficult: 'Difficult', planet: 'Ruling planet', day: 'Lucky day', colours: 'Colours', numStrength: 'Number strength (1–9)',
    considering: 'Businesses You Are Considering', business: 'Business', rank: 'Rank', verdict: 'Verdict', numbers: 'numbers', rankOf: (r: string, n: string) => `${r} of ${n}`,
    top: 'Top Recommendations', howStart: 'How to start', watch: 'Watch', yourTop: (k: number, n: string) => `Top Compatible Categories (Score 80+ · ${k} of ${n})`, no80Note: 'No category reached a score of 80+ with the current filters; the highest-scoring recommendations are covered in Top Recommendations above.',
    sectors: 'Sector Analysis', bestInSector: 'Best businesses in each sector (Score 80+)', groups: 'Strongest business groups (Score 80+)', categories: 'categories',
    least: 'Sectors & Patterns to Approach with Caution', timingH: 'Business Growth Timing (9-Year Cycle)', timing: 'Timing', namePlacePartner: 'Business Name, Place, Direction & Partnership', goodTotals: 'Good Chaldean totals', placeDir: 'Place & direction', partner: 'Partnership', remedies: 'Remedies & 90-Day Action Plan', remediesSub: 'Remedies', plan: 'Action Plan',
    disclaimer: 'Numerology offers guidance based on traditional methods. It is not financial, investment, tax or legal advice – check market demand, licences and finances with qualified professionals before investing.' },
  hi: { preparing: 'रिपोर्ट तैयार हो रही है…', title: 'व्यवसाय अनुकूलता रिपोर्ट', subtitle: 'व्यवसाय एवं करियर अंक ज्योतिष', brandLine: 'व्यवसाय अंक ज्योतिष', dob: 'जन्म तिथि', place: 'जन्म स्थान', bizName: 'व्यवसाय का नाम', reportDate: 'रिपोर्ट तिथि', by: 'द्वारा तैयार:',
    analysed: (n: string) => `${n} श्रेणियों का विश्लेषण`, appendix: (n: string) => `परिशिष्ट – 80+ स्कोर वाली शीर्ष श्रेणियाँ (${n})`, appendixNote: (name: string) => `${name} के लिए 80 या उससे अधिक स्कोर वाली व्यवसाय एवं पेशे की श्रेणियाँ। यहाँ केवल 80+ अनुकूल श्रेणियाँ दिखाई गई हैं।`,
    category: 'श्रेणी', group: 'समूह', sector: 'क्षेत्र', score: 'स्कोर', moolank: 'मूलांक', bhagyank: 'भाग्यांक', nameNo: 'नामांक', py: 'व्यक्तिगत वर्ष', bestSector: 'सर्वश्रेष्ठ क्षेत्र', bestMatch: 'सर्वश्रेष्ठ मेल', loshu: 'लो शू ग्रिड', missing: 'अनुपस्थित', none: 'कोई नहीं',
    friendlyH: 'मित्र और कठिन अंक', friendlyTo: (b: number) => `भाग्यांक ${b} के मित्र अंक`, difficult: 'कठिन', planet: 'स्वामी ग्रह', day: 'शुभ दिन', colours: 'रंग', numStrength: 'अंक शक्ति (1–9)',
    considering: 'जिन व्यवसायों पर आप विचार कर रहे हैं', business: 'व्यवसाय', rank: 'रैंक', verdict: 'निर्णय', numbers: 'अंक', rankOf: (r: string, n: string) => `${n} में ${r}`,
    top: 'शीर्ष सुझाव', howStart: 'कैसे शुरू करें', watch: 'ध्यान रखें', yourTop: (k: number, n: string) => `80+ स्कोर वाली शीर्ष श्रेणियाँ (${n} में से ${k})`, no80Note: 'वर्तमान फ़िल्टर के साथ कोई श्रेणी 80+ तक नहीं पहुँची; सर्वश्रेष्ठ विकल्प ऊपर शीर्ष सुझावों में दिए गए हैं।',
    sectors: 'क्षेत्र विश्लेषण', bestInSector: 'हर क्षेत्र के सर्वश्रेष्ठ व्यवसाय (80+ स्कोर)', groups: 'सबसे मज़बूत व्यवसाय समूह (80+ स्कोर)', categories: 'श्रेणियाँ',
    least: 'सावधानी रखने योग्य क्षेत्र', timingH: 'व्यवसाय विकास समय (9-वर्षीय चक्र)', timing: 'समय', namePlacePartner: 'व्यवसाय का नाम, स्थान, दिशा और साझेदारी', goodTotals: 'शुभ कैल्डियन योग', placeDir: 'स्थान और दिशा', partner: 'साझेदारी', remedies: 'उपाय और 90-दिवसीय कार्य योजना', remediesSub: 'उपाय', plan: 'कार्य योजना',
    disclaimer: 'अंक ज्योतिष पारंपरिक पद्धतियों पर आधारित मार्गदर्शन है। यह वित्तीय, निवेश, कर या कानूनी सलाह नहीं है – निवेश से पहले बाज़ार की माँग, लाइसेंस और वित्त की जाँच योग्य विशेषज्ञों से करें।' },
};

export interface CompatResult { data: BizAnalytics; report: BizReport; source: 'ai' | 'rules'; model?: string; note?: string; generatedAt: string }
export interface CompatOpts { by: string; appendix: boolean; lang?: Lang; meta: { dob: string; place: string; business?: string } }

export function compatCoverRequest(name: string, r: CompatResult, opts: CompatOpts): CoverRequest {
  const L = opts.lang === 'hi' ? 'hi' : 'en'; const B = PL[L];
  return { extras: 'compat', title: B.title, subtitle: B.subtitle, clientName: name, preparedBy: opts.by, lang: L,
    facts: [[B.dob, opts.meta.dob], [B.place, opts.meta.place], [B.bizName, opts.meta.business ?? ''], [B.reportDate, longDate(r.generatedAt, L)]] };
}

export function compatReportHtml(name: string, r: CompatResult, opts: CompatOpts, coverPage: CoverWithExtras | null, qa: QA[] = []): string {
  const L = opts.lang === 'hi' ? 'hi' : 'en'; const B = PL[L]; const loc = L === 'hi' ? 'hi-IN' : 'en-IN';
  const d = r.data, p = r.report;
  const date = new Date(r.generatedAt).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' });
  const bars = (xs: { l: string; v: number }[]) => xs.map((x) => `<div class="bar"><span>${esc(x.l)}</span><b>${x.v}</b><i style="width:${Math.max(2, Math.min(100, x.v))}%"></i></div>`).join('');
  const grid = LOSHU.map((row) => `<tr>${row.map((n) => `<td class="${d.grid.counts[n] ? '' : 'miss'}">${d.grid.counts[n] ? String(n).repeat(d.grid.counts[n]) : '–'}</td>`).join('')}</tr>`).join('');

  // Business categories: show ONLY categories with score >= 80
  const cats80 = d.all.filter((x) => x.score >= 80);
  const top80 = cats80.slice(0, 12);
  const groups80 = d.groupScores.filter((x) => x.score >= 80).slice(0, 10);
  const bestBySector80 = d.bestBySector
    .map((s) => ({ ...s, items: s.items.filter((x) => x.score >= 80) }))
    .filter((s) => s.items.length > 0);

  const toc = [
    p.headline,
    ...(d.checked.length ? [B.considering] : []),
    B.top,
    B.yourTop(top80.length, fmt(d.totals.analysed)),
    B.sectors,
    B.timingH,
    B.namePlacePartner,
    B.remedies,
    ...(qa.length ? [qaTitle(L)] : []),
    ...(opts.appendix ? [B.appendix(fmt(cats80.length))] : []),
  ];

  let secNo = 0;
  const h2 = (title: string) => { secNo += 1; return `<h2>${secNo}. ${esc(title)}</h2>`; };

  const appendix = opts.appendix ? `<section class="pb">${h2(B.appendix(fmt(cats80.length)))}<p><small>${B.appendixNote(esc(name))}</small></p>
    ${cats80.length
      ? `<table class="app"><thead><tr><th>#</th><th>${B.category}</th><th>${B.group}</th><th>${B.sector}</th><th>${B.score}</th></tr></thead><tbody>${cats80.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.label)}</td><td>${esc(x.group)}</td><td>${esc(x.sector)}</td><td style="color:${VERDICT_CSS[verdictOf(x.score).key]}"><b>${x.score}</b></td></tr>`).join('')}</tbody></table>`
      : `<p class="tip">${esc(B.no80Note)}</p>`}</section>` : '';

  const html = `<!doctype html><html lang="${L}"><head><meta charset="utf-8"><title>${esc(B.title)} – ${esc(name)}</title><style>
@page{size:A4;margin:16mm 14mm}${coverPage ? '@page:first{margin:0}' : ''}body{font-family:Georgia,'Noto Serif Devanagari',serif;color:#2a1a10;margin:0;padding:0;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}.doc{max-width:860px;margin:0 auto;padding:0 18px}
h1{color:#7a1f2b;margin:0;font-size:28px}h2{color:#7a1f2b;border-bottom:2px solid #c9a227;padding-bottom:4px;margin-top:26px;font-size:20px;break-after:avoid}h3{color:#8a6d12;font-size:15px;margin:14px 0 5px;break-after:avoid}
.head{border:3px double #c9a227;border-radius:14px;padding:22px 26px;margin:18px 0 8px;background:linear-gradient(135deg,#fffaf0,#fbf1d9)}.brand{letter-spacing:.3em;text-transform:uppercase;font-size:11px;color:#8a6d12;margin:0 0 6px}
.k{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin:12px 0}.k div{border:1px solid #e5d3a1;border-radius:8px;padding:8px;text-align:center;background:#fff;font-size:11px}.k b{display:block;font-size:20px;color:#7a1f2b}
.bar{position:relative;display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #eee;padding:5px 0;font-size:13px;break-inside:avoid}.bar i{position:absolute;left:0;bottom:-1px;height:3px;background:#c9a227}
.pick{border:1px solid #e5d3a1;border-left:4px solid #c9a227;border-radius:10px;padding:12px 15px;margin:10px 0;background:#fff;break-inside:avoid}.pick-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px}.pick-score{font-size:13px;font-weight:700;color:#7a1f2b;background:#fbf1d9;border:1px solid #e5d3a1;border-radius:99px;padding:1px 9px}
.tip{border-left:4px solid #c9a227;background:#fbf1d9;padding:8px 12px;border-radius:6px;margin:10px 0;break-inside:avoid}
small{color:#7a6a55}table{border-collapse:collapse;width:100%;font-size:12.5px;margin:8px 0}td,th{border:1px solid #e5d3a1;padding:5px 7px;text-align:left;vertical-align:top}th{background:#fbf1d9}tr{break-inside:avoid}
.lo td{width:52px;height:46px;text-align:center;font-size:18px;font-weight:bold;color:#7a1f2b}.lo td.miss{color:#bbb;background:#fafafa}.lo{width:auto}
.v{display:inline-block;border-radius:99px;padding:1px 9px;color:#fff;font-size:12px}.two{display:grid;grid-template-columns:1fr 1fr;gap:18px;break-inside:avoid}
section{break-inside:auto}.app{font-size:10.5px}.app td,.app th{padding:3px 6px}.pb{break-before:page}.foot{margin-top:30px;border-top:1px solid #e5d3a1;padding-top:8px;font-size:11px;color:#7a6a55}
@media print{.noprint{display:none}}${extrasCss(coverPage?.extras)}${coverPage?.css ?? ''}</style></head><body>${coverPage?.html ?? ''}<main class="doc">
<div class="head"><p class="brand">${esc(SITE_NAME)} · ${esc(B.brandLine)}</p><h1>${esc(B.title)}</h1>
<p style="margin:6px 0 0"><b style="font-size:18px">${esc(name)}</b> · ${esc(B.dob)} ${esc(opts.meta.dob)}${opts.meta.place ? ` · ${esc(B.place)} ${esc(opts.meta.place)}` : ''}${opts.meta.business ? ` · ${esc(B.bizName)} “${esc(opts.meta.business)}”` : ''}<br><small>${esc(B.by)} ${esc(opts.by)} · ${date} · ${esc(B.analysed(fmt(d.totals.analysed)))}</small></p></div>
<div class="k"><div>${esc(B.moolank)}<b>${d.person.moolank}</b></div><div>${esc(B.bhagyank)}<b>${d.person.bhagyankMaster ? `${d.person.bhagyankMaster}/${d.person.bhagyank}` : d.person.bhagyank}</b></div><div>${esc(B.nameNo)}<b>${d.person.nameCompound}/${d.person.nameNumber}</b></div><div>${esc(B.py)}<b>${d.currentYear.personalYear}</b></div><div>${esc(B.bestSector)}<b>${d.sectorScores[0].score}</b></div><div>${esc(B.bestMatch)}<b>${d.top[0].score}</b></div></div>
${contentsAndGuide(toc, L, coverPage?.extras)}

<section>${h2(p.headline)}<p>${esc(p.summary)}</p><ul>${p.businessPersonality.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<div class="two"><div><h3>${esc(B.loshu)}</h3><table class="lo">${grid}</table><p><small>${esc(B.missing)}: ${d.grid.missing.join(', ') || esc(B.none)}${d.grid.yogs.length ? ` · ${esc(d.grid.yogs.join(', '))}` : ''}</small></p></div>
<div><h3>${esc(B.friendlyH)}</h3><p>${esc(B.friendlyTo(d.person.bhagyank))}: <b>${d.person.friendly.join(', ')}</b><br>${esc(B.difficult)}: <b>${d.person.avoid.join(', ') || esc(B.none)}</b><br>${esc(B.planet)}: ${esc(tr(L, d.person.planet.name))} · ${esc(B.day)} ${esc(tr(L, d.person.planet.weekday))}<br>${esc(B.colours)}: ${esc(d.person.planet.colours.map((x) => tr(L, x)).join(', '))}</p></div></div>
<h3>${esc(B.numStrength)}</h3>${bars(d.numberStrength.map((x) => ({ l: `${x.n} · ${tr(L, x.planet)}`, v: x.score })))}</section>

${d.checked.length ? `<section>${h2(B.considering)}<table><thead><tr><th>${esc(B.business)}</th><th>${esc(B.score)}</th><th>${esc(B.rank)}</th><th>${esc(B.verdict)}</th></tr></thead><tbody>${d.checked.map((c) => `<tr><td>${esc(c.label)}<br><small>${esc(c.group)} · ${esc(B.numbers)} ${c.numbers.join(', ')}${c.factors.length ? ` · ${esc(c.factors.join('; '))}` : ''}</small></td><td><b>${c.score}</b>/100</td><td>${esc(B.rankOf(fmt(c.rank), fmt(d.totals.analysed)))}</td><td><span class="v" style="background:${VERDICT_CSS[c.verdict.key]}">${esc(c.verdict[L])}</span></td></tr>`).join('')}</tbody></table>${p.shortlistAdvice ? `<p class="tip">${esc(p.shortlistAdvice)}</p>` : ''}</section>` : ''}

<section>${h2(B.top)}${p.topPicks.map((t, i) => `<div class="pick"><div class="pick-head"><b>${i + 1}. ${esc(label(d, t.id))}</b><span class="pick-score">${score(d, t.id)}/100</span></div><p style="margin:4px 0">${esc(t.why)}</p><p style="margin:4px 0"><b>${esc(B.howStart)}:</b> ${esc(t.howToStart)}</p><p style="margin:4px 0 0"><small><b>${esc(B.watch)}:</b> ${esc(t.watch)}</small></p></div>`).join('')}</section>

<section>${h2(B.yourTop(top80.length, fmt(d.totals.analysed)))}${top80.length ? bars(top80.map((x) => ({ l: `${x.label} · ${x.group}`, v: x.score }))) : `<p class="tip">${esc(B.no80Note)}</p>`}</section>

<section>${h2(B.sectors)}${bars(d.sectorScores.map((x) => ({ l: x.sector, v: x.score })))}
${bestBySector80.length ? `<h3>${esc(B.bestInSector)}</h3><table><tbody>${bestBySector80.map((s) => `<tr><td><b>${esc(s.sector)}</b> (${s.score})</td><td>${s.items.map((x) => `${esc(x.label)} <small>(${x.score})</small>`).join(' · ')}</td></tr>`).join('')}</tbody></table>` : ''}
${groups80.length ? `<h3>${esc(B.groups)}</h3>${bars(groups80.map((x) => ({ l: `${x.group} (${x.count} ${B.categories})`, v: x.score })))}` : ''}</section>

<section>${h2(B.timingH)}<p class="tip"><b>${esc(B.timing)}:</b> ${esc(p.timingAdvice)}</p>${bars(d.timing.map((t) => ({ l: L === 'hi' ? `${t.year} – ${B.py} ${t.personalYear}` : `${t.year} – personal year ${t.personalYear}: ${t.theme}`, v: t.score })))}</section>

<section>${h2(B.namePlacePartner)}
<h3>${esc(B.bizName)}</h3><p>${esc(p.nameAdvice)}</p><p><small>${esc(B.goodTotals)}: ${d.nameTargets.map((t) => `${t.single} (${t.compounds.join(', ')})`).join(' · ')}</small></p>
<h3>${esc(B.placeDir)}</h3><p>${esc(p.placeAdvice)}</p>
<h3>${esc(B.partner)}</h3><p>${esc(p.partnership)}</p>
<h3>${esc(B.least)}</h3><p>${esc(p.avoidNote)}</p></section>

<section class="pb">${h2(B.remedies)}<h3>${esc(B.remediesSub)}</h3><ul>${p.remedies.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><h3>${esc(B.plan)}</h3><ol>${p.actionPlan.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="tip"><i>${esc(p.closing)}</i></p></section>

${qa.length ? qaHtml(qa, L, { newPage: true }) : ''}
${appendix}
${endCta(coverPage?.extras)}
<p class="foot">${esc(B.by)} ${esc(opts.by)} · ${esc(SITE_NAME)}. ${esc(B.disclaimer)}</p></main></body></html>`;
  return html;
}
