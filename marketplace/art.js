// Marketplace product previews, drawn from InneRISE app art and the person's own record. Nothing here is a photo.
export const A = (n) => `../assets/app-art/${n}.webp`;
export const LOCK = `<svg class="lock" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="rgba(0,0,0,.35)"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>`;

// Summit Collection rocks glass: a raised mountain in the base, engraving on the side.
export function summitGlass({ name = 'Alex Rivera', line2 = 'SUMMITED DEC 2, 2026', peak = 'MOUNT EVEREST', elev = '29,032 FT', w = 320 } = {}) {
  return `<svg viewBox="0 0 320 360" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${peak} summit glass, engraved ${name}">
  <defs>
    <linearGradient id="gl" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".18" stop-color="#fff" stop-opacity=".08"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".26"/></linearGradient>
    <linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F7FB"/><stop offset=".35" stop-color="#C9D6E6"/><stop offset="1" stop-color="#5E7186"/></linearGradient>
    <linearGradient id="base" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>
    <clipPath id="cup"><path d="M38 40 L282 40 L262 318 Q260 330 248 330 L72 330 Q60 330 58 318 Z"/></clipPath>
  </defs>
  <ellipse cx="160" cy="338" rx="118" ry="12" fill="#000" opacity=".35"/>
  <path d="M38 40 L282 40 L262 318 Q260 330 248 330 L72 330 Q60 330 58 318 Z" fill="url(#gl)"/>
  <g clip-path="url(#cup)">
    <rect x="30" y="262" width="260" height="70" fill="url(#base)"/>
    <path d="M60 300 L104 252 L122 262 L150 214 L166 230 L178 206 L206 246 L222 238 L262 300 Z" fill="url(#mt)" opacity=".92"/>
    <path d="M150 214 L166 230 L178 206 L188 222 L170 236 L160 228 Z" fill="#fff" opacity=".9"/>
  </g>
  <ellipse cx="160" cy="40" rx="122" ry="10" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
  <path d="M48 52 L66 300" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
  <g font-family="Plus Jakarta Sans,Inter,sans-serif" fill="#fff" text-anchor="middle" opacity=".82">
    <text x="160" y="112" font-size="20" font-weight="800" letter-spacing="4">${peak}</text>
    <text x="160" y="136" font-size="13" font-weight="600" letter-spacing="3">${elev}</text>
    <path d="M100 152 H220" stroke="#fff" stroke-opacity=".6" stroke-width="1.2"/>
    <text x="160" y="180" font-size="17" font-weight="700" letter-spacing="1">${name}</text>
    <text x="160" y="202" font-size="11.5" font-weight="600" letter-spacing="2.5">${line2}</text>
  </g>
</svg>`;
}

// Stackable achievement mugs (three stacked), each printed with an earned piece of InneRISE art.
export function mugStack(arts = ['mountain-everest', 'adventure-route_66', 'result-winner'], w = 260) {
  const mug = (y, art, i) => `
    <g transform="translate(0 ${y})">
      <path d="M70 0 H210 L202 96 Q201 104 193 104 H87 Q79 104 78 96 Z" fill="url(#mg${i})"/>
      <path d="M210 24 Q246 26 242 56 Q238 82 204 82" fill="none" stroke="#E8EDF4" stroke-width="10" stroke-linecap="round"/>
      <image href="${A(art)}" x="110" y="14" width="62" height="62"/>
    </g>`;
  if (arts.length === 1) return `<svg viewBox="0 100 280 140" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Mug">
  <defs><linearGradient id="mg0" x1="0" x2="1"><stop offset="0" stop-color="#C9D2DE"/><stop offset=".35" stop-color="#F7F9FC"/><stop offset="1" stop-color="#B9C4D2"/></linearGradient></defs>
  <ellipse cx="140" cy="226" rx="80" ry="7" fill="#000" opacity=".25"/>${mug(118, arts[0], 0)}</svg>`;
  const top = arts.length === 2 ? '' : mug(16, arts[2], 2);
  return `<svg viewBox="0 0 280 340" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Stacked achievement mugs">
  <defs>${[0, 1, 2].map(i => `<linearGradient id="mg${i}" x1="0" x2="1"><stop offset="0" stop-color="#C9D2DE"/><stop offset=".35" stop-color="#F7F9FC"/><stop offset="1" stop-color="#B9C4D2"/></linearGradient>`).join('')}</defs>
  <ellipse cx="140" cy="330" rx="80" ry="8" fill="#000" opacity=".35"/>
  ${mug(220, arts[0], 0)}${mug(118, arts[1], 1)}${top}
</svg>`;
}

// Framed personalized trail map. The route line is drawn from the real Appalachian Trail route data (at-route.svg).
export function framedMap({ name = 'Alex Rivera', dates = 'March 3 to November 18, 2026', w = 300, title = 'APPALACHIAN TRAIL', img = 'at-route.svg',
  foot = '2,197.9 miles · 14 states · Springer Mountain to Katahdin' } = {}) {
  return `<svg viewBox="0 0 300 390" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Framed ${title} map for ${name}">
  <rect x="6" y="10" width="288" height="374" rx="6" fill="#000" opacity=".3"/>
  <rect x="0" y="0" width="288" height="374" rx="6" fill="#1D2A36"/>
  <rect x="16" y="16" width="256" height="342" fill="#F4F0E6"/>
  <image href="${img}" x="26" y="58" width="236" height="236"/>
  <g font-family="Plus Jakarta Sans,Inter,sans-serif" fill="#0F2A44" text-anchor="middle">
    <text x="144" y="44" font-size="15" font-weight="800" letter-spacing="3">${title}</text>
    <text x="144" y="314" font-size="12.5" font-weight="700">${name}</text>
    <text x="144" y="331" font-size="9.5" font-weight="600" opacity=".75">${dates}</text>
    <text x="144" y="346" font-size="9.5" font-weight="600" opacity=".75">${foot}</text>
  </g>
</svg>`;
}

