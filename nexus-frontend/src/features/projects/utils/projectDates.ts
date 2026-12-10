export function formatProjectDueDate(dueDate: string): string {
  return new Date(`${dueDate}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  }).replace('.', '')
}
