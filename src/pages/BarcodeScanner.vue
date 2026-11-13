<script
  setup
  lang="ts"
>
import { ref } from 'vue'

import BarcodeScanner from '@/components/barcode-scanner/BarcodeScanner.vue'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const scannerOpen = ref(false)
const barcode = ref<string | null>(null)

function handleBarcodeDetected(value: string) {
  barcode.value = value
}

function reset() {
  barcode.value = null
}
</script>

<template>
  <main class="container mx-auto max-w-2xl space-y-6 px-4 py-8" data-testid="barcode-scanner-test-page">
    <header class="space-y-2">
      <Badge variant="secondary">
        Development tool
      </Badge>

      <h1 class="text-2xl font-bold tracking-tight">
        Barcode Scanner Test
      </h1>

      <p class="text-sm text-muted-foreground">
        Scan a packaged food barcode using your device camera.
      </p>
    </header>

    <Card>
      <CardHeader>
        <CardTitle>Barcode scanner</CardTitle>
        <CardDescription>
          Position a barcode inside the scanning frame.
        </CardDescription>
      </CardHeader>

      <CardContent class="space-y-4">
        <Button class="w-full" @click="scannerOpen = true" data-testid="open-barcode-scanner">
          Scan barcode
        </Button>

        <BarcodeScanner v-model:open="scannerOpen" @detected="handleBarcodeDetected" />
      </CardContent>
    </Card>

    <Card v-if="barcode" data-testid="barcode-result">
      <CardHeader>
        <CardTitle>Detected barcode</CardTitle>
        <CardDescription>
          Barcode successfully detected.
        </CardDescription>
      </CardHeader>

      <CardContent class="space-y-4">
        <div class="rounded-lg bg-muted p-4">
          <p class="mb-1 text-xs text-muted-foreground">
            Barcode value
          </p>

          <p class="break-all font-mono text-xl font-semibold" data-testid="barcode-value">
            {{ barcode }}
          </p>
        </div>

        <div class="flex gap-2">
          <Button class="flex-1" @click="scannerOpen = true" data-testid="scan-again">
            Scan again
          </Button>

          <Button variant="outline" @click="reset" data-testid="reset-barcode">
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  </main>
</template>
