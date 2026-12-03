/**
 * "Find Your Angel Number – Complete Report" engine & A4 print/PDF HTML builder.
 * Combines:
 *   1. Personal Angel Numbers from DOB (Life Path, Moolank, Birthday Mirror, Personal Year)
 *   2. Recurring Angel Numbers spotted by the client (extracted from questions/notes or defaults)
 *      with Compatibility Score (%), friendly/neutral/enemy relation with Moolank & Bhagyank
 *   3. Full digit-by-digit spiritual, love & career meanings in English & Hindi
 *   4. Zero-cost remedies (lucky numbers, days, colours, mantra, daan, daily habits) & Personal Q&A
 */
import { generateNumerology, parseDate, todayIST } from '@/lib/numerology';
import { angelCompatibility, personalAngels } from '@/lib/angel/compat';
import { buildAngel, isAngelNumber, type Block } from '@/lib/angel/generate';
import { buildAngelHi } from '@/lib/angel/generate-hi';
import { qaHtml, qaTitle, type QA } from '@/lib/report/client-questions';
import { contentsAndGuide, endCta, extrasCss, type CoverWithExtras } from '@/lib/report/print-extras';
import type { CoverRequest } from '@/lib/report/print-html';
import { tr } from '@/lib/i18n/hi-terms';
import { SITE_NAME } from '@/lib/seo/site';

export type AngelLang = 'en' | 'hi';

