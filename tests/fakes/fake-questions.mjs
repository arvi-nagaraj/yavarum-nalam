// Stands in for Sarvam writing the questions on Home.

export function createFakeQuestions(people) {
  return JSON.stringify({
    questions: people.flatMap(({ id, medicines, tests }) => [
      ...medicines
        .slice(0, 1)
        .map((item) => createQuestion(id, item, `When does {name} take ${item.name}?`)),
      ...tests
        .slice(0, 1)
        .map((item) => createQuestion(id, item, `What was {name}’s last ${item.name}?`)),
    ]),
  });
}

function createQuestion(person, item, text) {
  return { person, item: item.id, text };
}
