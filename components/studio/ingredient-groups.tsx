"use client";

import { useRef, useState, type DragEvent } from "react";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  amountPattern,
  ingredientUnits,
  maxCategories,
  maxIngredientGroups,
  maxIngredients,
  type Category,
  type Ingredient,
} from "@/lib/label";
import { ConfirmationPopup } from "./confirmation-popup";
import { EditorCard } from "./editor-card";

const uncategorized = "uncategorized";
const ingredientDragType = "application/x-label-ingredient";

type IngredientLocation = { categoryId: string; ingredientId: string };
type IngredientDestination = { categoryId: string; ingredientId?: string; edge?: "before" | "after" };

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

export function IngredientGroups({ editorId, categories, dragDisabled = false, onChange }: {
  editorId: string;
  categories: Category[];
  dragDisabled?: boolean;
  onChange: (value: Category[]) => void;
}) {
  const [categoryToRemove, setCategoryToRemove] = useState<string | null>(null);
  const [draggedIngredient, setDraggedIngredient] = useState<IngredientLocation | null>(null);
  const [dropTarget, setDropTarget] = useState<IngredientDestination | null>(null);
  const removeTrigger = useRef<HTMLElement>(null);
  const addCategoryButton = useRef<HTMLButtonElement>(null);
  const atIngredientLimit = categories.reduce((count, category) => count + category.ingredients.length, 0) >= maxIngredients;
  const uncategorizedGroups = categories.filter(({ name }) => !name.trim());
  const atNamedCategoryLimit = categories.length - uncategorizedGroups.length >= maxCategories;
  const atCategoryLimit = atNamedCategoryLimit || categories.length >= maxIngredientGroups;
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
      onChange([...categories, { id: crypto.randomUUID(), name: "", ingredients: [ingredient] }]);
    }
    focusField(`ingredient-${ingredient.id}`);
  }

  function updateIngredient(category: Category, id: string, fields: Partial<Ingredient>) {
    updateCategory(category.id, {
      ingredients: category.ingredients.map((item) => item.id === id ? { ...item, ...fields } : item),
    });
  }

  function moveIngredient(source: IngredientLocation, destination: IngredientDestination, restoreFocus = false) {
    const from = categories.find(({ id }) => id === source.categoryId);
    const ingredient = from?.ingredients.find(({ id }) => id === source.ingredientId);
    if (!from || !ingredient || ingredient.id === destination.ingredientId) return;

    const to = destination.categoryId === uncategorized
      ? uncategorizedGroups[0]
      : categories.find(({ id }) => id === destination.categoryId);
    if (!to && (destination.categoryId !== uncategorized || categories.length >= maxIngredientGroups)) return;

    const remaining = from.ingredients.filter(({ id }) => id !== ingredient.id);
    const destinationIngredients = to?.id === from.id ? remaining : to?.ingredients ?? [];
    const anchorIndex = destination.ingredientId
      ? destinationIngredients.findIndex(({ id }) => id === destination.ingredientId)
      : -1;
    const insertAt = anchorIndex < 0 ? destinationIngredients.length : anchorIndex + Number(destination.edge === "after");
    if (to?.id === from.id && from.ingredients[insertAt]?.id === ingredient.id) return;

    const updatedIngredients = [...destinationIngredients];
    updatedIngredients.splice(insertAt, 0, ingredient);
    const updated = categories.map((group) => {
      if (group.id === to?.id) return { ...group, ingredients: updatedIngredients };
      if (group.id === from.id) return { ...group, ingredients: remaining };
      return group;
    });
    if (!to) updated.push({ id: crypto.randomUUID(), name: "", ingredients: updatedIngredients });
    onChange(updated);
    if (restoreFocus) focusField(`ingredient-${ingredient.id}`);
  }

  function startDrag(event: DragEvent<HTMLElement>, source: IngredientLocation) {
    event.dataTransfer.setData(ingredientDragType, source.ingredientId);
    event.dataTransfer.effectAllowed = "move";
    const row = event.currentTarget.closest("[data-ingredient-row]");
    if (row) {
      const { left, top } = row.getBoundingClientRect();
      event.dataTransfer.setDragImage(row, event.clientX - left, event.clientY - top);
    }
    setDraggedIngredient(source);
  }

  function endDrag() {
    setDraggedIngredient(null);
    setDropTarget(null);
  }

  function ingredientDropProps(categoryId: string, ingredientId?: string) {
    if (dragDisabled) return {};

    function destination(event: DragEvent<HTMLElement>): IngredientDestination {
      if (!ingredientId) return { categoryId };
      const { top, height } = event.currentTarget.getBoundingClientRect();
      return { categoryId, ingredientId, edge: event.clientY < top + height / 2 ? "before" : "after" };
    }

    return {
      onDragOver(event: DragEvent<HTMLElement>) {
        if (!draggedIngredient || !event.dataTransfer.types.includes(ingredientDragType)) return;
        event.stopPropagation();
        if (draggedIngredient.ingredientId === ingredientId) {
          setDropTarget(null);
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        const next = destination(event);
        setDropTarget((current) => current?.categoryId === next.categoryId && current.ingredientId === next.ingredientId
          && current.edge === next.edge ? current : next);
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        if (!draggedIngredient || !event.dataTransfer.types.includes(ingredientDragType)) return;
        event.stopPropagation();
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setDropTarget((current) => current?.categoryId === categoryId && current.ingredientId === ingredientId ? null : current);
      },
      onDrop(event: DragEvent<HTMLElement>) {
        if (!draggedIngredient || event.dataTransfer.getData(ingredientDragType) !== draggedIngredient.ingredientId) return;
        event.preventDefault();
        event.stopPropagation();
        endDrag();
        moveIngredient(draggedIngredient, destination(event));
      },
    };
  }

  function removeCategory(categoryId: string) {
    onChange(categories.filter(({ id }) => id !== categoryId));
  }

  return (
    <EditorCard title="Ingredients">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5">
        <p className="flex-1 basis-56 text-xs leading-5 text-muted-foreground">
          Enter amounts per serving.
          <span className="hidden md:pointer-fine:[@media(hover:hover)]:inline"> Drag ingredients to reorder them or move them between categories.</span>
        </p>
        <Button ref={addCategoryButton} type="button" variant="outline" onClick={addCategory} disabled={atCategoryLimit}>
          <Plus /> Add category
        </Button>
      </div>
      {categories.map((category, groupIndex) => {
        const groupName = category.name.trim() || "Uncategorized";
        const nameLocked = atNamedCategoryLimit && !category.name.trim();
        return (
          <div className="border-t" key={category.id} {...ingredientDropProps(category.id)}>
            <div className="flex flex-wrap items-center gap-2 bg-muted/55 px-4 py-2.5 data-[drop-active]:bg-primary/10 data-[drop-active]:ring-2 data-[drop-active]:ring-primary data-[drop-active]:ring-inset"
              data-drop-active={dropTarget?.categoryId === category.id && !dropTarget.ingredientId ? "" : undefined}>
              <Input id={`${editorId}-category-${category.id}`} aria-label={`Category ${groupIndex + 1} name`}
                placeholder="Uncategorized" value={category.name} maxLength={80} readOnly={nameLocked}
                title={nameLocked ? "Clear another category name before naming this group." : undefined}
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
              const location = { categoryId: category.id, ingredientId: item.id };
              const rowName = item.name.trim() || `ingredient ${index + 1}`;
              return (
                <div key={item.id} data-ingredient-row
                  data-dragging={draggedIngredient?.ingredientId === item.id ? "" : undefined}
                  data-drop-edge={dropTarget?.ingredientId === item.id ? dropTarget.edge : undefined}
                  className="relative grid gap-2 border-t px-4 py-3 before:pointer-events-none before:absolute before:inset-x-0 before:z-10 before:hidden before:h-0.5 before:bg-primary data-[dragging]:opacity-50 data-[drop-edge=before]:before:top-0 data-[drop-edge=before]:before:block data-[drop-edge=after]:before:bottom-0 data-[drop-edge=after]:before:block sm:grid-cols-[minmax(0,1fr)_6rem_4.6rem_auto]"
                  {...ingredientDropProps(category.id, item.id)}>
                  <div className="flex min-w-0 items-center gap-1">
                    <span draggable={!dragDisabled} aria-hidden="true" title={dragDisabled ? undefined : `Drag ${rowName}`}
                      className="hidden h-8 w-5 shrink-0 items-center justify-center text-muted-foreground md:pointer-fine:[@media(hover:hover)]:flex [&[draggable=true]]:cursor-grab [&[draggable=true]:active]:cursor-grabbing"
                      onDragStart={(event) => startDrag(event, location)} onDragEnd={endDrag}>
                      <GripVertical className="pointer-events-none size-4" />
                    </span>
                    <Input id={`${editorId}-ingredient-${item.id}`} aria-label={`Ingredient ${index + 1} name in ${groupName}`}
                      placeholder="Ingredient name" required maxLength={100} value={item.name}
                      className="bg-background border-border"
                      onChange={(event) => updateIngredient(category, item.id, { name: event.target.value })} />
                  </div>
                  <div className="flex gap-2 sm:contents">
                    <Input aria-label={`Amount for ${rowName}`} placeholder="Amount" required
                      inputMode="decimal" maxLength={10} pattern={amountPattern.source} value={item.amount}
                      title="Use up to six digits and three decimal places."
                      className="max-w-36 bg-background border-border tabular-nums"
                      onChange={(event) => updateIngredient(category, item.id, { amount: event.target.value.replace(",", ".") })} />
                    <NativeSelect aria-label={`Unit for ${rowName}`} value={item.unit} className="w-[4.6rem] shrink-0"
                      onChange={(event) => updateIngredient(category, item.id, { unit: event.target.value as Ingredient["unit"] })}>
                      {ingredientUnits.map((unit) => <NativeSelectOption key={unit} value={unit}>{unit}</NativeSelectOption>)}
                    </NativeSelect>
                    <div className="ml-auto flex">
                      <div className="flex md:pointer-fine:[@media(hover:hover)]:hidden">
                        <OrderButtons name={rowName} index={index} length={category.ingredients.length}
                          onMove={(offset) => updateCategory(category.id, { ingredients: move(category.ingredients, index, offset) })} />
                      </div>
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
                  {(categories.length > 1 || !uncategorizedGroups.length) && (
                    <NativeSelect size="sm" className="max-w-full sm:col-span-4 md:pointer-fine:[@media(hover:hover)]:hidden"
                      aria-label={`Category for ${rowName}`} value=""
                      onChange={(event) => moveIngredient(location, { categoryId: event.target.value }, true)}>
                      <NativeSelectOption value="" disabled>Move to…</NativeSelectOption>
                      {!uncategorizedGroups.length && <NativeSelectOption value={uncategorized}>Uncategorized</NativeSelectOption>}
                      {categories.map((group, index) => group.id !== category.id && (
                        <NativeSelectOption key={group.id} value={group.id}>
                          {group.name.trim() || (uncategorizedGroups.length > 1 ? `Uncategorized (${index + 1})` : "Uncategorized")}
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
      {!uncategorizedGroups.length && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed bg-muted/25 px-4 py-2.5 data-[drop-active]:bg-primary/10 data-[drop-active]:ring-2 data-[drop-active]:ring-primary data-[drop-active]:ring-inset"
          data-drop-active={dropTarget?.categoryId === uncategorized ? "" : undefined}
          {...ingredientDropProps(uncategorized)}>
          <p className="text-sm font-medium">Uncategorized</p>
          <Button type="button" variant="ghost" onClick={() => addIngredient()} disabled={atIngredientLimit}>
            <Plus /> Add ingredient
          </Button>
        </div>
      )}
      {(atIngredientLimit || atCategoryLimit) && (
        <p role="status" className="border-t px-5 py-2.5 text-xs text-muted-foreground">
          Each label supports up to {maxIngredients} ingredients and {maxCategories} named categories.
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
    </EditorCard>
  );
}