// Embroidered patch (shield). Patch edge is the product's own stitched edge, drawn as a fill, not an outline.
export function patch({ state = 'IL', label = 'ILLINOIS', art = 'adventure-route_66', hue = '#1F4A84', w = 150, finisher = false } = {}) {
  const id = 'p' + state + (finisher ? 'f' : '');
  return `<svg viewBox="0 0 150 170" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label} Route 66 patch">
  <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hue}" stop-opacity=".95"/><stop offset="1" stop-color="#0F2A44"/></linearGradient></defs>
  <path d="M75 4 L142 22 V88 Q142 140 75 166 Q8 140 8 88 V22 Z" fill="${finisher ? '#B8892E' : '#E9E2D0'}"/>
  <path d="M75 13 L133 29 V88 Q133 132 75 156 Q17 132 17 88 V29 Z" fill="url(#${id})"/>
  <path d="M75 19 L127 33 V88 Q127 128 75 150 Q23 128 23 88 V33 Z" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 3"/>
  <image href="${A(art)}" x="43" y="34" width="64" height="64"/>
  <g font-family="Plus Jakarta Sans,Inter,sans-serif" fill="#fff" text-anchor="middle">
    <text x="75" y="${finisher ? 114 : 116}" font-size="${finisher ? 11 : 12}" font-weight="800" letter-spacing="1.5">${label}</text>
    <text x="75" y="131" font-size="9" font-weight="700" letter-spacing="2" opacity=".8">${finisher ? 'FINISHER' : 'ROUTE 66'}</text>
  </g>
</svg>`;
}

// Finisher tee
export function tee({ title = 'EVEREST', sub = 'FINISHER · 2026', art = 'mountain-everest', w = 220 } = {}) {
  return `<svg viewBox="0 0 240 240" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} finisher shirt">
  <path d="M78 20 Q120 40 162 20 L222 52 L198 98 L176 88 V226 H64 V88 L42 98 L18 52 Z" fill="#203A57"/>
  <path d="M78 20 Q120 40 162 20 Q150 34 120 36 Q90 34 78 20 Z" fill="#162B42"/>
  <image href="${A(art)}" x="88" y="62" width="64" height="64"/>
  <g font-family="Plus Jakarta Sans,Inter,sans-serif" fill="#fff" text-anchor="middle">
    <text x="120" y="146" font-size="15" font-weight="800" letter-spacing="3">${title}</text>
    <text x="120" y="162" font-size="8.5" font-weight="700" letter-spacing="2" opacity=".8">${sub}</text>
  </g>
</svg>`;
}

// Landmark miniature on a plinth (from the existing collectible art)
export function miniature({ art = 'mountain-everest', title = 'MOUNT EVEREST', w = 220 } = {}) {
  return `<svg viewBox="0 0 240 240" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} miniature">
  <defs><linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3F48"/><stop offset="1" stop-color="#15181D"/></linearGradient></defs>
  <ellipse cx="120" cy="214" rx="86" ry="10" fill="#000" opacity=".4"/>
  <path d="M44 170 H196 L186 210 H54 Z" fill="url(#pl)"/>
  <rect x="44" y="164" width="152" height="8" rx="3" fill="#4B515B"/>
  <image href="${A(art)}" x="50" y="34" width="140" height="140"/>
  <text x="120" y="196" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-size="9.5" font-weight="700" letter-spacing="2" fill="#E7C36A">${title}</text>
</svg>`;
}

export function sticker(art = 'reaction-goat', w = 150) {
  return `<img src="${A(art)}" alt="" style="width:${w}px;filter:drop-shadow(0 0 0 #fff) drop-shadow(3px 0 0 #fff) drop-shadow(-3px 0 0 #fff) drop-shadow(0 3px 0 #fff) drop-shadow(0 -3px 0 #fff) drop-shadow(0 8px 14px rgba(0,0,0,.4))">`;
}

// Trail marker collectible (placeholder drawing until real photos): a small wooden post with a white blaze and its place.
export function marker({ place = 'Springer Mountain', sub = 'GEORGIA', w = 200 } = {}) {
  return `<svg viewBox="0 0 200 240" width="${w}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${place} trail marker">
  <defs><linearGradient id="wd" x1="0" x2="1"><stop offset="0" stop-color="#6B4A2E"/><stop offset=".5" stop-color="#8A6440"/><stop offset="1" stop-color="#5A3D25"/></linearGradient></defs>
  <ellipse cx="100" cy="222" rx="66" ry="8" fill="#000" opacity=".3"/>
  <rect x="38" y="196" width="124" height="22" rx="3" fill="#2E2A26"/>
  <rect x="84" y="40" width="32" height="160" rx="3" fill="url(#wd)"/>
  <rect x="94" y="52" width="12" height="26" fill="#F4F1EA"/>
  <rect x="26" y="96" width="148" height="44" rx="4" fill="url(#wd)"/>
  <text x="100" y="117" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-size="12.5" font-weight="800" fill="#F4E6C8">${place.toUpperCase()}</text>
  <text x="100" y="132" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-size="8.5" font-weight="700" letter-spacing="2" fill="#E2CFA8">${sub}</text>
  <text x="100" y="211" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-size="7.5" font-weight="700" letter-spacing="2" fill="#C9B48A">APPALACHIAN TRAIL</text>
</svg>`;
}