export interface AngelReportInput {
  name: string;
  dob: string; // YYYY-MM-DD
  gender?: 'male' | 'female' | 'other';
  questions?: string;
  challenges?: string;
  asOf?: string; // YYYY-MM-DD
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
const fmtDob = (iso: string) => iso.split('-').reverse().join('-');
const longDate = (iso: string, lang: AngelLang) => new Date(iso).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

/** Extracts recurring 2–5 digit angel numbers from the client's questions/challenges (excluding 4-digit years 1900–2040 unless repeated like 2020). */
export function extractRecurringAngels(text: string | undefined, fallbackLifeAngel: string): string[] {
  const hits = (text ?? '').match(/\b\d{2,5}\b/g) ?? [];
  const picked = hits.filter((n) => {
    if (!isAngelNumber(n) || n.length < 2) return false;
    const v = Number(n);
    // Skip plain calendar years like 1995 or 2026 unless digits repeat/mirror (e.g. 2020, 1919)
    if (n.length === 4 && v >= 1900 && v <= 2040 && n.slice(0, 2) !== n.slice(2)) return false;
    return true;
  });
  const defaults = [fallbackLifeAngel, '111', '1111', '444'];
  return [...new Set([...picked, ...defaults])].slice(0, 4);
}

export function buildAngelCompleteData(input: AngelReportInput) {
  const dob = parseDate(input.dob);
  const asOf = input.asOf ? parseDate(input.asOf) : todayIST();
  const gender = input.gender ?? 'male';
  const cleanName = input.name.trim() || 'Client';
  const num = generateNumerology({
    fullName: /[A-Za-z]{2}/.test(cleanName) ? cleanName : 'Client',
    gender,
    dob: input.dob,
    language: 'en',
    concerns: [],
    aadhaarConsent: false,
  }, { modules: ['dob'], asOf });

  const pa = personalAngels(dob, asOf);
  const recurringNums = extractRecurringAngels(`${input.questions ?? ''} ${input.challenges ?? ''}`, pa.list[0].n);

  const personalWithMeanings = pa.list.map((item) => {
    const enPage = buildAngel(item.n);
    const hiPage = buildAngelHi(item.n, enPage);
    const compat = angelCompatibility(item.n, dob);
    return { ...item, en: enPage, hi: hiPage, compat };
  });

  const recurringChecks = recurringNums.map((n) => {
    const enPage = buildAngel(n);
    const hiPage = buildAngelHi(n, enPage);
    const compat = angelCompatibility(n, dob);
    return { n, en: enPage, hi: hiPage, compat };
  });

  const rm = num.results.remedies;
  return {
    name: cleanName,
    dob: input.dob,
    generatedAt: new Date().toISOString(),
    moolank: pa.moolank,
    bhagyank: pa.bhagyank,
    master: pa.master,
    personalYear: pa.personalYear,
    personal: personalWithMeanings,
    recurring: recurringChecks,
    remedies: {
      planet: rm.rulingPlanet.name,
      luckyNumbers: rm.lucky.numbers,
      luckyDays: rm.lucky.days,
      luckyColours: rm.lucky.colours.slice(0, 4),
      mantra: rm.mantra.mantra,
      daan: rm.daan.slice(0, 3),
      dailyHabits: rm.dailyHabits.slice(0, 4),
    },
  };
}

export type AngelCompleteData = ReturnType<typeof buildAngelCompleteData>;

function angelBlocksHtml(blocks: Block[]): string {
  return blocks.slice(0, 4).map((b) => {
    if (b.kind === 'p') return `<p>${esc(b.text)}</p>`;
    if (b.kind === 'list') return `<ul>${b.items.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    if (b.kind === 'steps') return `<ul>${b.items.slice(0, 4).map((x) => `<li><b>${esc(x.title)}:</b> ${esc(x.text)}</li>`).join('')}</ul>`;
    if (b.kind === 'facts') return `<table><tbody>${b.items.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    return '';
  }).join('');
}

export function angelCoverRequest(data: AngelCompleteData, lang: AngelLang, by: string): CoverRequest {
  const hi = lang === 'hi';
  return {
    extras: 'destiny',
    title: hi ? 'फाइंड योर एंजेल नंबर – संपूर्ण रिपोर्ट' : 'Find Your Angel Number – Complete Report',
    subtitle: hi ? 'व्यक्तिगत एंजेल नंबर, संगति स्कोर व दैनिक उपाय' : 'Personal Angel Numbers, Compatibility Score & Guided Remedies',
    clientName: data.name,
    preparedBy: by,
    lang,
    facts: [
      [hi ? 'जन्म तिथि' : 'Date of birth', fmtDob(data.dob)],
      [hi ? 'मुख्य एंजेल नंबर' : 'Life Path Angel', data.personal[0].n],
      [hi ? 'मूलांक · भाग्यांक' : 'Moolank · Bhagyank', `${data.moolank} · ${data.bhagyank}`],
      [hi ? 'रिपोर्ट तिथि' : 'Report date', longDate(data.generatedAt, lang)],
    ],
  };
}

export function angelReportHtml(
  data: AngelCompleteData,
  lang: AngelLang,
  by: string,
  cover: CoverWithExtras | null,
  qa: QA[] = [],
): string {
  const hi = lang === 'hi';
  const T = (s: string) => tr(lang, s);
  const title = hi ? 'फाइंड योर एंजेल नंबर – संपूर्ण रिपोर्ट' : 'Find Your Angel Number – Complete Report';
  const subtitle = hi
    ? 'आपकी जन्म तिथि से 4 व्यक्तिगत एंजेल नंबर, बार-बार दिखने वाले अंकों का अर्थ व सरल उपाय'
    : 'Your 4 personal angel numbers from your date of birth, recurring number signals & remedies';
  const tocTitles = [
    hi ? 'आपके 4 व्यक्तिगत एंजेल नंबर' : 'Your 4 Personal Angel Numbers',
    hi ? 'बार-बार दिखने वाले एंजेल नंबर और संगति स्कोर' : 'Recurring Angel Numbers & Compatibility',
    hi ? 'मुख्य एंजेल नंबर का विस्तृत अर्थ व मार्गदर्शन' : 'Deep Meaning & Life Guidance',
    hi ? 'शुभ अंक, दिन, रंग व सरल उपाय' : 'Personal Remedies & Daily Practice',
    ...(qa.length ? [qaTitle(lang)] : []),
  ];

  const primaryAngel = hi ? data.personal[0].hi : data.personal[0].en;
  const date = longDate(data.generatedAt, lang);

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${esc(title)} – ${esc(data.name)}</title><style>
@page{size:A4;margin:16mm 14mm}${cover ? '@page:first{margin:0}' : ''}
body{font-family:Georgia,'Noto Serif Devanagari',serif;color:#2a1a10;margin:0;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.doc{max-width:860px;margin:0 auto;padding:0 18px}
h1{color:#7a1f2b;margin:0;font-size:27px}
h2{color:#7a1f2b;border-bottom:2px solid #c9a227;padding-bottom:4px;margin-top:24px;font-size:19px;break-after:avoid}
h3{color:#8a6d12;font-size:15px;margin:14px 0 5px;break-after:avoid}
.head{border:3px double #c9a227;border-radius:14px;padding:20px 24px;margin:18px 0 8px;background:linear-gradient(135deg,#fffaf0,#fbf1d9)}
.brand{letter-spacing:.28em;text-transform:uppercase;font-size:11px;color:#8a6d12;margin:0 0 6px}
.grid2{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:12px 0}
.tile{border:1px solid #e5d3a1;border-left:4px solid #c9a227;border-radius:10px;padding:12px 14px;background:#fff;break-inside:avoid}
.tile .num{font-size:28px;font-weight:700;color:#7a1f2b;margin:2px 0}
.tile .lbl{font-size:10.5px;text-transform:uppercase;letter-spacing:.16em;color:#8a6d12;font-weight:700}
table{border-collapse:collapse;width:100%;font-size:12.5px;margin:10px 0}
td,th{border:1px solid #e5d3a1;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#fbf1d9}
tr{break-inside:avoid}
.tip{border-left:4px solid #c9a227;background:#fbf1d9;padding:10px 14px;border-radius:6px;margin:10px 0;break-inside:avoid}
.foot{margin-top:28px;border-top:1px solid #e5d3a1;padding-top:8px;font-size:11px;color:#7a6a55}
${extrasCss(cover?.extras)}${cover?.css ?? ''}</style></head><body>${cover?.html ?? ''}<main class="doc">
<div class="head"><p class="brand">${esc(SITE_NAME)} · ${hi ? 'एंजेल नंबर संपूर्ण रिपोर्ट' : 'Angel Number Complete Report'}</p>
<h1>${esc(title)}</h1>
<p style="margin:6px 0 0"><b style="font-size:18px">${esc(data.name)}</b> · ${esc(subtitle)}<br><small>${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${date}</small></p></div>

${contentsAndGuide(tocTitles, lang, cover?.extras)}

<section>
<h2>1. ${esc(tocTitles[0])}</h2>
<p>${hi
    ? `आपकी जन्म तिथि (${fmtDob(data.dob)}) से मूलांक ${data.moolank}, भाग्यांक ${data.bhagyank} और वर्तमान व्यक्तिगत वर्ष ${data.personalYear} निकलते हैं। इनसे बनने वाले आपके चार प्रमुख एंजेल नंबर नीचे दिए गए हैं:`
    : `From your date of birth (${fmtDob(data.dob)}), your Moolank is ${data.moolank}, your Bhagyank is ${data.bhagyank}, and your current Personal Year is ${data.personalYear}. Below are your four core personal angel numbers:`}</p>
<div class="grid2">
${data.personal.map((p) => {
    const page = hi ? p.hi : p.en;
    return `<div class="tile"><div class="lbl">${esc(hi ? p.labelHi : p.label)}</div><div class="num">${esc(p.n)}</div><p style="margin:0 0 4px;font-weight:700;font-size:13px">${esc(page.theme)}</p><p style="margin:0 0 5px;font-size:12px;color:#5a4a3a">${esc(hi ? p.whyHi : p.why)}</p><p style="margin:0;font-size:12px">${esc(page.summary)}</p></div>`;
  }).join('')}
</div>
</section>

<section>
<h2>2. ${esc(tocTitles[1])}</h2>
<p>${hi
    ? 'जब कोई एंजेल नंबर आपको बार-बार दिखता है, तो उसका मूल अंक आपके मूलांक व भाग्यांक की पारंपरिक मित्रता तालिका से जाँचा जाता है:'
    : 'Each recurring angel number is reduced to its root digit and scored against your Bhagyank and Moolank using the traditional friendship table:'}</p>
<table><thead><tr>
<th>${hi ? 'एंजेल नंबर' : 'Angel Number'}</th>
<th>${hi ? 'मूल अंक' : 'Root'}</th>
<th>${hi ? 'संगति स्कोर' : 'Alignment'}</th>
<th>${hi ? 'परिणाम' : 'Verdict'}</th>
<th>${hi ? 'मुख्य संदेश' : 'Core Message'}</th>
</tr></thead><tbody>
${data.recurring.map((r) => {
    const page = hi ? r.hi : r.en;
    return `<tr><td><b style="color:#7a1f2b;font-size:15px">${esc(r.n)}</b></td><td>${r.compat.root}</td><td><b>${r.compat.score}%</b></td><td>${esc(T(r.compat.verdict))}</td><td>${esc(page.theme)} — ${esc(page.summary)}</td></tr>`;
  }).join('')}
</tbody></table>
</section>

<section>
<h2>3. ${esc(tocTitles[2])} (${esc(data.personal[0].n)})</h2>
${primaryAngel.sections.slice(0, 4).map((sec) => `<h3>${esc(sec.title)}</h3>${angelBlocksHtml(sec.blocks)}`).join('')}
</section>

<section>
<h2>4. ${esc(tocTitles[3])}</h2>
<div class="tip"><b>${hi ? 'स्वामी ग्रह' : 'Ruling Planet'}:</b> ${esc(T(data.remedies.planet))} · <b>${hi ? 'शुभ अंक' : 'Lucky Numbers'}:</b> ${data.remedies.luckyNumbers.join(', ')} · <b>${hi ? 'शुभ दिन' : 'Lucky Days'}:</b> ${esc(data.remedies.luckyDays.map(T).join(', '))} · <b>${hi ? 'शुभ रंग' : 'Lucky Colours'}:</b> ${esc(data.remedies.luckyColours.map(T).join(', '))}</div>
<p><b>${hi ? 'दैनिक मंत्र' : 'Daily Mantra'}:</b> ${esc(T(data.remedies.mantra))}</p>
${data.remedies.daan.length ? `<p><b>${hi ? 'सहायक दान' : 'Supportive Daan'}:</b> ${esc(data.remedies.daan.map(T).join(', '))}</p>` : ''}
<h3>${hi ? 'संतुलन के लिए सरल दैनिक आदतें' : 'Simple Daily Habits for Alignment'}</h3>
<ul>${data.remedies.dailyHabits.map((h) => `<li>${esc(T(h))}</li>`).join('')}</ul>
</section>

${qa.length ? qaHtml(qa, lang, { newPage: true }) : ''}
${endCta(cover?.extras)}
<p class="foot">${hi ? 'द्वारा तैयार' : 'Prepared by'} ${esc(by)} · ${esc(SITE_NAME)}. ${hi ? 'अंक ज्योतिष पारंपरिक मार्गदर्शन है; यह चिकित्सा, वित्तीय, कानूनी या पेशेवर सलाह का विकल्प नहीं है।' : 'Numerology is traditional guidance; it does not replace medical, financial, legal or professional advice.'}</p>
</main></body></html>`;
}
