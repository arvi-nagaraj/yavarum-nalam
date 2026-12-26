// Leaves out the title on a person's name, so "Mrs. Akhila R" is saved and compared as "Akhila R".

const TITLE = /^\s*(mrs|mr|ms|miss|master|baby|smt|shri|sri|kumari|dr|prof)\b\.?\s*/i;

export function removeTitle(name: string) {
  return name.replace(TITLE, "").trim();
}
