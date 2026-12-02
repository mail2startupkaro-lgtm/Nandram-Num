/**
 * Redesigned Mobile Number Numerology Report – branded A4 PDF (Chromium + framed-page pipeline).
 *
 * Cover (full-bleed, Royal Gold & Maroon or selected theme) · Summary of findings + How to read ·
 * 1 Your mobile number decoded · 2 Good & bad combinations – score-wise (pair map + ranked table) ·
 * 3 Bad combinations & their remedies · 4 Pros & cons + life-area impact · 5 Score card & checklist ·
 * 6 Technical checks & missing digits · 7 Remedies & activation (+ client Q&A) ·
 * 8 Improvement guide & lucky numbers (+ comparison if shortlisted) · 9 About your numerologist + services CTA, QR codes, disclaimer.
 */
import QRCode from 'qrcode';
import { esc, mandala, monogram, ringSvg, scoreColour } from '@/lib/pdf/svg';
import { baseCss } from '@/lib/pdf/template';
import { DEFAULT_BRANDING, resolveTheme, type Branding, type PdfTheme, type ThemeId } from '@/lib/pdf/themes';
import { renderSheetPdf } from '@/lib/pdf/render';
import { brandWordmark, DEFAULT_CONTACT, type ReportContact } from '@/lib/signature/report';
import { servicesCss, servicesCtaHtml } from '@/lib/report/guide-cta';
import { qaHtml, type QA } from '@/lib/report/client-questions';
import type { Relation } from '@/lib/numerology/data/relations';
import type { MobileAdvancedResult } from './analysis';
import {
  COMBO_PLANETS, comboRelation, PLANET_REMEDY,
  type ComboPair, type ComboRelation, type MobileComboResult,
} from './combo';
import { COMBO_ADVICE, COMBO_AREAS, MISSING_TXT, REMEDY_PLANET_HEX, ROOT_LINES, R_TXT } from './content';
import { catText, L as LEGACY_L, relText, type Lang } from './text';

export interface MobileReportOptions {
  lang: Lang;
  preparedBy: string;
  /** Print the full number (default) or the masked form (98XXXXXX10). */
  showFullNumber?: boolean;
  expertNote?: string;
  /** The client's own questions, answered (printed in remedies section). */
  questions?: QA[];
}
export interface MobileReportExtras { contact?: ReportContact; qrWhatsapp?: string; qrWebsite?: string }

const CTA_SERVICES = ['SVC_MOBILE_NUMBER', 'SVC_PERSONAL_REPORT', 'SVC_NAME_CORRECTION', 'SVC_PERSONAL_YEAR', 'SVC_SIGNATURE', 'SVC_COUPLE'] as const;

const fmtDate = (iso: string, lang: Lang) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00+05:30` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });
};
const dobText = (d: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? `${m[3]}-${m[2]}-${m[1]}` : d; };
const titleCase = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());
const firstName = (full: string) => titleCase(full.trim().split(/\s+/)[0] ?? full);
const tgLink = (handle: string) => `https://t.me/${handle.trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '')}`;
const relScore = (r: Relation | null) => (r === 'friend' ? 100 : r === 'enemy' ? 20 : 60);
export const mobileDisplay = (r: MobileAdvancedResult, full = true) => { const n = full ? r.mobile.number : r.mobile.masked; return `+91 ${n.slice(0, 5)} ${n.slice(5)}`; };

/** Sub-scores (0–100) shown as bars on the summary page. */
export function subScores(r: MobileAdvancedResult) {
  const mo = r.mobile;
  const missing = r.dobGrid.missing.length;
  return {
    bhagyank: relScore(mo.relB), moolank: relScore(mo.relM),
    compound: mo.total.category === 'favourable' ? 100 : mo.total.category === 'unfavourable' ? 25 : 60,
    pairs: Math.max(10, 100 - mo.malefic.length * 25 - mo.conflict.length * 12),
    grid: missing === 0 ? 100 : Math.round(40 + (60 * mo.filled.length) / missing),
    last4: relScore(mo.last4.relationWithBhagyank),
  };
}

function css(t: PdfTheme) {
  return `
  @page{size:A4;margin:16mm 15mm 18mm}
  .page{break-before:page;page-break-before:always}
  .kicker{font-size:7.6pt;letter-spacing:.26em;text-transform:uppercase;color:${t.accent};font-weight:600}
  .ttl{font-size:21pt;line-height:1.1;margin:1mm 0 1.5mm}
  .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm 6mm;font-size:8.8pt;margin:2mm 0 4mm;padding:3mm 4mm;border:1px solid ${t.accent}55;border-radius:3mm;background:${t.soft}}
  .meta b{display:block;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:${t.muted};font-weight:600}
  .numcard{border:1.2px solid ${t.accent};border-radius:4mm;background:#fff;padding:5mm 4mm 3.5mm;display:flex;flex-direction:column;align-items:center;margin-bottom:4mm;position:relative;break-inside:avoid}
  .numcard .tag{position:absolute;top:-3mm;left:5mm;background:${t.paper};padding:0 2mm;font-size:7.4pt;letter-spacing:.18em;text-transform:uppercase;color:${t.accent};font-weight:600}
  .digits{display:flex;gap:1.8mm;align-items:center;justify-content:center}
  .digits .d{width:11mm;height:13mm;border-radius:2mm;border:1px solid ${t.accent}88;background:${t.soft};display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-weight:700;font-size:18pt;color:${t.primary}}
  .digits .d.x{color:${t.muted};background:#fff}
  .digits .cc{font-size:10pt;color:${t.muted};margin-right:1.5mm;font-weight:600}
  .digits .gap{width:2mm}
  .digits.sm .d{width:8.5mm;height:10mm;font-size:13pt}
  .eqn{font-size:9pt;margin-top:2.5mm;color:${t.muted}}.eqn b{font-family:'Playfair Display',serif;font-size:12pt;color:${t.primary}}
  .dash{display:grid;grid-template-columns:48mm 1fr;gap:6mm;align-items:center;break-inside:avoid}
  .verdict h2{font-size:14pt;line-height:1.25;margin-bottom:2mm}
  .bars{display:grid;gap:2mm;margin-top:2mm}
  .bar{display:grid;grid-template-columns:30mm 1fr 10mm;align-items:center;gap:3mm;font-size:8.6pt}
  .bar .tr{height:3mm;border-radius:2mm;background:${t.soft};overflow:hidden}
  .bar .fl{height:100%;border-radius:2mm}
  .bar .v{text-align:right;font-family:'Playfair Display',serif;font-weight:700}
  .nums{display:grid;grid-template-columns:repeat(5,1fr);gap:2mm;margin:4mm 0 2mm;text-align:center;break-inside:avoid}
  .nums .k{font-size:7pt;letter-spacing:.12em;text-transform:uppercase;color:${t.muted};margin-top:-1mm}
  .letter{border:1px solid ${t.accent}55;border-radius:3mm;padding:3.5mm 5mm;background:${t.paper};font-size:9.6pt;line-height:1.55;break-inside:avoid;margin-top:3mm}
  .letter .sal{font-family:'Playfair Display',serif;font-style:italic;font-size:11pt;color:${t.primary};margin-bottom:1mm}
  .letter .sgn{text-align:right;font-family:'Playfair Display',serif;font-style:italic;color:${t.primary};margin-top:1.5mm}
  .toc{columns:2;column-gap:8mm;margin:3mm 0 0;padding:0;list-style:none;font-size:9pt}
  .toc li{display:flex;gap:2.5mm;align-items:baseline;margin-bottom:1.4mm;break-inside:avoid}
  .toc li b{font-family:'Playfair Display',serif;color:${t.accent};min-width:5mm}
  .sec-h{display:flex;align-items:center;gap:4mm;margin:0 0 1.5mm;break-after:avoid}
  .sec-h .no{width:11mm;height:11mm;border-radius:50%;border:1.2px solid ${t.accent};background:${t.soft};display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-weight:700;color:${t.primary};font-size:13pt;flex:none}
  .sec-h h2{font-size:18pt;line-height:1.15}
  .intro{font-size:9.2pt;color:${t.muted};margin:0 0 4mm;max-width:170mm}
  h3.sub{font-size:12.5pt;margin:5mm 0 1.5mm;break-after:avoid}
  table.flow{break-inside:auto} table.flow tr{break-inside:avoid}
  .ftab td{font-size:8.4pt;padding:1.3mm 1.8mm;line-height:1.42;vertical-align:middle} .ftab th{padding:1.3mm 1.8mm;font-size:8.4pt}
  .big{font-family:'Playfair Display',serif;font-weight:700;font-size:12pt;color:${t.primary}}
  .pill{display:inline-block;padding:.5mm 2.2mm;border-radius:3mm;font-size:7.4pt;font-weight:600;white-space:nowrap}
  .pill.positive{background:${t.good}1f;color:${t.good};border:.6px solid ${t.good}66}
  .pill.neutral{background:${t.soft};color:${t.ink};border:.6px solid ${t.border}}
  .pill.watch{background:${t.warn}1f;color:${t.warn};border:.6px solid ${t.warn}66}
  .pill.bad{background:${t.bad}1a;color:${t.bad};border:.6px solid ${t.bad}66}
  .pill.rec{background:${t.accent};color:#fff} .pill.cur{background:${t.primary};color:#fff}
  .two{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-bottom:2mm}
  .three{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-bottom:3mm}
  .stat{border:1px solid ${t.accent}66;border-radius:3mm;padding:3mm 4mm;background:${t.paper};break-inside:avoid}
  .stat .k{font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:${t.accent};font-weight:600;margin-bottom:.8mm}
  .stat .v{font-family:'Playfair Display',serif;font-size:17pt;font-weight:700;color:${t.primary};line-height:1.1}
  .stat .s{font-size:8.4pt;margin-top:.8mm;line-height:1.4}
  .gridpair{display:grid;grid-template-columns:1fr 1fr;gap:8mm;align-items:start;justify-items:center;margin:2mm 0 3mm;break-inside:avoid}
  .gridpair .cap{font-size:8.4pt;font-weight:600;color:${t.primary};text-align:center;margin-top:1.5mm;letter-spacing:.04em}
  .legend{display:flex;gap:6mm;justify-content:center;font-size:8pt;color:${t.muted};margin:-1mm 0 3mm}
  .legend i{display:inline-block;width:3.5mm;height:3.5mm;border-radius:1mm;margin-right:1.2mm;vertical-align:-.5mm}
  .chk{display:grid;grid-template-columns:7mm 1fr auto;gap:3mm;align-items:center;padding:2.2mm 3mm;border:.6px solid ${t.border}88;border-left:1.4mm solid ${t.border};border-radius:2mm;margin-bottom:1.8mm;background:${t.paper};break-inside:avoid}
  .chk.pass{border-left-color:${t.good}} .chk.warn{border-left-color:${t.warn}} .chk.fail{border-left-color:${t.bad}}
  .chk .ic{width:6mm;height:6mm;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:8.5pt}
  .chk.pass .ic{background:${t.good}} .chk.warn .ic{background:${t.warn}} .chk.fail .ic{background:${t.bad}}
  .chk h4{margin:0;font-size:9.4pt;color:${t.primary}} .chk p{margin:0;font-size:8.4pt;text-align:left}
  .lst{margin:0;padding:0;list-style:none}.lst li{position:relative;padding-left:4.5mm;margin-bottom:1.5mm;font-size:9.2pt;line-height:1.5}
  .lst li:before{content:'';position:absolute;left:.5mm;top:2.1mm;width:1.5mm;height:1.5mm;border-radius:50%;background:${t.accent}}
  .reco{border:1.2px solid ${t.accent};border-radius:3mm;padding:3.5mm 4.5mm;background:${t.paper};font-size:9.6pt;margin:3mm 0 0;break-inside:avoid}
  .reco.change{border-color:${t.bad};background:${t.bad}0d} .reco.keep{border-color:${t.good};background:${t.good}0d}
  .reco b.h{display:block;font-size:7.6pt;letter-spacing:.18em;text-transform:uppercase;color:${t.accent};margin-bottom:1mm}
  .rem{display:grid;grid-template-columns:repeat(2,1fr);gap:3mm;margin-top:2mm}
  .rem .r{border:.7px solid ${t.accent}77;border-left:1.4mm solid ${t.accent};border-radius:2.5mm;padding:2.8mm 3.5mm;background:${t.paper};break-inside:avoid}
  .rem .r h4{margin:0 0 .8mm;font-size:9.8pt;color:${t.primary}} .rem .r p{margin:0;font-size:8.6pt;line-height:1.45;text-align:left}
  .months{display:grid;grid-template-columns:repeat(6,1fr);gap:2mm;margin-top:2mm}
  .months .m{border:.7px solid ${t.border};border-radius:2mm;padding:1.8mm 1mm;text-align:center;background:${t.paper};font-size:8pt}
  .months .m b{display:block;font-family:'Playfair Display',serif;font-size:15pt;color:${t.muted};line-height:1.1}
  .months .m.good{border-color:${t.good};background:${t.good}14} .months .m.good b{color:${t.good}}
  .months .m .y{font-size:6.8pt;color:${t.muted}}
  .sw{display:inline-flex;align-items:center;gap:1.4mm;margin:0 3mm 1.4mm 0;font-size:8.6pt}
  .sw i{width:4.2mm;height:4.2mm;border-radius:50%;border:.6px solid ${t.border};display:inline-block}
  .note{border:1px dashed ${t.accent};border-radius:3mm;padding:3mm 4mm;margin:5mm 0;font-size:9.4pt;break-inside:avoid;white-space:pre-line}
  .close{display:flex;justify-content:space-between;align-items:flex-end;gap:6mm;margin-top:7mm;break-inside:avoid}
  .close .q{font-family:'Playfair Display',serif;font-style:italic;font-size:12pt;color:${t.primary};flex:1}
  .close .sgn{text-align:center;font-size:8.4pt;min-width:55mm}.close .sgn .ln{border-top:.8px solid ${t.ink};margin-top:12mm;padding-top:1mm}
  .prof{display:grid;grid-template-columns:34mm 1fr;gap:6mm;align-items:center;break-inside:avoid;padding:3.5mm 5mm;border:1px solid ${t.accent}66;border-radius:4mm;background:linear-gradient(135deg,${t.soft},${t.paper})}
  .prof img{width:34mm;height:34mm;border-radius:50%;object-fit:cover;border:1.5px solid ${t.accent}}
  .prof h3{font-size:17pt;margin:0}.prof p{font-size:9.3pt;line-height:1.55;margin:1.5mm 0 0}
  .svc{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:2mm}
  .svc .s{border:.7px solid ${t.accent}77;border-radius:2.5mm;padding:2.8mm 3.5mm;background:${t.paper};break-inside:avoid}
  .svc .s h4{margin:0 0 .8mm;font-size:10pt;color:${t.primary}}
  .svc .s p{margin:0;font-size:8.3pt;line-height:1.45;text-align:left}
  .svc .s .why{margin-top:1.2mm;font-size:7.9pt;color:${t.accent};font-weight:600}
  .cta{display:grid;grid-template-columns:1fr 30mm 30mm;gap:5mm;align-items:center;margin-top:5mm;padding:4mm 5mm;border-radius:3mm;background:${t.primary};color:#fff;break-inside:avoid}
  .cta h4{margin:0 0 1mm;font-size:12pt;color:#fff}.cta .lead{font-size:8.6pt;opacity:.92;margin-bottom:1.5mm;line-height:1.45}
  .cta .ln{font-size:9.2pt;margin:.7mm 0}.cta .ln b{display:inline-block;min-width:20mm;font-size:7.4pt;letter-spacing:.12em;text-transform:uppercase;opacity:.85}
  .cta .qr{background:#fff;border-radius:2mm;padding:1.5mm;line-height:0}.cta .qr svg{width:100%;height:auto}
  .cta .cap{font-size:6.6pt;text-align:center;margin-top:1mm;line-height:1.25;color:#fff}
  .disc{font-size:7.4pt;color:${t.muted};margin-top:5mm;line-height:1.45;text-align:justify}
  :lang(hi) .kicker,:lang(hi) .meta b,:lang(hi) .nums .k,:lang(hi) .stat .k,:lang(hi) .numcard .tag,:lang(hi) .reco b.h{letter-spacing:0;text-transform:none}
  `;
}

