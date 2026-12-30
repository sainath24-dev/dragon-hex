export const SITE_CONFIG = {
  brandName: "DRAGONHEX ESPORTS",
  shortName: "DRAGONHEX",
  tagline: "Free Fire Tournaments & Daily Scrims",
  description:
    "Official DragonHex Esports platform for Free Fire MAX tournaments, daily scrims, Champion Rush, live points tables, and squad voice rooms.",
  domain: process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3001",
  supportEmail: "",
  discordUrl: "",
  youtubeUrl: "https://www.youtube.com/@DragonHexESports",
  instagramUrl: "https://www.instagram.com/dragonhexesports",
  location: "Cuttack, Odisha, India",
  legalEntity: "DragonHex Esports",
  gstin: "",
  ogaiRegNo: "",
  currency: "INR",
  currencySymbol: "₹",
  gameDisclaimer:
    "Independent community esports platform. Not affiliated with or endorsed by Garena.",
} as const;

export const FREE_FIRE_MAPS = [
  "Bermuda",
  "Purgatory",
  "Kalahari",
  "Alpine",
  "NeXTerra",
  "Solara",
] as const;

export type FreeFireMap = (typeof FREE_FIRE_MAPS)[number];
