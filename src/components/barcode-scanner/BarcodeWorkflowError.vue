<script
  setup
  lang="ts"
>
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

const open = defineModel<boolean>('open', { required: true })

defineProps<{
  message: string
  canRetry: boolean
}>()

const emit = defineEmits<{
  retry: []
  scanAgain: []
  upload: []
  addManually: []
}>()
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="w-[calc(100%-2rem)] sm:max-w-md" data-testid="barcode-workflow-error">
      <DialogHeader>
        <DialogTitle>Something went wrong</DialogTitle>

        <DialogDescription>
          {{ message }}
        </DialogDescription>
      </DialogHeader>

      <DialogFooter class="flex-col gap-2 sm:flex-col">
        <Button v-if="canRetry" class="w-full" @click="emit('retry')">
          Try again
        </Button>

        <Button class="w-full" :variant="canRetry ? 'outline' : 'default'" @click="emit('scanAgain')">
          Scan another barcode
        </Button>

        <Button class="w-full" variant="outline" @click="emit('upload')">
          Upload another image
        </Button>

        <Button class="w-full" variant="ghost" @click="emit('addManually')">
          Add product manually
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
