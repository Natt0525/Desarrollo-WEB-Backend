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

function readBoolean(value: unknown, name: string, fallback: boolean) {
  const resolved = value === undefined || value === '' ? String(fallback) : value;
  if (resolved !== 'true' && resolved !== 'false') {
    throw new Error(`${name} must be true or false.`);
  }
  return resolved;
}

function readNonNegativeInteger(value: unknown, name: string, fallback: number) {
  const resolved = value === undefined || value === '' ? fallback : Number(value);
  if (!Number.isInteger(resolved) || resolved < 0 || resolved > 10) {
    throw new Error(`${name} must be an integer between 0 and 10.`);
  }
  return resolved;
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
  validated.DB_SSL = readBoolean(validated.DB_SSL, 'DB_SSL', false);
  validated.NODE_ENV = readString(validated.NODE_ENV, 'NODE_ENV', 'development');
  if (!['development', 'test', 'production'].includes(validated.NODE_ENV as string)) {
    throw new Error('NODE_ENV must be development, test or production.');
  }
  validated.BOOTSTRAP_TOKEN = readString(validated.BOOTSTRAP_TOKEN, 'BOOTSTRAP_TOKEN', '');
  if (validated.BOOTSTRAP_TOKEN && (validated.BOOTSTRAP_TOKEN as string).length < 32) {
    throw new Error('BOOTSTRAP_TOKEN must contain at least 32 characters when configured.');
  }
  validated.ALLOW_LOCAL_RECOVERY_CODE = readBoolean(
    validated.ALLOW_LOCAL_RECOVERY_CODE,
    'ALLOW_LOCAL_RECOVERY_CODE',
    false,
  );
  validated.TRUST_PROXY_HOPS = readNonNegativeInteger(validated.TRUST_PROXY_HOPS, 'TRUST_PROXY_HOPS', 0);
  validated.MAIL_ENABLED = readBoolean(validated.MAIL_ENABLED, 'MAIL_ENABLED', false);
  validated.MAIL_HOST = readString(validated.MAIL_HOST, 'MAIL_HOST', 'smtp.gmail.com');
  validated.MAIL_PORT = readPort(validated.MAIL_PORT, 'MAIL_PORT', 465);
  validated.MAIL_SECURE = readBoolean(validated.MAIL_SECURE, 'MAIL_SECURE', true);
  validated.MAIL_USER = readString(validated.MAIL_USER, 'MAIL_USER', '');
  validated.MAIL_PASSWORD = readString(validated.MAIL_PASSWORD, 'MAIL_PASSWORD', '');
  validated.MAIL_FROM = readString(validated.MAIL_FROM, 'MAIL_FROM', '');
  validated.STORAGE_PROVIDER = readString(validated.STORAGE_PROVIDER, 'STORAGE_PROVIDER', 'local');
  if (!['local', 'cloudinary'].includes(validated.STORAGE_PROVIDER as string)) {
    throw new Error('STORAGE_PROVIDER must be local or cloudinary.');
  }
  validated.CLOUDINARY_CLOUD_NAME = readString(validated.CLOUDINARY_CLOUD_NAME, 'CLOUDINARY_CLOUD_NAME', '');
  validated.CLOUDINARY_API_KEY = readString(validated.CLOUDINARY_API_KEY, 'CLOUDINARY_API_KEY', '');
  validated.CLOUDINARY_API_SECRET = readString(validated.CLOUDINARY_API_SECRET, 'CLOUDINARY_API_SECRET', '');
  if (validated.STORAGE_PROVIDER === 'cloudinary'
    && (!validated.CLOUDINARY_CLOUD_NAME || !validated.CLOUDINARY_API_KEY || !validated.CLOUDINARY_API_SECRET)) {
    throw new Error('Cloudinary credentials are required when STORAGE_PROVIDER is cloudinary.');
  }
  if (validated.MAIL_ENABLED === 'true' && (!validated.MAIL_USER || !validated.MAIL_PASSWORD)) {
    throw new Error('MAIL_USER and MAIL_PASSWORD are required when MAIL_ENABLED is true.');
  }
  if (validated.NODE_ENV === 'production' && validated.ALLOW_LOCAL_RECOVERY_CODE === 'true') {
    throw new Error('ALLOW_LOCAL_RECOVERY_CODE cannot be enabled in production.');
  }
  if (validated.NODE_ENV === 'production' && validated.MAIL_ENABLED !== 'true') {
    throw new Error('MAIL_ENABLED must be true in production so account recovery remains available.');
  }

  return validated;
}
