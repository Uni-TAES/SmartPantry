<script setup lang="ts">
import { RouterLink } from "vue-router";
import { Button } from "@/components/ui/button";
</script>

<template>
    <main class="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
        <p class="text-sm font-semibold text-muted-foreground">404</p>
        <h1 class="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
        <p class="mt-3 text-muted-foreground">
            The page you’re looking for may have moved or been removed.
        </p>

        <Button as-child class="mt-6">
            <RouterLink to="/">Back to home</RouterLink>
        </Button>
    </main>
</template>