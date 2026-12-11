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
import recipePlaceholder from '@/assets/recipe-fallback.webp';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CreateCollectionDialog } from '@/components/recipe-book';
import RecipeCollectionSelector from '@/components/recipe-book/RecipeCollectionSelector.vue';
import { useTimedNotification } from '@/composables/useTimedNotification';
import { useRecipeBookStore } from '@/stores/recipeBook';
import type { SavedRecipe } from '@/types/recipeBook';

const recipeBookStore = useRecipeBookStore();
const { recipes, collections } = storeToRefs(recipeBookStore);

const selectedCollectionId = ref('all');
const createDialogOpen = ref(false);
const selectorOpen = ref(false);
const selectedRecipe = ref<SavedRecipe | null>(null);
const feedback = ref('');

const { isVisible: isFeedbackVisible, show: showFeedback } =
  useTimedNotification();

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

function notify(message: string) {
  feedback.value = message;
  showFeedback();
}

function createCollection(name: string) {
  try {
    const collection = recipeBookStore.createCollection(name);

    if (selectedRecipe.value) {
      recipeBookStore.addRecipeToCollection(collection.id, selectedRecipe.value.id);

      notify(`“${selectedRecipe.value.title}” added to “${collection.name}”.`);
      selectedRecipe.value = null;
    } else {
      notify(`Collection “${collection.name}” created.`);
    }

    selectedCollectionId.value = collection.id;
    createDialogOpen.value = false;
    selectorOpen.value = false;
  } catch (error) {
    notify(
      error instanceof Error
        ? error.message
        : 'Could not create collection.',
    );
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

  notify(
    collection
      ? `Added to “${collection.name}”.`
      : 'Recipe added to collection.',
  );

  selectorOpen.value = false;
  selectedRecipe.value = null;
}

function removeRecipe(recipe: SavedRecipe) {
  recipeBookStore.removeRecipe(recipe.id);
  notify(`“${recipe.title}” removed from your recipe book.`);
}

function deleteCollection(collectionId: string) {
  const collection = collections.value.find((item) => item.id === collectionId);
  if (!collection) return;

  recipeBookStore.deleteCollection(collectionId);
  selectedCollectionId.value = 'all';

  notify(`Collection “${collection.name}” deleted. Your saved recipes were kept.`);
}

function markAsPrepared(recipe: SavedRecipe) {
  recipeBookStore.markAsPrepared(recipe.id);
  notify(`“${recipe.title}” marked as prepared.`);
}
</script>

<template>
  <main class="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6">
    <!-- Header -->
    <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div class="min-w-0 space-y-2">
        <div class="flex items-center gap-2 text-sm text-muted-foreground">
          <BookOpen class="size-4 shrink-0" />
          Your saved recipes
        </div>

        <div class="space-y-1">
          <h1 class="text-2xl font-bold tracking-tight sm:text-3xl">
            My Recipe Book
          </h1>

          <p class="max-w-2xl text-sm text-muted-foreground sm:text-base">
            Keep your favourite recipes organised and track what you have cooked.
          </p>
        </div>
      </div>

      <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Button variant="outline" as-child class="w-full sm:w-auto">
          <RouterLink to="/recipes">
            <ChefHat />
            Discover recipes
          </RouterLink>
        </Button>

        <Button class="w-full sm:w-auto" data-testid="create-collection" @click="createDialogOpen = true">
          <FolderPlus />
          New collection
        </Button>
      </div>
    </header>

    <!-- Main layout -->
    <div class="grid min-w-0 gap-6 md:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
      <!-- Collection navigation -->
      <aside class="min-w-0 space-y-3" aria-label="Recipe book navigation">
        <div class="space-y-1">
          <Button variant="ghost" class="w-full justify-between"
            :class="selectedCollectionId === 'all' ? 'bg-accent' : ''" data-testid="filter-all-recipes"
            @click="selectedCollectionId = 'all'">
            <span class="flex items-center gap-2">
              <BookOpen class="size-4 shrink-0" />
              All recipes
            </span>

            <Badge variant="secondary">
              {{ recipes.length }}
            </Badge>
          </Button>

          <Button variant="ghost" class="w-full justify-between"
            :class="selectedCollectionId === 'uncategorized' ? 'bg-accent' : ''" data-testid="filter-uncategorized"
            @click="selectedCollectionId = 'uncategorized'">
            <span class="flex items-center gap-2">
              <Folder class="size-4 shrink-0" />
              Uncategorized
            </span>

            <Badge variant="secondary">
              {{ uncategorizedRecipes.length }}
            </Badge>
          </Button>
        </div>

        <!-- Collections -->
        <div class="space-y-2 border-t pt-3">
          <div class="flex items-center justify-between px-3">
            <h2 class="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Collections
            </h2>

            <Button variant="ghost" size="icon" class="size-8" aria-label="Create collection"
              @click="createDialogOpen = true">
              <Plus class="size-4" />
            </Button>
          </div>

          <div v-if="collections.length"
            class="max-h-64 space-y-1 overflow-y-auto overscroll-contain pr-1 md:max-h-[calc(100vh-18rem)]">
            <div v-for="collection in collections" :key="collection.id" class="group flex min-w-0 items-center gap-1">
              <Button variant="ghost" class="min-w-0 flex-1 justify-between"
                :class="selectedCollectionId === collection.id ? 'bg-accent' : ''"
                :data-testid="`filter-collection-${collection.id}`" @click="selectedCollectionId = collection.id">
                <span class="flex min-w-0 items-center gap-2">
                  <Folder class="size-4 shrink-0" />
                  <span class="truncate">{{ collection.name }}</span>
                </span>

                <Badge variant="secondary" class="shrink-0">
                  {{ collection.recipeIds.length }}
                </Badge>
              </Button>

              <Button variant="ghost" size="icon"
                class="size-8 shrink-0 text-muted-foreground hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                :aria-label="`Delete ${collection.name}`" :data-testid="`delete-collection-${collection.id}`"
                @click="deleteCollection(collection.id)">
                <Trash2 class="size-4" />
              </Button>
            </div>
          </div>

          <p v-else class="px-3 text-sm text-muted-foreground">
            Create collections to organise your recipes.
          </p>
        </div>
      </aside>

      <!-- Recipe content -->
      <section class="min-w-0 space-y-4 sm:space-y-6" aria-live="polite">
        <!-- Section heading -->
        <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div class="min-w-0">
            <h2 class="break-words text-xl font-semibold tracking-tight">
              {{ pageTitle }}
            </h2>

            <p class="text-sm text-muted-foreground">
              {{ visibleRecipes.length }}
              {{ visibleRecipes.length === 1 ? 'recipe' : 'recipes' }}
            </p>
          </div>

          <Button v-if="selectedCollection" variant="outline" size="sm" class="w-full shrink-0 sm:w-auto"
            @click="deleteCollection(selectedCollection.id)">
            <Trash2 />
            Delete collection
          </Button>
        </div>

        <!-- Recipe grid -->
        <div v-if="visibleRecipes.length" class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 sm:gap-5">
          <Card v-for="recipe in visibleRecipes" :key="recipe.id" class="min-w-0 gap-0 overflow-hidden py-0"
            data-testid="saved-recipe-card">


            <!-- Recipe image -->
            <img :src="recipe.image || recipePlaceholder" :alt="recipe.title" class="aspect-video w-full object-cover"
              loading="lazy" data-testid="recipe-details-image" @error="(event) => {
                (event.target as HTMLImageElement).src = recipePlaceholder;
              }" />


            <CardContent class="min-w-0 space-y-3 p-4 sm:p-5">
              <!-- Recipe information -->
              <div class="min-w-0 space-y-1">
                <h3 class="line-clamp-2 break-words font-semibold leading-snug">
                  {{ recipe.title }}
                </h3>

                <p v-if="recipe.summary" class="line-clamp-2 break-words text-sm text-muted-foreground">
                  {{ recipe.summary }}
                </p>
              </div>

              <!-- Recipe metadata -->
              <div class="flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted-foreground">
                <span v-if="recipe.readyInMinutes" class="inline-flex items-center gap-1">
                  <Clock class="size-3.5 shrink-0" />
                  {{ recipe.readyInMinutes }} min
                </span>

                <span v-if="recipe.servings" class="inline-flex items-center gap-1">
                  <Users class="size-3.5 shrink-0" />
                  {{ recipe.servings }} servings
                </span>

                <span class="inline-flex items-center gap-1">
                  <Check class="size-3.5 shrink-0" />
                  Prepared {{ recipe.preparationCount }} {{ recipe.preparationCount === 1 ? 'time' : 'times' }}
                </span>
              </div>

              <!-- Recipe actions -->
              <div class="grid grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-2 border-t pt-3">
                <Button as-child size="sm" class="min-w-0">
                  <RouterLink :to="`/recipes/${recipe.id}`" class="truncate">
                    View recipe
                  </RouterLink>
                </Button>

                <Button variant="outline" size="icon" class="size-9 shrink-0" aria-label="Add to collection"
                  :data-testid="`organize-recipe-${recipe.id}`" @click="openCollectionSelector(recipe)">
                  <FolderPlus />
                </Button>

                <Button variant="outline" size="icon" class="size-9 shrink-0"
                  :aria-label="`Mark ${recipe.title} as prepared`" :data-testid="`mark-prepared-${recipe.id}`"
                  @click="markAsPrepared(recipe)">
                  <Check />
                </Button>

                <Button variant="ghost" size="icon"
                  class="size-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  :aria-label="`Remove ${recipe.title}`" :data-testid="`remove-recipe-${recipe.id}`"
                  @click="removeRecipe(recipe)">
                  <Trash2 />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <!-- Empty recipe book -->
        <Alert v-else-if="selectedCollectionId === 'all' && recipes.length === 0" data-testid="recipe-book-empty">
          <BookOpen />

          <AlertTitle>
            Your recipe book is empty
          </AlertTitle>

          <AlertDescription class="space-y-3">
            <p>
              Save recipes from discovery to keep them here for later.
            </p>

            <Button as-child size="sm">
              <RouterLink to="/recipes">
                <ChefHat />
                Discover recipes
              </RouterLink>
            </Button>
          </AlertDescription>
        </Alert>

        <!-- Empty collection -->
        <Alert v-else data-testid="recipe-book-filter-empty">
          <Folder />

          <AlertTitle>
            No recipes here yet
          </AlertTitle>

          <AlertDescription>
            {{
              selectedCollection
                ? `Add saved recipes to “${selectedCollection.name}” using the folder button on a recipe card.`
                : 'All your saved recipes are already in collections.'
            }}
          </AlertDescription>
        </Alert>
      </section>
    </div>

    <!-- Timed feedback notification -->
    <Alert v-if="isFeedbackVisible"
      class="fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 shadow-lg sm:bottom-6"
      role="status" aria-live="polite" data-testid="recipe-book-feedback">
      <Check class="size-4 text-green-600" />

      <AlertDescription>
        {{ feedback }}
      </AlertDescription>
    </Alert>

    <!-- Dialogs -->
    <CreateCollectionDialog v-model:open="createDialogOpen" @create="createCollection" />

    <RecipeCollectionSelector :open="selectorOpen" :collections="collections"
      :recipe-title="selectedRecipe?.title ?? ''" :show-save-without-collection="false"
      @update:open="handleCollectionSelectorOpenChange" @select="addToCollection" @create="createDialogOpen = true" />
  </main>
</template>