function redesignCss(t: PdfTheme) {
  return `
  .tone-good{color:${t.good}} .tone-bad{color:${t.bad}} .tone-neu{color:${t.muted}}
  .digits .d.g{border-color:${t.good};background:${t.good}14} .digits .d.b{border-color:${t.bad};background:${t.bad}12}
  .dpl{display:flex;gap:1.8mm;justify-content:center;margin-top:1mm} .dpl span{width:11mm;text-align:center;font-size:6.6pt;color:${t.muted};line-height:1.2} .dpl .gap{width:2mm}
  .pmap{display:flex;justify-content:center;margin:1mm 0 0}
  .cnt{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin:0 0 4mm}
  .cnt .c{border-radius:3mm;padding:2.6mm 4mm;display:flex;align-items:center;gap:3mm;border:1px solid}
  .cnt .c b{font-family:'Playfair Display',serif;font-size:20pt;line-height:1}
  .cnt .c span{font-size:8.6pt;line-height:1.3}
  .cnt .g{border-color:${t.good}66;background:${t.good}10;color:${t.good}} .cnt .b{border-color:${t.bad}66;background:${t.bad}0d;color:${t.bad}} .cnt .n{border-color:${t.border}88;background:${t.soft};color:${t.ink}}
  .pts{font-family:'Playfair Display',serif;font-weight:700;font-size:11pt;white-space:nowrap}
  .pbar{height:2.4mm;border-radius:2mm;background:${t.soft};overflow:hidden;width:15mm;display:inline-block;vertical-align:middle;margin-left:2mm}
  .pbar i{display:block;height:100%}
  .tag4{display:inline-block;font-size:6.6pt;font-weight:600;padding:0 1.6mm;border-radius:2mm;background:${t.bad};color:#fff;margin-left:1mm;vertical-align:1px}
  .pc{display:grid;grid-template-columns:20mm 1fr;gap:0 4mm;border:.7px solid ${t.accent}77;border-left:1.6mm solid ${t.accent};border-radius:2.5mm;padding:3mm 4mm;background:${t.paper};margin-bottom:2.6mm;break-inside:avoid}
  .pc.bad{border-left-color:${t.bad}} .pc.good{border-left-color:${t.good}}
  .pc .pn{font-family:'Playfair Display',serif;font-weight:700;font-size:22pt;color:${t.primary};line-height:1;text-align:center}
  .pc .pn small{display:block;font-family:'Poppins','Noto Sans Devanagari',sans-serif;font-size:7pt;font-weight:600;margin-top:1.2mm}
  .pc h4{margin:0 0 .6mm;font-size:10pt;color:${t.primary};display:flex;justify-content:space-between;gap:3mm}
  .pc p{margin:0 0 .8mm;font-size:8.7pt;line-height:1.45;text-align:left}
  .pc .rm{font-size:8.6pt;background:${t.soft};border-radius:2mm;padding:1.4mm 2.4mm;margin-top:1mm}
  .pc .rm b{color:${t.primary}}
  .gcards{display:grid;grid-template-columns:repeat(2,1fr);gap:2.6mm}
  .gcards .pc{grid-template-columns:14mm 1fr;margin:0} .gcards .pn{font-size:17pt}
  .pros{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
  .pros .col{border-radius:3mm;padding:3.5mm 4mm;break-inside:avoid}
  .pros .col.p{background:${t.good}0f;border:1px solid ${t.good}55} .pros .col.c{background:${t.bad}0b;border:1px solid ${t.bad}44}
  .pros h3{font-size:12.5pt;margin:0 0 2mm;display:flex;align-items:center;gap:2mm}
  .pros .col.p h3{color:${t.good}} .pros .col.c h3{color:${t.bad}}
  .pros ul{list-style:none;margin:0;padding:0} .pros li{display:grid;grid-template-columns:5mm 1fr;gap:1.5mm;font-size:8.8pt;line-height:1.45;margin-bottom:1.8mm}
  .pros li i{font-style:normal;font-weight:700;width:4.4mm;height:4.4mm;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:7pt;color:#fff;margin-top:.5mm}
  .pros .p li i{background:${t.good}} .pros .c li i{background:${t.bad}}
  .pros li b{color:${t.primary}}
  .bw{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin-top:4mm}
  .ladder{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;margin:1mm 0 4mm}
  .ladder div{border:1px solid ${t.border}88;border-radius:2.5mm;padding:2.4mm 2mm;text-align:center;font-size:8.6pt;background:${t.paper};color:${t.muted}}
  .ladder div b{display:block;font-family:'Playfair Display',serif;font-size:13pt;color:${t.muted}}
  .ladder div.on{border:1.6px solid ${t.primary};background:${t.primary};color:#fff} .ladder div.on b{color:#fff}
  .numtab td{vertical-align:middle}
  .mini{display:inline-flex;gap:.8mm} .mini i{font-style:normal;width:5.6mm;height:6.6mm;border-radius:1.2mm;border:.6px solid ${t.accent}88;background:${t.soft};display:inline-flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-weight:700;font-size:10pt;color:${t.primary}}
  .mini i.new{background:${t.good}1c;border-color:${t.good};color:${t.good}} .mini .sp{width:1.4mm}
  .pr{display:grid;grid-template-columns:repeat(2,1fr);gap:3mm;margin-top:2mm}
  .pr .r{border:.7px solid ${t.accent}77;border-top:1.6mm solid ${t.accent};border-radius:2.5mm;padding:2.6mm 3.5mm;background:${t.paper};break-inside:avoid}
  .pr .r h4{margin:0 0 1mm;font-size:10.5pt;color:${t.primary};display:flex;align-items:center;gap:2mm}
  .pr .r h4 i{width:4mm;height:4mm;border-radius:50%;display:inline-block;border:.6px solid ${t.border}}
  .pr .r dl{display:grid;grid-template-columns:22mm 1fr;gap:.6mm 2mm;margin:0;font-size:8.4pt;line-height:1.4}
  .pr .r dt{color:${t.muted}} .pr .r dd{margin:0}
  .guide{border:1px solid ${t.accent}55;border-radius:3mm;padding:3mm 4.5mm;background:${t.soft};margin-top:3mm;break-inside:avoid}
  .guide .lst{columns:2;column-gap:6mm} .guide .lst li{font-size:8pt;line-height:1.4;break-inside:avoid;margin-bottom:1mm}
  .guide .kicker{margin-bottom:1mm}
  .areas{display:grid;gap:1.8mm;margin-top:2mm}
  .lg{display:flex;gap:5mm;font-size:7.8pt;color:${t.muted};justify-content:center;margin-top:1mm} .lg i{display:inline-block;width:3mm;height:3mm;border-radius:50%;margin-right:1mm;vertical-align:-.3mm}
  :lang(hi) .pc .pn small{letter-spacing:0}
  `;
}

