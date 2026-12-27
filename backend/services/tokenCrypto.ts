// Encrypts Spotify refresh tokens before they go in the database
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import 'dotenv/config';

// Derives a 32-byte key from SESSION_SECRET (changing the secret means users must log in again to resume syncing)
const getKey = () => {
    const secret = process.env.SESSION_SECRET;
    if (!secret) throw new Error('Missing SESSION_SECRET');
    return scryptSync(secret, 'songscape-refresh-token', 32);
};

// Returns iv + auth tag + ciphertext, base64-encoded
export const encryptToken = (token: string) => {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
};

export const decryptToken = (stored: string) => {
    const data = Buffer.from(stored, 'base64');
    const decipher = createDecipheriv('aes-256-gcm', getKey(), data.subarray(0, 12));
    decipher.setAuthTag(data.subarray(12, 28));
    return Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8');
};
