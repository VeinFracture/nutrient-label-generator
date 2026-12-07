import "server-only";
import { z } from "zod";
import {
  amountPattern,
  ingredientUnits,
  maxCategories,
  maxIngredientGroups,
  maxIngredients,
  servingsPattern,
} from "./label";

const color = z.string().regex(/^#[0-9a-f]{6}$/i, "Enter a valid label color.");

const ingredient = z.object({
  id: z.uuidv4(),
  name: z.string().trim().min(1, "Enter a name for every ingredient.").max(100),
  detail: z.string().trim().max(120),
  amount: z.string().regex(amountPattern, "Enter an amount with up to six digits and three decimal places."),
  unit: z.enum(ingredientUnits),
});

export const projectContentSchema = z.object({
  name: z.string().trim().min(1, "Enter a project name.").max(100),
  label: z.object({
    title: z.string().trim().min(1, "Enter a label heading.").max(72),
    servings: z.string().regex(servingsPattern, "Enter between 1 and 10,000 servings."),
    backgroundColor: color,
    inkColor: color,
    categoryColor: color,
    categories: z.array(z.object({
      id: z.uuidv4(),
      name: z.string().trim().max(80),
      ingredients: z.array(ingredient).max(maxIngredients),
    })).max(maxIngredientGroups).superRefine((categories, context) => {
      const categoryIds = new Set(categories.map(({ id }) => id));
      const ingredients = categories.flatMap((category) => category.ingredients);
      if (categories.filter(({ name }) => name).length > maxCategories) {
        context.addIssue({ code: "custom", message: `Use up to ${maxCategories} named categories.` });
      }
      if (ingredients.length > maxIngredients) {
        context.addIssue({ code: "custom", message: `Use up to ${maxIngredients} ingredients.` });
      }
      if (categoryIds.size !== categories.length || new Set(ingredients.map(({ id }) => id)).size !== ingredients.length) {
        context.addIssue({ code: "custom", message: "Category and ingredient identifiers must be unique." });
      }
    }),
  }),
});