/** Shared sheet styles (also used by the baby name report). */
export const reportSheetCss = (t: PdfTheme) => css(t);

const secHead = (n: number, title: string) => `<div class="sec-h"><div class="no">${n}</div><h2>${esc(title)}</h2></div>`;
const pl = (d: number, lang: Lang) => (lang === 'en' ? COMBO_PLANETS[d]?.en : COMBO_PLANETS[d]?.hi) ?? '';
const tone = (tp: string, t: PdfTheme) => (tp === 'good' ? t.good : tp === 'bad' ? t.bad : t.muted);

function bar(label: string, v: number, t: PdfTheme) {
  const x = Math.max(0, Math.min(100, Math.round(v)));
  return `<div class="bar"><span>${esc(label)}</span><div class="tr"><div class="fl" style="width:${Math.max(3, x)}%;background:${scoreColour(x, t)}"></div></div><span class="v">${x}</span></div>`;
}

function digitTiles(n: string, clsByIndex: Record<number, string> = {}, full = true, small = false) {
  const masked = `${n.slice(0, 2)}XXXXXX${n.slice(-2)}`;
  const shown = full ? n : masked;
  const tiles = shown.split('').map((c, i) => {
    const gap = i === 5 ? '<span class="gap"></span>' : '';
    const k = c === 'X' ? 'x' : (clsByIndex[i] ?? '');
    return `${gap}<span class="d ${k}">${c === 'X' ? '•' : esc(c)}</span>`;
  }).join('');
  return `<div class="digits${small ? ' sm' : ''}"><span class="cc">+91</span>${tiles}</div>`;
}

function miniNum(n: string, base?: string) {
  let out = '';
  for (let i = 0; i < n.length; i++) {
    if (i === 5) out += '<span class="sp"></span>';
    const isNew = base !== undefined && base[i] !== n[i];
    out += `<i class="${isNew ? 'new' : ''}">${esc(n[i])}</i>`;
  }
  return `<span class="mini">${out}</span>`;
}

function pairMapSvg(cm: MobileComboResult, lang: Lang, t: PdfTheme, full: boolean, w = 640) {
  const l = R_TXT[lang];
  const n = full ? cm.number : `${cm.number.slice(0, 2)}••••••${cm.number.slice(-2)}`;
  const step = w / 10.5;
  const x0 = step * 0.75;
  const cy = 70;
  const hgt = 140;
  const xs = Array.from({ length: 10 }, (_, i) => x0 + i * step + (i >= 5 ? step * 0.25 : 0));
  const out: string[] = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${hgt}" width="${Math.round(w * 0.92)}" height="${Math.round(hgt * 0.92)}">`];

  cm.pairs.forEach((p, i) => {
    const a = xs[i], b = xs[i + 1], mid = (a + b) / 2, up = i % 2 === 0;
    const col = tone(p.type, t);
    const yv = up ? cy - 50 : cy + 50;
    const yAnchor = cy + (up ? -14 : 14);
    out.push(`<path d="M${a.toFixed(1)} ${yAnchor} Q ${mid.toFixed(1)} ${yv} ${b.toFixed(1)} ${yAnchor}" fill="none" stroke="${col}" stroke-width="${p.type !== 'neutral' ? '2.4' : '1.3'}" stroke-dasharray="${p.type !== 'neutral' ? '0' : '3 3'}"/>`);
    const ty = up ? cy - 40 : cy + 47;
    const lab = full || i === 0 || i === 8 ? p.pair : '••';
    const pts = `${p.points > 0 ? '+' : ''}${p.points}`;
    out.push(`<text x="${mid.toFixed(1)}" y="${(ty - (up ? 8 : -2)).toFixed(1)}" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="13" fill="${col}">${esc(lab)}</text>`);
    out.push(`<text x="${mid.toFixed(1)}" y="${(ty + (up ? 4 : 14)).toFixed(1)}" text-anchor="middle" font-family="Poppins" font-weight="600" font-size="8.5" fill="${col}">${p.type !== 'neutral' ? pts : '0'}</text>`);
  });

  n.split('').forEach((d, i) => {
    const x = xs[i];
    out.push(`<circle cx="${x.toFixed(1)}" cy="${cy}" r="13" fill="${t.soft}" stroke="${t.accent}" stroke-width="1"/><text x="${x.toFixed(1)}" y="${cy + 5.5}" text-anchor="middle" font-family="Playfair Display" font-weight="700" font-size="16" fill="${t.primary}">${esc(d)}</text>`);
  });

  const ba = xs[6] - 16, bb = xs[9] + 16;
  out.push(`<rect x="${ba.toFixed(1)}" y="${cy - 22}" width="${(bb - ba).toFixed(1)}" height="44" rx="9" fill="none" stroke="${t.primary}" stroke-width=".8" stroke-dasharray="2 2"/>`);
  out.push(`<text x="${((ba + bb) / 2).toFixed(1)}" y="${hgt - 2}" text-anchor="middle" font-family="Poppins, 'Noto Sans Devanagari'" font-size="8" fill="${t.primary}">${esc(l.last4tag)}</text>`);
  out.push('</svg>');
  return out.join('');
}

function areaScores(cm: MobileComboResult) {
  return COMBO_AREAS.map((area) => {
    const g = cm.pairs.filter((p) => p.type === 'good' && area.good.has(p.key)).length;
    const b = cm.pairs.filter((p) => p.type === 'bad' && area.bad.has(p.key)).length;
    const b4 = cm.pairs.filter((p) => p.type === 'bad' && area.bad.has(p.key) && p.last4).length;
    const v = 60 + 12 * g - 16 * b - 6 * b4
      + (area.roots.has(cm.root) && cm.rootClass === 'good' ? 8 : 0)
      - (cm.rootClass === 'weak' && (area.key === 'money' || area.key === 'career') ? 8 : 0);
    return { key: area.key, en: area.en, hi: area.hi, score: Math.max(10, Math.min(100, v)), g, b };
  });
}

