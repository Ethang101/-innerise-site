// Earned by You built from Ethan's walnut cubby + his product pictures (12-26). Layout is automatic:
// each product's own shape picks its place (Ethan 22:58Z): wide = full-width cubby, narrow = two across
// on a phone (more on a computer); a narrow item left alone gets a full-width cubby at its neighbours' size.
// Names, prices, plaques, lock lines and progress are live text.
export const ECUB_IMG = {"champion_trophy": {"w": 451, "h": 580, "plate": [20.4, 72.59, 58.31, 20.0]}, "everest_model": {"w": 700, "h": 382, "plate": [25.43, 67.28, 49.29, 21.99]}, "everest_print": {"w": 511, "h": 688, "plate": null}, "k2": {"w": 500, "h": 269, "plate": [25.8, 76.21, 51.0, 15.61]}, "denali": {"w": 529, "h": 209, "plate": [25.71, 69.38, 50.85, 20.1]}, "kili": {"w": 504, "h": 205, "plate": [24.6, 68.78, 59.33, 20.0]}, "katahdin_print": {"w": 130, "h": 150, "plate": null}, "r66_patch": {"w": 118, "h": 126, "plate": [5.93, 47.62, 88.14, 7.14]}, "seven": {"w": 227, "h": 95, "plate": null}, "at_milestones": {"w": 900, "h": 288, "plate": [38, 80.5, 24, 9]}, "at_print": {"w": 701, "h": 900, "plate": null}, "summit_medal": {"w": 418, "h": 583, "plate": [96.89, 44.94, 0.0, 15.44]}, "triple_medal": {"w": 424, "h": 584, "plate": null}, "expedition_medal": {"w": 420, "h": 591, "plate": [2.86, 49.24, 95.0, 9.98]}, "global_medal": {"w": 423, "h": 596, "plate": null}, "goat": {"w": 678, "h": 900, "plate": [23.01, 77.78, 42.63, 11.67]}, "globe": {"w": 581, "h": 900, "plate": [21.0, 79.56, 57.83, 12.44]}, "troom/everest_glass": {"w": 225, "h": 224, "plate": null}, "troom/aconcagua_model": {"w": 265, "h": 162, "plate": null}, "troom/vinson_model": {"w": 236, "h": 162, "plate": null}, "troom/elbrus_model": {"w": 247, "h": 146, "plate": null}, "troom/seven_base": {"w": 249, "h": 164, "plate": null}, "troom/r66_state_patch": {"w": 176, "h": 190, "plate": null}, "troom/r66_finisher": {"w": 149, "h": 176, "plate": null}, "troom/champion_mug": {"w": 218, "h": 170, "plate": null}};
// Picture + plaque per item. Items without a cubby picture yet use their trophy-room cut-out.
export const ECUB_PIC = {
  champion_trophy: { img: 'champion_trophy', eng: ['CHAMPION', '@name'] },
  everest_print_personal: { img: 'everest_print' },
  everest_model_personal: { img: 'everest_model', eng: ['MOUNT EVEREST', '@name'] },
  k2_sculpture: { img: 'k2', eng: ['K2 · 28,251 FT', '@name'] },
  denali_sculpture: { img: 'denali', eng: ['DENALI · 20,310 FT', '@name'] },
  kili_sculpture: { img: 'kili', eng: ['KILIMANJARO · 19,341 FT', '@name'] },
  seven_summits_collection: { img: 'seven' },
  route66_finisher_patch: { img: 'r66_patch' },
  at_milestone_set: { img: 'at_milestones', eng: ['APPALACHIAN TRAIL', '@name'], plate: [38, 80.5, 24, 9] },
  at_print_personal: { img: 'at_print', print: ['@name', '2,197.4 miles · Springer Mountain to Katahdin', '@date'] },
  summit_medal: { img: 'summit_medal' }, triple_medal: { img: 'triple_medal' }, expedition_medal: { img: 'expedition_medal' }, global_medal: { img: 'global_medal' },
  goat_champion: { img: 'goat', eng: ['G.O.A.T.', '@name'] },
};
// Items left out until a real picture of them exists (the old cut-out shows a patch, not the $149 plaque).
export const ECUB_SKIP = new Set(['route66_finisher_plaque', 'vinson_model', 'elbrus_model', 'seven_summits_base']);  // + broken-base cut-outs, until bigger pictures arrive
// Sections follow the member's own record (only what they have started or earned; Ethan 12-26 17:12-17:17Z).
export const ECUB_SECTIONS = [['unlocked', 'Unlocked|Ready to Order'], ['next', 'Your Next Adventures'], ['summit', 'Summit Collection'], ['trail', 'Trail Milestones'], ['challenge', 'Challenge Collection']];
const WIDE = 1.35;
export function ecubHTML(W, c) {
  // c = { IMG, V, E, money, esc, name, first, groups, pct(it), date(it), lock(it), dpr }
  const I = ECUB_IMG, A = (k) => I[k].w / I[k].h, src = (n) => n.startsWith("troom/") ? `${c.IMG}${n}.webp${c.V}` : `${c.IMG}ecub/${n}.webp${c.V}`;
  const cap = W < 700 ? 2 : W < 1100 ? 4 : 6, unit = W / cap;
  const live = (t, it) => t === '@name' ? c.esc(c.name || '') : t === '@date' ? c.esc((it && c.date(it)) || '') : c.esc(t);
    const price = (x) => c.money((c.E(x.it.id) || x.it).price_cents).replace(/\.00$/, '');   // same price as the quick view
  // Top of the room = Ethan's "Earned by You: Full Cabinet View" picture (12-27 17:50Z), used whole. Only what changes per
  // member is live on it: the name line, the code box, the globe plaque, the percentage and the bar.
  const g = c.E('atw_trophy'), gp = g ? c.pct(g) : null;
  const hasUnl = (c.groups.unlocked || []).some((it) => !ECUB_SKIP.has(it.id));
  const at = (l, t, w, hh) => `left:${l}%;top:${(t / (hasUnl ? 1846 : 1532) * 1846).toFixed(3)}%;width:${w}%;height:${(hh / (hasUnl ? 1846 : 1532) * 1846).toFixed(3)}%`;
  let h = `<section class="ecubcab${hasUnl ? '' : ' nosign'}" style="background-image:url(${src('head-cabinet')})">
    <p class="cab-name" style="${at(28.2, 16.2, 43.7, 2.1)}">${c.first ? c.esc(c.first) + '’s Achievement Collection' : 'Your Achievement Collection'}</p>
    <input class="ecode cab-in" style="${at(16.1, 22.15, 45.6, 3.1)}" type="text" aria-label="Unlock code" autocomplete="off" placeholder="Enter code">
    <button class="ecodebtn cab-btn" style="${at(64.4, 22.16, 20.3, 3.14)}" type="button" aria-label="Unlock"></button>
    <p class="ecodemsg cab-msg" style="${at(15, 25.6, 70, 1.6)}" aria-live="polite"></p>
    ${g ? `<a class="cab-globe" href="#" data-qed="${g.id}" aria-label="${c.esc(g.title)}" style="${at(28, 30, 46, 30.5)}"></a>` : ''}
    <span class="cab-plq" style="${at(39.9, 54.4, 20.9, 2.3)}"><b>AROUND THE WORLD</b><i>${c.esc(c.name || '')}</i></span>
    <span class="cab-pct" style="${at(36, 68.7, 30, 4.2)}">${gp == null ? 0 : gp}%</span>
    <span class="cab-bar" style="${at(20.25, 75.4, 59.9, 1.25)}"><span style="width:${gp == null ? 0 : Math.max(3, gp)}%"></span></span>
  </section>`;
  for (const [key, title] of ECUB_SECTIONS) {
    const items = (c.groups[key] || []).filter((it) => !ECUB_SKIP.has(it.id)).map((it) => { const pic = ECUB_PIC[it.id] || { img: 'troom/' + it.img };
      if (!I[pic.img]) return null; return { ...pic, k: it.id, it, lock: key === 'next' ? c.lock(it) : null, u: A(pic.img) >= WIDE ? Math.min(2, cap) : 1 }; }).filter(Boolean);
    if (!items.length) continue;
    // A narrow item must never sit alone in a big cubby (Ethan 12-27 17:45Z, "that glass is ginormous"): when the narrow
    // items don't pair up evenly, a wide item steps down to a narrow cubby and stands next to the odd one.
    if (cap > 1) { const nar = items.filter((x) => x.u === 1), wide = items.find((x) => x.u > 1);
      if (nar.length % 2 === 1 && wide) { wide.u = 1; items.splice(items.indexOf(wide), 1); items.splice(items.indexOf(nar[nar.length - 1]) + 1, 0, wide); } }
    h += `<section class="ecubsec">${key === 'unlocked' ? '' : `<div class="esign" style="background-image:url(${src('sign-carved')})"><span data-fit>${title.split('|').map(c.esc).join('<br>')}</span></div>`}`;
    const rows = []; let row = [], used = 0;
    for (const x of items) { if (used + x.u > cap) { rows.push(row); row = []; used = 0; } row.push(x); used += x.u; }
    if (row.length) rows.push(row);
    for (const r of rows) {
      const tot = r.reduce((a, x) => a + x.u, 0), grow = Math.min(cap / tot, cap === 2 ? 2 : 1.25);   // computers: a short row is not blown up
      const cells = r.map((x) => {
        let cw = unit * x.u * grow; const sc = cw / 797, room = cap === 2 ? W * 0.62 : 250;
        let iw = Math.min(cw * 0.8, I[x.img].w * 0.55 * (c.dpr > 2 ? 1 : 1.6), room * A(x.img));
        if (x.u === 1 && r.length === 1) iw = Math.min(iw, unit * 0.8);
        return { x, cw, sc, iw, ih: iw / A(x.img) };
      });
      const H = Math.max(...cells.map((q) => Math.max(q.ih + 257 * q.sc, 420 * q.sc)));
      h += `<div class="ecrow">` + cells.map((q) => {
        const { x, cw, sc } = q, p = x.plate || I[x.img].plate, e = x.it, pct = x.lock ? c.pct(x.it) : null;
        const eng = x.eng && p ? `<span class="eng" data-fit style="left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%"><b>${live(x.eng[0], x.it)}</b>${live(x.eng[1], x.it) ? `<i>${live(x.eng[1], x.it)}</i>` : ''}</span>` : '';
        const prt = x.print ? `<span class="eng prt" data-fit style="left:13%;top:63%;width:74%;height:25%">${x.print.map((t, i) => live(t, x.it) ? `<${i ? 'i' : 'b'}>${live(t, x.it)}</${i ? 'i' : 'b'}>` : '').join('')}</span>` : '';
        const bh = 79 * sc, two = x.lock && cw < 260, hh = two ? bh * 1.0 : Math.min(bh * 0.92, 22);
        const lk = x.lock ? `🔒 ${c.esc(x.lock)}${pct == null ? '' : ' · ' + pct + '%'}` : '';
        const txt = x.lock ? (two ? `${price(x)}<br>${lk}` : `${price(x)} · ${lk}`) : price(x);
        const capw = x.lock ? Math.min((hh * 82) / 361, 12) : (hh * 80) / 256;
        return `<a class="ecub" href="#" data-qed="${e.id}" aria-label="${c.esc(e.title + ', ' + c.money(e.price_cents))}" style="width:${cw.toFixed(2)}px;height:${H.toFixed(1)}px;--s:${sc.toFixed(4)};background-image:url(${src('cb-bot')}),url(${src('cb-top')}),url(${src('cb-mid')})">`
          + `<span class="it" style="width:${q.iw.toFixed(1)}px;bottom:${(108 * sc).toFixed(1)}px"><img src="${src(x.img)}" alt="">${eng}${prt}</span>`
          + `<span class="eprice2 ${x.lock ? 'long' : ''}" style="height:${hh.toFixed(1)}px;bottom:${((bh - hh) / 2).toFixed(1)}px;border-width:0 ${capw.toFixed(1)}px;max-width:${(cw * 0.86).toFixed(0)}px;border-image-source:url(${src(x.lock ? 'holder-long' : 'holder-short')})"><span class="ptxt" style="font-size:${(two ? hh * 0.42 : hh * 0.64).toFixed(1)}px${two ? ';line-height:1.15' : ''}">${txt}</span></span></a>`;
      }).join('') + `</div>`;
    }
    h += `</section>`;
  }
  return h;
}
// Grow each live text to the largest size that fits its plate or sign; shrink price text to its holder.
export function ecubFit(root) {
  for (const e of root.querySelectorAll('.ptxt')) { let f = parseFloat(e.style.fontSize); while (f > 5 && e.scrollWidth > e.parentElement.clientWidth - 2) { f -= 0.5; e.style.fontSize = f + 'px'; } }
  for (const e of root.querySelectorAll('[data-fit]')) {
    if (e.clientWidth < 4 || e.clientHeight < 3) continue;
    let lo = 4, hi = e.parentElement.classList.contains('esign') ? 24 : 44;
    while (hi - lo > 0.4) { const m = (lo + hi) / 2; e.style.fontSize = m + 'px'; (e.scrollWidth <= e.clientWidth + 0.5 && e.scrollHeight <= e.clientHeight + 0.5) ? (lo = m) : (hi = m); }
    e.style.fontSize = lo + 'px';
  }
}

