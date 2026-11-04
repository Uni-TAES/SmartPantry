
<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const router = useRouter();
const profileStore = useProfileStore();

onMounted(() => {
  if (profileStore.profiles.length === 0) {
    router.push("/onboarding");
  }
});

function deleteProfile(id: string) {
  const confirmacao = confirm(
    "Tens a certeza que queres eliminar este perfil do agregado familiar?"
  );

  if (confirmacao) {
    profileStore.deleteProfile(id);
    alert("Perfil eliminado com sucesso!");

    if (profileStore.profiles.length === 0) {
      router.push("/onboarding");
    }
  }
}
</script>

<template>
  <main class="dashboard-container">
    <h1>Dashboard</h1>

    <div class="profiles-management">
      <ul class="profile-list">
        <li
          v-for="profile in profileStore.profiles"
          :key="profile.id"
          class="profile-item"
        >
          <div class="profile-circle">
            {{ profile.name.charAt(0).toUpperCase() }}

            <div class="delete-container">
              <button
                type="button"
                class="btn-delete"
                @click="deleteProfile(profile.id)"
              >
                Eliminar
              </button>
            </div>
          </div>
        </li>
      </ul>
    </div>
  </main>
</template>

<style scoped>
.dashboard-container {
  max-width: 600px;
  margin: 40px auto;
  padding: 0 20px;
  font-family: system-ui, -apple-system, sans-serif;
  position: relative;
}

h1 {
  color: #333;
  margin-bottom: 24px;
}

.profiles-management {
  position: absolute;
  top: 0;
  right: 20px;
}

.profile-list {
  display: flex;
  gap: 10px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.profile-circle {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #e9ecef;
  color: #343a40;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  cursor: pointer;
}

.delete-container {
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  padding-top: 8px;
  display: none;
  z-index: 10;
}

.profile-item:hover .delete-container,
.profile-item:focus-within .delete-container {
  display: block;
}

.btn-delete {
  background: #dc3545;
  color: white;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  white-space: nowrap;
}

.btn-delete:hover {
  background: #bb2d3b;
}
</style>
