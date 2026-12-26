// Stands in for Sarvam working out what a paper's words mean. It looks them up in the correct
// answers of the made-up papers, so it says nothing about the real model.

import { readFileSync } from "node:fs";

const papers = JSON.parse(readFileSync(new URL("../data/papers.json", import.meta.url), "utf8"));
const medicines = papers.flatMap(({ expected }) => expected.medicines ?? []);
const results = papers.flatMap(({ expected }) => expected.results ?? []);

export function createFakeMeaning({ medicines: rows, tests, patient, people, doctor, doctors }) {
  return JSON.stringify({
    medicines: rows.map(({ row, times, food, days }) => ({
      row,
      timesWritten: times,
      amounts: null,
      times: medicines.find(({ timesWritten }) => timesWritten === times)?.times ?? [],
      food: food?.split(" ")[0] ?? null,
      days: medicines.find(({ daysWritten }) => daysWritten === days)?.days ?? null,
    })),
    tests: tests.map(({ row, name }) => ({
      row,
      kind: results.find(({ test }) => test === name)?.kind ?? null,
    })),
    samePeople: findSameNames(people, patient),
    sameDoctors: findSameNames(doctors, doctor.name),
  });
}

function findSameNames(rows, nameOnPaper) {
  const simplify = (name) =>
    name
      .toLowerCase()
      .replace(/^(mrs|mr|ms|dr)\b\.?/, "")
      .replace(/[ .]/g, "");

  return rows
    .filter(({ name }) => nameOnPaper && simplify(name) === simplify(nameOnPaper))
    .map(({ label }) => label);
}
