import { defineStore } from 'pinia'
import { ref } from 'vue'
import { DOMAIN_LIMITS } from '@/constants/domain'
import { StorageService } from '@/services/storageService'
import { auth } from '@/services/firebase'
import { SyncService } from '@/services/syncService'
import { PRESET_WORKOUTS } from '@/data/presetWorkouts'
import type { Workout, WorkoutItem } from '@/types/domain'

function buildDuplicatedName(baseName: string, suffix: string): string {
  const maxLen = DOMAIN_LIMITS.WORKOUT_NAME.MAX_LENGTH
  const full = `${baseName}${suffix}`
  if (full.length <= maxLen) return full
  const maxBaseLen = Math.max(0, maxLen - suffix.length)
  return `${baseName.slice(0, maxBaseLen).trimEnd()}${suffix}`.slice(0, maxLen)
}

function buildCopiedPresetName(presetName: string): string {
  const maxLen = DOMAIN_LIMITS.WORKOUT_NAME.MAX_LENGTH
  const withSuffix = `${presetName} (Meu Treino)`
  if (withSuffix.length <= maxLen) return withSuffix
  return presetName.slice(0, maxLen)
}

export const useWorkoutsStore = defineStore('workouts', () => {
  const workouts = ref<Workout[]>([])
  const isLoaded = ref(false)

  function load() {
    const saved = StorageService.getWorkouts()
    if (saved.length > 0) {
      workouts.value = saved
    } else {
      workouts.value = []
    }
    isLoaded.value = true
  }

  function persist(): boolean {
    return StorageService.saveWorkouts(workouts.value)
  }

  function getWorkoutById(id: string): Workout | undefined {
    return workouts.value.find((w) => w.id === id) || PRESET_WORKOUTS.find((w) => w.id === id)
  }

  function saveWorkout(workout: { id?: string; name: string; items: WorkoutItem[] }): Workout {
    const now = new Date().toISOString()
    let saved: Workout

    if (workout.id) {
      const index = workouts.value.findIndex((w) => w.id === workout.id)
      if (index > -1) {
        const previousItems = workouts.value[index].items
        const updatedItems = workout.items.map((item) => {
          const prevItem = previousItems.find((prev) => prev.id === item.id)
          if (prevItem && prevItem.target !== item.target) {
            return { ...item, suggestionDismissedAt: now }
          }
          return item
        })
        workouts.value[index] = {
          ...workouts.value[index],
          name: workout.name,
          items: updatedItems,
          updatedAt: now,
        }
        saved = workouts.value[index]
        persist()
        if (auth?.currentUser?.uid) {
          SyncService.syncWorkout(auth.currentUser.uid, saved)
        }
        return saved
      }
    }

    const created: Workout = {
      id: `workout-${Date.now()}`,
      name: workout.name,
      items: workout.items,
      createdAt: now,
      updatedAt: now,
    }
    workouts.value.push(created)
    persist()
    if (auth?.currentUser?.uid) {
      SyncService.syncWorkout(auth.currentUser.uid, created)
    }
    return created
  }

  function deleteWorkout(id: string): boolean {
    const prevLen = workouts.value.length
    workouts.value = workouts.value.filter((w) => w.id !== id)
    if (workouts.value.length !== prevLen) {
      persist()
      if (auth?.currentUser?.uid) {
        SyncService.deleteCloudWorkout(auth.currentUser.uid, id)
      }
      return true
    }
    return false
  }

  function duplicateWorkout(id: string): Workout | null {
    const original = getWorkoutById(id)
    if (!original) return null

    const duplicate: Workout = {
      ...original,
      id: `workout-${Date.now()}`,
      name: buildDuplicatedName(original.name, ' (Cópia)'),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: original.items.map((it) => ({
        ...it,
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      })),
    }

    workouts.value.push(duplicate)
    if (!persist()) {
      workouts.value.pop()
      return null
    }
    if (auth?.currentUser?.uid) {
      SyncService.syncWorkout(auth.currentUser.uid, duplicate)
    }
    return duplicate
  }

  function copyPreset(presetId: string): Workout | null {
    const preset = PRESET_WORKOUTS.find((p) => p.id === presetId)
    if (!preset) return null

    const copy: Workout = {
      ...preset,
      id: `workout-${Date.now()}`,
      name: buildCopiedPresetName(preset.name),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      items: preset.items.map((it) => ({
        ...it,
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      })),
    }

    workouts.value.push(copy)
    if (!persist()) {
      workouts.value.pop()
      return null
    }
    if (auth?.currentUser?.uid) {
      SyncService.syncWorkout(auth.currentUser.uid, copy)
    }
    return copy
  }

  function updateExerciseTarget(workoutId: string, exerciseId: string, newTarget: number) {
    const workout = workouts.value.find((w) => w.id === workoutId)
    if (!workout) return
    const item = workout.items.find((i) => i.exerciseId === exerciseId)
    if (item) {
      const now = new Date().toISOString()
      item.target = newTarget
      item.suggestionDismissedAt = now
      workout.updatedAt = now
      persist()
      if (auth?.currentUser?.uid) {
        SyncService.syncWorkout(auth.currentUser.uid, workout)
      }
    }
  }

  function dismissSuggestion(workoutId: string, exerciseId: string) {
    const workout = workouts.value.find((w) => w.id === workoutId)
    if (!workout) return
    const item = workout.items.find((i) => i.exerciseId === exerciseId)
    if (item) {
      item.suggestionDismissedAt = new Date().toISOString()
      workout.updatedAt = new Date().toISOString()
      persist()
      if (auth?.currentUser?.uid) {
        SyncService.syncWorkout(auth.currentUser.uid, workout)
      }
    }
  }

  return {
    workouts,
    presets: PRESET_WORKOUTS,
    isLoaded,
    load,
    getWorkoutById,
    saveWorkout,
    deleteWorkout,
    duplicateWorkout,
    copyPreset,
    updateExerciseTarget,
    dismissSuggestion,
  }
})
