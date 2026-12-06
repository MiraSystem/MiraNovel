export interface WritingForecast {
  daysRemaining: number | null;
  etaDate: string | null;
  requiredPerDay: number | null;
  onTrack: boolean | null;
}

export function computeForecast(input: {
  remainingWords: number;
  averageWordsPerDay: number;
  deadline?: string | null;
  today?: Date;
}): WritingForecast {
  const { remainingWords, averageWordsPerDay, deadline, today = new Date() } = input;

  // Wenn das Ziel bereits erreicht oder überschritten ist
  if (remainingWords <= 0) {
    return {
      daysRemaining: 0,
      etaDate: today.toISOString().split("T")[0],
      requiredPerDay: 0,
      onTrack: true,
    };
  }

  // Tage verbleibend basierend auf Schreibgeschwindigkeit
  const daysRemaining =
    averageWordsPerDay > 0 ? Math.ceil(remainingWords / averageWordsPerDay) : null;

  let etaDate: string | null = null;
  if (daysRemaining !== null) {
    const eta = new Date(today);
    eta.setDate(eta.getDate() + daysRemaining);
    etaDate = eta.toISOString().split("T")[0];
  }

  // Prüfung gegen Deadline, falls vorhanden
  let requiredPerDay: number | null = null;
  let onTrack: boolean | null = null;

  if (deadline) {
    const deadlineDate = new Date(deadline);
    if (!isNaN(deadlineDate.getTime())) {
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const deadlineStart = new Date(
        deadlineDate.getFullYear(),
        deadlineDate.getMonth(),
        deadlineDate.getDate()
      );
      const diffMs = deadlineStart.getTime() - todayStart.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays <= 0) {
        // Deadline ist bereits abgelaufen oder heute
        requiredPerDay = remainingWords;
        onTrack = false;
      } else {
        requiredPerDay = Math.ceil(remainingWords / diffDays);
        if (averageWordsPerDay > 0) {
          onTrack = averageWordsPerDay >= requiredPerDay;
        } else {
          onTrack = false;
        }
      }
    }
  }

  return {
    daysRemaining,
    etaDate,
    requiredPerDay,
    onTrack,
  };
}
