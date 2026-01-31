# Encrypted Adapter

A wrapper adapter that encrypts stored values for security.

## Overview

- **Type:** Wrapper adapter
- **Wraps:** Any StorageAdapter
- **Use Case:** Protect sensitive data, prevent tampering

## Usage

```typescript
import { SideQuest, localStorageAdapter, createEncryptedAdapter } from 'sidequest';

const quest = new SideQuest({
  storage: createEncryptedAdapter({
    adapter: localStorageAdapter,
    encryption: myEncryptionProvider,
  }),
});

await quest.ready;
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `adapter` | `StorageAdapter` | *required* | The underlying storage adapter to wrap |
| `encryption` | `EncryptionProvider` | *required* | The encryption provider for encrypt/decrypt |
| `encryptKeys` | `boolean` | `false` | Whether to also encrypt storage keys |

## Encryption Provider Interface

Implement this interface with your preferred encryption library:

```typescript
interface EncryptionProvider {
  encrypt(plaintext: string): Promise<string> | string;
  decrypt(ciphertext: string): Promise<string> | string;
}
```

## Example Implementations

### Web Crypto API (Browser)

```typescript
async function createWebCryptoProvider(password: string) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('sidequest'),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  return {
    async encrypt(plaintext: string) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        encoder.encode(plaintext)
      );
      const combined = new Uint8Array(iv.length + encrypted.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(encrypted), iv.length);
      return btoa(String.fromCharCode(...combined));
    },
    async decrypt(ciphertext: string) {
      const combined = Uint8Array.from(atob(ciphertext), c => c.charCodeAt(0));
      const iv = combined.slice(0, 12);
      const encrypted = combined.slice(12);
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );
      return new TextDecoder().decode(decrypted);
    },
  };
}

// Usage
const encryption = await createWebCryptoProvider('user-password');
const quest = new SideQuest({
  storage: createEncryptedAdapter({
    adapter: localStorageAdapter,
    encryption,
  }),
});
```

### Node.js Crypto

```typescript
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

function createNodeCryptoProvider(password: string) {
  const key = scryptSync(password, 'sidequest-salt', 32);

  return {
    encrypt(plaintext: string) {
      const iv = randomBytes(16);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      const encrypted = Buffer.concat([
        cipher.update(plaintext, 'utf8'),
        cipher.final(),
      ]);
      const tag = cipher.getAuthTag();
      return Buffer.concat([iv, tag, encrypted]).toString('base64');
    },
    decrypt(ciphertext: string) {
      const data = Buffer.from(ciphertext, 'base64');
      const iv = data.subarray(0, 16);
      const tag = data.subarray(16, 32);
      const encrypted = data.subarray(32);
      const decipher = createDecipheriv('aes-256-gcm', key, iv);
      decipher.setAuthTag(tag);
      return decipher.update(encrypted) + decipher.final('utf8');
    },
  };
}
```

## Base64 Obfuscation (Testing Only)

For testing or basic obfuscation, use the built-in Base64 provider:

```typescript
import { createBase64Provider } from 'sidequest';

// WARNING: Base64 is NOT encryption - provides no security!
const quest = new SideQuest({
  storage: createEncryptedAdapter({
    adapter: localStorageAdapter,
    encryption: createBase64Provider(),
  }),
});
```

## Encrypting Keys

Enable `encryptKeys` to also encrypt storage keys:

```typescript
const quest = new SideQuest({
  storage: createEncryptedAdapter({
    adapter: localStorageAdapter,
    encryption: myEncryption,
    encryptKeys: true, // Keys will also be encrypted
  }),
});
```

Note: Encrypted keys are made URL-safe (base64url encoding) for compatibility with storage systems that have key restrictions.

## Error Handling

If decryption fails (corrupted data, wrong key), `get()` returns `null`:

```typescript
const encrypted = createEncryptedAdapter({
  adapter: localStorageAdapter,
  encryption: wrongKeyProvider,
});

// If data was encrypted with a different key:
const result = await encrypted.get('key'); // Returns null, not an error
```

## Use Cases

- **Anti-cheat:** Prevent players from editing achievement progress
- **Privacy:** Encrypt sensitive user data at rest
- **Compliance:** Meet data protection requirements
- **Untrusted storage:** Safely store data in third-party systems

## Composing Adapters

```typescript
// Encrypted + Namespaced + localStorage
const storage = createEncryptedAdapter({
  adapter: createNamespacedAdapter({
    adapter: localStorageAdapter,
    namespace: userId,
  }),
  encryption: myEncryption,
});
```
