import { categoryInk, formatIngredientAmount, getPrintableCategories, type Label } from "@/lib/label";

const ingredientLimit = 2;

export function LabelThumbnail({ label }: { label: Label }) {
  const ingredients = getPrintableCategories(label).flatMap(({ name, ingredients }) =>
    ingredients.map((ingredient, index) => ({ ingredient, heading: index === 0 ? name.trim() : "" })),
  );
  const remaining = ingredients.length - ingredientLimit;
  const categoryStyle = { backgroundColor: label.categoryColor, color: categoryInk(label.categoryColor) };

  return (
    <div className="proof-surface flex h-36 items-center justify-center overflow-hidden border-b p-4">
      <div className="w-full max-w-54 border border-black/10 px-2.5 py-1.5 shadow-sm" style={{ backgroundColor: label.backgroundColor, color: label.inkColor }}>
        <div className="truncate border-b-2 border-current pb-0.5 text-sm leading-4 font-black tracking-[-0.05em] uppercase">{label.title}</div>
        <div className="flex justify-between gap-2 text-[9px]/3 font-semibold">
          <span className="truncate">{label.servings} {label.servings === "1" ? "serving" : "servings"} per container</span>
          {ingredients.length > 0 && <span className="shrink-0">Per serving</span>}
        </div>
        {ingredients.length ? (
          <ul aria-label="Ingredients and amounts per serving" className="tabular-nums">
            {ingredients.slice(0, ingredientLimit).map(({ ingredient, heading }) => (
              <li key={ingredient.id}>
                {heading && <div className="truncate px-1 text-[9px]/3 font-bold uppercase" style={categoryStyle}>{heading}</div>}
                <div className="flex justify-between gap-2 border-b border-current/20 text-[11px]/3.5 font-semibold">
                  <span className="truncate">{ingredient.name}</span>
                  <span className="shrink-0">{formatIngredientAmount(ingredient)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[11px]/3.5">No ingredients yet</p>
        )}
        {remaining > 0 && <p className="text-[9px]/3">+{remaining} more</p>}
      </div>
    </div>
  );
}
