export interface LogoItem {
  src: string;
  alt: string;
  label: string;
}

export const DRIVE_URL =
  'https://drive.google.com/drive/folders/17Cq4kaG9C9S1aXyA0SLF7PC7p0xg8SO3?usp=drive_link';
export const WHATSAPP_URL = 'https://wa.me/221783333175';
export const EMAIL = 'mbowpapealiou@gmail.com';
export const PHONE_DISPLAY = '+221 78 333 31 75';
export const PHONE_HREF = 'tel:+221783333175';
export const LINKEDIN_URL = 'https://linkedin.com/in/aliou-mbow-4b5ba7350';
export const PORTRAIT_SRC = '/images/aliou-mbow-af32.webp?v=2';

export const navLinks = [
  { href: '#apropos', label: 'À propos' },
  { href: '#services', label: 'Services' },
  { href: '#projets', label: 'Projets' },
  { href: '#parcours', label: 'Parcours' },
  { href: '#contact', label: 'Contact' },
];

export const expertiseCards = [
  {
    title: 'Monétisation',
    description: 'Transformer une audience et des contenus en revenus.',
  },
  {
    title: 'Publicité',
    description: 'Campagnes sur Meta, Google et TikTok.',
  },
  {
    title: 'Boostage',
    description: 'Mettre en avant les publications pour gagner en portée.',
  },
  {
    title: 'Vente en ligne',
    description: 'Boutiques Shopify pour des produits physiques et autres.',
  },
];

export const regiesLogos: LogoItem[] = [
  { src: '/images/meta-ads-3c1b.webp', alt: 'Meta Ads', label: 'Meta Ads' },
  { src: '/images/google-ads-dffd.webp', alt: 'Google Ads', label: 'Google Ads' },
  { src: '/images/tiktok-ads-c970.webp', alt: 'TikTok Ads', label: 'TikTok Ads' },
];

export const socialLogos: LogoItem[] = [
  { src: '/images/facebook-9509.webp', alt: 'Facebook', label: 'Facebook' },
  { src: '/images/instagram-b993.webp', alt: 'Instagram', label: 'Instagram' },
  { src: '/images/tiktok-57aa.webp', alt: 'TikTok', label: 'TikTok' },
  { src: '/images/youtube-95b1.webp', alt: 'YouTube', label: 'YouTube' },
  { src: '/images/linkedin-e80d.webp', alt: 'LinkedIn', label: 'LinkedIn' },
  { src: '/images/x-e257.webp', alt: 'X', label: 'X' },
  { src: '/images/meta-6ce1.webp', alt: 'Meta', label: 'Meta' },
];

export const videoLogos: LogoItem[] = [
  { src: '/images/premiere-pro-97c0.webp', alt: 'Premiere Pro', label: 'Premiere Pro' },
  { src: '/images/capcut-d398.webp', alt: 'CapCut', label: 'CapCut' },
];

export const toolLogos: LogoItem[] = [
  { src: '/images/shopify-4081.webp', alt: 'Shopify', label: 'Shopify' },
  { src: '/images/obs-studio-54a2.webp', alt: 'OBS Studio', label: 'OBS Studio' },
  { src: '/images/microsoft-be4e.webp', alt: 'Microsoft', label: 'Microsoft' },
  { src: '/images/canva-c61e.webp', alt: 'Canva', label: 'Canva' },
  { src: '/images/photoshop-ec1d.webp', alt: 'Photoshop', label: 'Photoshop' },
  { src: '/images/autre-outil-cdc5.webp', alt: 'Autre outil', label: 'Autre outil' },
  { src: '/images/et-plus-0e32.webp', alt: 'Et plus', label: 'Et plus' },
];

export const languageLogos: LogoItem[] = [
  { src: '/images/html-026b.webp', alt: 'HTML', label: 'HTML' },
  { src: '/images/css-8eb9.webp', alt: 'CSS', label: 'CSS' },
  { src: '/images/javascript-33d0.webp', alt: 'JavaScript', label: 'JavaScript' },
  { src: '/images/php-cf16.webp', alt: 'PHP', label: 'PHP' },
  { src: '/images/python-f306.webp', alt: 'Python', label: 'Python' },
];

