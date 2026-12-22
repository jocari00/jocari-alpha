// Everything the home page shows, from the real results and the site's own wording.
import { T, pct, weight, fmtDate, blockLabel } from "./i18n.js";
import { getEditorial } from "./content.js";
import { composition, loadInstruments, loadPortfolios, loadResults, chartSeries } from "./data.js";
const EQ = ["equity", "aggressive_alternatives"];
export function voyage(lang) {
  const t = T[lang], en = lang === "en", ins = loadInstruments(), results = loadResults(), profiles = getEditorial(lang).profiles ?? {};
  const rows = loadPortfolios().map((p) => {
    const r = results.portfolios[p.id], n = r?.dates?.length ?? 0;
    const blocks = composition(p, ins).map((b) => ({ id: b.block, label: blockLabel(lang, b.block, b.label), w: b.weight, eq: EQ.includes(b.block),
      funds: [...b.funds].sort((x, y) => y.weight - x.weight).map((f) => ({ name: f.name, w: f.weight, wt: weight(lang, f.weight), eq: EQ.includes(b.block) })) }));
    const o = { id: p.id, name: p.name, eq: p.equity, mix: en ? `${p.equity}% equity` : `${p.equity} % renta variable`, objective: profiles[p.id]?.objective ?? "", blocks, valued: n >= 2 };
    if (n < 2) return o;
    const year = r.dates[n - 1].slice(0, 4), i = Math.max(r.dates.findLastIndex((d) => d < `${year}-01-01`), 0);
    const pr = r.portfolio[n - 1] / r.portfolio[i] - 1, br = r.benchmark[n - 1] / r.benchmark[i] - 1, s = chartSeries(r);
    return { ...o, pr, br, prt: pct(lang, pr), brt: pct(lang, br), est: r.dates[n - 1] <= results.live_start, asof: r.dates[n - 1], s: { d: s.dates, p: s.portfolio, b: s.benchmark } };
  });
  const has = rows.every((p) => p.valued), last = has ? rows.map((p) => p.s.d.at(-1)).sort().at(-1) : null;
  const date = (d) => fmtDate(lang, d);
  // A portfolio with a missing NAV is not valued that month: its row then carries its own date.
  const asof = has ? rows.map((p) => p.asof).sort().at(-1) : null;
  for (const p of rows) if (has && p.asof !== asof) p.own = date(p.asof);
  const text = {
    h1: en ? "Five model portfolios, from all bonds to all equity." : "Cinco carteras modelo, de todo bonos a todo bolsa.",
    lede: en ? ["Each one is measured every month against a passive mix with the same share of equity. Every decision is ", "recorded publicly", " before it takes effect."]
             : ["Cada una se mide cada mes frente a una combinación pasiva con su mismo peso en renta variable. Cada decisión se ", "registra públicamente", " antes de entrar en vigor."],
    see: en ? "See the portfolios" : "Ver las carteras", open: en ? "Open" : "Abrir",
    ytd: en ? "Year to date" : "En el año", asof: has ? `${en ? "Year to date to" : "En el año, a"} ${date(asof)}` : "",
    weights: en ? "Target weights by portfolio" : "Pesos objetivo por cartera", live: en ? `Live tracking from ${date(results.live_start)}` : `Seguimiento live desde el ${date(results.live_start)}`,
    note: t.estimatedNote(date(results.base_date), date(results.live_start)), est: t.estimated,
  };
  const payload = JSON.stringify({ lang, has, live: results.live_start, from: results.base_date, to: last, rows: rows.map(({ objective, ...r }) => r),
    text: { from: date(results.base_date), to: last && date(last), live: text.live, est: t.estimated, portfolio: t.portfolio, benchmark: t.benchmark } });
  return { t, en, rows, has, text, payload };
}
