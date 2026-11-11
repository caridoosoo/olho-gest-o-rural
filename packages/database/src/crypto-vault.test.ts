import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { decryptSecretVault, encryptSecretVault } from './crypto-vault.js';

const TEST_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

describe('@olho/database - Crypto Vault (AES-256-GCM)', () => {
  it('cifra e decifra a senha de um certificado A1 .pfx preservando caracteres especiais', () => {
    const senhaOriginal = 'Fazenda#2026!Cert@A1';
    const cifrado1 = encryptSecretVault(senhaOriginal, TEST_KEY);
    const cifrado2 = encryptSecretVault(senhaOriginal, TEST_KEY);

    // IV aleatório garante ciphertexts distintos a cada chamada
    assert.notEqual(cifrado1, cifrado2);
    assert.equal(decryptSecretVault(cifrado1, TEST_KEY), senhaOriginal);
    assert.equal(decryptSecretVault(cifrado2, TEST_KEY), senhaOriginal);
  });

  it('rejeita adulteração do payload cifrado (integridade GCM)', () => {
    const cifrado = encryptSecretVault('segredo-imap', TEST_KEY);
    const adulterado = `${cifrado.slice(0, -2)}AA`;
    assert.throws(() => decryptSecretVault(adulterado, TEST_KEY));
  });
});