// The same sharp picture with live plaque text, for the quick view.
export function ecubPiece(it, c) {
  if (!it || ECUB_SKIP.has(it.id) || !ECUB_PIC[it.id]) return '';
  const x = ECUB_PIC[it.id], p = x.plate || ECUB_IMG[x.img].plate;
  const live = (t) => t === '@name' ? c.esc(c.name || '') : t === '@date' ? c.esc(c.date(it) || '') : c.esc(t);
  const eng = x.eng && p ? `<span class="eng" data-fit style="left:${p[0]}%;top:${p[1]}%;width:${p[2]}%;height:${p[3]}%"><b>${live(x.eng[0])}</b>${live(x.eng[1]) ? `<i>${live(x.eng[1])}</i>` : ''}</span>` : '';
  const prt = x.print ? `<span class="eng prt" data-fit style="left:13%;top:63%;width:74%;height:25%">${x.print.map((t, i) => live(t) ? `<${i ? 'i' : 'b'}>${live(t)}</${i ? 'i' : 'b'}>` : '').join('')}</span>` : '';
  const a = ECUB_IMG[x.img].w / ECUB_IMG[x.img].h;
  return `<span class="ecq"><span class="it" style="aspect-ratio:${a.toFixed(4)};width:min(100cqw, calc(100cqh * ${a.toFixed(4)}))"><img src="${c.IMG}ecub/${x.img}.webp${c.V}" alt="">${eng}${prt}</span></span>`;
}
