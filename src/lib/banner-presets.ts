// ============================================================================
// Ruvexi - Discord-Style Salon Banners & Respected Salon Presets
// ============================================================================

export interface BannerPreset {
  id: string;
  name: string;
  category: "Luxury Atmosphere" | "Hair & Styling" | "Spa & Aesthetics" | "Grooming & Lounge";
  background: string;
  imageUrl: string;
  accentColor: string;
  description: string;
  isNitroStyle?: boolean;
  textColor?: string;
}

export const DISCORD_BANNER_PRESETS: BannerPreset[] = [
  {
    id: "editorial-hair",
    name: "Editorial Hair & Mirror Atelier",
    category: "Hair & Styling",
    imageUrl: "/images/banner-editorial-hair.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.2), rgba(9,9,11,0.86)), url('/images/banner-editorial-hair.jpg') center/cover no-repeat",
    accentColor: "#FACC15",
    description: "Illuminated halo mirrors, black leather styling chairs, and champagne gold counters",
    isNitroStyle: true,
  },
  {
    id: "barber-grooming",
    name: "Heritage Grooming & Barber Lounge",
    category: "Grooming & Lounge",
    imageUrl: "/images/banner-barber-grooming.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.22), rgba(9,9,11,0.88)), url('/images/banner-barber-grooming.jpg') center/cover no-repeat",
    accentColor: "#F97316",
    description: "Dark walnut paneling, cognac leather chairs, and warm amber pendant lighting",
    isNitroStyle: true,
  },
  {
    id: "aesthetics-facial",
    name: "Travertine Skin & Facial Suite",
    category: "Spa & Aesthetics",
    imageUrl: "/images/banner-aesthetics-facial.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.2), rgba(9,9,11,0.85)), url('/images/banner-aesthetics-facial.jpg') center/cover no-repeat",
    accentColor: "#38BDF8",
    description: "Serene travertine stone walls, indirect cove lighting, and botanical eucalyptus",
    isNitroStyle: true,
  },
  {
    id: "stylist-lounge",
    name: "Master Stylist Consultation Lounge",
    category: "Hair & Styling",
    imageUrl: "/images/stylist-consultation.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.22), rgba(9,9,11,0.86)), url('/images/stylist-consultation.jpg') center/cover no-repeat",
    accentColor: "#F43F5E",
    description: "Warm editorial salon consultation space with bespoke beauty rituals",
    isNitroStyle: true,
  },
  {
    id: "atelier-ambience",
    name: "Noir Champagne Salon Ambience",
    category: "Luxury Atmosphere",
    imageUrl: "/images/hero-bg.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.25), rgba(9,9,11,0.88)), url('/images/hero-bg.jpg') center/cover no-repeat",
    accentColor: "#A855F7",
    description: "Moody luxury studio atmosphere with soft architectural highlights",
    isNitroStyle: true,
  },
  {
    id: "reception-concierge",
    name: "Modern Reception & Concierge",
    category: "Grooming & Lounge",
    imageUrl: "/images/checkout-pos.jpg",
    background: "linear-gradient(to bottom, rgba(9,9,11,0.25), rgba(9,9,11,0.88)), url('/images/checkout-pos.jpg') center/cover no-repeat",
    accentColor: "#06B6D4",
    description: "Sleek modern front-desk hospitality lounge and digital studio counter",
    isNitroStyle: false,
  },
];

export const BRAND_ACCENT_COLORS = [
  { name: "Imperial Gold", hex: "#FACC15", text: "#080808" },
  { name: "Discord Blurple", hex: "#5865F2", text: "#FFFFFF" },
  { name: "Emerald Jade", hex: "#10B981", text: "#080808" },
  { name: "Cyber Cyan", hex: "#06B6D4", text: "#080808" },
  { name: "Rose Quartz", hex: "#F43F5E", text: "#FFFFFF" },
  { name: "Celestial Violet", hex: "#A855F7", text: "#FFFFFF" },
  { name: "Sunset Orange", hex: "#F97316", text: "#080808" },
  { name: "Electric Sky", hex: "#38BDF8", text: "#080808" },
];

// ============================================================================
// Respected Salons Registry (Multi-tenant booking presets)
// ============================================================================

// Helper to resolve CSS background for any salon
export function resolveSalonBannerStyle(
  salon: {
    bannerPreset?: string;
    bannerUrl?: string;
    bannerGradient?: string;
  }
): React.CSSProperties {
  // If custom gradient is set
  if (salon.bannerGradient && salon.bannerGradient.trim()) {
    return {
      background: salon.bannerGradient,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }

  // If custom image URL is uploaded or provided
  if (salon.bannerUrl && salon.bannerUrl.trim()) {
    return {
      backgroundImage: `linear-gradient(to bottom, rgba(14,14,16,0.2) 0%, rgba(14,14,16,0.85) 100%), url('${salon.bannerUrl}')`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }

  // If preset is selected
  const preset = DISCORD_BANNER_PRESETS.find((p) => p.id === salon.bannerPreset);
  if (preset) {
    if (preset.background.includes("url(")) {
      return {
        background: preset.background,
        backgroundSize: "cover",
        backgroundPosition: "center",
      };
    }
    return {
      background: preset.background,
    };
  }

  // Fallback default (Editorial Hair & Mirror Atelier photo)
  return {
    background: "linear-gradient(to bottom, rgba(9,9,11,0.2), rgba(9,9,11,0.85)), url('/images/hero-showcase.jpg') center/cover no-repeat",
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}

