/** Uygulamanın kendi çizimleri; 24 birimlik karede, yuvarlak uçlu çizgi. */
export const ICONS = {
  bugun: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="0.1 4.35" stroke-width="3"/><circle cx="12" cy="12" r="2"/>',
  takvim: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  analiz: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  ayar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  kilit: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  parmak: '<path d="M6 10.5a6.2 6.2 0 0 1 12 0c.5 2.5.4 4.8-.3 7M9 20c.9-2.3 1.2-4.7 1-7.5a2.1 2.1 0 0 1 4.2 0c.1 2.8-.2 5.4-1 8M5.6 16c.4-1.1.5-2.2.4-3.3"/>',
  tik: '<path d="M5.5 12.5l4.2 4.2 8.8-9.4"/>',
  sol: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  sag: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  yukari: '<path d="M5.5 14.5 12 8l6.5 6.5"/>',
  asagi: '<path d="M5.5 9.5 12 16l6.5-6.5"/>',
  kapat: '<path d="M6 6l12 12M18 6 6 18"/>',
  sil: '<path d="M8.5 5.5h12v13h-12L3 12zM11.5 9.5l5 5M16.5 9.5l-5 5"/>',
  zil: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4"/>',
  arti: '<path d="M12 5v14M5 12h14"/>',
  eksi: '<path d="M5 12h14"/>',
  kalem: '<path d="M4 20l1-4.5L16 4.5 19.5 8 8.5 19zM14 6.5 17.5 10"/>',
} as const;
export type IconName = keyof typeof ICONS;

export const iconXml = (name: IconName, color: string, stroke = 1.8) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g></svg>`;
