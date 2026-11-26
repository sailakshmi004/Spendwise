/**
 * Collects the first message per field from Zod issues.
 * Used by every action so client and server errors look the same.
 */
export function firstFieldError<Field extends string>(
  issues: readonly { path: PropertyKey[]; message: string }[],
): Partial<Record<Field, string>> {
  const fieldErrors: Partial<Record<Field, string>> = {};

  for (const issue of issues) {
    const key = issue.path[0];

    if (typeof key === "string" && !(key in fieldErrors)) {
      fieldErrors[key as Field] = issue.message;
    }
  }

  return fieldErrors;
}
