export const PROJECT_COLORS = [
  { value: 'emerald', label: 'Esmeralda', hex: '#10B981' },
  { value: 'blue', label: 'Azul', hex: '#3B82F6' },
  { value: 'violet', label: 'Violeta', hex: '#8B5CF6' },
  { value: 'amber', label: 'Âmbar', hex: '#F59E0B' },
  { value: 'rose', label: 'Rosa', hex: '#EC4899' },
  { value: 'red', label: 'Vermelho', hex: '#EF4444' },
  { value: 'cyan', label: 'Ciano', hex: '#06B6D4' },
  { value: 'orange', label: 'Laranja', hex: '#F97316' },
] as const

export type ProjectColor = (typeof PROJECT_COLORS)[number]['value']
