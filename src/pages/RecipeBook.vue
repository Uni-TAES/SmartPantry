<script
  setup
  lang="ts"
>
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { RouterLink } from 'vue-router';
import {
  BookOpen,
  Check,
  ChefHat,
  Clock,
  Folder,
  FolderPlus,
  Plus,
  Trash2,
  Users,
} from 'lucide-vue-next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CreateCollectionDialog } from '@/components/recipe-book';
import RecipeCollectionSelector from '@/components/recipe-book/RecipeCollectionSelector.vue';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { SavedRecipe } from '@/types/recipeBook';

const recipeBookStore = useRecipeBookStore();
const { recipes, collections } = storeToRefs(recipeBookStore);

const selectedCollectionId = ref('all');
const createDialogOpen = ref(false);
const selectorOpen = ref(false);
const selectedRecipe = ref<SavedRecipe | null>(null);
const feedback = ref('');

const selectedCollection = computed(() =>
  collections.value.find((collection) => collection.id === selectedCollectionId.value) ?? null,
);

const uncategorizedRecipes = computed(() =>
  recipes.value.filter((recipe) =>
    !collections.value.some((collection) => collection.recipeIds.includes(recipe.id)),
  ),
);

const visibleRecipes = computed(() => {
  if (selectedCollectionId.value === 'uncategorized') return uncategorizedRecipes.value;
  if (selectedCollectionId.value === 'all') return recipes.value;

  const recipeIds = new Set(selectedCollection.value?.recipeIds ?? []);
  return recipes.value.filter((recipe) => recipeIds.has(recipe.id));
});

const pageTitle = computed(() => selectedCollection.value?.name ?? (
  selectedCollectionId.value === 'uncategorized' ? 'Uncategorized' : 'My Recipe Book'
));

function createCollection(name: string) {
  try {
    const collection = recipeBookStore.createCollection(name);

    if (selectedRecipe.value) {
      recipeBookStore.addRecipeToCollection(collection.id, selectedRecipe.value.id);
      feedback.value = `“${selectedRecipe.value.title}” added to “${collection.name}”.`;
      selectedRecipe.value = null;
    } else {
      feedback.value = `Collection “${collection.name}” created.`;
    }

    selectedCollectionId.value = collection.id;
    createDialogOpen.value = false;
    selectorOpen.value = false;
  } catch (error) {
    feedback.value = error instanceof Error ? error.message : 'Could not create collection.';
  }
}

function openCollectionSelector(recipe: SavedRecipe) {
  selectedRecipe.value = recipe;
  selectorOpen.value = true;
}
function handleCollectionSelectorOpenChange(open: boolean) {
  selectorOpen.value = open;

  if (!open) {
    selectedRecipe.value = null;
  }
}


function addToCollection(collectionId: string) {
  if (!selectedRecipe.value) return;

  recipeBookStore.addRecipeToCollection(collectionId, selectedRecipe.value.id);
  const collection = collections.value.find((item) => item.id === collectionId);
  feedback.value = collection
    ? `Added to “${collection.name}”.`
    : 'Recipe added to collection.';
  selectorOpen.value = false;
  selectedRecipe.value = null;
}

function removeRecipe(recipe: SavedRecipe) {
  recipeBookStore.removeRecipe(recipe.id);
  feedback.value = `“${recipe.title}” removed from your recipe book.`;
}

function deleteCollection(collectionId: string) {
  const collection = collections.value.find((item) => item.id === collectionId);
  if (!collection) return;

  recipeBookStore.deleteCollection(collectionId);
  selectedCollectionId.value = 'all';
  feedback.value = `Collection “${collection.name}” deleted. Your saved recipes were kept.`;
}

function markAsPrepared(recipe: SavedRecipe) {
  recipeBookStore.markAsPrepared(recipe.id);
}
</script>

