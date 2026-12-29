export class InvalidVersionError extends Error {
  constructor(public readonly gameVersion: string) {
    super(
      `Version "${gameVersion}" could not be found or is not supported by the loader`
    );
  }
}

export class HttpError extends Error {
  public readonly status: number;
  public readonly statusText: string;

  constructor(message: string, response: Response, options?: ErrorOptions) {
    super(message, options);

    this.status = response.status;
    this.statusText = response.statusText;
  }
}
