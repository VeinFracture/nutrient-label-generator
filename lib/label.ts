export const ingredientUnits = ["mg", "g", "µg", "IU"] as const;
export const maxCategories = 12;
export const maxIngredientGroups = maxCategories + 1; // Allow an uncategorized group alongside the named categories.
export const maxIngredients = 120;
export const maxBackgroundBytes = 4 * 1024 * 1024;
export const amountPattern = /^\d{1,6}(?:\.\d{1,3})?$/;
export const servingsPattern = /^(?:[1-9]\d{0,3}|10000)$/;
export const projectIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export type Ingredient = {
  id: string;
  name: string;
  detail: string;
  amount: string;
  unit: (typeof ingredientUnits)[number];
};

export type Category = {
  id: string;
  name: string;
  ingredients: Ingredient[];
};

export type Label = {
  title: string;
  servings: string;
  backgroundColor: string;
  inkColor: string;
  categoryColor: string;
  categories: Category[];
};

export type ProjectContent = { name: string; label: Label };

export const emptyProject: ProjectContent = {
  name: "",
  label: {
    title: "Active ingredients",
    servings: "30",
    backgroundColor: "#FFFFFF",
    inkColor: "#292162",
    categoryColor: "#DCD7FB",
    categories: [],
  },
};

const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });

export function formatNumber(value: number) {
  return numberFormat.format(value);
}

export function formatIngredientAmount({ amount, unit }: Ingredient) {
  return amountPattern.test(amount) ? `${formatNumber(Number(amount))} ${unit}` : "—";
}

export function formatMass(thousandthsOfMg: number) {
  if (thousandthsOfMg >= 1_000_000) {
    return `${formatNumber(thousandthsOfMg / 1_000_000)} g`;
  }
  return `${formatNumber(thousandthsOfMg / 1_000)} mg`;
}

export function getPrintableCategories(label: Label) {
  return label.categories.map((category) => ({
    ...category,
    ingredients: category.ingredients.filter((ingredient) => ingredient.name.trim()),
  })).filter((category) => category.ingredients.length);
}

export function getLabelTotals(label: Label) {
  let perServing = 0;
  let count = 0;
  for (const { ingredients } of label.categories) {
    for (const ingredient of ingredients) {
      if (!ingredient.name.trim()) continue;
      count++;
      if (ingredient.unit !== "mg" || !amountPattern.test(ingredient.amount)) continue;
      const [whole, fraction = ""] = ingredient.amount.split(".");
      perServing += Number(whole) * 1_000 + Number(fraction.padEnd(3, "0"));
    }
  }
  const servings = servingsPattern.test(label.servings) ? Number(label.servings) : 0;
  return { count, perServing, servings, perContainer: perServing * servings };
}

export function categoryInk(color: string) {
  const [red, green, blue] = [1, 3, 5].map((index) => {
    const channel = parseInt(color.slice(index, index + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue > 0.179 ? "#000000" : "#FFFFFF";
}
