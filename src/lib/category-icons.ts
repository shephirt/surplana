/** Lucide icon names that can be assigned to a category (shared by server validation and UI). */
export const CATEGORY_ICONS = [
  "House", "Sofa", "Zap", "Flame", "Droplet", "Wifi", "Smartphone", "Tv",
  "Car", "Fuel", "Bus", "Plane", "Wrench",
  "ShoppingCart", "Utensils", "Coffee", "Shirt", "Scissors", "Gift",
  "ShieldCheck", "HeartPulse", "Pill", "Baby", "PawPrint", "GraduationCap", "Book",
  "PartyPopper", "Film", "Gamepad2", "Music", "Dumbbell",
  "Wallet", "PiggyBank", "Banknote", "CreditCard", "Receipt", "Landmark", "Briefcase", "TrendingUp", "Tag",
] as const;

export const COST_TYPES = ["FIXED", "VARIABLE"] as const;
export type CostType = (typeof COST_TYPES)[number];
export const isCostType = (value: unknown): value is CostType => typeof value === "string" && (COST_TYPES as readonly string[]).includes(value);
export const costTypeLabel: Record<CostType, string> = { FIXED: "Fix", VARIABLE: "Variabel" };

export const HOUSE_TYPES = ["PURCHASE", "RENOVATION"] as const;
export type HouseType = (typeof HOUSE_TYPES)[number];
export const isHouseType = (value: unknown): value is HouseType => typeof value === "string" && (HOUSE_TYPES as readonly string[]).includes(value);
export const houseTypeLabel: Record<HouseType, string> = { PURCHASE: "Hauskauf", RENOVATION: "Renovierung" };

export type CategoryIconName = (typeof CATEGORY_ICONS)[number];
export const isCategoryIcon = (value: unknown): value is CategoryIconName => typeof value === "string" && (CATEGORY_ICONS as readonly string[]).includes(value);
