"use client";

import { useState } from "react";
import { Baby, Banknote, Book, Briefcase, Bus, Car, Coffee, CreditCard, Droplet, Dumbbell, Film, Flame, Fuel, Gamepad2, Gift, GraduationCap, HeartPulse, House, Landmark, Music, PartyPopper, PawPrint, Pill, PiggyBank, Plane, Receipt, Scissors, ShieldCheck, Shirt, ShoppingCart, Smartphone, Sofa, Tag, Tv, TrendingUp, Utensils, Wallet, Wifi, Wrench, Zap, type LucideIcon } from "lucide-react";
import { CATEGORY_ICONS, type CategoryIconName } from "@/lib/category-icons";

const ICONS: Record<CategoryIconName, LucideIcon> = { Baby, Banknote, Book, Briefcase, Bus, Car, Coffee, CreditCard, Droplet, Dumbbell, Film, Flame, Fuel, Gamepad2, Gift, GraduationCap, HeartPulse, House, Landmark, Music, PartyPopper, PawPrint, Pill, PiggyBank, Plane, Receipt, Scissors, ShieldCheck, Shirt, ShoppingCart, Smartphone, Sofa, Tag, Tv, TrendingUp, Utensils, Wallet, Wifi, Wrench, Zap };

export function CategoryIcon({ name, size = 14 }: { name?: string | null; size?: number }) {
  const Icon = name && name in ICONS ? ICONS[name as CategoryIconName] : null;
  return Icon ? <Icon size={size} aria-hidden="true" /> : null;
}

/** Form field: submits `houseType` (empty = not part of the house tracker). */
export function HouseTypeSelect({ initial, disabled }: { initial?: string | null; disabled?: boolean }) {
  return <label>Haus-Tracker<select name="houseType" defaultValue={initial ?? ""} disabled={disabled}><option value="">Nicht im Haus-Tracker</option><option value="PURCHASE">Hauskauf (z. B. Kredit)</option><option value="RENOVATION">Renovierung</option></select></label>;
}

/** Form field: submits the cost type as `costType` (only relevant for expenses). */
export function CostTypeSelect({ initial, disabled, onChange }: { initial?: string | null; disabled?: boolean; onChange?: (value: string) => void }) {
  return <label>Kostenart<select name="costType" defaultValue={initial ?? ""} disabled={disabled} onChange={(event) => onChange?.(event.target.value)}><option value="">Nicht festgelegt</option><option value="FIXED">Fix (gleichbleibend)</option><option value="VARIABLE">Variabel (schwankend)</option></select></label>;
}

/** Form field: submits the selected icon name as `icon` (empty = no icon). */
export function IconPicker({ initial }: { initial?: string | null }) {
  const [value, setValue] = useState(initial ?? "");
  return <div className="icon-field">
    <span className="icon-field-label">Symbol (optional)</span>
    <input type="hidden" name="icon" value={value} />
    <div className="icon-grid" role="radiogroup" aria-label="Symbol">
      <button type="button" role="radio" aria-checked={value === ""} className={`icon-choice ${value === "" ? "selected" : ""}`} title="Kein Symbol" onClick={() => setValue("")}>–</button>
      {CATEGORY_ICONS.map((name) => <button type="button" role="radio" aria-checked={value === name} key={name} className={`icon-choice ${value === name ? "selected" : ""}`} title={name} aria-label={name} onClick={() => setValue(name)}><CategoryIcon name={name} size={16} /></button>)}
    </div>
  </div>;
}
