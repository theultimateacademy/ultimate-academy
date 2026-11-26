// ── Module Musculation ─────────────────────────────────────────────────────

// Formule de Brzycki : estimation du 1RM à partir d'une charge et d'un nombre
// de répétitions effectuées. Fiable jusqu'à ~10-12 répétitions.
export function calcBrzycki1RM(weightKg, reps) {
  if (!weightKg || !reps) return null
  return Math.round((weightKg / (1.0278 - 0.0278 * reps)) * 10) / 10
}

// Charge cible à partir du 1RM et d'un pourcentage, arrondie au 0.5kg le plus proche
export function calcLoadFromPercent(oneRMKg, pct) {
  if (!oneRMKg || !pct) return null
  return Math.round(oneRMKg * (pct / 100) * 2) / 2
}

export const STRENGTH_GOALS = {
  force:        { label: 'Force',               pctMin: 85, pctMax: 100, repsMin: 1,  repsMax: 5  },
  hypertrophie: { label: 'Hypertrophie',         pctMin: 65, pctMax: 85,  repsMin: 6,  repsMax: 12 },
  endurance:    { label: 'Endurance musculaire', pctMin: 40, pctMax: 65,  repsMin: 12, repsMax: 20 },
}

export const EXERCISE_CATEGORIES = {
  push: { label: 'Push', icon: '💪', color: '#F97316' },
  pull: { label: 'Pull', icon: '🎽', color: '#3B82F6' },
  legs: { label: 'Legs', icon: '🦵', color: '#10B981' },
  core: { label: 'Core', icon: '🔥', color: '#E8237A' },
}

export const CONTRACTION_LABELS = {
  concentrique: 'Concentrique',
  excentrique:  'Excentrique',
  isometrique:  'Isométrique',
  mixte:        'Mixte',
}
