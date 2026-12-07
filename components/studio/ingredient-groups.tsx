"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  amountPattern,
  ingredientUnits,
  maxCategories,
  maxIngredients,
  type Category,
  type Ingredient,
} from "@/lib/label";
import { ConfirmationPopup } from "./confirmation-popup";

function move<T>(items: T[], index: number, offset: number) {
  const updated = [...items];
  const target = index + offset;
  [updated[index], updated[target]] = [updated[target], updated[index]];
  return updated;
}

function OrderButtons({ name, index, length, onMove }: {
  name: string;
  index: number;
  length: number;
  onMove: (offset: number) => void;
}) {
  return (
    <>
      <Button type="button" size="icon" variant="ghost" aria-label={`Move ${name} up`}
        title={`Move ${name} up`} disabled={index === 0} onClick={() => onMove(-1)}>
        <ArrowUp />
      </Button>
      <Button type="button" size="icon" variant="ghost" aria-label={`Move ${name} down`}
        title={`Move ${name} down`} disabled={index === length - 1} onClick={() => onMove(1)}>
        <ArrowDown />
      </Button>
    </>
  );
}

export function IngredientGroups({ editorId, categories, onChange }: {
  editorId: string;
  categories: Category[];
  onChange: (value: Category[]) => void;
}) {
  const [categoryToRemove, setCategoryToRemove] = useState<string | null>(null);
  const removeTrigger = useRef<HTMLElement>(null);
  const addCategoryButton = useRef<HTMLButtonElement>(null);
  const atIngredientLimit = categories.reduce((count, category) => count + category.ingredients.length, 0) >= maxIngredients;
  const pendingCategory = categories.find(({ id }) => id === categoryToRemove);
  const pendingIngredientCount = pendingCategory?.ingredients.length ?? 0;

  function updateCategory(id: string, fields: Partial<Category>) {
    onChange(categories.map((category) => category.id === id ? { ...category, ...fields } : category));
  }

  function focusField(id: string) {
    requestAnimationFrame(() => document.getElementById(`${editorId}-${id}`)?.focus());
  }

  function addCategory() {
    const id = crypto.randomUUID();
    onChange([...categories, { id, name: "", ingredients: [] }]);
    focusField(`category-${id}`);
  }

  function addIngredient(category?: Category) {
    const ingredient: Ingredient = { id: crypto.randomUUID(), name: "", detail: "", amount: "", unit: "mg" };
    if (category) {
      updateCategory(category.id, { ingredients: [...category.ingredients, ingredient] });
    } else {
      onChange([{ id: crypto.randomUUID(), name: "", ingredients: [ingredient] }]);
    }
    focusField(`ingredient-${ingredient.id}`);
  }

  function updateIngredient(category: Category, id: string, fields: Partial<Ingredient>) {
    updateCategory(category.id, {
      ingredients: category.ingredients.map((item) => item.id === id ? { ...item, ...fields } : item),
    });
  }

  function moveIngredient(category: Category, ingredient: Ingredient, targetId: string) {
    if (targetId === category.id || !categories.some(({ id }) => id === targetId)) return;
    onChange(categories.map((group) => {
      if (group.id === targetId) return { ...group, ingredients: [...group.ingredients, ingredient] };
      if (group.id === category.id) return { ...group, ingredients: group.ingredients.filter(({ id }) => id !== ingredient.id) };
      return group;
    }));
    focusField(`ingredient-${ingredient.id}`);
  }

  function removeCategory(categoryId: string) {
    onChange(categories.filter(({ id }) => id !== categoryId));
  }

  return (
    <section aria-labelledby={`${editorId}-ingredients`} className="border bg-background">
      <div className="flex flex-wrap items-start justify-between gap-3 p-5">
        <div>
          <h2 id={`${editorId}-ingredients`} className="font-semibold">Ingredients</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Enter amounts per serving. Use categories to group ingredients by purpose.</p>
        </div>
        <Button ref={addCategoryButton} type="button" variant="outline" onClick={addCategory} disabled={categories.length >= maxCategories}>
          <Plus /> Add category
        </Button>
      </div>
      {!categories.length && (
        <div className="border-t border-dashed px-5 py-5">
          <Button type="button" variant="secondary" onClick={() => addIngredient()}><Plus /> Add ingredient</Button>
        </div>
      )}
      {categories.map((category, groupIndex) => {
        const groupName = category.name.trim() || `category ${groupIndex + 1}`;
        return (
          <div className="border-t" key={category.id}>
            <div className="flex flex-wrap items-center gap-2 bg-muted/55 px-4 py-2.5">
              <Input id={`${editorId}-category-${category.id}`} aria-label={`Category ${groupIndex + 1} name`}
                placeholder="Uncategorized" value={category.name} maxLength={80}
                className="max-w-75 flex-1 border-border bg-background font-medium"
                onChange={(event) => updateCategory(category.id, { name: event.target.value })} />
              <div className="ml-auto flex items-center">
                <OrderButtons name={groupName} index={groupIndex} length={categories.length}
                  onMove={(offset) => onChange(move(categories, groupIndex, offset))} />
                <Button type="button" size="icon" variant="ghost" className="hover:text-destructive"
                  title={`Remove ${groupName}`} aria-label={`Remove ${groupName}`} onClick={(event) => {
                    if (!category.ingredients.length) {
                      removeCategory(category.id);
                      return;
                    }
                    removeTrigger.current = event.currentTarget;
                    setCategoryToRemove(category.id);
                  }}>
                  <Trash2 />
                </Button>
              </div>
            </div>
            {category.ingredients.map((item, index) => {
              const rowName = item.name.trim() || `ingredient ${index + 1}`;
              return (
                <div key={item.id} className="grid gap-2 border-t px-4 py-3 sm:grid-cols-[minmax(0,1fr)_6rem_4.6rem_auto]">
                  <Input id={`${editorId}-ingredient-${item.id}`} aria-label={`Ingredient ${index + 1} name in ${groupName}`}
                    placeholder="Ingredient name" required maxLength={100} value={item.name}
                    className="bg-background border-border"
                    onChange={(event) => updateIngredient(category, item.id, { name: event.target.value })} />
                  <div className="flex gap-2 sm:contents">
                    <Input aria-label={`Amount for ${rowName}`} placeholder="Amount" required
                      inputMode="decimal" maxLength={10} pattern={amountPattern.source} value={item.amount}
                      title="Use up to six digits and three decimal places."
                      className="max-w-36 bg-background border-border tabular-nums"
                      onChange={(event) => updateIngredient(category, item.id, { amount: event.target.value.replace(",", ".") })} />
                    <NativeSelect aria-label={`Unit for ${rowName}`} value={item.unit} className="w-[4.6rem]"
                      onChange={(event) => updateIngredient(category, item.id, { unit: event.target.value as Ingredient["unit"] })}>
                      {ingredientUnits.map((unit) => <NativeSelectOption key={unit} value={unit}>{unit}</NativeSelectOption>)}
                    </NativeSelect>
                    <div className="ml-auto flex">
                      <OrderButtons name={rowName} index={index} length={category.ingredients.length}
                        onMove={(offset) => updateCategory(category.id, { ingredients: move(category.ingredients, index, offset) })} />
                      <Button type="button" size="icon" variant="ghost" className="hover:text-destructive"
                        title={`Remove ${rowName}`} aria-label={`Remove ${rowName}`}
                        onClick={() => updateCategory(category.id, { ingredients: category.ingredients.filter(({ id }) => id !== item.id) })}>
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                  <Input aria-label={`Detail for ${rowName}`} placeholder="Details (optional)" maxLength={120}
                    value={item.detail} className="h-7 bg-transparent text-muted-foreground sm:col-span-3"
                    onChange={(event) => updateIngredient(category, item.id, { detail: event.target.value })} />
                  {categories.length > 1 && (
                    <NativeSelect size="sm" className="max-w-full sm:col-span-4" aria-label={`Category for ${rowName}`}
                      value="" onChange={(event) => moveIngredient(category, item, event.target.value)}>
                      <NativeSelectOption value="" disabled>Move to category</NativeSelectOption>
                      {categories.filter(({ id }) => id !== category.id).map((group) => (
                        <NativeSelectOption key={group.id} value={group.id}>
                          {group.name || `Uncategorized (${categories.indexOf(group) + 1})`}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  )}
                </div>
              );
            })}
            <div className="border-t border-dashed px-4 py-2.5">
              <Button type="button" variant="ghost" onClick={() => addIngredient(category)} disabled={atIngredientLimit}>
                <Plus /> Add ingredient
              </Button>
            </div>
          </div>
        );
      })}
      {(atIngredientLimit || categories.length >= maxCategories) && (
        <p role="status" className="border-t px-5 py-2.5 text-xs text-muted-foreground">
          Each label supports up to {maxIngredients} ingredients and {maxCategories} categories.
        </p>
      )}
      <ConfirmationPopup
        open={!!pendingCategory}
        onClose={() => setCategoryToRemove(null)}
        onConfirm={() => { if (pendingCategory) removeCategory(pendingCategory.id); }}
        title="Remove category?"
        description={`This will remove “${pendingCategory?.name.trim() || "Uncategorized"}” and its ${pendingIngredientCount} ${pendingIngredientCount === 1 ? "ingredient" : "ingredients"} from the label.`}
        confirmLabel="Remove category"
        finalFocus={() => removeTrigger.current?.isConnected ? removeTrigger.current : addCategoryButton.current}
      />
    </section>
  );
}