function prosCons(cm: MobileComboResult, lang: Lang) {
  const i = lang === 'en' ? 0 : 1;
  const l = R_TXT[lang];
  const pros: [string, string][] = [];
  const cons: [string, string][] = [];
  const rl = ROOT_LINES[cm.root];

  for (const p of [...cm.pairs].filter((x) => x.type === 'good').sort((a, b) => a.pos - b.pos)) {
    pros.push([p.pair, `${pl(p.a, lang)} + ${pl(p.b, lang)}: ${lang === 'en' ? p.en : p.hi}`]);
  }
  if (cm.rootClass === 'good' && rl) {
    pros.push([
      String(cm.root),
      lang === 'en'
        ? `Root ${cm.root} (${pl(cm.root, 'en')}) is a good root – ${rl.pros[0][0].toLowerCase()}`
        : `रूट ${cm.root} (${pl(cm.root, 'hi')}) शुभ है – ${rl.pros[0][1]}`,
    ]);
    for (const x of rl.pros.slice(1)) pros.push(['', x[i]]);
  } else if (rl) {
    pros.push([String(cm.root), rl.pros[0][i]]);
  }
  if (cm.compClass === 'good') {
    pros.push([String(cm.compound), lang === 'en' ? `Compound ${cm.compound} is a good compound.` : `कंपाउंड ${cm.compound} शुभ कंपाउंड है।`]);
  }
  if (cm.lastClass === 'good') {
    pros.push([
      String(cm.last),
      lang === 'en'
        ? `Last digit ${cm.last} (${pl(cm.last, lang)}) is a good closing energy for every call.`
        : `आख़िरी अंक ${cm.last} (${pl(cm.last, lang)}) हर बातचीत को शुभ ऊर्जा से ख़त्म करता है।`,
    ]);
  }
  const bdList: ['mulank' | 'bhagyank', number | null, ComboRelation | null][] = [
    ['mulank', cm.birth, cm.relBirth],
    ['bhagyank', cm.destiny, cm.relDestiny],
  ];
  for (const [k, num, rel] of bdList) {
    if (rel === 'friend' && num !== null) {
      const lab = l[k];
      pros.push([
        String(num),
        lang === 'en'
          ? `Root ${cm.root} is a friend of your ${lab} ${num} – the number supports you from within.`
          : `रूट ${cm.root} आपके ${lab} ${num} का मित्र है – यह नंबर आपको अंदर से सपोर्ट करता है।`,
      ]);
    }
  }
  if (cm.zeros === 0) {
    pros.push(['0', lang === 'en' ? 'No zero – the energy of every digit flows fully.' : 'कोई ज़ीरो नहीं – हर अंक की ऊर्जा पूरी तरह मिलती है।']);
  }

  for (const p of [...cm.pairs].filter((x) => x.type === 'bad').sort((a, b) => a.points - b.points)) {
    const extra = p.last4 ? (lang === 'en' ? ' (last 4 digits – strongest effect)' : ' (आख़िरी 4 अंक – सबसे ज़्यादा असर)') : '';
    cons.push([p.pair, `${pl(p.a, lang)} × ${pl(p.b, lang)}: ${lang === 'en' ? p.en : p.hi}${extra}`]);
  }
  if (cm.rootClass === 'weak' && rl) {
    cons.push([String(cm.root), (lang === 'en' ? `Root ${cm.root} is a weak root – ` : `रूट ${cm.root} कमज़ोर है – `) + rl.cons[0][i]]);
  }
  if (rl) {
    const slice = cm.rootClass === 'weak' ? rl.cons.slice(1, 2) : rl.cons.slice(0, 2);
    for (const x of slice) cons.push(['', x[i]]);
  }
  if (cm.compClass === 'bad') {
    cons.push([String(cm.compound), lang === 'en' ? `Compound ${cm.compound} is a bad compound.` : `कंपाउंड ${cm.compound} अशुभ है।`]);
  }
  if (cm.lastClass === 'bad') {
    cons.push([String(cm.last), lang === 'en' ? `Last digit ${cm.last} is a weak closing energy.` : `आख़िरी अंक ${cm.last} कमज़ोर समापन ऊर्जा देता है।`]);
  }
  for (const [k, num, rel] of bdList) {
    if (rel === 'enemy' && num !== null) {
      const lab = l[k];
      cons.push([
        String(num),
        lang === 'en'
          ? `Root ${cm.root} clashes with your ${lab} ${num} – results may not match effort.`
          : `रूट ${cm.root} आपके ${lab} ${num} से टकराता है – मेहनत के अनुसार फल नहीं मिलता।`,
      ]);
    }
  }
  if (cm.zeros >= 2) {
    cons.push(['0', lang === 'en' ? `${cm.zeros} zeros weaken the neighbouring digits.` : `${cm.zeros} ज़ीरो आसपास के अंकों की ऊर्जा कमज़ोर करते हैं।`]);
  }
  for (const rep of cm.repeats) {
    cons.push([
      String(rep.digit),
      lang === 'en'
        ? `Digit ${rep.digit} appears ${rep.count} times – ${pl(rep.digit, lang)} becomes too heavy.`
        : `अंक ${rep.digit} ${rep.count} बार है – ${pl(rep.digit, lang)} ज़रूरत से ज़्यादा भारी।`,
    ]);
  }
  for (const d of cm.missing.slice(0, 3)) {
    cons.push([String(d), `${lang === 'en' ? `Missing ${d}: ` : `${d} मिसिंग: `}${MISSING_TXT[d][i]}.`]);
  }
  return { pros, cons };
}

function digitNoteCombo(d: number, count: number, lang: Lang): string {
  const i = lang === 'en' ? 0 : 1;
  if (count === 0) {
    if (!d) return '–';
    return lang === 'en' ? `Missing – ${MISSING_TXT[d][0].toLowerCase()}` : `मिसिंग – ${MISSING_TXT[d][1]}`;
  }
  if (count >= 4) return lang === 'en' ? 'Too heavy' : 'बहुत भारी';
  if (count === 3) return lang === 'en' ? 'Strong' : 'मज़बूत';
  return i === 0 ? 'Normal' : 'सामान्य';
}

function groupPairs(ps: ComboPair[]): ComboPair[][] {
  const map = new Map<string, ComboPair[]>();
  for (const p of ps) {
    const arr = map.get(p.key) ?? [];
    arr.push(p);
    map.set(p.key, arr);
  }
  return [...map.values()].sort((a, b) => {
    const sa = a.reduce((s, x) => s + x.points, 0);
    const sb = b.reduce((s, x) => s + x.points, 0);
    return sa - sb || a[0].pos - b[0].pos;
  });
}

