export function getDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getTodayDate(referenceDate = new Date()) {
  return getDateString(referenceDate)
}

export function calculateCurrentStreak(completedDates: string[], referenceDate = new Date()) {
  const completed = new Set(completedDates)
  const currentDate = new Date(referenceDate)

  if (!completed.has(getDateString(currentDate))) currentDate.setDate(currentDate.getDate() - 1)

  let streak = 0
  while (completed.has(getDateString(currentDate))) {
    streak++
    currentDate.setDate(currentDate.getDate() - 1)
  }

  return streak
}

export function calculateBestStreak(completedDates: string[]) {
  const dates = [...new Set(completedDates)].sort()
  let bestStreak = 0
  let currentStreak = 0
  let previousDate: Date | null = null

  dates.forEach((dateString) => {
    const [year, month, day] = dateString.split('-').map(Number)
    const currentDate = new Date(year, month - 1, day)

    if (previousDate) {
      const difference = (currentDate.getTime() - previousDate.getTime()) / (1000 * 60 * 60 * 24)
      currentStreak = difference === 1 ? currentStreak + 1 : 1
    } else {
      currentStreak = 1
    }

    bestStreak = Math.max(bestStreak, currentStreak)
    previousDate = currentDate
  })

  return bestStreak
}

export function getLastSevenDays(referenceDate = new Date()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(referenceDate)
    date.setDate(date.getDate() - (6 - index))

    return {
      key: getDateString(date),
      label: date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
    }
  })
}
