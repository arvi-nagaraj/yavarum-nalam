// The welcome page's address, where people sign in, with why the person is back there and where they were going.

type Reason = { problem?: "sign-in" | "connection"; next?: string | null };

export function getSignInPath({ problem, next }: Reason) {
  const query = new URLSearchParams();

  if (problem) {
    query.set("problem", problem);
  }

  // Not checked here: the callback decides whether this address is safe to open.
  if (next) {
    query.set("next", next);
  }

  return `/welcome?${query}`;
}
