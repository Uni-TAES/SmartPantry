<script
  setup
  lang="ts"
>
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'

import { ArrowLeft, Search } from 'lucide-vue-next'

defineProps<{
  error: string | null
}>()

const barcode = defineModel<string>({ required: true })

const emit = defineEmits<{
  submit: []
  back: []
}>()
</script>

<template>
  <form class="space-y-5" @submit.prevent="emit('submit')">
    <div class="space-y-2">
      <label for="manual-barcode" class="text-sm font-medium">
        Barcode number
      </label>

      <Input id="manual-barcode" v-model="barcode" type="text" inputmode="numeric" autocomplete="off"
        placeholder="e.g. 5601234567890" maxlength="14" autofocus data-testid="manual-barcode-input" />

      <p class="text-xs text-muted-foreground">
        Enter the numbers printed underneath the barcode.
      </p>
    </div>

    <Alert v-if="error" variant="destructive" data-testid="manual-barcode-error">
      <AlertDescription>
        {{ error }}
      </AlertDescription>
    </Alert>

    <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
      <Button type="button" variant="outline" class="w-full sm:w-auto" data-testid="manual-barcode-back"
        @click="emit('back')">
        <ArrowLeft class="mr-2 size-4" />
        Back to scanner
      </Button>

      <Button type="submit" class="w-full sm:w-auto" data-testid="manual-barcode-submit">
        <Search class="mr-2 size-4" />
        Search product
      </Button>
    </div>
  </form>
</template>