<template>
  <main class="mx-auto max-w-7xl space-y-6 p-4 sm:p-6">
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div class="space-y-1">
        <div class="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen class="size-4" /> Your saved recipes
        </div>
        <h1 class="text-2xl font-bold">My Recipe Book</h1>
        <p class="text-muted-foreground">Keep your favourite recipes organised and track what you have cooked.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" as-child>
          <RouterLink to="/recipes">
            <ChefHat /> Discover recipes
          </RouterLink>
        </Button>
        <Button data-testid="create-collection" @click="createDialogOpen = true">
          <FolderPlus /> New collection
        </Button>
      </div>
    </header>

    <div class="grid gap-6 md:grid-cols-[230px_minmax(0,1fr)]">
      <aside class="space-y-3" aria-label="Recipe book navigation">
        <div class="space-y-1">
          <Button variant="ghost" class="w-full justify-between"
            :class="selectedCollectionId === 'all' ? 'bg-accent' : ''" data-testid="filter-all-recipes"
            @click="selectedCollectionId = 'all'">
            <span class="flex items-center gap-2">
              <BookOpen class="size-4" /> All recipes
            </span>
            <Badge variant="secondary">{{ recipes.length }}</Badge>
          </Button>
          <Button variant="ghost" class="w-full justify-between"
            :class="selectedCollectionId === 'uncategorized' ? 'bg-accent' : ''" data-testid="filter-uncategorized"
            @click="selectedCollectionId = 'uncategorized'">
            <span class="flex items-center gap-2">
              <Folder class="size-4" /> Uncategorized
            </span>
            <Badge variant="secondary">{{ uncategorizedRecipes.length }}</Badge>
          </Button>
        </div>

        <div class="space-y-1 border-t pt-3">
          <div class="flex items-center justify-between px-3 pb-1">
            <h2 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Collections</h2>
            <Button variant="ghost" size="icon" class="size-7" aria-label="Create collection"
              @click="createDialogOpen = true">
              <Plus class="size-4" />
            </Button>
          </div>
          <div v-if="collections.length" class="space-y-1">
            <div v-for="collection in collections" :key="collection.id" class="group flex items-center gap-1">
              <Button variant="ghost" class="min-w-0 flex-1 justify-between"
                :class="selectedCollectionId === collection.id ? 'bg-accent' : ''"
                :data-testid="`filter-collection-${collection.id}`" @click="selectedCollectionId = collection.id">
                <span class="flex min-w-0 items-center gap-2">
                  <Folder class="size-4 shrink-0" /><span class="truncate">{{ collection.name }}</span>
                </span>
                <Badge variant="secondary">{{ collection.recipeIds.length }}</Badge>
              </Button>
              <Button variant="ghost" size="icon"
                class="size-8 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                :aria-label="`Delete ${collection.name}`" :data-testid="`delete-collection-${collection.id}`"
                @click="deleteCollection(collection.id)">
                <Trash2 class="size-4" />
              </Button>
            </div>
          </div>
          <p v-else class="px-3 text-sm text-muted-foreground">Create collections to organise your recipes.</p>
        </div>
      </aside>

      <section class="min-w-0 space-y-4" aria-live="polite">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-semibold">{{ pageTitle }}</h2>
            <p class="text-sm text-muted-foreground">{{ visibleRecipes.length }} {{ visibleRecipes.length === 1 ?
              'recipe' : 'recipes' }}</p>
          </div>
          <Button v-if="selectedCollection" variant="outline" size="sm"
            @click="deleteCollection(selectedCollection.id)">
            <Trash2 /> Delete collection
          </Button>
        </div>

        <div v-if="visibleRecipes.length" class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card v-for="recipe in visibleRecipes" :key="recipe.id" class="gap-0 overflow-hidden py-0"
            data-testid="saved-recipe-card">
            <img v-if="recipe.image" :src="recipe.image" :alt="recipe.title" class="h-44 w-full object-cover" />
            <div v-else class="flex h-44 items-center justify-center bg-muted text-muted-foreground">
              <ChefHat class="size-10" />
            </div>
            <CardContent class="space-y-3 p-4">
              <div class="space-y-1">
                <h3 class="line-clamp-2 font-semibold">{{ recipe.title }}</h3>
                <p v-if="recipe.summary" class="line-clamp-2 text-sm text-muted-foreground">{{ recipe.summary }}</p>
              </div>
              <div class="flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span v-if="recipe.readyInMinutes" class="flex items-center gap-1">
                  <Clock class="size-3.5" />{{ recipe.readyInMinutes }} min
                </span>
                <span v-if="recipe.servings" class="flex items-center gap-1">
                  <Users class="size-3.5" />{{ recipe.servings }} servings
                </span>
                <span class="flex items-center gap-1">
                  <Check class="size-3.5" />Prepared {{ recipe.preparationCount }} times
                </span>
              </div>
              <div class="flex flex-wrap gap-2 border-t pt-3">
                <Button as-child size="sm" class="flex-1">
                  <RouterLink :to="`/recipes/${recipe.id}`">View recipe</RouterLink>
                </Button>
                <Button variant="outline" size="icon" aria-label="Add to collection"
                  :data-testid="`organize-recipe-${recipe.id}`" @click="openCollectionSelector(recipe)">
                  <FolderPlus />
                </Button>
                <Button variant="outline" size="icon" :aria-label="`Mark ${recipe.title} as prepared`"
                  :data-testid="`mark-prepared-${recipe.id}`" @click="markAsPrepared(recipe)">
                  <Check />
                </Button>
                <Button variant="ghost" size="icon" class="text-destructive" :aria-label="`Remove ${recipe.title}`"
                  :data-testid="`remove-recipe-${recipe.id}`" @click="removeRecipe(recipe)">
                  <Trash2 />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Alert v-else-if="selectedCollectionId === 'all' && recipes.length === 0" data-testid="recipe-book-empty">
          <BookOpen />
          <AlertTitle>Your recipe book is empty</AlertTitle>
          <AlertDescription class="space-y-3">
            <p>Save recipes from discovery to keep them here for later.</p>
            <Button as-child size="sm">
              <RouterLink to="/recipes">
                <ChefHat /> Discover recipes
              </RouterLink>
            </Button>
          </AlertDescription>
        </Alert>
        <Alert v-else data-testid="recipe-book-filter-empty">
          <Folder />
          <AlertTitle>No recipes here yet</AlertTitle>
          <AlertDescription>
            {{ selectedCollection ? `Add saved recipes to “${selectedCollection.name}” using the folder button on a
            recipe card.` : 'All your saved recipes are already in collections.' }}
          </AlertDescription>
        </Alert>
      </section>
    </div>

    <p v-if="feedback" class="text-sm text-muted-foreground" role="status" data-testid="recipe-book-feedback">{{
      feedback }}</p>

    <CreateCollectionDialog v-model:open="createDialogOpen" @create="createCollection" />
    <RecipeCollectionSelector :open="selectorOpen" :collections="collections"
      :recipe-title="selectedRecipe?.title ?? ''" :show-save-without-collection="false"
      @update:open="handleCollectionSelectorOpenChange" @select="addToCollection" @create="createDialogOpen = true" />
  </main>
</template>