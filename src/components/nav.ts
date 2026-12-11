import { BarChart3, BriefcaseBusiness, Calendar, Film, Home, PenLine, RadioTower, Settings, Workflow } from 'lucide-react';

// scoped: sahifa tanlangan kanal bo'yicha ko'rsatiladi
export const NAV = [
  { to: '/narxtop', name: 'Narxtop', sub: 'Ish beruvchi vazifalari, holati, to‘lovlar va Excel hisobot', icon: BriefcaseBusiness, group: 'Mijoz', scoped: false },
  { to: '/', name: 'Boshqaruv', sub: 'Nima qilish kerak, keyingi video va natijalar', icon: Home, group: 'Zavod', scoped: true },
  { to: '/reja', name: 'Reja va kalendar', sub: 'Qachon nima chiqadi va tayyormi', icon: Calendar, group: 'Zavod', scoped: true },
  { to: '/ssenariylar', name: 'Ssenariylar', sub: 'G‘oyadan joylashgacha ishlab chiqarish liniyasi', icon: PenLine, group: 'Zavod', scoped: true },
  { to: '/videolar', name: 'Videolar', sub: 'Har bir video qayerda, qachon joylandi va qanday natija berdi', icon: Film, group: 'Zavod', scoped: true },
  { to: '/tahlil', name: 'Tahlil', sub: 'Nima ishlayapti, qachon joylash kerak', icon: BarChart3, group: 'Natija', scoped: true },
  { to: '/platformalar', name: 'Kanallar', sub: 'PixelMind, ONGORA, NEGA LAB: akkauntlar, holat va obunachilar', icon: RadioTower, group: 'Natija', scoped: false },
  { to: '/konveyer', name: 'Konveyer va API', sub: 'Avtomatik joylash navbati va integratsiyalar', icon: Workflow, group: 'Tizim', scoped: false },
  { to: '/sozlamalar', name: 'Sozlamalar', sub: 'Maqsadlar, ma’lumotlar va ko‘rinish', icon: Settings, group: 'Tizim', scoped: false },
] as const;