export function buildMobileReportHtml(r: MobileAdvancedResult, t: PdfTheme, b: Branding, o: MobileReportOptions, extras: MobileReportExtras = {}): string {
  const lang = o.lang;
  const i = lang === 'en' ? 0 : 1;
  const l = R_TXT[lang];
  const leg = LEGACY_L[lang];
  const contact = { ...DEFAULT_CONTACT, ...(extras.contact ?? {}) };
  const full = o.showFullNumber !== false;
  const cm = r.combo;
  const c = r.core;
  const isHouseExpert = (b.expertName || '').trim().toLowerCase() === (DEFAULT_BRANDING.expertName || '').trim().toLowerCase();
  const expert = o.preparedBy || b.expertName;
  const bh = c.bhagyank.master ? `${c.bhagyank.master}/${c.bhagyank.value}` : String(c.bhagyank.value);
  const clientName = titleCase(r.client.fullName);
  const good = cm.goodCombo;
  const adv = COMBO_ADVICE[cm.advice];
  const advTitle = adv.title[i];
  const advText = adv.text[i];

  const pairs = cm.pairs;
  const gp = pairs.filter((p) => p.type === 'good');
  const bp = pairs.filter((p) => p.type === 'bad');
  const np = pairs.filter((p) => p.type === 'neutral');

  const cls: Record<number, string> = {};
  for (const p of pairs) {
    for (const j of [p.pos - 1, p.pos]) {
      if (p.type === 'bad') cls[j] = 'b';
      else if (p.type === 'good' && cls[j] !== 'b') cls[j] = 'g';
    }
  }

  const disp = mobileDisplay(r, full);
  const eqn = `${full ? `${cm.digits.join(' + ')} = ` : ''}<b>${cm.total}</b>${cm.compound !== cm.total ? ` → <b>${cm.compound}</b>` : ''} → <b>${cm.root}</b> · ${esc(pl(cm.root, lang))}`;

  const relScoreOf = (rel: ComboRelation | null) => (rel === 'friend' ? 100 : rel === 'enemy' ? 15 : 60);
  const subBarVals = [
    Math.min(100, 40 + 12 * gp.length),
    Math.max(5, 100 - 22 * bp.length),
    Math.max(5, 100 - 45 * cm.nBad4),
    cm.rootClass === 'good' ? 100 : cm.rootClass === 'average' ? 60 : 20,
    Math.round((relScoreOf(cm.relBirth) + relScoreOf(cm.relDestiny)) / 2),
    Math.round((100 * ([cm.compClass !== 'bad', cm.lastClass !== 'bad', cm.repeats.length === 0, cm.zeros <= 1].filter(Boolean).length)) / 4),
  ];

  const verdictWord = good ? l.goodC : l.wrongC;
  const letterText = l.letter({
    num: disp,
    t: cm.total,
    r: cm.root,
    planet: pl(cm.root, lang),
    g: gp.length,
    n: np.length,
    b: bp.length,
    s: cm.score,
    verdict: lang === 'en' ? verdictWord.toLowerCase() : verdictWord,
    adv: lang === 'en' ? advTitle.toLowerCase() : advTitle,
  });
  const secs = l.secs;
  const pillCls = (x: string) => (x === 'good' || x === 'friend' ? 'positive' : x === 'bad' || x === 'weak' || x === 'enemy' ? 'bad' : 'neutral');

  // ---------- Summary ----------
  const summary = `
  <div class="kicker">${esc(l.sub)}</div><h1 class="ttl">${esc(l.summary)}</h1>
  <div class="meta">
    <div><b>${esc(l.client)}</b>${esc(clientName)}</div>
    <div><b>${esc(l.dob)}</b>${esc(dobText(r.client.dob))}</div>
    <div><b>${esc(l.date)}</b>${esc(fmtDate(r.asOf, lang))}</div>
    <div><b>${esc(l.mobile)}</b>${esc(disp)}</div>
    <div><b>${esc(l.mb)}</b>${c.moolank.value} · ${esc(bh)}</div>
    <div><b>${esc(l.score)}</b>${cm.score}/100 · ${esc(verdictWord)}</div>
  </div>
  <div class="numcard"><span class="tag">${esc(l.mobile)}</span>${digitTiles(cm.number, cls, full)}<div class="eqn">${eqn}</div></div>
  <div class="dash"><div class="center">${ringSvg(cm.score, t, l.score, 150)}</div>
    <div class="verdict"><div class="kicker" style="margin-bottom:.5mm;color:${good ? t.good : t.bad}">${esc(verdictWord)} · ${esc(advTitle)}</div><h2>${esc(good ? l.verdictGood : l.verdictWrong)}</h2>
      <div class="bars">${l.bars.map((lbl, idx) => bar(lbl, subBarVals[idx], t)).join('')}</div></div></div>
  <div class="letter"><div class="sal">${esc(l.dear(firstName(r.client.fullName)))}</div>${esc(letterText)}<div class="sgn">${esc(expert)}</div></div>
  <div class="kicker" style="margin-top:3.5mm">${esc(l.inside)}</div>
  <ol class="toc">${secs.map((x, idx) => `<li><b>${idx + 1}</b><span>${esc(x)}</span></li>`).join('')}</ol>
  <div class="guide"><div class="kicker">${esc(l.guideH)}</div><ul class="lst">${l.guide.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>`;

  // ---------- 1. Decoded ----------
  const counts = cm.counts;
  const relPill = (rel: ComboRelation) => `<span class="pill ${rel === 'friend' ? 'positive' : rel === 'enemy' ? 'watch' : 'neutral'}">${esc(l.rel[rel])}</span>`;
  const digitRows = Array.from({ length: 10 }, (_, d) => {
    const cnt = counts[d] ?? 0;
    const relM = d === 0 ? '–' : relPill(comboRelation(d, c.moolank.value));
    const relB = d === 0 ? '–' : relPill(comboRelation(d, c.bhagyank.value));
    return `<tr${cnt ? '' : ' style="opacity:.5"'}><td class="big">${d}</td><td>${esc(pl(d, lang))}</td><td><b>${cnt}</b></td><td>${relM}</td><td>${relB}</td><td class="small">${esc(digitNoteCombo(d, cnt, lang))}</td></tr>`;
  }).join('');
  const rl = ROOT_LINES[cm.root];
  const dplRow = cm.number.split('').map((ch, k) => `${k === 5 ? '<span class="gap"></span>' : ''}<span>${esc(full || k < 2 || k >= 8 ? pl(Number(ch), lang) : '•')}</span>`).join('');
  const s1 = `<section class="page">${secHead(1, secs[0])}<p class="intro">${esc(l.s1d)}</p>
    <div class="numcard"><span class="tag">${esc(l.mobile)}</span>${digitTiles(cm.number, {}, full)}
      <div class="dpl">${dplRow}</div>
      <div class="eqn">${eqn}</div></div>
    <div class="three">
      <div class="stat"><div class="k">${esc(l.total)} · ${esc(l.compound)}</div><div class="v">${cm.total}${cm.compound === cm.total ? '' : ` → ${cm.compound}`}</div><div class="s"><span class="pill ${pillCls(cm.compClass)}">${esc(l.cls[cm.compClass])}</span></div></div>
      <div class="stat"><div class="k">${esc(l.root)}</div><div class="v">${cm.root} · ${esc(pl(cm.root, lang))}</div><div class="s"><span class="pill ${pillCls(cm.rootClass)}">${esc(l.cls[cm.rootClass])}</span></div></div>
      <div class="stat"><div class="k">${esc(l.lastd)}</div><div class="v">${cm.last} · ${esc(pl(cm.last, lang))}</div><div class="s"><span class="pill ${pillCls(cm.lastClass)}">${esc(l.cls[cm.lastClass])}</span></div></div>
    </div>
    <div class="box advice"><div class="bt">${esc(l.meaning)} – ${cm.root} · ${esc(rl ? rl.title[i] : '')}</div><p>${esc(rl ? `${rl.pros.slice(0, 2).map((x) => x[i]).join(' ')} ${rl.cons[0]?.[i] ?? ''}` : '')}</p></div>
    <h3 class="sub">${esc(l.dobmatch)}</h3>
    <div class="two">
      <div class="stat"><div class="k">${esc(l.mulank)} ${c.moolank.value}</div><div class="s">${esc(l.rootvs(cm.root, l.mulank, c.moolank.value))}: <span class="pill ${pillCls(cm.relBirth ?? 'neutral')}">${esc(l.rel[cm.relBirth ?? 'neutral'])}</span></div></div>
      <div class="stat"><div class="k">${esc(l.bhagyank)} ${c.bhagyank.value}</div><div class="s">${esc(l.rootvs(cm.root, l.bhagyank, c.bhagyank.value))}: <span class="pill ${pillCls(cm.relDestiny ?? 'neutral')}">${esc(l.rel[cm.relDestiny ?? 'neutral'])}</span></div></div>
    </div>
    <h3 class="sub">${esc(l.digit)} · ${esc(l.planet)}</h3>
    <table class="ftab"><thead><tr><th>${esc(l.digit)}</th><th>${esc(l.planet)}</th><th>${esc(l.times)}</th><th>${esc(l.mulank)}</th><th>${esc(l.bhagyank)}</th><th>${esc(l.noteCol)}</th></tr></thead><tbody>${digitRows}</tbody></table>
  </section>`;

  // ---------- 2. Good & bad combinations – score-wise ----------
  const ranked = [...pairs].sort((a, b) => b.points - a.points || a.pos - b.pos);
  const prow = (k: number, p: ComboPair) => {
    const pts = p.points;
    const col = tone(p.type, t);
    const width = Math.min(100, Math.abs(pts) * 4);
    const nat = p.type === 'good' ? ['positive', l.goodN] : p.type === 'bad' ? ['bad', l.badN] : ['neutral', l.neuN];
    const pTxt = full || p.pos === 1 || p.pos === 9 ? p.pair : '••';
    return `<tr>
      <td class="big" style="color:${t.muted}">${k}</td>
      <td class="big" style="color:${col};font-size:13pt;white-space:nowrap">${esc(pTxt)}${p.last4 && p.type === 'bad' ? `<span class="tag4">${esc(l.last4tag)}</span>` : ''}</td>
      <td>${p.pos}–${p.pos + 1}</td>
      <td>${esc(pl(p.a, lang))} + ${esc(pl(p.b, lang))}</td>
      <td><span class="pill ${nat[0]}">${esc(nat[1])}</span></td>
      <td style="white-space:nowrap"><span class="pts" style="color:${col}">${pts > 0 ? '+' : ''}${pts}</span>${pts ? `<span class="pbar"><i style="width:${width}%;background:${col}"></i></span>` : ''}</td>
      <td class="small">${esc(lang === 'en' ? p.en : p.hi)}</td>
    </tr>`;
  };
  const badPtsSum = bp.reduce((s, p) => s + p.points, 0);
  const s2 = `<section class="page">${secHead(2, secs[1])}<p class="intro">${esc(l.s2d)}</p>
    <div class="numcard" style="padding:4mm 3mm 2mm"><span class="tag">${esc(l.pairmap)}</span><div class="pmap">${pairMapSvg(cm, lang, t, full)}</div>
      <div class="lg"><span><i style="background:${t.good}"></i>${esc(l.goodN)} +8</span><span><i style="background:${t.bad}"></i>${esc(l.badN)} −15 / −25 (${esc(l.last4tag)})</span><span><i style="background:${t.muted}"></i>${esc(l.neuN)} 0</span></div></div>
    <div class="cnt">
      <div class="c g"><b>${gp.length}</b><span>${esc(l.goodH)}<br><b style="font-size:10pt">+${8 * gp.length}</b></span></div>
      <div class="c n"><b>${np.length}</b><span>${esc(l.neuH)}<br><b style="font-size:10pt">0</b></span></div>
      <div class="c b"><b>${bp.length}</b><span>${esc(l.badH)}<br><b style="font-size:10pt">${badPtsSum}</b></span></div>
    </div>
    <table class="ftab"><thead><tr><th>${esc(l.rank)}</th><th>${esc(l.pair)}</th><th>${esc(l.pos)}</th><th>${esc(l.planets)}</th><th>${esc(l.nature)}</th><th>${esc(l.points)}</th><th>${esc(l.effect)}</th></tr></thead>
    <tbody>${ranked.map((p, k) => prow(k + 1, p)).join('')}</tbody></table>
  </section>`;

  // ---------- 3. Bad combinations & remedies (+ good strengths) ----------
  const posl = (xs: ComboPair[]) => xs.map((p) => `${p.pos}–${p.pos + 1}`).join(', ');
  const badCards = groupPairs(bp).map((xs) => {
    const ptsSum = xs.reduce((s, x) => s + x.points, 0);
    const hasLast4 = xs.some((x) => x.last4);
    return `<div class="pc bad"><div class="pn" style="color:${t.bad}">${esc(xs[0].pair)}<small style="color:${t.bad}">${ptsSum}${xs.length > 1 ? ` · ×${xs.length}` : ''}</small></div><div>
      <h4><span>${esc(pl(xs[0].a, lang))} × ${esc(pl(xs[0].b, lang))}${hasLast4 ? `<span class="tag4">${esc(l.last4tag)}</span>` : ''}</span><span class="small muted">${esc(l.pos)} ${esc(posl(xs))}</span></h4>
      <p><b>${esc(l.feel)}:</b> ${esc(lang === 'en' ? xs[0].en : xs[0].hi)}</p>
      <div class="rm"><b>${esc(l.remedy)}:</b> ${esc(lang === 'en' ? xs[0].remEn : xs[0].remHi)}</div></div></div>`;
  }).join('');

  const goodCards = groupPairs(gp).sort((a, b) => a[0].pos - b[0].pos).map((xs) => {
    const ptsSum = xs.reduce((s, x) => s + x.points, 0);
    return `<div class="pc good"><div class="pn" style="color:${t.good}">${esc(xs[0].pair)}<small style="color:${t.good}">+${ptsSum}${xs.length > 1 ? ` · ×${xs.length}` : ''}</small></div><div>
      <h4><span>${esc(pl(xs[0].a, lang))} + ${esc(pl(xs[0].b, lang))}</span></h4><p>${esc(lang === 'en' ? xs[0].en : xs[0].hi)}</p></div></div>`;
  }).join('');

  const s3 = `<section class="page">${secHead(3, secs[2])}<p class="intro">${esc(l.s3d)}</p>
    <h3 class="sub" style="margin-top:0;color:${t.bad}">${esc(l.badH)} (${bp.length})</h3>
    ${bp.length ? badCards : `<div class="box strength"><div class="bt">${esc(l.strength)}</div><p>${esc(l.noBad)}</p></div>`}
    ${bp.length ? `<div class="box watch"><div class="bt">${esc(l.ask)}</div><p>${esc(l.askQ)}</p></div>` : ''}
    ${gp.length ? `<h3 class="sub" style="color:${t.good}">${esc(l.goodH)} (${gp.length})</h3><div class="gcards">${goodCards}</div>` : ''}
    ${np.length ? `<p class="small muted" style="margin-top:3mm"><b>${esc(l.neuH)} (${np.length}):</b> ${esc(np.map((p) => (full ? p.pair : '••')).join(', '))} – ${esc(l.neuNote)}</p>` : ''}
  </section>`;

  // ---------- 4. Pros & cons ----------
  const { pros, cons } = prosCons(cm, lang);
  const liItems = (xs: [string, string][], ic: string) => xs.map(([k, v]) => `<li><i>${ic}</i><span>${k ? `<b>${esc(k)}</b> · ` : ''}${esc(v)}</span></li>`).join('');
  const areas = areaScores(cm);
  const bestPair = gp.length ? [...gp].sort((a, b) => Number(b.last4) - Number(a.last4) || a.pos - b.pos)[0] : null;
  const worstPair = bp.length ? [...bp].sort((a, b) => a.points - b.points || a.pos - b.pos)[0] : null;
  let bs = bestPair
    ? `${bestPair.pair} – ${lang === 'en' ? bestPair.en : bestPair.hi}`
    : (rl ? `${l.root} ${cm.root} – ${rl.pros[0][i]}` : '–');
  if (cm.lastClass === 'good' && !cm.nBad4) {
    bs += lang === 'en' ? `; last digit ${cm.last} closes every call well.` : `; आख़िरी अंक ${cm.last} हर बात को अच्छे से पूरा करता है।`;
  }
  const bw = worstPair
    ? `${worstPair.pair} – ${lang === 'en' ? worstPair.en : worstPair.hi}${worstPair.last4 ? (lang === 'en' ? ' (in the last 4 digits)' : ' (आख़िरी 4 अंकों में)') : ''}`
    : l.none;
  const s4 = `<section class="page">${secHead(4, secs[3])}<p class="intro">${esc(l.s4d)}</p>
    <div class="pros"><div class="col p"><h3>✓ ${esc(l.pros)}</h3><ul>${liItems(pros, '✓')}</ul></div>
      <div class="col c"><h3>! ${esc(l.cons)}</h3><ul>${cons.length ? liItems(cons, '!') : `<li><i>✓</i><span>${esc(l.none)}</span></li>`}</ul></div></div>
    <div class="bw"><div class="box strength" style="margin:0"><div class="bt">${esc(l.bigS)}</div><p>${esc(bs)}</p></div>
      <div class="box watch" style="margin:0"><div class="bt">${esc(l.bigW)}</div><p>${esc(bw)}</p></div></div>
    <h3 class="sub">${esc(l.areas)}</h3>
    <div class="areas">${areas.map((a) => bar(lang === 'en' ? a.en : a.hi, a.score, t)).join('')}</div>
  </section>`;

  // ---------- 5. Score card & checklist ----------
  const stepRows = cm.steps.map((s, k) => {
    const col = k === 0 ? t.ink : s.points > 0 ? t.good : s.points < 0 ? t.bad : t.muted;
    return `<tr><td>${esc(lang === 'en' ? s.en : s.hi)}</td><td style="text-align:right;font-weight:700;color:${col}">${k > 0 && s.points > 0 ? '+' : ''}${s.points}</td></tr>`;
  }).join('');
  let extraRows = '';
  if (cm.raw !== cm.scoreBeforeCap) {
    extraRows += `<tr><td class="small muted">${lang === 'en' ? 'Kept within 5–98' : '5–98 के बीच रखा गया'} (${cm.raw} → ${cm.scoreBeforeCap})</td><td></td></tr>`;
  }
  if (cm.score !== cm.scoreBeforeCap) {
    extraRows += `<tr><td class="small muted">${lang === 'en' ? 'Wrong combination – capped at 55' : 'ग़लत कॉम्बिनेशन – अधिकतम 55'}</td><td></td></tr>`;
  }
  const chks = cm.checks.map((ch) => `<div class="chk ${ch.ok ? 'pass' : 'fail'}"><span class="ic">${ch.ok ? '✓' : '✕'}</span><div><h4>${esc(lang === 'en' ? ch.en : ch.hi)}</h4></div><span class="pill ${ch.ok ? 'positive' : 'bad'}">${esc(ch.ok ? l.passW : l.failW)}</span></div>`).join('');
  const s5 = `<section class="page">${secHead(5, secs[4])}<p class="intro">${esc(l.s5d)}</p>
    <div class="row" style="align-items:flex-start;gap:7mm">
      <div style="flex:0 0 84mm"><table class="ftab"><thead><tr><th>${esc(l.rule)}</th><th style="text-align:right">${esc(l.points)}</th></tr></thead><tbody>
        ${stepRows}${extraRows}<tr><td><b>${esc(l.final)}</b></td><td style="text-align:right" class="big">${cm.score}</td></tr></tbody></table>
        <div class="center" style="margin-top:4mm">${ringSvg(cm.score, t, good ? l.goodC : l.wrongC, 130)}</div></div>
      <div style="flex:1"><div class="kicker" style="margin-bottom:2mm">${esc(l.checklist)}</div>${chks}
        ${good ? '' : `<div class="box watch" style="margin-top:3mm"><div class="bt">${esc(l.wrongC)}</div><p>${esc(l.capNote)}</p></div>`}
        <div class="kicker" style="margin:4mm 0 1.5mm">${esc(l.bands)}</div>
        <div class="chk pass" style="${cm.score >= 75 && good ? '' : 'opacity:.55'}"><span class="ic">✓</span><div><h4>${esc(l.band1)}</h4></div><span></span></div>
        <div class="chk warn" style="${cm.score >= 60 && cm.score < 75 && good ? '' : 'opacity:.55'}"><span class="ic">!</span><div><h4>${esc(l.band2)}</h4></div><span></span></div>
        <div class="chk fail" style="${!good ? '' : 'opacity:.55'}"><span class="ic">✕</span><div><h4>${esc(l.band3)}</h4></div><span></span></div>
      </div></div>
  </section>`;

  // ---------- 6. Technical checks & missing digits ----------
  const lo = [[4, 9, 2], [3, 5, 7], [8, 1, 6]];
  const gridCells = lo.flat().map((d) => {
    const cnt = counts[d] ?? 0;
    return `<div style="border:.8px solid ${t.accent};background:${cnt ? t.soft : '#fff'};height:20mm;display:flex;flex-direction:column;align-items:center;justify-content:center">
      <span style="font-family:'Playfair Display',serif;font-weight:700;font-size:${cnt < 3 ? 15 : 12}pt;color:${cnt ? t.primary : t.muted}">${cnt ? String(d).repeat(cnt) : '–'}</span>
      <span style="font-size:6.8pt;color:${t.muted}">${esc(pl(d, lang))}${cnt ? '' : ` · ${d}`}</span></div>`;
  }).join('');
  const missRows = cm.missing.map((d) => `<tr><td class="big">${d}</td><td>${esc(pl(d, lang))}</td><td class="small">${esc(MISSING_TXT[d][i])}</td></tr>`).join('');
  const s6 = `<section class="page">${secHead(6, secs[5])}<p class="intro">${esc(l.s6d)}</p>
    <div class="two">
      <div class="stat"><div class="k">${esc(l.compound)}</div><div class="v">${cm.compound} <span class="pill ${pillCls(cm.compClass)}" style="vertical-align:4px">${esc(l.cls[cm.compClass])}</span></div><div class="s small">${esc(l.cmpGood)}<br>${esc(l.cmpBad)}</div></div>
      <div class="stat"><div class="k">${esc(l.lastd)}</div><div class="v">${cm.last} <span class="pill ${pillCls(cm.lastClass)}" style="vertical-align:4px">${esc(l.cls[cm.lastClass])}</span></div><div class="s small">${esc(l.lastRule)}</div></div>
      <div class="stat"><div class="k">${esc(l.repeatsH)}</div><div class="v">${esc(cm.repeats.map((x) => `${x.digit}×${x.count}`).join(', ') || '–')}</div><div class="s small">${esc(l.repRule)}</div></div>
      <div class="stat"><div class="k">${esc(l.zerosH)}</div><div class="v">${cm.zeros}</div><div class="s small">${esc(l.zeroRule)}</div></div>
    </div>
    <h3 class="sub">${esc(l.missingH)}</h3>
    <div class="row" style="align-items:flex-start"><div style="flex:0 0 66mm"><div style="display:grid;grid-template-columns:repeat(3,1fr);border-radius:2mm;overflow:hidden">${gridCells}</div></div>
      <div>${cm.missing.length ? `<table class="ftab"><thead><tr><th>${esc(l.digit)}</th><th>${esc(l.planet)}</th><th>${esc(l.effect)}</th></tr></thead><tbody>${missRows}</tbody></table>` : `<div class="box strength"><p>${esc(l.none)}</p></div>`}</div></div>
  </section>`;

  // ---------- 7. Remedies & activation ----------
  const firstDay = cm.remedyPlanets.length ? PLANET_REMEDY[cm.remedyPlanets[0]].day[i] : '';
  const prCards = cm.remedyPlanets.map((d) => {
    const pr = PLANET_REMEDY[d];
    return `<div class="r"><h4><i style="background:${REMEDY_PLANET_HEX[d]}"></i>${d} · ${esc(pl(d, lang))}</h4><dl>
      <dt>${esc(l.mantra)}</dt><dd><b>${esc(pr.mantra)}</b></dd>
      <dt>${esc(l.day)}</dt><dd>${esc(pr.day[i])}</dd>
      <dt>${esc(l.colour)}</dt><dd>${esc(pr.colour[i])}</dd>
      <dt>${esc(l.daan)}</dt><dd>${esc(pr.daan[i])}</dd>
      <dt>${esc(l.act)}</dt><dd>${esc(pr.act[i])}</dd>
      <dt>${esc(l.gem)}</dt><dd>${esc(pr.gem[i])}*</dd></dl></div>`;
  }).join('');
  const cov = cm.birth && cm.birth !== 4 && cm.birth !== 8 ? cm.birth : 5;
  const covCol = lang === 'en' ? PLANET_REMEDY[cov].colour[0].toLowerCase() : PLANET_REMEDY[cov].colour[1];
  const s7 = `<section class="page">${secHead(7, secs[6])}<p class="intro">${esc(l.s7d)}</p>
    <div class="reco ${cm.advice === 'keep' ? 'keep' : cm.advice === 'change' ? 'change' : ''}"><b class="h">${esc(l.yourAdvice)} · ${esc(advTitle)} (${cm.score}/100)</b>${esc(advText)}</div>
    <h3 class="sub">${esc(l.planetRem)}</h3><div class="pr">${prCards}</div>
    <p class="small muted" style="margin-top:1.5mm">* ${esc(l.gemNote)}</p>
    <div class="rem" style="margin-top:3mm">
      <div class="r"><h4>${esc(l.coverH)}</h4><p>${esc(l.coverD(covCol, pl(cov, lang)))}</p></div>
      <div class="r"><h4>${esc(l.days40H)}</h4><p>${esc(l.days40D(firstDay))}</p></div>
      <div class="r" style="grid-column:span 2"><h4>${esc(l.secondH)}</h4><p>${esc(l.secondD)}</p></div>
    </div>
    ${o.questions?.length ? qaHtml(o.questions, lang, { primary: t.primary, accent: t.accent, soft: t.soft, newPage: true }) : ''}
    ${o.expertNote ? `<div class="note"><b>${esc(l.expertNote)}:</b> ${esc(o.expertNote)}</div>` : ''}
  </section>`;

  // ---------- 8. Improvement guide & lucky numbers ----------
  const ladderOrder: ('keep' | 'keep_remedies' | 'modify' | 'change')[] = ['keep', 'keep_remedies', 'modify', 'change'];
  const ladder = ladderOrder.map((ord, k) => `<div class="${ord === cm.advice ? 'on' : ''}"><b>${k + 1}</b>${esc(l.ladder[k])}</div>`).join('');
  const curRow = `<tr style="background:${t.primary}10"><td>${miniNum(full ? cm.number : `${cm.number.slice(0, 2)}••••••${cm.number.slice(-2)}`)} <span class="pill cur">${esc(l.now)}</span></td><td>${cm.total} → ${cm.root} · ${esc(pl(cm.root, lang))}</td><td><b style="color:${scoreColour(cm.score, t)};font-size:11pt">${cm.score}</b></td><td></td></tr>`;
  const endRows = cm.endings.map((e, k) => `<tr${k === 0 ? ` style="background:${t.accent}1a"` : ''}><td>${miniNum(e.number, cm.number)}</td><td>${e.total} → ${e.root} · ${esc(pl(e.root, lang))}</td><td><b style="color:${scoreColour(e.score, t)};font-size:11pt">${e.score}</b></td><td>${k === 0 ? `<span class="pill rec">${esc(l.best)}</span>` : ''}</td></tr>`).join('');
  const patRows = cm.patterns.map((p) => `<tr><td>${miniNum(p.number)}</td><td>${p.total} → ${p.root} · ${esc(pl(p.root, lang))}</td><td>${p.nGood}/9</td><td><b style="color:${scoreColour(p.score, t)};font-size:11pt">${p.score}</b></td></tr>`).join('');
  const cmpHtml = r.comparison.length > 1
    ? `<h3 class="sub">${esc(l.compareH)}</h3><p class="intro" style="margin-bottom:2mm">${esc(l.compareD)}</p>
      <table class="ftab flow"><thead><tr><th>${esc(l.mobile)}</th><th>${esc(l.total)}</th><th>${esc(l.mulank)}</th><th>${esc(l.bhagyank)}</th><th>${esc(l.issues)}</th><th>${esc(l.scoreH)}</th><th>${esc(l.verdictH)}</th></tr></thead><tbody>
      ${r.comparison.map((x) => `<tr${x.best ? ` style="background:${t.accent}1a"` : ''}><td><b>${esc(full || !x.current ? x.number : x.masked)}</b> ${x.current ? `<span class="pill cur">${esc(l.current)}</span>` : ''}${x.best ? ` <span class="pill rec">${esc(l.best)}</span>` : ''}</td>
        <td>${x.totalSum}${x.compound !== x.totalSum ? `→${x.compound}` : ''}→${x.single} <span class="pill ${x.category === 'favourable' ? 'positive' : x.category === 'unfavourable' ? 'watch' : 'neutral'}">${esc(catText(x.category, leg))}</span></td><td><span class="pill ${x.relM === 'friend' ? 'positive' : x.relM === 'enemy' ? 'watch' : 'neutral'}">${esc(relText(x.relM, leg))}</span></td><td><span class="pill ${x.relB === 'friend' ? 'positive' : x.relB === 'enemy' ? 'watch' : 'neutral'}">${esc(relText(x.relB, leg))}</span></td><td>${x.malefic}</td><td><b style="color:${scoreColour(x.score, t)};font-size:11pt">${x.score}</b></td><td><span class="pill ${x.goodCombo ? 'positive' : 'bad'}">${esc(x.goodCombo ? l.goodC : l.wrongC)}</span></td></tr>`).join('')}
      </tbody></table>${r.invalidAlternates.length ? `<p class="small muted" style="margin-top:1.5mm">${esc(l.invalid)}: ${esc(r.invalidAlternates.join(', '))}</p>` : ''}`
    : '';
  const s8 = `<section class="page">${secHead(8, secs[7])}<p class="intro">${esc(l.s8d)}</p>
    <div class="ladder">${ladder}</div>
    ${cm.endings.length ? `<h3 class="sub" style="margin-top:0">${esc(l.endingsH)}</h3><p class="intro" style="margin-bottom:1.5mm">${esc(l.endingsD)}</p><table class="ftab numtab"><thead><tr><th>${esc(l.mobile)}</th><th>${esc(l.total)}</th><th>${esc(l.newscore)}</th><th></th></tr></thead><tbody>${curRow}${endRows}</tbody></table>` : ''}
    <h3 class="sub">${esc(l.patternsH)}</h3><p class="intro" style="margin-bottom:1.5mm">${esc(l.patternsD)}</p>
    <table class="ftab numtab"><thead><tr><th>${esc(l.mobile)}</th><th>${esc(l.total)}</th><th>${esc(l.goodH)}</th><th>${esc(l.newscore)}</th></tr></thead><tbody>${patRows}</tbody></table>
    ${cmpHtml}
    <div class="box advice" style="margin-top:4mm"><div class="bt">${esc(l.rulesH)}</div><ul class="lst" style="margin-top:1mm">${l.rules.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </section>`;

  // ---------- 9. About + services + CTA ----------
  const photo = b.photoDataUrl ? `<img src="${esc(b.photoDataUrl)}" alt="">` : monogram(b.expertName, t, 140);
  const bio = contact.bio?.trim() || (isHouseExpert ? l.bioDefault(b.expertName) : l.bioOther(b.expertName));
  const why = (code: string) => (code === 'SVC_MOBILE_NUMBER' ? l.whyMobile : code === 'SVC_NAME_CORRECTION' ? l.whyName(c.bhagyank.value) : code === 'SVC_PERSONAL_YEAR' ? l.whyYear(c.personalYear.number) : '');
  const site = (contact.website || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const s9 = `<section class="page">${secHead(9, secs[8])}
    <div class="prof">${photo}<div><h3>${esc(b.expertName)}</h3><div class="small muted">${esc(b.expertTitle || l.expertSubtitle)}</div><p>${esc(bio)}</p></div></div>
    ${servicesCtaHtml({ lang, theme: t, branding: b, contact, recommend: CTA_SERVICES, why, noProfile: true, noContactBox: true, preparedBy: expert })}
    <div class="cta"><div><h4>${esc(l.ctaH)}</h4><div class="lead">${esc(l.ctaD)}</div>
        ${contact.telegram ? `<div class="ln"><b>${esc(l.telegram)}</b>${esc(contact.telegram)}</div>` : ''}
        ${site ? `<div class="ln"><b>${esc(l.website)}</b>${esc(site)}</div>` : ''}</div>
      ${extras.qrWhatsapp ? `<div><div class="qr">${extras.qrWhatsapp}</div><div class="cap">${esc(l.scanTg)}</div></div>` : '<div></div>'}
      ${extras.qrWebsite ? `<div><div class="qr">${extras.qrWebsite}</div><div class="cap">${esc(l.scanWeb)}</div></div>` : '<div></div>'}
    </div>
    <div class="close" style="margin-top:5mm"><div class="q">“${esc(l.closing)}”</div><div class="sgn">${b.signatureDataUrl ? `<img src="${esc(b.signatureDataUrl)}" style="max-height:14mm;display:block;margin:0 auto -10mm">` : ''}<div class="ln">${esc(expert)}<br><span class="muted">${esc(b.brandName)}</span></div></div></div>
    <p class="disc">${esc(l.disclaimer)} <b>${esc(l.madeLine(expert))}.</b></p>
  </section>`;

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${baseCss(t, lang)}${css(t)}${redesignCss(t)}${servicesCss(t)}</style></head><body>${summary}${s1}${s2}${s3}${s4}${s5}${s6}${s7}${s8}${s9}</body></html>`;
}

/** Full-page cover – Royal Gold & Maroon / selected theme design with combination-analysis kicker. */
export function buildMobileCoverHtml(r: MobileAdvancedResult, t: PdfTheme, b: Branding, o: MobileReportOptions, contact: ReportContact = DEFAULT_CONTACT): string {
  const lang = o.lang;
  const l = R_TXT[lang];
  const w = brandWordmark(b.brandName || 'mynumerologist.com');
  const house = (b.expertName || '').trim().toLowerCase() === (DEFAULT_BRANDING.expertName || '').trim().toLowerCase();
  const full = o.showFullNumber !== false;
  const photo = b.photoDataUrl ? `<img class="pf-img" src="${esc(b.photoDataUrl)}" alt="">` : `<div class="pf-img pf-mono">${monogram(b.expertName, t, 150, true)}</div>`;
  const site = (contact.website || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  const bh = r.core.bhagyank.master ? `${r.core.bhagyank.master}/${r.core.bhagyank.value}` : String(r.core.bhagyank.value);
  const facts: [string, string][] = [[l.dob, dobText(r.client.dob)], [l.date, fmtDate(r.asOf, lang)], [l.mb, `${r.core.moolank.value} · ${bh}`]];
  const n = full ? r.mobile.number : r.mobile.masked;
  const ink = t.coverInk, acc = t.coverAccent;
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><style>${baseCss(t, lang)}
  @page{size:A4;margin:0}
  html,body{width:210mm;height:297mm;overflow:hidden;margin:0}
  .sc{position:relative;width:210mm;height:297mm;overflow:hidden;background:${t.coverBg};color:${ink};box-sizing:border-box;padding:17mm 18mm 14mm;display:flex;flex-direction:column;align-items:center;text-align:center}
  .sc .f1{position:absolute;inset:7mm;border:1.2px solid ${acc}aa;border-radius:2mm}
  .sc .f2{position:absolute;inset:9.5mm;border:.5px solid ${acc}66;border-radius:1.5mm}
  .sc .corner{position:absolute;width:9mm;height:9mm;border:1.6px solid ${acc}}
  .sc .c1{top:5mm;left:5mm;border-right:none;border-bottom:none}.sc .c2{top:5mm;right:5mm;border-left:none;border-bottom:none}.sc .c3{bottom:5mm;left:5mm;border-right:none;border-top:none}.sc .c4{bottom:5mm;right:5mm;border-left:none;border-top:none}
  .sc .md{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%)}
  .wm{position:relative;line-height:1;white-space:nowrap;display:flex;align-items:baseline;justify-content:center}
  .wm-pre{display:inline;font-family:'Playfair Display',serif;font-style:italic;font-weight:400;font-size:28pt;color:${acc};margin-right:1mm;vertical-align:.2em}
  .wm-core{display:inline;font-family:'Playfair Display',serif;font-weight:700;font-size:46pt;letter-spacing:.01em;color:${ink}}
  .wm-core:first-letter{color:${acc}}
  .wm-tld{display:inline;font-family:'Playfair Display',serif;font-style:italic;font-size:20pt;color:${acc};margin-left:.4mm}
  .wm-rule{position:relative;display:flex;align-items:center;gap:3mm;justify-content:center;margin:2.5mm auto 0;width:130mm}
  .wm-rule i{flex:1;height:.8px;background:linear-gradient(90deg,transparent,${acc})}.wm-rule i:last-child{background:linear-gradient(90deg,${acc},transparent)}
  .wm-rule b{width:2.4mm;height:2.4mm;background:${acc};transform:rotate(45deg)}
  .wm-tag{font-size:8pt;letter-spacing:.32em;text-transform:uppercase;color:${ink};opacity:.85;margin-top:2.2mm}
  .tt{position:relative;margin-top:15mm}
  .tt .k{font-size:9pt;letter-spacing:.38em;text-transform:uppercase;color:${acc};margin-bottom:3mm}
  .tt h1{color:${ink};font-family:'Playfair Display','Noto Sans Devanagari',serif;font-weight:700;margin:0;line-height:1.02}
  .tt h1 .a{display:block;font-size:52pt;letter-spacing:.02em}
  .tt h1 .b{display:block;font-size:${lang === 'hi' ? '25' : '28'}pt;letter-spacing:.14em;text-transform:uppercase;color:${acc};margin-top:2mm;font-weight:600}
  .pf{position:relative;margin-top:9mm}
  .pf .k{font-size:8.5pt;letter-spacing:.3em;text-transform:uppercase;opacity:.85}
  .pf .n{font-family:'Playfair Display',serif;font-size:27pt;font-weight:700;color:${ink};margin-top:1mm;line-height:1.1}
  .facts{display:flex;gap:10mm;justify-content:center;font-size:9.5pt;margin-top:3.5mm}
  .facts span{display:block;font-size:7.3pt;letter-spacing:.2em;text-transform:uppercase;color:${acc}}
  .sg{position:relative;margin-top:9mm;background:#fff;border-radius:3mm;padding:3mm 5mm 2mm;border:1.2px solid ${acc};box-shadow:0 2mm 6mm rgba(0,0,0,.25)}
  .sg .dg{display:flex;gap:1.4mm;align-items:center;justify-content:center}
  .sg .dg i{font-style:normal;width:8.6mm;height:10.5mm;border-radius:1.6mm;background:#fbf5e6;border:.7px solid #d8c08a;display:flex;align-items:center;justify-content:center;font-family:'Playfair Display',serif;font-weight:700;font-size:15pt;color:#5a1220}
  .sg .dg .cc{font-size:10pt;color:#7a6a55;font-weight:600;margin-right:1mm}.sg .dg .gp{width:1.6mm}
  .sg span.l{display:block;font-size:6.8pt;letter-spacing:.24em;text-transform:uppercase;color:#7a6a55;margin-top:1.2mm}
  .ex{position:absolute;left:14mm;right:14mm;bottom:20mm;display:flex;align-items:center;gap:7mm;padding:5mm 7mm;border-radius:4mm;background:rgba(0,0,0,.22);border:1px solid ${acc}88;text-align:left}
  .pf-img{width:46mm;height:46mm;border-radius:50%;object-fit:cover;border:2.2px solid ${acc};box-shadow:0 0 0 2.2mm ${acc}33,0 0 0 2.8mm ${acc}88;flex:none;background:#fff}
  .pf-mono{display:flex;align-items:center;justify-content:center;background:transparent}
  .ex .lab{font-size:8pt;letter-spacing:.3em;text-transform:uppercase;color:${acc}}
  .ex .nm{font-family:'Playfair Display',serif;font-size:26pt;font-weight:700;color:${ink};line-height:1.1;margin:1mm 0 1mm}
  .ex .ti{font-size:10pt;opacity:.95}
  .ex .yr{display:inline-block;margin-top:2.5mm;padding:1mm 3.5mm;border-radius:3mm;background:${acc};color:#2a1a08;font-size:8.6pt;font-weight:600;letter-spacing:.04em}
  .ex .ct{font-size:9pt;margin-top:2.2mm;opacity:.95}
  .conf{position:absolute;bottom:12.5mm;left:0;right:0;font-size:7.4pt;letter-spacing:.16em;text-transform:uppercase;opacity:.75}
  ${lang === 'hi' ? '.wm-tag,.tt .k,.tt h1 .b,.pf .k,.facts span,.ex .lab,.sg span.l,.conf{letter-spacing:0!important}.tt h1 .b{text-transform:none}' : ''}
  </style></head><body><div class="sc">
    <div class="f1"></div><div class="f2"></div><div class="corner c1"></div><div class="corner c2"></div><div class="corner c3"></div><div class="corner c4"></div>
    <div class="md">${mandala(620, acc, 0.22, 36)}</div>
    ${b.logoDataUrl && !/numerologist/i.test(b.brandName) ? `<img src="${esc(b.logoDataUrl)}" style="position:relative;height:16mm;margin-bottom:2mm" alt="">` : ''}
    <div class="wm">${w.pre ? `<span class="wm-pre">${esc(w.pre)}</span>` : ''}<span class="wm-core">${esc(w.core)}</span>${w.tld ? `<span class="wm-tld">${esc(w.tld)}</span>` : ''}</div>
    <div class="wm-rule"><i></i><b></b><i></i></div>
    <div class="wm-tag">${esc(l.tag)}</div>
    <div class="tt"><div class="k">${esc(l.kickerCover)}</div><h1><span class="a">${esc(l.t1)}</span><span class="b">${esc(l.t2)}</span></h1></div>
    <div class="pf"><div class="k">${esc(l.preparedFor)}</div><div class="n">${esc(titleCase(r.client.fullName))}</div>
      <div class="facts">${facts.map(([k, v]) => `<div><span>${esc(k)}</span>${esc(v)}</div>`).join('')}</div></div>
    <div class="sg"><div class="dg"><span class="cc">+91</span>${n.split('').map((ch, idx) => `${idx === 5 ? '<span class="gp"></span>' : ''}<i>${ch === 'X' ? '•' : esc(ch)}</i>`).join('')}</div><span class="l">${esc(l.mobile)}</span></div>
    <div class="ex">${photo}<div><div class="lab">${esc(l.by)}</div><div class="nm">${esc(o.preparedBy || b.expertName)}</div><div class="ti">${esc(b.expertTitle || l.expertSubtitle)}</div>
      ${house ? `<div class="yr">${esc(l.years)}</div>` : ''}
      <div class="ct">${[contact.telegram ? `Telegram ${esc(contact.telegram)}` : '', site ? esc(site) : ''].filter(Boolean).join('  ·  ')}</div></div></div>
    <div class="conf">${esc(l.conf)}</div>
  </div></body></html>`;
}

const qr = (text: string) => QRCode.toString(text, { type: 'svg', margin: 0, width: 150, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } });

