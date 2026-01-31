import { describe, it, expect, vi } from 'vitest';
import {
  createEncryptedAdapter,
  createBase64Provider,
} from '../../src/adapters/encrypted.js';
import { createMemoryAdapter } from '../../src/adapters/memory.js';
import type { EncryptionProvider } from '../../src/adapters/encrypted.js';

describe('createEncryptedAdapter', () => {
  // Simple mock encryption for testing
  const mockEncryption: EncryptionProvider = {
    encrypt: (text) => `encrypted:${text}`,
    decrypt: (text) => text.replace('encrypted:', ''),
  };

  it('should create an encrypted adapter', () => {
    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: mockEncryption,
    });

    expect(adapter).toBeDefined();
    expect(adapter.get).toBeTypeOf('function');
    expect(adapter.set).toBeTypeOf('function');
    expect(adapter.remove).toBeTypeOf('function');
  });

  it('should encrypt values on set', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');

    const adapter = createEncryptedAdapter({
      adapter: baseAdapter,
      encryption: mockEncryption,
    });

    await adapter.set('key', 'secret-value');

    expect(setSpy).toHaveBeenCalledWith('key', 'encrypted:secret-value');
  });

  it('should decrypt values on get', async () => {
    const baseAdapter = createMemoryAdapter();
    await baseAdapter.set('key', 'encrypted:secret-value');

    const adapter = createEncryptedAdapter({
      adapter: baseAdapter,
      encryption: mockEncryption,
    });

    const result = await adapter.get('key');
    expect(result).toBe('secret-value');
  });

  it('should return null for non-existent keys', async () => {
    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: mockEncryption,
    });

    const result = await adapter.get('missing');
    expect(result).toBeNull();
  });

  it('should return null if decryption fails', async () => {
    const baseAdapter = createMemoryAdapter();
    await baseAdapter.set('key', 'invalid-data');

    const failingEncryption: EncryptionProvider = {
      encrypt: (text) => text,
      decrypt: () => {
        throw new Error('Decryption failed');
      },
    };

    const adapter = createEncryptedAdapter({
      adapter: baseAdapter,
      encryption: failingEncryption,
    });

    const result = await adapter.get('key');
    expect(result).toBeNull();
  });

  it('should remove values', async () => {
    const baseAdapter = createMemoryAdapter();
    const removeSpy = vi.spyOn(baseAdapter, 'remove');

    const adapter = createEncryptedAdapter({
      adapter: baseAdapter,
      encryption: mockEncryption,
    });

    await adapter.set('key', 'value');
    await adapter.remove('key');

    expect(removeSpy).toHaveBeenCalledWith('key');
    expect(await adapter.get('key')).toBeNull();
  });

  it('should encrypt keys when encryptKeys is true', async () => {
    const baseAdapter = createMemoryAdapter();
    const setSpy = vi.spyOn(baseAdapter, 'set');
    const getSpy = vi.spyOn(baseAdapter, 'get');

    const adapter = createEncryptedAdapter({
      adapter: baseAdapter,
      encryption: mockEncryption,
      encryptKeys: true,
    });

    await adapter.set('my-key', 'value');

    // Key should be encrypted (and made URL-safe)
    const expectedKey = 'encrypted:my-key'.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    expect(setSpy).toHaveBeenCalledWith(expectedKey, 'encrypted:value');

    await adapter.get('my-key');
    expect(getSpy).toHaveBeenCalledWith(expectedKey);
  });

  it('should work with async encryption providers', async () => {
    const asyncEncryption: EncryptionProvider = {
      encrypt: async (text) => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return `async:${text}`;
      },
      decrypt: async (text) => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return text.replace('async:', '');
      },
    };

    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: asyncEncryption,
    });

    await adapter.set('key', 'value');
    const result = await adapter.get('key');

    expect(result).toBe('value');
  });

  it('should handle empty strings', async () => {
    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: mockEncryption,
    });

    await adapter.set('key', '');
    const result = await adapter.get('key');

    expect(result).toBe('');
  });

  it('should handle special characters', async () => {
    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: mockEncryption,
    });

    const specialValue = '{"key": "value with 特殊 characters & symbols!"}';
    await adapter.set('key', specialValue);
    const result = await adapter.get('key');

    expect(result).toBe(specialValue);
  });
});

describe('createBase64Provider', () => {
  it('should create a base64 provider', () => {
    const provider = createBase64Provider();

    expect(provider).toBeDefined();
    expect(provider.encrypt).toBeTypeOf('function');
    expect(provider.decrypt).toBeTypeOf('function');
  });

  it('should encode and decode strings', () => {
    const provider = createBase64Provider();

    const original = 'Hello, World!';
    const encoded = provider.encrypt(original) as string;
    const decoded = provider.decrypt(encoded) as string;

    expect(decoded).toBe(original);
    expect(encoded).not.toBe(original);
  });

  it('should handle unicode characters', () => {
    const provider = createBase64Provider();

    const original = '你好世界 🌍 émojis';
    const encoded = provider.encrypt(original) as string;
    const decoded = provider.decrypt(encoded) as string;

    expect(decoded).toBe(original);
  });

  it('should handle JSON data', () => {
    const provider = createBase64Provider();

    const data = { unlocked: ['a1', 'a2'], progress: { a3: 50 } };
    const original = JSON.stringify(data);
    const encoded = provider.encrypt(original) as string;
    const decoded = provider.decrypt(encoded) as string;

    expect(JSON.parse(decoded)).toEqual(data);
  });

  it('should work with encrypted adapter', async () => {
    const adapter = createEncryptedAdapter({
      adapter: createMemoryAdapter(),
      encryption: createBase64Provider(),
    });

    const testData = '{"achievements": ["first-blood", "speedrun"]}';
    await adapter.set('data', testData);

    const result = await adapter.get('data');
    expect(result).toBe(testData);
  });
});
