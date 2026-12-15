import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './environment.js';

describe('validateEnvironment', () => {
  it('applies safe defaults to optional database settings', () => {
    const result = validateEnvironment({
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
    });

    expect(result.PORT).toBe(3000);
    expect(result.DB_PORT).toBe(3306);
    expect(result.DB_PASSWORD).toBe('');
    expect(result.DB_LOGGING).toBe('false');
    expect(result.DB_SSL).toBe('false');
    expect(result.NODE_ENV).toBe('development');
    expect(result.BOOTSTRAP_TOKEN).toBe('');
    expect(result.ALLOW_LOCAL_RECOVERY_CODE).toBe('false');
    expect(result.TRUST_PROXY_HOPS).toBe(0);
    expect(result.MAIL_ENABLED).toBe('false');
    expect(result.MAIL_HOST).toBe('smtp.gmail.com');
    expect(result.MAIL_PORT).toBe(465);
    expect(result.MAIL_SECURE).toBe('true');
    expect(result.STORAGE_PROVIDER).toBe('local');
  });

  it('rejects an incomplete database configuration', () => {
    expect(() =>
      validateEnvironment({
        DB_HOST: '127.0.0.1',
        DB_USERNAME: 'database_user',
      }),
    ).toThrow('DB_DATABASE is required.');
  });

  it('rejects an invalid database port', () => {
    expect(() =>
      validateEnvironment({
        DB_HOST: '127.0.0.1',
        DB_PORT: 'invalid',
        DB_USERNAME: 'database_user',
        DB_DATABASE: 'bdtecnico',
      }),
    ).toThrow('DB_PORT must be an integer between 1 and 65535.');
  });

  it('requires mail credentials when email delivery is enabled', () => {
    expect(() => validateEnvironment({
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
      MAIL_ENABLED: 'true',
    })).toThrow('MAIL_USER and MAIL_PASSWORD are required');
  });

  it('accepts only an explicit bounded proxy hop count', () => {
    const base = {
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
    };
    expect(validateEnvironment({ ...base, TRUST_PROXY_HOPS: '2' }).TRUST_PROXY_HOPS).toBe(2);
    expect(() => validateEnvironment({ ...base, TRUST_PROXY_HOPS: '-1' })).toThrow('TRUST_PROXY_HOPS');
    expect(() => validateEnvironment({ ...base, TRUST_PROXY_HOPS: 'todos' })).toThrow('TRUST_PROXY_HOPS');
  });

  it('rejects weak bootstrap secrets and local recovery in production', () => {
    const base = {
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
    };
    expect(() => validateEnvironment({ ...base, BOOTSTRAP_TOKEN: 'corto' })).toThrow('BOOTSTRAP_TOKEN');
    expect(() => validateEnvironment({
      ...base,
      NODE_ENV: 'production',
      MAIL_ENABLED: 'true',
      MAIL_USER: 'correo@example.com',
      MAIL_PASSWORD: 'secreto',
      ALLOW_LOCAL_RECOVERY_CODE: 'true',
    })).toThrow('ALLOW_LOCAL_RECOVERY_CODE');
  });

  it('requires configured email delivery in production', () => {
    expect(() => validateEnvironment({
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
      NODE_ENV: 'production',
    })).toThrow('MAIL_ENABLED must be true in production');
  });

  it('requires complete Cloudinary credentials when remote storage is enabled', () => {
    const base = {
      DB_HOST: '127.0.0.1',
      DB_USERNAME: 'database_user',
      DB_DATABASE: 'bdtecnico',
    };
    expect(() => validateEnvironment({ ...base, STORAGE_PROVIDER: 'otro' })).toThrow('STORAGE_PROVIDER');
    expect(() => validateEnvironment({ ...base, STORAGE_PROVIDER: 'cloudinary' })).toThrow('Cloudinary credentials');
    expect(validateEnvironment({
      ...base,
      STORAGE_PROVIDER: 'cloudinary',
      CLOUDINARY_CLOUD_NAME: 'nube',
      CLOUDINARY_API_KEY: 'clave',
      CLOUDINARY_API_SECRET: 'secreto',
    }).STORAGE_PROVIDER).toBe('cloudinary');
  });
});
