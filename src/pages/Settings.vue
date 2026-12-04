<script setup lang="ts">
import { computed } from "vue";
import { RouterLink } from "vue-router";
import { AlertCircle, CheckCircle2, Database, Download, Upload, Users } from "lucide-vue-next";
import { useProfileStore } from "@/stores/profile";
import ProfileAvatar from "@/components/ProfileAvatar.vue";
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
  <main class="mx-auto w-full max-w-2xl space-y-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-10" data-testid="settings-page">
    <header>
      <p class="eyebrow">Your household</p>
      <h1 class="display-title mt-2">Settings</h1>
      <p class="mt-2 text-muted-foreground">Manage your profiles and your data in one place.</p>
    </header>

    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-3">
          <span class="flex size-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <Users class="size-5" aria-hidden="true" />
          </span>
          Profiles
        </CardTitle>
        <CardDescription>The active profile is used for recipes and suggestions.</CardDescription>
      </CardHeader>
      <CardContent class="space-y-2">
        <div v-for="profile in profiles" :key="profile.id"
          class="flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2"
          :class="profile.id === profileStore.activeProfileId ? 'border-primary/40 bg-accent text-accent-foreground' : 'bg-card'">
          <ProfileAvatar :name="profile.name" size="sm" />
          <span class="min-w-0 flex-1 truncate font-semibold">{{ profile.name }}</span>
          <Badge v-if="profile.id === profileStore.activeProfileId" data-testid="active-profile-badge">Active</Badge>
        </div>
        <Button variant="outline" as-child class="mt-2 w-full sm:w-auto">
          <RouterLink to="/profiles">Manage profiles</RouterLink>
        </Button>
      </CardContent>
    </Card>

    <Card>
      <CardHeader>
        <CardTitle class="flex items-center gap-3">
          <span class="flex size-9 items-center justify-center rounded-xl bg-warning-soft text-warning-foreground">
            <Database class="size-5" aria-hidden="true" />
          </span>
          Your data
        </CardTitle>
        <CardDescription>Back up everything to a JSON file you own.</CardDescription>
      </CardHeader>
      <CardContent class="space-y-3">
        <Alert v-if="status === 'success'" data-testid="export-success">
          <CheckCircle2 class="size-4" /><AlertDescription>{{ message }}</AlertDescription>
        </Alert>
        <Alert v-if="status === 'error'" variant="destructive" data-testid="export-error">
          <AlertCircle class="size-4" /><AlertDescription>{{ message }}</AlertDescription>
        </Alert>
        <div class="grid gap-2 sm:flex">
          <Button data-testid="export-button" @click="exportData"><Download class="size-4" /> Export data</Button>
          <Button variant="outline" disabled data-testid="import-button"><Upload class="size-4" /> Import data (soon)</Button>
        </div>
      </CardContent>
    </Card>
  </main>
</template>
