export function errorMessage(failure: unknown) {
  return failure instanceof Error ? failure.message : String(failure)
}
