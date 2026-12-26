// Stands in for Sarvam working out what a paper's words mean. It looks them up in the correct
// answers of the made-up papers, so it says nothing about the real model.

import { readFileSync } from "node:fs";

const papers = JSON.parse(readFileSync(new URL("../data/papers.json", import.meta.url), "utf8"));
const medicines = papers.flatMap(({ expected }) => expected.medicines ?? []);
const results = papers.flatMap(({ expected }) => expected.results ?? []);

export function createFakeMeaning(paper) {
  // Only the parts that are on the paper are asked about.
  const { medicines: rows = [], tests = [], people = [], doctors = [], patient, doctor } = paper;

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
      nameWritten: name,
      whatItMeasures: null,
      kind: results.find(({ test }) => test === name)?.kind ?? null,
    })),
    people: compareNames(people, patient),
    doctors: compareNames(doctors, doctor?.name),
  });
}

function compareNames(rows, nameOnPaper) {
  const simplify = (name) =>
    name
      .toLowerCase()
      .replace(/^(mrs|mr|ms|dr)\b\.?/, "")
      .replace(/[ .]/g, "");

  return rows.map(({ label, name }) => ({
    label,
    name,
    isSameName: Boolean(nameOnPaper) && simplify(name) === simplify(nameOnPaper),
  }));
}
