import type { ComponentProps } from "react";
import type { Ionicons } from "@expo/vector-icons";
import type { RecipeCategory, RecipeDiet } from "@f7/content";

type Icon = ComponentProps<typeof Ionicons>["name"];

/** One icon per recipe category, for recipes without a photo. */
export const RECIPE_ICON: Record<RecipeCategory, Icon> = {
  breakfast: "sunny", kuzhambu: "flame", sabzi: "leaf", rice: "restaurant", roti: "disc",
  chicken: "bonfire", mutton: "flame", fish: "fish", egg: "egg", protein: "barbell",
  snack: "fast-food", soup: "cafe", salad: "nutrition", chutney: "color-fill", sweet: "ice-cream", juice: "wine",
};

/** The dot beside a recipe: green veg, amber egg, red non-veg. Always shown with the word. */
export const DIET: Record<RecipeDiet, { label: string; color: string }> = {
  veg: { label: "Veg", color: "#2e9e5b" },
  egg: { label: "Egg", color: "#e0a100" },
  nonveg: { label: "Non-veg", color: "#d64545" },
};
