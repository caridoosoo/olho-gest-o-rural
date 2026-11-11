import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;
const VERSION_PREFIX = 'v1';

function parseMasterKey(masterKeyHex: string): Buffer {
  const clean = masterKeyHex.trim();
  if (!/^[0-9a-fA-F]{64}$/.test(clean)) {
    throw new Error(
      'OLHO_VAULT_MASTER_KEY_HEX inválida: deve conter exatamente 64 caracteres hexadecimais (32 bytes / 256 bits).',
    );
  }
  return Buffer.from(clean, 'hex');
}

/**
 * Cifra segredos sensíveis em repouso (senha do Certificado Digital A1 .pfx,
 * tokens OAuth2 Gmail/Outlook ou senhas de aplicativo IMAP) usando AES-256-GCM autenticado.
 */
export function encryptSecretVault(plainText: string, masterKeyHex: string): string {
  const key = parseMasterKey(masterKeyHex);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_BYTES });

  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [
    VERSION_PREFIX,
    iv.toString('base64url'),
    authTag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join(':');
}

export function decryptSecretVault(cipherPayload: string, masterKeyHex: string): string {
  const key = parseMasterKey(masterKeyHex);
  const parts = cipherPayload.split(':');
  if (parts.length !== 4 || parts[0] !== VERSION_PREFIX) {
    throw new Error('Formato de segredo cifrado inválido ou versão não suportada.');
  }

  const [, ivB64, tagB64, dataB64] = parts;
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error('Payload cifrado incompleto.');
  }

  const iv = Buffer.from(ivB64, 'base64url');
  const authTag = Buffer.from(tagB64, 'base64url');
  const encrypted = Buffer.from(dataB64, 'base64url');

  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_BYTES });
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
