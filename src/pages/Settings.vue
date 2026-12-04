<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { AlertCircle, CheckCircle2, Download, Upload, Users } from "lucide-vue-next";
import { useProfileStore } from "@/stores/profile";
import { useDataExport } from "@/composables/useDataExport";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const profileStore = useProfileStore();
const profiles = computed(() => profileStore.profiles);
const { status, message, exportData } = useDataExport();
</script>

<template>
  <main class="mx-auto w-full max-w-2xl space-y-6 p-4" data-testid="settings-page">
    <header>
      <h1 class="font-heading text-2xl font-semibold">Settings</h1>
      <p class="text-sm text-muted-foreground">Manage your profiles and your data in one place.</p>
    </header>

    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-2"><Users class="size-5" /> Profiles</CardTitle>
        <CardDescription>The active profile is used for recipes and suggestions.</CardDescription>
      </CardHeader>
      <CardContent class="space-y-2">
        <div v-for="profile in profiles" :key="profile.id"
          class="flex items-center justify-between rounded-lg border p-3">
          <span class="font-medium">{{ profile.name }}</span>
          <Badge v-if="profile.id === profileStore.activeProfileId" data-testid="active-profile-badge">Active</Badge>
        </div>
        <Button variant="outline" as-child class="mt-2">
          <RouterLink to="/profiles">Manage profiles</RouterLink>
        </Button>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle>Your data</CardTitle>
        <CardDescription>Back up everything to a JSON file you own.</CardDescription>
      </CardHeader>
      <CardContent class="space-y-3">
        <Alert v-if="status === 'success'" data-testid="export-success">
          <CheckCircle2 class="size-4" /><AlertDescription>{{ message }}</AlertDescription>
        </Alert>
        <Alert v-if="status === 'error'" variant="destructive" data-testid="export-error">
          <AlertCircle class="size-4" /><AlertDescription>{{ message }}</AlertDescription>
        </Alert>
        <div class="flex flex-wrap gap-2">
          <Button data-testid="export-button" @click="exportData"><Download class="mr-2 size-4" /> Export data</Button>
          <Button variant="outline" disabled data-testid="import-button"><Upload class="mr-2 size-4" /> Import data (soon)</Button>
        </div>
      </CardContent>
    </Card>
  </main>
</template>