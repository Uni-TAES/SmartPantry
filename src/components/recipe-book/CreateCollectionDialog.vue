<script
  setup
  lang="ts"
>
import { ref, watch } from 'vue';
import { Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const props = defineProps<{
  open: boolean;
  errorMessage?: string;
}>();

const emit = defineEmits<{
  'update:open': [value: boolean];
  create: [name: string];
}>();

const name = ref('');
const error = ref('');

watch(
  () => props.open,
  (open) => {
    if (open) {
      name.value = '';
      error.value = '';
    }
  },
);

function submit() {
  const normalizedName = name.value.trim();

  if (!normalizedName) {
    error.value = 'Enter a collection name.';
    return;
  }

  emit('create', normalizedName);
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent data-testid="create-collection-dialog">
      <DialogHeader>
        <DialogTitle>Create a collection</DialogTitle>
        <DialogDescription>
          Group recipes together so they are easy to find.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-2" @submit.prevent="submit">
        <Input v-model="name" autofocus placeholder="e.g. Weeknight dinners" aria-label="Collection name"
          data-testid="collection-name-input" />

        <p v-if="error || errorMessage" class="text-sm text-destructive" role="alert">
          {{ error || errorMessage }}
        </p>

        <DialogFooter>
          <Button type="button" variant="outline" @click="emit('update:open', false)">
            Cancel
          </Button>

          <Button type="submit">
            <Plus />
            Create collection
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>