// Stands in for Sarvam writing a reminder to call, and saying how someone has been.

export function createFakeReminder({ person, days_since_last_call: days, medicines }) {
  const since =
    days === null
      ? `You have not noted a call with ${person} yet.`
      : `It has been ${days} days since you last spoke to ${person}.`;
  const ask = medicines[0]
    ? `Ask how ${person} is getting on with ${medicines[0].name}.`
    : `Ask how ${person} has been.`;

  return JSON.stringify({ aboutPersonNow: null, reminder: `${since} ${ask}` });
}

export function createFakeNews({ notes: [{ written_by: writer, date, note }] }) {
  return JSON.stringify({ aboutPersonNow: null, answer: `${writer} wrote on ${date}: ${note}` });
}
