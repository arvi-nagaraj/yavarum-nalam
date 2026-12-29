// Stands in for Sarvam writing a reminder to call.

export function createFakeReminder({ person, days_since_last_call: days }) {
  const since =
    days === null
      ? `${person} would love to hear from you today.`
      : `It has been ${days} days since you last spoke to ${person}.`;

  return JSON.stringify({
    aboutPersonNow: null,
    reminder: `${since} Ask ${person} how the day went.`,
  });
}