export async function renderMobileAdvancedPdf(r: MobileAdvancedResult, o: MobileReportOptions & { theme?: ThemeId; branding?: Partial<Branding>; contact?: ReportContact }) {
  const branding: Branding = { ...DEFAULT_BRANDING, ...(o.branding ?? {}) } as Branding;
  const t = resolveTheme(o.theme, branding);
  const contact = { ...DEFAULT_CONTACT, ...(o.contact ?? {}) };
  const servicesUrl = `${(contact.website || 'https://www.mynumerologist.com').replace(/\/$/, '')}/services`;
  const [qrWhatsapp, qrWebsite] = await Promise.all([contact.telegram ? qr(tgLink(contact.telegram)) : Promise.resolve(''), qr(/^https?:\/\//.test(servicesUrl) ? servicesUrl : `https://${servicesUrl}`)]);
  const l = R_TXT[o.lang];
  const font = "font-family:Georgia,'Times New Roman',serif;";
  const header = `<div style="${font}width:100%;font-size:7.5px;color:${t.muted};padding:0 15mm;margin-top:8mm;display:flex;justify-content:space-between;letter-spacing:.12em;text-transform:uppercase"><span style="color:${t.primary}">${esc(branding.brandName)}</span><span>${esc(l.title)} · ${esc(titleCase(r.client.fullName))}</span></div>`;
  const footer = `<div style="${font}width:100%;font-size:7.4px;color:${t.muted};padding:0 15mm;margin-bottom:10mm;display:flex;justify-content:space-between"><span>${esc(o.preparedBy)} · ${esc(branding.contactLine ?? '')}</span><span style="font-size:9px;color:${t.primary}"><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
  return renderSheetPdf({
    html: buildMobileReportHtml(r, t, branding, o, { contact, qrWhatsapp, qrWebsite }), coverHtml: buildMobileCoverHtml(r, t, branding, o, contact),
    header, footer, theme: t, branding, title: `${titleCase(r.client.fullName)} – ${l.title}`, subject: l.title, isoDate: r.asOf, language: o.lang,
  });
}
