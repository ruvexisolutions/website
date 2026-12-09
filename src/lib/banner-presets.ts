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
    background: "linear-gradient(to bottom, rgba(36,23,16,0.18), rgba(36,23,16,0.82)), url('/images/banner-editorial-hair.jpg') center/cover no-repeat",
    accentColor: "#9E7651",
    description: "Warm sandstone counters, espresso oak fluted walls, and brushed bronze halo mirrors",
    isNitroStyle: true,
  },
  {
    id: "barber-grooming",
    name: "Heritage Grooming & Barber Lounge",
    category: "Grooming & Lounge",
    imageUrl: "/images/barber-club.jpg",
    background: "linear-gradient(to bottom, rgba(36,23,16,0.2), rgba(36,23,16,0.84)), url('/images/barber-club.jpg') center/cover no-repeat",
    accentColor: "#B58E65",
    description: "Espresso walnut paneling, cognac leather chairs, and warm travertine counters",
    isNitroStyle: true,
  },
  {
    id: "aesthetics-facial",
    name: "Travertine Skin & Facial Suite",
    category: "Spa & Aesthetics",
    imageUrl: "/images/banner-aesthetics-facial.jpg",
    background: "linear-gradient(to bottom, rgba(36,23,16,0.16), rgba(36,23,16,0.78)), url('/images/banner-aesthetics-facial.jpg') center/cover no-repeat",
    accentColor: "#9E7651",
    description: "Serene travertine stone walls, indirect cove lighting, and botanical eucalyptus",
    isNitroStyle: true,
  },
  {
    id: "stylist-lounge",
    name: "Master Stylist Consultation Lounge",
    category: "Hair & Styling",
    imageUrl: "/images/stylist-consultation.jpg",
    background: "linear-gradient(to bottom, rgba(36,23,16,0.18), rgba(36,23,16,0.82)), url('/images/stylist-consultation.jpg') center/cover no-repeat",
    accentColor: "#9E7651",
    description: "Warm editorial salon consultation space with bespoke beauty rituals",
    isNitroStyle: true,
  },
  {
    id: "atelier-ambience",
    name: "Cream & Espresso Flagship Atrium",
    category: "Luxury Atmosphere",
    imageUrl: "/images/hero-bg.jpg",
    background: "linear-gradient(to bottom, rgba(36,23,16,0.2), rgba(36,23,16,0.82)), url('/images/hero-bg.jpg') center/cover no-repeat",
    accentColor: "#36251D",
    description: "Linen cream limewash arches paired with roasted espresso wood slats and bronze glow",
    isNitroStyle: true,
  },
  {
    id: "reception-concierge",
    name: "Sculpted Nail & Reception Lounge",
    category: "Grooming & Lounge",
    imageUrl: "/images/nail-lounge.jpg",
    background: "linear-gradient(to bottom, rgba(36,23,16,0.18), rgba(36,23,16,0.82)), url('/images/nail-lounge.jpg') center/cover no-repeat",
    accentColor: "#9E7651",
    description: "Honed travertine manicure studio with espresso velvet seating and bronze lighting",
    isNitroStyle: false,
  },
];

export const BRAND_ACCENT_COLORS = [
  { name: "Brushed Bronze", hex: "#9E7651", text: "#FFFDF9" },
  { name: "Espresso Roast", hex: "#36251D", text: "#F2E7D5" },
  { name: "Warm Camel", hex: "#B58E65", text: "#FFFDF9" },
  { name: "Linen Cream", hex: "#F2E7D5", text: "#36251D" },
  { name: "Sage Botanical", hex: "#526B55", text: "#FFFDF9" },
  { name: "Rose Clay", hex: "#B46B66", text: "#FFFDF9" },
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
      backgroundImage: `linear-gradient(to bottom, rgba(36,23,16,0.18) 0%, rgba(36,23,16,0.82) 100%), url('${salon.bannerUrl}')`,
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

  // Fallback default (Cream & Espresso Hair Atelier photo)
  return {
    background: "linear-gradient(to bottom, rgba(36,23,16,0.18), rgba(36,23,16,0.82)), url('/images/hero-showcase.jpg') center/cover no-repeat",
    backgroundSize: "cover",
    backgroundPosition: "center",
  };
}

