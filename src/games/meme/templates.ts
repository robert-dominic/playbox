const svg = (body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 400 400">${body}</svg>`)}`

/** Original artwork, so there is always something to caption offline. */
export const TEMPLATES: readonly { name: string; src: string }[] = [
  {
    name: 'Unimpressed cat',
    src: svg(`<rect width="400" height="400" fill="#ffcb2e"/><path d="M0 310h400v90H0z" fill="#e0a800"/><path d="M90 330V150l24-66 52 44h68l52-44 24 66v180z" fill="#2b3245"/><path d="M118 112l10 34 22-14zM282 112l-10 34-22-14z" fill="#ff6fae"/><path d="M128 188h56v14a28 28 0 0 1-56 0zM216 188h56v14a28 28 0 0 1-56 0z" fill="#fffaf0"/><path d="M146 188h20v26h-20zM234 188h20v26h-20z" fill="#15171f"/><path d="M190 236h20l-10 12z" fill="#ff6fae"/><path d="M170 274q30-22 60 0" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/><path d="M96 238l-56-10M96 254l-56 8M304 238l56-10M304 254l56 8" stroke="#fffaf0" stroke-width="4" stroke-linecap="round"/>`),
  },
  {
    name: 'Everything is on fire',
    src: svg(`<rect width="400" height="400" fill="#ff9d2e"/><path d="M0 400V210q30 40 44-20 30 50 50-40 26 60 56-10 20 60 50 0 30 60 52-10 24 70 50 10 26 50 48-10 26 50 50 10v260z" fill="#ff5f57"/><path d="M0 400V290q34 30 50-20 30 40 60-10 30 50 60 0 30 40 60 0 30 40 60 0 30 40 60 0 20 40 50 20v120z" fill="#ffd23f"/><rect x="70" y="300" width="260" height="18" rx="6" fill="#2b3245"/><path d="M96 318v82M304 318v82" stroke="#2b3245" stroke-width="16"/><rect x="146" y="158" width="108" height="96" rx="22" fill="#c9d4e4"/><rect x="162" y="182" width="76" height="34" rx="17" fill="#15171f"/><circle cx="182" cy="199" r="7" fill="#6fd3ff"/><circle cx="218" cy="199" r="7" fill="#6fd3ff"/><path d="M182 234q18 10 36 0" fill="none" stroke="#15171f" stroke-width="6" stroke-linecap="round"/><path d="M200 158v-26" stroke="#2b3245" stroke-width="6"/><circle cx="200" cy="126" r="9" fill="#ff5f57"/><path d="M156 254h88v46h-88z" fill="#93a9c6"/><path d="M280 272h30v28h-30z" fill="#fffaf0"/><path d="M310 278h12v12h-12" fill="none" stroke="#fffaf0" stroke-width="5"/>`),
  },
  {
    name: 'Two doors',
    src: svg(`<rect width="400" height="400" fill="#7ea2ff"/><path d="M0 300h400v100H0z" fill="#4c63b0"/><rect x="40" y="110" width="120" height="200" rx="8" fill="#35c46f"/><rect x="240" y="110" width="120" height="200" rx="8" fill="#ff5f57"/><circle cx="142" cy="212" r="8" fill="#fffaf0"/><circle cx="258" cy="212" r="8" fill="#fffaf0"/><path d="M76 160l16 18 34-40" fill="none" stroke="#fffaf0" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M280 140l40 40M320 140l-40 40" stroke="#fffaf0" stroke-width="12" stroke-linecap="round"/><path d="M160 400v-46a40 40 0 0 1 80 0v46z" fill="#ffd23f"/><circle cx="200" cy="286" r="38" fill="#2b3245"/><path d="M200 222q14 10 4 24M222 230q12 4 8 18" fill="none" stroke="#fffaf0" stroke-width="6" stroke-linecap="round"/>`),
  },
  {
    name: 'Big brain',
    src: svg(`<rect width="400" height="400" fill="#6a57f5"/><g stroke="#ffd23f" stroke-width="10" stroke-linecap="round"><path d="M200 30v36M84 70l24 28M316 70l-24 28M36 170h36M364 170h-36"/></g><path d="M100 178c-22-60 40-90 62-74 16-24 60-24 76 0 24-16 84 14 62 74z" fill="#ff7bd0"/><path d="M200 96v80M158 112q-8 24 14 34M242 112q8 24-14 34M126 146q18-6 24 14M274 146q-18-6-24 14" fill="none" stroke="#c94a9b" stroke-width="7" stroke-linecap="round"/><path d="M110 178h180v70a90 90 0 0 1-180 0z" fill="#ffc79c"/><path d="M130 206h50M220 206h50" stroke="#15171f" stroke-width="9" stroke-linecap="round"/><circle cx="158" cy="226" r="9" fill="#15171f"/><circle cx="242" cy="226" r="9" fill="#15171f"/><path d="M170 282q36 22 66-8" fill="none" stroke="#15171f" stroke-width="8" stroke-linecap="round"/><path d="M80 400q10-66 120-66t120 66z" fill="#15171f"/>`),
  },
  {
    name: 'Winning duck',
    src: svg(`<rect width="400" height="400" fill="#19b8a6"/><path d="M0 330h400v70H0z" fill="#0f8275"/><path d="M120 330h160v-50H120z" fill="#ffd23f"/><path d="M200 292l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#15171f"/><path d="M130 230c0-20 30-24 46-16-14-50 4-104 50-104 34 0 56 26 50 60-4 24-18 34-14 50 6 30-26 60-66 60-44 0-66-20-66-50z" fill="#fffaf0"/><path d="M270 140h50q6 16-14 22h-38z" fill="#ff9d2e"/><path d="M206 138h34M250 138h28" stroke="#15171f" stroke-width="22"/><path d="M196 134h84" stroke="#15171f" stroke-width="8"/><path d="M150 232q30 26 60 0" fill="none" stroke="#c9d4e4" stroke-width="8" stroke-linecap="round"/><path d="M206 106l-6-40 18 16 14-24 12 24 20-14-8 40z" fill="#ffd23f"/>`),
  },
  {
    name: 'Shocked box',
    src: svg(`<rect width="400" height="400" fill="#ff6fae"/><g fill="#ff93c3">${Array.from({ length: 12 }, (_, i) => `<path d="M200 200L${200 + 400 * Math.cos((i * Math.PI) / 6)} ${200 + 400 * Math.sin((i * Math.PI) / 6)} ${200 + 400 * Math.cos((i * Math.PI) / 6 + 0.26)} ${200 + 400 * Math.sin((i * Math.PI) / 6 + 0.26)}z"/>`).join('')}</g><path d="M84 146l190-66 18 44-190 66z" fill="#ff5f57"/><rect x="94" y="160" width="212" height="180" rx="22" fill="#ffd23f"/><circle cx="156" cy="226" r="28" fill="#fffaf0"/><circle cx="244" cy="226" r="28" fill="#fffaf0"/><circle cx="156" cy="226" r="9" fill="#15171f"/><circle cx="244" cy="226" r="9" fill="#15171f"/><ellipse cx="200" cy="292" rx="22" ry="28" fill="#15171f"/>`),
  },
]
