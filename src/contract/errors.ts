export class DeckLoadError extends Error {
  readonly file: string
  readonly cause?: unknown

  constructor(message: string, file: string, cause?: unknown) {
    super(message)
    this.name = 'DeckLoadError'
    this.file = file
    this.cause = cause
  }
}
