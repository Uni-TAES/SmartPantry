<script setup lang="ts">
import { onMounted, ref, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";
import { storeToRefs } from "pinia";

const router = useRouter();
const profileStore = useProfileStore();
const { profiles } = storeToRefs(profileStore);

const activeMenuId = ref<string | null>(null);

onMounted(() => {
  if (profiles.value.length === 0) {
    router.push("/onboarding");
  }
  window.addEventListener("click", closeAllMenus);
});

onBeforeUnmount(() => {
  window.removeEventListener("click", closeAllMenus);
});

function toggleMenu(event: Event, id: string) {
  event.stopPropagation(); // Impede que o clique feche o próprio menu imediatamente
  if (activeMenuId.value === id) {
    activeMenuId.value = null;
  } else {
    activeMenuId.value = id;
  }
}

function closeAllMenus() {
  activeMenuId.value = null;
}

function deleteProfile(id: string) {
  const confirmacao = confirm(
    "Tens a certeza que queres eliminar este perfil do agregado familiar?"
  );

  if (confirmacao) {
    profileStore.deleteProfile(id);
    activeMenuId.value = null; // Fecha o menu
    alert("Perfil eliminado com sucesso!");

    if (profiles.value.length === 0) {
      router.push("/onboarding");
    }
  }
}
</script>

<template>
  <div class="profiles-management">
    <ul class="profile-list">
      <li
        v-for="profile in profiles"
        :key="profile.id"
        class="profile-item"
      >
        <div class="profile-circle" @click="toggleMenu($event, profile.id)">
          {{ profile.name.charAt(0).toUpperCase() }}
          <div 
            class="delete-container" 
            :class="{ 'is-open': activeMenuId === profile.id }"
            @click.stop
          >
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
</template>

<style scoped>
.profiles-management {
  position: relative;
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
  user-select: none;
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

.delete-container.is-open {
  display: block;
}

.btn-delete {
  background: #dc3545;
  color: white;
  border: none;
  padding: 8px 14px; /* Corrigido o erro de sintaxe do caractere 'x' extra */
  border-radius: 6px;
  cursor: pointer;
  font-size: 12px;
  white-space: nowrap;
}

.btn-delete:hover {
  background: #bb2d3b;
}
</style>
