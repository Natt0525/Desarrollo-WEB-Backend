const requiredVariables = ['DB_HOST', 'DB_USERNAME', 'DB_DATABASE'] as const;

function readPort(value: unknown, name: string, fallback: number) {
  const resolved = value === undefined || value === '' ? fallback : Number(value);

  if (!Number.isInteger(resolved) || resolved < 1 || resolved > 65_535) {
    throw new Error(`${name} must be an integer between 1 and 65535.`);
  }

  return resolved;
}

function readString(value: unknown, name: string, fallback: string) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string') {
    throw new Error(`${name} must be a string.`);
  }
  return value;
}

export function validateEnvironment(
  configuration: Record<string, unknown>,
): Record<string, unknown> {
  const validated = { ...configuration };

  for (const variable of requiredVariables) {
    if (typeof validated[variable] !== 'string' || !validated[variable].trim()) {
      throw new Error(`${variable} is required.`);
    }
  }

  validated.PORT = readPort(validated.PORT, 'PORT', 3000);
  validated.DB_PORT = readPort(validated.DB_PORT, 'DB_PORT', 3306);
  validated.DB_PASSWORD = readString(validated.DB_PASSWORD, 'DB_PASSWORD', '');
  validated.DB_LOGGING = readString(
    validated.DB_LOGGING,
    'DB_LOGGING',
    'false',
  );

  return validated;
}
