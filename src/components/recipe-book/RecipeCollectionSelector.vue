<script
  setup
  lang="ts"
>
import { computed } from 'vue';
import { BookOpen, FolderPlus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { RecipeCollection } from '@/types/recipeBook';

const props = withDefaults(defineProps<{
  open: boolean;
  collections: RecipeCollection[];
  showSaveWithoutCollection?: boolean;
  recipeTitle: string;
}>(), {
  showSaveWithoutCollection: true,
});

const emit = defineEmits<{
  'update:open': [value: boolean];
  select: [collectionId: string];
  saveWithoutCollection: [];
  create: [];
}>();

const hasCollections = computed(() => props.collections.length > 0);
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent data-testid="collection-selector-dialog">
      <DialogHeader>
        <DialogTitle>Save recipe</DialogTitle>
        <DialogDescription>
          Choose a collection for “{{ recipeTitle }}”, or save it without a collection.
        </DialogDescription>
      </DialogHeader>

      <div v-if="hasCollections" class="max-h-64 space-y-2 overflow-y-auto">
        <Button v-for="collection in collections" :key="collection.id" variant="outline" class="w-full justify-start"
          :data-testid="`select-collection-${collection.id}`" @click="emit('select', collection.id)">
          <FolderPlus />
          {{ collection.name }}
        </Button>
      </div>

      <p v-else class="text-sm text-muted-foreground">
        You have not created any collections yet.
      </p>

      <Button v-if="showSaveWithoutCollection" variant="outline" class="w-full" data-testid="save-without-collection"
        @click="emit('saveWithoutCollection')">
        <BookOpen />
        Save without a collection
      </Button>

      <Button variant="secondary" class="w-full" data-testid="create-collection-from-save" @click="emit('create')">
        <FolderPlus />
        Create a collection
      </Button>
    </DialogContent>
  </Dialog>
</template>