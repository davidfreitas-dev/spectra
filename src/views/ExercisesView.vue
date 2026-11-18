<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import {
  AppButton,
  AppCard,
  AppEmptyState,
  AppIcon,
  AppInput,
  AppChip,
  AppPageHeader,
  ExerciseCard,
  ExerciseDetailModal,
} from '@/components'
import { EXERCISE_CATALOG } from '@/data/exercises'
import { useSessionsStore } from '@/stores/sessionsStore'
import { usePreferencesStore } from '@/stores/preferencesStore'
import { useChipScrollCenter } from '@/composables/useChipScrollCenter'
import type { ExerciseCatalogItem, Equipment } from '@/types/domain'

const sessionsStore = useSessionsStore()
const preferencesStore = usePreferencesStore()
const route = useRoute()

const searchQuery = ref('')
const selectedMuscle = ref('todos')
const selectedLevel = ref('todos')
const selectedEquipment = ref('todos')

const muscleChipsRef = ref<HTMLElement | null>(null)
const levelChipsRef = ref<HTMLElement | null>(null)
const equipmentChipsRef = ref<HTMLElement | null>(null)
const { centerChip } = useChipScrollCenter()

// Modal de detalhes
const showDetailModal = ref(false)
const selectedExercise = ref<ExerciseCatalogItem | null>(null)

onMounted(() => {
  sessionsStore.load()
  preferencesStore.load()
  if (route.query.q && typeof route.query.q === 'string') {
    searchQuery.value = route.query.q
  }
  // Se o usuário tem nível definido nas preferências, usa como padrão
  if (preferencesStore.preferences.level) {
    selectedLevel.value = preferencesStore.preferences.level
  }
})

watch(
  () => route.query.q,
  (newQ) => {
    if (typeof newQ === 'string') {
      searchQuery.value = newQ
    }
  }
)

const muscleFilters = [
  { id: 'todos', label: 'Todos os Músculos' },
  { id: 'Peito', label: 'Peito' },
  { id: 'Costas', label: 'Costas' },
  { id: 'Tríceps', label: 'Tríceps' },
  { id: 'Bíceps', label: 'Bíceps' },
  { id: 'Pernas', label: 'Pernas' },
  { id: 'Glúteos', label: 'Glúteos' },
  { id: 'Ombros', label: 'Ombros' },
  { id: 'Core', label: 'Core / Abdômen' },
  { id: 'Cardio', label: 'Cardio' },
]

const levelFilters = [
  { id: 'todos', label: 'Todos os Níveis' },
  { id: 'beginner', label: 'Iniciante' },
  { id: 'intermediate', label: 'Intermediário' },
  { id: 'advanced', label: 'Avançado' },
]

const equipmentFilters = [
  { id: 'todos', label: 'Qualquer Equipamento' },
  { id: 'none', label: 'Peso Corporal' },
  { id: 'bar', label: 'Barra Fixa' },
  { id: 'band', label: 'Elástico' },
  { id: 'rope', label: 'Corda' },
]

const filteredExercises = computed<ExerciseCatalogItem[]>(() => {
  return EXERCISE_CATALOG.filter((ex) => {
    // Busca por texto
    if (searchQuery.value.trim()) {
      const q = searchQuery.value.toLowerCase()
      const matchName = ex.name.toLowerCase().includes(q)
      const matchMuscles = ex.muscleGroups.some((m) => m.toLowerCase().includes(q))
      if (!matchName && !matchMuscles) return false
    }

    // Filtro por músculo
    if (selectedMuscle.value !== 'todos') {
      if (!ex.muscleGroups.some((m) => m.toLowerCase() === selectedMuscle.value.toLowerCase())) {
        return false
      }
    }

    // Filtro por nível
    if (selectedLevel.value !== 'todos') {
      if (ex.level !== selectedLevel.value) return false
    }

    // Filtro por equipamento
    if (selectedEquipment.value !== 'todos') {
      if (!ex.equipment.includes(selectedEquipment.value as Equipment)) {
        return false
      }
    }

    return true
  })
})

function openDetail(exercise: ExerciseCatalogItem) {
  selectedExercise.value = exercise
  showDetailModal.value = true
}

function handleSelectVariation(variation: ExerciseCatalogItem) {
  selectedExercise.value = variation
}

