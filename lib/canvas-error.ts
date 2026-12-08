/** A Canvas problem that is safe to show to the student. */
export class CanvasError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}
