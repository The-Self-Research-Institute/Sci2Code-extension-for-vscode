import { describe, expect, it } from 'vitest';

import { enabledLogLevels, loadConfig } from '../../src/config/env.schema';

describe('loadConfig', () => {
  it('applies defaults and coerces types', () => {
    const config = loadConfig({ DATABASE_URL: 'postgresql://localhost/db', API_PORT: '8080' });
    expect(config).toEqual({
      env: 'development',
      logLevel: 'log',
      api: { host: '0.0.0.0', port: 8080 },
      database: { provider: 'postgresql', url: 'postgresql://localhost/db' },
    });
  });

  it('names invalid variables without echoing their values', () => {
    const secret = 'super-secret-value';
    expect(() => loadConfig({ DATABASE_PROVIDER: secret })).toThrow(/DATABASE_PROVIDER/);
    expect(() => loadConfig({ DATABASE_PROVIDER: secret })).not.toThrow(secret);
  });

  it('requires DATABASE_URL', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });
});

describe('enabledLogLevels', () => {
  it('enables the configured level and everything more severe', () => {
    expect(enabledLogLevels('warn')).toEqual(['fatal', 'error', 'warn']);
  });
});