const filterStateMap = {
  muscle: { state: selectedMuscle, container: muscleChipsRef },
  level: { state: selectedLevel, container: levelChipsRef },
  equipment: { state: selectedEquipment, container: equipmentChipsRef },
}

function selectFilter(
  kind: keyof typeof filterStateMap,
  id: string,
  event: MouseEvent
) {
  const entry = filterStateMap[kind]
  entry.state.value = id
  void centerChip(entry.container, event)
}

function clearFilters() {
  searchQuery.value = ''
  selectedMuscle.value = 'todos'
  selectedLevel.value = 'todos'
  selectedEquipment.value = 'todos'
}
</script>

<template>
  <div class="max-w-225 mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 select-none">
    <!-- View Header -->
    <AppPageHeader
      title="Biblioteca de Exercícios"
      eyebrow="Catálogo Estático &amp; Imutável"
      subtitle="Guia de movimentos calistênicos com instruções posturais, variações e seus recordes pessoais."
    />

    <!-- Search & Filters Container -->
    <AppCard>
      <div class="space-y-4">
        <!-- Search Input -->
        <AppInput
          v-model="searchQuery"
          placeholder="Buscar exercício por nome ou músculo (ex: flexão, barra, core)..."
        />

        <!-- Muscle Group Chips -->
        <div>
          <div class="font-eyebrow text-[10px] text-ink-subtle uppercase mb-1.5 font-bold tracking-wider">
            Grupo Muscular:
          </div>
          <div
            ref="muscleChipsRef"
            class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
          >
            <AppChip
              v-for="filter in muscleFilters"
              :key="filter.id"
              :label="filter.label"
              :selected="selectedMuscle === filter.id"
              @click="selectFilter('muscle', filter.id, $event)"
            />
          </div>
        </div>

        <!-- Level Chips -->
        <div class="pt-2 border-t border-border-grid">
          <div class="font-eyebrow text-[10px] text-ink-subtle uppercase mb-1.5 font-bold tracking-wider">
            Nível:
          </div>
          <div
            ref="levelChipsRef"
            class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
          >
            <AppChip
              v-for="lvl in levelFilters"
              :key="lvl.id"
              :label="lvl.label"
              :selected="selectedLevel === lvl.id"
              @click="selectFilter('level', lvl.id, $event)"
            />
          </div>
        </div>

        <!-- Equipment Chips -->
        <div class="pt-2 border-t border-border-grid">
          <div class="font-eyebrow text-[10px] text-ink-subtle uppercase mb-1.5 font-bold tracking-wider">
            Equipamento:
          </div>
          <div
            ref="equipmentChipsRef"
            class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none"
          >
            <AppChip
              v-for="eq in equipmentFilters"
              :key="eq.id"
              :label="eq.label"
              :selected="selectedEquipment === eq.id"
              @click="selectFilter('equipment', eq.id, $event)"
            />
          </div>
        </div>
      </div>
    </AppCard>

    <!-- Results Counter -->
    <div v-if="filteredExercises.length > 0" class="flex items-center justify-between text-xs font-eyebrow text-ink-muted">
      <span>{{ filteredExercises.length }} exercícios encontrados</span>
      <span>Toque em um exercício para ver detalhes</span>
    </div>

    <!-- Empty State when no results match filters -->
    <AppEmptyState
      v-if="filteredExercises.length === 0"
      title="Nenhum exercício encontrado"
      description="Não encontramos nenhum exercício correspondente aos filtros ou busca aplicados. Tente buscar por outros termos ou redefinir os filtros."
      icon="search"
    >
      <template #actions>
        <AppButton variant="outline" size="sm" @click="clearFilters">
          <AppIcon name="replay" :size="16" />
          <span>Limpar Filtros</span>
        </AppButton>
      </template>
    </AppEmptyState>

    <!-- Exercises Grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
      <ExerciseCard
        v-for="exercise in filteredExercises"
        :key="exercise.id"
        :exercise="exercise"
        :personal-record="sessionsStore.getPersonalRecord(exercise.id)"
        @click="openDetail"
      />
    </div>

    <!-- Exercise Detail Modal -->
    <ExerciseDetailModal
      :is-open="showDetailModal"
      :exercise="selectedExercise"
      :personal-record="selectedExercise ? sessionsStore.getPersonalRecord(selectedExercise.id) : null"
      @close="showDetailModal = false"
      @select-variation="handleSelectVariation"
    />
  </div>
</template>
