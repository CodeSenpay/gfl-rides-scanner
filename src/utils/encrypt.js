/**
 * Enhanced Encryption Utility
 * Features: Reversible, full-avalanche effect, no external dependencies
 * Uses multiple cryptographic primitives for security
 */
const CryptoUtil = {
  // Configuration
  config: {
    rounds: 16,           // Increased rounds for better diffusion
    blockSize: 16,        // Process in 16-byte blocks
    saltLength: 16,       // Random salt for each encryption
  },

  /**
   * Encrypt text with a password
   * @param {string} plaintext - Text to encrypt
   * @param {string} password - Encryption password
   * @returns {string} Base64-encoded ciphertext with embedded salt
   */
  encrypt(plaintext, password) {
    if (!plaintext || !password) {
      throw new Error('Plaintext and password are required');
    }

    // Generate random salt for this encryption
    const salt = this._generateSalt();
    
    // Convert text to bytes
    const data = this._textToBytes(plaintext);
    
    // Derive encryption keys from password + salt
    const keys = this._deriveKeys(password, salt);
    
    // Apply encryption rounds
    let encrypted = data;
    for (let round = 0; round < this.config.rounds; round++) {
      encrypted = this._encryptRound(encrypted, keys[round], round);
    }
    
    // Prepend salt to encrypted data
    const combined = [...salt, ...encrypted];
    
    // Convert to base64
    return this._bytesToBase64(combined);
  },

  /**
   * Decrypt ciphertext with a password
   * @param {string} ciphertext - Base64-encoded encrypted text
   * @param {string} password - Decryption password
   * @returns {string} Decrypted plaintext
   */
  decrypt(ciphertext, password) {
    if (!ciphertext || !password) {
      throw new Error('Ciphertext and password are required');
    }

    try {
      // Decode from base64
      const combined = this._base64ToBytes(ciphertext);
      
      // Extract salt and encrypted data
      const salt = combined.slice(0, this.config.saltLength);
      let encrypted = combined.slice(this.config.saltLength);
      
      // Derive same keys from password + salt
      const keys = this._deriveKeys(password, salt);
      
      // Apply decryption rounds in reverse
      for (let round = this.config.rounds - 1; round >= 0; round--) {
        encrypted = this._decryptRound(encrypted, keys[round], round);
      }
      
      // Convert bytes back to text
      return this._bytesToText(encrypted);
    } catch (err) {
      throw new Error('Decryption failed: ' + err.message);
    }
  },

  /**
   * Single encryption round combining multiple operations
   */
  _encryptRound(data, key, round) {
    // 1. Substitution (S-box style byte transformation)
    data = this._substitute(data, key.sbox);
    
    // 2. Permutation (shuffle byte positions)
    data = this._permute(data, key.perm);
    
    // 3. Feistel network (cross-mixing)
    data = this._feistelEncrypt(data, key.feistel);
    
    // 4. XOR with keystream
    data = this._xorKeystream(data, key.stream, round);
    
    return data;
  },

  /**
   * Single decryption round (reverse operations)
   */
  _decryptRound(data, key, round) {
    // Reverse order of encryption operations
    data = this._xorKeystream(data, key.stream, round);
    data = this._feistelDecrypt(data, key.feistel);
    data = this._permuteReverse(data, key.perm);
    data = this._substituteReverse(data, key.sbox);
    
    return data;
  },

  /**
   * Key derivation using multiple hash rounds
   */
  _deriveKeys(password, salt) {
    const keys = [];
    
    // Combine password and salt
    const combined = password + this._bytesToText(salt);
    
    // Generate unique key material for each round
    for (let i = 0; i < this.config.rounds; i++) {
      const seed = this._hash(combined + i);
      
      keys.push({
        sbox: this._expandSeed(seed, 0),
        perm: this._expandSeed(seed, 1),
        feistel: this._expandSeed(seed, 2),
        stream: this._expandSeed(seed, 3),
      });
    }
    
    return keys;
  },

  /**
   * Substitution transformation (S-box)
   */
  _substitute(data, seed) {
    const sbox = this._generateSBox(seed);
    return data.map(b => sbox[b]);
  },

  _substituteReverse(data, seed) {
    const sbox = this._generateSBox(seed);
    // Create inverse S-box
    const invSbox = new Array(256);
    for (let i = 0; i < 256; i++) {
      invSbox[sbox[i]] = i;
    }
    return data.map(b => invSbox[b]);
  },

  /**
   * Generate S-box from seed
   */
  _generateSBox(seed) {
    const box = Array.from({ length: 256 }, (_, i) => i);
    
    // Fisher-Yates shuffle with deterministic random
    let rng = seed;
    for (let i = 255; i > 0; i--) {
      rng = this._lcg(rng);
      const j = rng % (i + 1);
      [box[i], box[j]] = [box[j], box[i]];
    }
    
    return box;
  },

  /**
   * Permutation (position shuffling)
   */
  _permute(data, seed) {
    if (data.length <= 1) return data;
    
    const result = new Array(data.length);
    const indices = this._generatePermutation(data.length, seed);
    
    for (let i = 0; i < data.length; i++) {
      result[i] = data[indices[i]];
    }
    
    return result;
  },

  _permuteReverse(data, seed) {
    if (data.length <= 1) return data;
    
    const result = new Array(data.length);
    const indices = this._generatePermutation(data.length, seed);
    
    for (let i = 0; i < data.length; i++) {
      result[indices[i]] = data[i];
    }
    
    return result;
  },

  _generatePermutation(length, seed) {
    const perm = Array.from({ length }, (_, i) => i);
    
    let rng = seed;
    for (let i = length - 1; i > 0; i--) {
      rng = this._lcg(rng);
      const j = rng % (i + 1);
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    
    return perm;
  },

  /**
   * Feistel network for cross-mixing
   */
  _feistelEncrypt(data, seed) {
    const result = [...data];
    const len = result.length;
    
    // Split into blocks and apply Feistel
    for (let i = 0; i < len; i += 2) {
      if (i + 1 < len) {
        // Full pair
        const L = result[i];
        const R = result[i + 1];
        
        // F-function: complex mixing
        const F = this._feistelFunction(R, seed + i);
        
        // Feistel swap: (L, R) -> (R, L ⊕ F)
        result[i] = R;
        result[i + 1] = (L ^ F) & 0xff;
      } else {
        // Odd byte - apply simple transformation
        result[i] = (result[i] ^ this._feistelFunction(seed, i)) & 0xff;
      }
    }
    
    return result;
  },

  _feistelDecrypt(data, seed) {
    const result = [...data];
    const len = result.length;
    
    // Reverse Feistel
    for (let i = 0; i < len; i += 2) {
      if (i + 1 < len) {
        // Full pair
        const newL = result[i];
        const newR = result[i + 1];
        
        const F = this._feistelFunction(newL, seed + i);
        
        // Reverse: (newL, newR) -> (newR ⊕ F, newL)
        result[i] = (newR ^ F) & 0xff;
        result[i + 1] = newL;
      } else {
        // Odd byte - reverse simple transformation
        result[i] = (result[i] ^ this._feistelFunction(seed, i)) & 0xff;
      }
    }
    
    return result;
  },

  _feistelFunction(value, seed) {
    // Complex mixing function
    let h = (value * 0x9e3779b9) ^ seed;
    h ^= h >>> 16;
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h & 0xff;
  },

  /**
   * XOR with keystream
   */
  _xorKeystream(data, seed, round) {
    const result = [...data];
    let rng = seed ^ (round * 0x9e3779b9);
    
    for (let i = 0; i < result.length; i++) {
      rng = this._lcg(rng);
      const keyByte = (rng >>> 8) & 0xff;
      result[i] ^= keyByte;
    }
    
    return result;
  },

  /**
   * Hash function (MurmurHash3-inspired)
   */
  _hash(str) {
    let h = 0x9e3779b9;
    
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x85ebca6b);
      h ^= h >>> 13;
    }
    
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    
    return h >>> 0;
  },

  /**
   * Expand seed into larger value
   */
  _expandSeed(seed, offset) {
    let h = seed ^ (offset * 0x9e3779b9);
    h = Math.imul(h, 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
    return h >>> 0;
  },

  /**
   * Linear congruential generator
   */
  _lcg(seed) {
    return (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  },

  /**
   * Generate random salt
   */
  _generateSalt() {
    const salt = new Array(this.config.saltLength);
    
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      // Browser
      const arr = new Uint8Array(this.config.saltLength);
      crypto.getRandomValues(arr);
      return Array.from(arr);
    } else if (typeof require !== 'undefined') {
      // Node.js
      try {
        const crypto = require('crypto');
        return Array.from(crypto.randomBytes(this.config.saltLength));
      } catch (e) {
        // Fallback to Math.random
      }
    }
    
    // Fallback: pseudo-random (not cryptographically secure)
    for (let i = 0; i < this.config.saltLength; i++) {
      salt[i] = Math.floor(Math.random() * 256);
    }
    
    return salt;
  },

  /**
   * Encoding utilities
   */
  _textToBytes(str) {
    // Support UTF-8
    const encoder = typeof TextEncoder !== 'undefined' 
      ? new TextEncoder() 
      : null;
    
    if (encoder) {
      return Array.from(encoder.encode(str));
    }
    
    // Fallback for Node.js
    return Array.from(Buffer ? Buffer.from(str, 'utf8') : str)
      .map(c => typeof c === 'number' ? c : c.charCodeAt(0));
  },

  _bytesToText(bytes) {
    const decoder = typeof TextDecoder !== 'undefined' 
      ? new TextDecoder() 
      : null;
    
    if (decoder) {
      return decoder.decode(new Uint8Array(bytes));
    }
    
    // Fallback for Node.js
    return Buffer 
      ? Buffer.from(bytes).toString('utf8')
      : bytes.map(b => String.fromCharCode(b)).join('');
  },

  _bytesToBase64(bytes) {
    const binary = bytes.map(b => String.fromCharCode(b)).join('');
    
    if (typeof btoa !== 'undefined') {
      return btoa(binary);
    }
    
    // Node.js fallback
    return Buffer.from(binary, 'binary').toString('base64');
  },

  _base64ToBytes(base64) {
    let binary;
    
    if (typeof atob !== 'undefined') {
      binary = atob(base64);
    } else {
      // Node.js fallback
      binary = Buffer.from(base64, 'base64').toString('binary');
    }
    
    return Array.from(binary).map(c => c.charCodeAt(0) & 0xff);
  },
};

export default CryptoUtil;

// Test 1: Basic encryption/decryption
// const password = '@$3cUreP@s$w0rD4M3';
// const a = 'GFL_CARDUID_0005283';
// const b = 'GFL_CARDUID_0005284';


// const encryptedA = CryptoUtil.encrypt(a, password);
// console.log('Encrypted A:', encryptedA);

// const encryptedB = CryptoUtil.encrypt(b, password);
// console.log('Encrypted B:', encryptedB);

// const decryptedA = CryptoUtil.decrypt(encryptedA, password);
// console.log('Decrypted A:', decryptedA);

// const decryptedB = CryptoUtil.decrypt(encryptedB, password);
// console.log('Decrypted B:', decryptedB);