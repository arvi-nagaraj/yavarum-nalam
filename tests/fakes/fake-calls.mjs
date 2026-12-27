// Stands in for Sarvam writing a reminder to call.

export function createFakeReminder({ person, days_since_last_call: days, medicines }) {
  const since =
    days === null
      ? `${person} would love to hear from you today.`
      : `It has been ${days} days since you last spoke to ${person}.`;
  const ask = medicines[0]
    ? `Ask how ${person} is getting on with ${medicines[0].name}.`
    : `Ask ${person} how the day went.`;

  return JSON.stringify({ aboutPersonNow: null, reminder: `${since} ${ask}` });
}

/** Repeats the notes, so a test can see which ones were sent. */
export function createFakeLetter({ people }) {
  const next = people.at(-1);

  return JSON.stringify({
    paragraphs: people.map(({ id, name, news }) => ({
      person: id,
      text: news
        .map(({ day, told_to: listener, note }) => `On ${day}, ${name} told ${listener}: ${note}`)
        .join(" ")
        .slice(-300),
    })),
    callNext: next.id,
    whatToAsk: `When you next call ${next.name}, ask how the week went.`,
  });
}
