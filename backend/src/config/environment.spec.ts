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
    expect(result.MAIL_ENABLED).toBe('false');
    expect(result.MAIL_HOST).toBe('smtp.gmail.com');
    expect(result.MAIL_PORT).toBe(465);
    expect(result.MAIL_SECURE).toBe('true');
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
});
