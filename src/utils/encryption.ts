/**
 * Encryption utilities for secure token storage
 */
import CryptoJS from 'crypto-js';
import config from '../config';

/**
 * Encrypt sensitive data (e.g., access tokens)
 */
export function encrypt(text: string): string {
  if (!text) return '';
  
  try {
    const encrypted = CryptoJS.AES.encrypt(
      text,
      config.security.encryptionKey
    ).toString();
    return encrypted;
  } catch (error) {
    throw new Error(`Encryption failed: ${error}`);
  }
}

/**
 * Decrypt sensitive data
 */
export function decrypt(encryptedText: string): string {
  if (!encryptedText) return '';
  
  try {
    const bytes = CryptoJS.AES.decrypt(
      encryptedText,
      config.security.encryptionKey
    );
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    
    if (!decrypted) {
      throw new Error('Decryption produced empty result');
    }
    
    return decrypted;
  } catch (error) {
    throw new Error(`Decryption failed: ${error}`);
  }
}

/**
 * Hash data (one-way, for verification)
 */
export function hash(text: string): string {
  return CryptoJS.SHA256(text).toString();
}

/**
 * Generate a random string (for CSRF tokens, state parameters)
 */
export function generateRandomString(length: number = 32): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const randomArray = new Uint8Array(length);
  
  // Use crypto for better randomness
  if (typeof window !== 'undefined' && window.crypto) {
    window.crypto.getRandomValues(randomArray);
  } else {
    // Node.js environment
    const crypto = require('crypto');
    crypto.randomFillSync(randomArray);
  }
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(randomArray[i] % chars.length);
  }
  
  return result;
}

/**
 * Validate token expiry
 */
export function isTokenExpired(expiryTimestamp: number): boolean {
  return Date.now() >= expiryTimestamp;
}

/**
 * Calculate token expiry timestamp
 */
export function calculateExpiryTimestamp(expiresInSeconds: number): number {
  return Date.now() + expiresInSeconds * 1000;
}

