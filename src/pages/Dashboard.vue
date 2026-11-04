<script setup lang="ts">
import { onMounted } from "vue";
import { useRouter } from "vue-router";
import { useProfileStore } from "../stores/profile";

const router = useRouter();
const profileStore = useProfileStore();

// Proteção da página: Executa assim que o componente é montado no ecrã
onMounted(() => {
  if (profileStore.profiles.length === 0) {
    // Se não existir nenhum perfil, manda o utilizador para a criação (Onboarding)
    router.push("/onboarding");
  }
});

// A tua função para APAGAR o perfil real
function deleteProfile(id: string) {
  const confirmacao = confirm("Tens a certeza que queres eliminar este perfil do agregado familiar?");
  
  if (confirmacao) {
    profileStore.deleteProfile(id);
    alert("Perfil eliminado com sucesso!");

    // Se apagaste o último perfil e a lista ficou vazia, manda também para o onboarding
    if (profileStore.profiles.length === 0) {
      router.push("/onboarding");
    }
  }
}
</script>

<template>
  <main class="dashboard-container">
    <h1>Dashboard</h1>
    
    <section class="profiles-management">
      <h2>Gerir Perfis(TS-4)</h2>
      
      <!-- Lista de perfis REAIS com o teu botão de eliminar -->
      <ul class="profile-list">
        <li v-for="profile in profileStore.profiles" :key="profile.id" class="profile-item">
          <div class="profile-details">
            <span class="profile-icon">👤</span>
            <div class="profile-text">
              <strong>{{ profile.name }}</strong>
              <small>Pessoas: {{ profile.servingCount }} | Dieta: {{ profile.dietaryLifestyle }}</small>
            </div>
          </div>
          
          <!-- O TEU BOTÃO DE APAGAR -->
          <button type="button" class="btn-delete" @click="deleteProfile(profile.id)">
            Eliminar
          </button>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.dashboard-container {
  max-width: 600px;
  margin: 40px auto;
  padding: 0 20px;
  font-family: system-ui, -apple-system, sans-serif;
}

h1 {
  color: #333;
  margin-bottom: 24px;
}

.profiles-management {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  padding: 24px;
  border-radius: 12px;
}

h2 {
  font-size: 1.2rem;
  color: #495057;
  margin-top: 0;
  margin-bottom: 16px;
}

.profile-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.profile-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 12px 16px;
  border-radius: 8px;
  margin-bottom: 12px;
  border: 1px solid #dee2e6;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
}

.profile-details {
  display: flex;
  align-items: center;
  gap: 12px;
}

.profile-icon {
  font-size: 24px;
  background: #e9ecef;
  padding: 6px;
  border-radius: 50%;
}

.profile-text {
  display: flex;
  flex-direction: column;
}

.profile-text strong {
  color: #212529;
}

.profile-text small {
  color: #6c757d;
}

.btn-delete {
  background-color: #dc3545;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.9rem;
  transition: background-color 0.15s ease-in-out;
}

.btn-delete:hover {
  background-color: #bb2d3b;
}
</style>