export const organizationLogos: LogoItem[] = [
  { src: '/images/gold-marketing-3f32.webp', alt: 'Gold Marketing', label: 'Gold Marketing' },
  { src: '/images/chariow-ab15.webp', alt: 'Chariow', label: 'Chariow' },
  { src: '/images/aedec-de-passy-1951.webp', alt: 'AEDEC de Passy', label: 'AEDEC de Passy' },
  { src: '/images/aerdt-246d.webp', alt: 'AERDT', label: 'AERDT' },
  { src: '/images/cabinet-des-elites-8f49.webp', alt: 'Cabinet des Élites', label: 'Cabinet des Élites' },
  { src: '/images/universite-club-de-thies-6be4.webp', alt: 'Université Club de Thiès', label: 'Université Club de Thiès' },
  { src: '/images/entre-nous-507a.webp', alt: 'Entre Nous', label: 'Entre Nous' },
  { src: '/images/ceercoop-de-passy-1473.webp', alt: 'CEERCOOP de Passy', label: 'CEERCOOP de Passy' },
  { src: '/images/mio-5664.jpg', alt: 'MIO', label: 'MIO' },
];

export const services = [
  {
    image: '/images/image-3602.jpg',
    alt: 'Marketing digital',
    title: 'Marketing digital',
    description: 'Stratégie de contenu, présence en ligne et personal branding.',
  },
  {
    image: '/images/image-16b7.png',
    alt: 'Outils d’IA et productivité',
    title: 'Outils d’IA et productivité',
    description: 'Utiliser l’IA pour produire plus vite et mieux organiser le travail.',
  },
  {
    image: '/images/image-b507.jpg',
    alt: 'Management et coordination',
    title: 'Management et coordination',
    description: 'Planification, animation d’équipe et suivi des objectifs.',
  },
];

export const projects = [
  {
    title: 'Base de données de gestion Microsoft Access',
    description: 'Tables, relations et requêtes multicritères pour les besoins de l’entreprise.',
    href: DRIVE_URL,
  },
  {
    title: 'Pilotage des ventes avec Intellia',
    description: 'Suivi du chiffre d’affaires, des stocks et fidélisation des clients.',
    href: DRIVE_URL,
  },
  {
    title: 'Contenu digital et personal branding',
    description: 'De l’idée à la publication et à l’engagement de l’audience.',
    href: DRIVE_URL,
  },
  {
    title: 'Travaux de management des organisations',
    description: 'Organisation, circuits d’information et audit, cursus MIO.',
    href: DRIVE_URL,
  },
];

export const parcoursItems = [
  { tag: 'Entreprise', title: 'CEO', org: 'Gold Marketing' },
  { tag: 'Marketing digital', title: 'Expert en marketing digital', org: 'Produits digitaux sur Chariow' },
  { tag: 'Association', title: 'Direction artistique et communication', org: 'AEDEC de Passy' },
  { tag: 'Ancien poste', title: 'Community manager', org: 'Université Club de Thiès (UCT)' },
  { tag: 'Entreprise', title: 'Montage vidéo', org: 'Cabinet des Élites' },
  { tag: '2024 à aujourd’hui', title: 'Adjoint de la Commission Pédagogique', org: 'UFR SES, Université Iba Der Thiam de Thiès' },
  { tag: '2023 – 2024', title: 'Président de la Commission Sociale', org: 'CEERCOOP de Passy, Thiès' },
  { tag: '2023 – 2024', title: 'Président de la Commission Pédagogique', org: 'AERDT de Darou Mouhty, Thiès' },
  { tag: 'En continu', title: 'Activité commerciale et création de contenu', org: 'Projet personnel et digital' },
];

export const methodSteps = [
  { number: '1', title: 'Écouter', description: 'Comprendre le besoin, le public et les contraintes.' },
  { number: '2', title: 'Planifier', description: 'Fixer les objectifs, les priorités et le calendrier.' },
  { number: '3', title: 'Produire', description: 'Créer les contenus, les bases et les outils.' },
  { number: '4', title: 'Suivre', description: 'Mesurer les résultats et ajuster.' },
];
