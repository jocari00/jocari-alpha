// The architect's model (three.js, orthographic, drawn only while something moves).
import { WebGLRenderer, Scene, OrthographicCamera, HemisphereLight, DirectionalLight, Mesh, BoxGeometry, PlaneGeometry, MeshLambertMaterial, ShadowMaterial, Color, Vector2, Vector3, Raycaster, Shape, ExtrudeGeometry, Group, PCFSoftShadowMap } from "three";
import { pin, lerp, clamp, still } from "./stage.js";

const root = document.querySelector<HTMLElement>("[data-inst]"), D = root && JSON.parse(root.dataset.inst!);
const cv = root?.querySelector("canvas");
let gl: WebGLRenderer | null = null;
try { if (cv && D.has) gl = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { /* no WebGL: the page stays as a plain, stacked report */ }
if (root && cv && gl) start(root, cv, gl);

function start(root: HTMLElement, cv: HTMLCanvasElement, gl: WebGLRenderer) {
  const R = D.rows, fig = root.querySelector("figure")!, svg = root.querySelector("svg")!, labels = root.querySelector<HTMLElement>(".labels")!;
  const scene = new Scene(), cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  gl.shadowMap.enabled = true; gl.shadowMap.type = PCFSoftShadowMap;
  const sky = new HemisphereLight(0xffffff, 0xc3d0e0, 2.1), sun = new DirectionalLight(0xffffff, 1.75); sun.position.set(-9, 20, 15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -14, near: 1, far: 70 }); scene.add(sky, sun);
  const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ color: 0x0a2342, opacity: 0.17 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const isDark = () => getComputedStyle(document.documentElement).colorScheme.includes("dark");
  const TONE = () => (isDark() ? { equity: "#2f6db5", aggressive_alternatives: "#4179bd", defensive_alternatives: "#8ea8c5", credit_flexible: "#b4c6da", liquidity_short_term: "#dbe5f0" } : { equity: "#0a3d7a", aggressive_alternatives: "#3d74b5", defensive_alternatives: "#8ea8c5", credit_flexible: "#b9cadd", liquidity_short_term: "#dfe8f2" }) as any;
  const WALLS = () => (isDark() ? ["#5f7ea3", "#52708f", "#46617f", "#3b5470", "#314862"] : ["#d3deea", "#c2d1e1", "#b1c4d8", "#a0b6ce", "#8fa8c4"]);

  // ---- towers: 100 % is 10 units; one box per fund, so the tower, its slabs and its funds are the same pieces
  const ORDER = ["equity", "aggressive_alternatives", "defensive_alternatives", "credit_flexible", "liquidity_short_term"], X = R.map((_: any, i: number) => (i - 2) * 4.3), box = new BoxGeometry(1, 1, 1);
  const bits: any[] = [];
  R.forEach((r: any, p: number) => { let y = 0, n = 0; for (const id of ORDER) { const b = r.blocks.find((q: any) => q.id === id); if (!b) continue; let x = 0;
    for (const f of b.funds) { const m = new Mesh(box, new MeshLambertMaterial()); m.castShadow = m.receiveShadow = true; m.userData.p = p; scene.add(m);
      bits.push({ m, p, id, f, eq: b.eq, y, h: b.w, x: x / b.w, w: f.w / b.w, wait: 0.1 + p * 0.16 + n * 0.11, rate: 5 + ((n * 7 + p * 3) % 5) * 0.5, pos: new Vector3(), size: new Vector3() }); x += f.w; }
    y += b.w; n++; } });

  // ---- walls: the growth of 100, one real valuation after another
  const T = (d: string) => Date.parse(d), T0 = T(D.from), T1 = T(D.to), all = R.flatMap((r: any) => [...r.s.p, ...r.s.b]), lo = Math.min(100, ...all), hi = Math.max(...all);
  const fx = (d: string) => (T(d) - T0) / (T1 - T0) - 0.5, fy = (v: number) => 0.5 + ((v - lo) / (hi - lo)) * 8, Z = (p: number) => (2 - p) * 1.5;
  // whatever the range grows to, the scale keeps a handful of round lines
  const step = [5, 10, 20, 25, 50, 100, 200, 500].find((s) => (hi - lo) / s <= 6) ?? 1000, ticks: number[] = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const range = new Group(); scene.add(range);
  const walls = R.map((r: any, p: number) => { const s = new Shape(); s.moveTo(-0.5, 0); r.s.d.forEach((d: string, i: number) => s.lineTo(fx(d), fy(r.s.p[i]))); s.lineTo(fx(r.s.d.at(-1)), 0); s.closePath();
    const m = new Mesh(new ExtrudeGeometry(s, { depth: 1.1, bevelEnabled: false }), new MeshLambertMaterial()); m.position.z = Z(p) - 0.55; m.castShadow = m.receiveShadow = true; m.scale.y = 0.0001; range.add(m); return m; });

  let W = 1, H = 1, sc = 0, sel = 2, chosen = false, hover = -1, age = 0, GX = 18, TW = 18, px = 0, py = 0, first = true;
  const c = { yaw: 1.5, pitch: 0.16, x: 0, y: 4, z: 0, vh: 20 }, small = () => W < 560, v3 = new Vector3(), col = new Color();
  const unit = (top: number, bottom: number, tall: number) => (tall * H) / Math.max(80, H - top - bottom);      // view height that leaves these margins, in px
  const view = (p: number) => { const a = W / H, s = small();
    if (sc === 0) return { yaw: 0.5 + px * 0.16, pitch: 0.36 + py * 0.08, x: 0, y: 4.7, z: 0, vh: Math.max(17, 24.5 / a) };
    if (sc <= 5) { const vh = Math.max(15.8, 12 / a), yaw = 0.62 - (sc - 3) * 0.1 + px * 0.16, off = vh * a * (s ? 0.17 : 0.13); return { yaw, pitch: 0.3 + py * 0.08, x: X[sc - 1] + off * Math.cos(yaw), y: 5.2, z: -off * Math.sin(yaw), vh }; }
    // scrolling on turns the model square to the reader: from there the chart is exact
    const turn = still() ? 0 : 1 - clamp((p - sc + 0.45) / 0.45) ** 0.8;
    if (sc === 6) { const t = s ? 92 : 84, b = s ? 30 : 44, vh = unit(t, b, 8.5), l = s ? 38 : 64, r = s ? 84 : 126; GX = ((W - l - r) / H) * vh; return { yaw: turn * 0.75, pitch: turn * 0.42, x: (((r - l) / 2) * vh) / H, y: 4.25 + (((t - b) / 2) * vh) / H, z: 0, vh }; }
    const t = s ? 58 : 66, b = s ? 10 : 22, vh = unit(t, b, 10), g = s ? 10 : 24; TW = ((W - 2 * g) / H) * vh; return { yaw: -turn * 0.6, pitch: turn * 0.36, x: 0, y: 5 + (((t - b) / 2) * vh) / H, z: 0, vh }; };

  const aim = (b: any) => { // where each piece belongs in this scene
    const focus = sc >= 1 && sc <= 5, mine = focus ? b.p === sc - 1 : b.p === sel, k = sc === 0 ? 1 : focus ? (mine ? 1 : 0) : 0;
    if (sc === 7) { if (!mine) { b.pos.set(X[b.p] * 4, 0, 0); b.size.set(0, 0, 0); return; } const g = 0.1; b.pos.set((b.x + b.w / 2 - 0.5) * TW, (b.y + b.h / 2) / 10, b.eq ? 0.35 : 0); b.size.set(b.w * TW - g, Math.max(0.05, b.h / 10 - g), b.eq ? 2.4 : 1.6); return; }
    const lift = focus && mine && !b.eq && R[b.p].eq > 0 ? 1.15 : 0, up = sc === 0 && hover === b.p ? 0.55 : 0;
    b.pos.set(X[b.p] + (b.x + b.w / 2 - 0.5) * 3, ((b.y + b.h / 2) / 10) * k + lift + up, 0); b.size.set(b.w * 3, Math.max(0.0001, (b.h / 10) * k - (k === 1 ? 0.05 : 0)), 3); if (sc === 6) b.size.set(0, 0, 0); };

  // ---- labels follow the model
  const out = (x: number, y: number, z: number) => { v3.set(x, y, z).project(cam); return [((v3.x + 1) / 2) * W, ((1 - v3.y) / 2) * H]; };
  let tags: any[] = [];
  const tag = (html: string, cls: string, at: () => [number, number], ax = 0, ay = 0) => { const e = document.createElement("div"); e.className = cls; e.innerHTML = html; labels.append(e); tags.push({ e, at, ax, ay }); return e; };
  const num = (v: number) => v.toLocaleString(D.lang);
  const label = () => { labels.replaceChildren(); tags = []; svg.innerHTML = ""; if (W < 2) return; const s = small();
    if (sc === 0) R.forEach((r: any, p: number) => tag(r.name, "nm", () => { const q = out(X[p] + 0.2, 0, 1.5); return [q[0], q[1] + 16] as any; }, -0.5, 0));
    else if (sc <= 5) { const p = sc - 1, e = R[p].eq, side = () => out(X[p] + 1.5, 0, -1.5)[0] + (s ? 22 : 44), h = (y: number) => out(X[p] + 1.5, y, 0)[1], w = (t: string, v: number) => `${t}<b>${v} %</b>`;
      if (e < 100) tag(w(root.dataset.fi!, 100 - e), "big", () => [side(), h(e / 10 + (100 - e) / 20 + (e ? 1.15 : 0))], 0, -0.5); if (e) tag(w(root.dataset.eq!, e), "big", () => [side(), h(e / 20)], 0, -0.5); }
    else if (sc === 6) { const X6 = (d: string) => fx(d) * GX, front = Z(sel) + 0.6;
      for (const v of ticks) tag(num(v), "dim", () => { const q = out(-GX / 2, fy(v), 0); return [q[0] - 10, q[1]]; }, -1, -0.5);
      tag(D.text.from, "dim", () => { const q = out(-GX / 2, 0, front); return [q[0], q[1] + 8]; }); tag(D.text.to, "dim", () => { const q = out(GX / 2, 0, front); return [q[0], q[1] + 8]; }, -1);
      // the live label sits left of its line until there is no room there
      const room = (fx(D.live) + 0.5) * (W - (s ? 122 : 190)), left = room > (s ? 179 : 215);
      tag(D.text.live, s && !left ? "dim two" : "dim", () => { const q = out(X6(D.live), fy(hi), 0); return [q[0] + (left ? -8 : 8), q[1] - (s && !left ? 38 : 26)]; }, left ? -1 : 0); if (!s && room > (left ? 330 : 80)) tag(D.text.est, "dim", () => { const q = out(-GX / 2, fy(hi), 0); return [q[0], q[1] - 26]; });
      const ends = R.map((r: any, p: number) => ({ p, y: fy(r.s.p.at(-1)) })); // names keep their distance when two portfolios end close together
      const gap = s ? 14 : 18, names = () => { const n = ends.map((e: any) => ({ p: e.p, q: out(GX / 2, e.y, Z(e.p)) })).sort((a: any, b: any) => a.q[1] - b.q[1] || b.p - a.p); n.forEach((o: any, i: number) => { if (i) o.q[1] = Math.max(o.q[1], n[i - 1].q[1] + gap); }); let max = H - 12; for (let i = n.length - 1; i >= 0; i--) { n[i].q[1] = Math.min(n[i].q[1], max); max = n[i].q[1] - gap; } return n; };
      R.forEach((r: any, p: number) => tag(r.name, p === sel ? "cur" : "dim", () => { const q = names().find((o: any) => o.p === p)!.q; return [q[0] + 10, q[1]]; }, 0, -0.5)); }
    else for (const b of bits) if (b.p === sel) { const e = tag(`<b>${b.f.wt}</b>${b.f.name}`, "fund" + (b.eq ? " eq" : ""), () => out(b.m.position.x - b.m.scale.x / 2, b.m.position.y + b.m.scale.y / 2, b.m.position.z + b.m.scale.z / 2) as any); b.tag = e; } };
  const place = () => { labels.style.opacity = sc === 7 ? String(clamp((0.14 - Math.abs(c.yaw)) * 12)) : ""; for (const t of tags) { const [x, y] = t.at(); t.e.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(${t.ax * 100}%, ${t.ay * 100}%)`; }
    if (sc === 7) for (const b of bits) if (b.p === sel && b.tag) { const w = (b.m.scale.x / c.vh) * H, h = (b.m.scale.y / c.vh) * H; b.tag.style.width = w.toFixed(0) + "px"; b.tag.style.height = h.toFixed(0) + "px"; b.tag.classList.toggle("slim", h < 40); b.tag.style.visibility = w < 26 || h < 10 ? "hidden" : ""; }
    if (sc === 6) { const r = R[sel], z = Z(sel) + 0.6, pt = (d: string, v: number) => out(fx(d) * GX, fy(v), z).map((n) => n.toFixed(1)).join(" "), line = (k: string, on: (d: string) => boolean) => "M" + r.s.d.map((d: string, i: number) => [d, i]).filter(([d]: any) => on(d)).map(([d, i]: any) => pt(d, r.s[k][i])).join("L");
      let g = ""; for (const v of ticks) { const a = out(-GX / 2, fy(v), 0), b = out(GX / 2, fy(v), 0); g += `<path d="M${a.join(" ")}L${b.join(" ")}" stroke="var(--ink)" stroke-opacity=".13"/>`; }
      const a = out(fx(D.live) * GX, 0, z), b = out(fx(D.live) * GX, fy(hi), z); g += `<path d="M${a.join(" ")}L${b[0]} ${b[1] - 28}" stroke="var(--ink)" stroke-opacity=".55" stroke-dasharray="2 4"/>`;
      const est = (d: string) => d <= D.live, live = (d: string) => d >= D.live; for (const [w, s] of [[6, "var(--bg)"], [3, "var(--gold)"]] as any) g += `<path d="${line("b", est)}" stroke="${s}" stroke-width="${w}" stroke-dasharray="9 7" stroke-opacity="${w === 6 ? 0.55 : 1}"/><path d="${line("b", live)}" stroke="${s}" stroke-width="${w}" stroke-opacity="${w === 6 ? 0.55 : 1}" stroke-linejoin="round"/>`;
      // the chosen portfolio's own edge, so it stays visible when it falls behind the others
      g += (`<path d="${line("p", est)}" stroke="var(--series-1)" stroke-width="2.5"/><path d="${line("p", live)}" stroke="var(--series-1)" stroke-width="2.5" stroke-linejoin="round"/>`); svg.innerHTML = `<g fill="none">${g}</g>`; svg.style.opacity = String(clamp(((walls[sel] as any).scale.y - 0.75) * 5)); } };

  const trs = [...root.querySelectorAll<HTMLElement>("[data-row]")], picks = [...root.querySelectorAll<HTMLElement>("[data-pick]")];
  const mark = () => { const cur = sc === 0 ? hover : sc <= 5 ? sc - 1 : sel; trs.forEach((r, i) => r.classList.toggle("cur", i === cur)); picks.forEach((n, i) => n.setAttribute("aria-pressed", String(i === sel))); };
  const api = pin(root, {
    step: 0.95, dwell: 0.7,
    resize() { const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h) return; W = w; H = h; gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.setSize(W, H, false); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); label(); },
    scene(i: number) { sc = i; hover = -1; if (i >= 1 && i <= 5) { sel = i - 1; chosen = false; } else if (!chosen) sel = i === 6 ? 4 : 2; mark(); label(); },
    frame(dt: number, _t: number, p: number) {
      const calm = still(), to = view(p), tone = TONE(), wt = WALLS(); let d = 0; age += dt;
      const e = calm || (first && sc > 0) ? 1 : 1 - Math.exp(-dt * (sc === 0 && age < 2.5 ? 2 : 4.2)); for (const k in to) { const a = (c as any)[k], b = (to as any)[k]; d += Math.abs(b - a); (c as any)[k] = Math.abs(b - a) < 0.003 ? b : lerp(a, b, e); }
      for (const b of bits) { aim(b); const m = b.m; if (first) { m.position.copy(b.pos); m.scale.copy(b.size); if (sc === 0 && !calm) m.position.y += 17; m.material.color.set(tone[b.id]); }
        if (sc === 0 && age < b.wait && !calm) { d++; continue; } const q = calm ? 1 : 1 - Math.exp(-dt * b.rate); d += m.position.distanceTo(b.pos) + m.scale.distanceTo(b.size); m.position.lerp(b.pos, q); m.scale.lerp(b.size, q); m.visible = m.scale.y > 0.03 && m.scale.x > 0.001; m.material.color.lerp(col.set(tone[b.id]), q); }
      range.scale.x = GX; walls.forEach((m: any, i: number) => { const t = sc === 6 ? 1 : 0.0001, q = calm ? 1 : 1 - Math.exp(-dt * (5.6 - i * 0.5)); d += Math.abs(m.scale.y - t); m.scale.y = lerp(m.scale.y, t, q); m.visible = m.scale.y > 0.004; m.material.color.lerp(col.set(i === sel ? tone.equity : wt[i]), first ? 1 : q); });
      first = false; const a = W / H, r = 60; cam.left = (-c.vh * a) / 2; cam.right = (c.vh * a) / 2; cam.top = c.vh / 2; cam.bottom = -c.vh / 2;
      cam.position.set(c.x + r * Math.sin(c.yaw) * Math.cos(c.pitch), c.y + r * Math.sin(c.pitch), c.z + r * Math.cos(c.yaw) * Math.cos(c.pitch)); cam.lookAt(c.x, c.y, c.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      floor.visible = c.pitch > 0.03; place(); gl.render(scene, cam); return d > 0.003;
    },
  });
  if (!api) return;
  const ray = new Raycaster(), hit = (ev: PointerEvent | MouseEvent) => { const b = cv.getBoundingClientRect(); ray.setFromCamera(new Vector2(((ev.clientX - b.left) / b.width) * 2 - 1, 1 - ((ev.clientY - b.top) / b.height) * 2), cam); return ray.intersectObjects(bits.map((q) => q.m))[0]?.object.userData.p ?? -1; };
  const over = (i: number) => { if (sc !== 0 || i === hover) return; hover = i; mark(); api.wake(); };
  cv.addEventListener("pointermove", (ev) => { if (ev.pointerType === "touch") return; const b = cv.getBoundingClientRect(); if (!still()) { px = ((ev.clientX - b.left) / b.width) * 2 - 1; py = ((ev.clientY - b.top) / b.height) * 2 - 1; } const i = sc === 0 ? hit(ev) : -1; cv.classList.toggle("hot", i >= 0); over(i); api.wake(); });
  cv.addEventListener("pointerleave", () => { px = py = 0; over(-1); api.wake(); }); cv.addEventListener("click", (ev) => { const i = sc === 0 ? hit(ev) : -1; if (i >= 0) api.goTo(i + 1); });
  const pick = (i: number) => { chosen = true; sel = i; mark(); label(); api.wake(); };
  picks.forEach((n, i) => n.addEventListener("click", () => pick(i)));
  trs.forEach((r, i) => { r.addEventListener("pointerenter", () => over(i)); r.addEventListener("pointerleave", () => over(-1)); r.addEventListener("click", (ev) => { if ((ev.target as HTMLElement).closest("a")) return; if (sc > 5) pick(i); else api.goTo(i + 1); }); });
  addEventListener("themechange", () => api.wake()); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => api.wake());
}
