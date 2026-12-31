import type { ImageSourcePropType } from "react-native";
import type { Trek } from "@f7/content";

/**
 * The gym's own photos, bundled with the app so every screen is photo-led
 * offline and on first open. Classes map by id; treks use the cover the
 * owner uploaded from /admin when there is one, else the ridge shot.
 * `photo(name)` resolves the string names used by shared/feed.ts.
 */

const CLASS: Record<string, ImageSourcePropType> = {
  strength: require("@/assets/photos/strength.webp"),
  hiit: require("@/assets/photos/hiit.webp"),
  crossfit: require("@/assets/photos/crossfit.webp"),
  cardio: require("@/assets/photos/cardio.webp"),
  yoga: require("@/assets/photos/yoga.webp"),
  ladies: require("@/assets/photos/ladies.webp"),
  personal: require("@/assets/photos/personal.webp"),
  combat: require("@/assets/photos/combat.webp"),
};

export const gymPhotos = {
  floor: require("@/assets/photos/gym-floor.webp") as ImageSourcePropType,
  weights: require("@/assets/photos/gym-weights.webp") as ImageSourcePropType,
  trek: require("@/assets/photos/trek.webp") as ImageSourcePropType,
  hero: require("@/assets/photos/hero.webp") as ImageSourcePropType,
};

/**
 * Campaign photos (Oct 2026 HD set) for Home, Treks, Transform and the
 * tracker. Names match the slots in the image-prompt sheet. Metro needs
 * literal requires.
 */
const CAMPAIGN: Record<string, ImageSourcePropType> = {
  "treks-hero": require("@/assets/photos/treks-hero.webp"),
  "treks-front": require("@/assets/photos/treks-front.webp"),
  "hero-bottle": require("@/assets/photos/home/hero-bottle.webp"),
  "hero-trek": require("@/assets/photos/home/hero-trek.webp"),
  "hero-pt": require("@/assets/photos/home/hero-pt.webp"),
  "store-strip": require("@/assets/photos/home/store-strip.webp"),
  "discover-yoga": require("@/assets/photos/discover/yoga.webp"),
  "discover-treks": require("@/assets/photos/discover/treks.webp"),
  "discover-ladies": require("@/assets/photos/discover/ladies.webp"),
  "discover-pt": require("@/assets/photos/discover/pt.webp"),
  "discover-weight-loss": require("@/assets/photos/discover/weight-loss.webp"),
  "discover-apparel": require("@/assets/photos/discover/apparel.webp"),
  "discover-accessories": require("@/assets/photos/discover/accessories.webp"),
  "discover-shoes": require("@/assets/photos/discover/shoes.webp"),
  "fitedit-strength-coach": require("@/assets/photos/fitedit/strength-coach.webp"),
  "fitedit-iron-levels": require("@/assets/photos/fitedit/iron-levels.webp"),
  "fitedit-ladies-hour": require("@/assets/photos/fitedit/ladies-hour.webp"),
  "fitway-eat-better": require("@/assets/photos/fitway/eat-better.webp"),
  "fitway-sleep": require("@/assets/photos/fitway/sleep.webp"),
  "recipe-one-pot": require("@/assets/photos/recipes/one-pot-hero.webp"),
  "recipe-kappi-tiramisu": require("@/assets/photos/recipes/kappi-tiramisu.webp"),
  "recipe-oats-bibimbap": require("@/assets/photos/recipes/oats-bibimbap.webp"),
  "recipe-ragi-dosa": require("@/assets/photos/recipes/ragi-dosa.webp"),
  "people-trekker": require("@/assets/photos/people/trekker.webp"),
  "people-lifter": require("@/assets/photos/people/lifter.webp"),
  "transform-centre": require("@/assets/photos/transform/centre.webp"),
};

const BY_NAME: Record<string, ImageSourcePropType> = {
  ...CLASS,
  ...CAMPAIGN,
  "gym-floor": gymPhotos.floor,
  "gym-weights": gymPhotos.weights,
  trek: gymPhotos.trek,
  hero: gymPhotos.hero,
};

/** True when a bundled photo exists under this name. */
export function hasPhoto(name: string): boolean {
  return name in BY_NAME;
}

export function classPhoto(id: string): ImageSourcePropType {
  return CLASS[id] ?? gymPhotos.weights;
}

/** Any photo by its short name ("strength", "trek", "gym-floor" …). */
export function photo(name: string): ImageSourcePropType {
  return BY_NAME[name] ?? gymPhotos.floor;
}

export function trekPhoto(trek: Pick<Trek, "image">): ImageSourcePropType {
  return trek.image && /^https?:/.test(trek.image) ? { uri: trek.image } : gymPhotos.trek;
}

/** A real photo of the dish, for the few we have. */
export function foodPhoto(name: string): ImageSourcePropType | undefined {
  if (/ragi dosa/i.test(name)) return photo("recipe-ragi-dosa");
  if (/bibimbap/i.test(name)) return photo("recipe-oats-bibimbap");
  return undefined;
}
