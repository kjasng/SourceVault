import CryptoJS from 'crypto-js';

export interface EncryptedFile {
  encryptedData: ArrayBuffer;
  encryptedKey: string;
  iv: string;
}

export interface DecryptedFile {
  data: ArrayBuffer;
  filename: string;
  mimeType: string;
}

class FileEncryption {
  // Generate a random encryption key
  generateKey(): string {
    return CryptoJS.lib.WordArray.random(256 / 8).toString();
  }

  // Generate a random initialization vector
  generateIV(): string {
    return CryptoJS.lib.WordArray.random(128 / 8).toString();
  }

  // Encrypt a file
  async encryptFile(
    file: File,
    key?: string
  ): Promise<EncryptedFile> {
    const fileKey = key || this.generateKey();
    const iv = this.generateIV();

    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Convert ArrayBuffer to WordArray for CryptoJS
    const wordArray = this.arrayBufferToWordArray(arrayBuffer);
    
    // Encrypt the file data
    const encrypted = CryptoJS.AES.encrypt(wordArray, fileKey, {
      iv: CryptoJS.enc.Hex.parse(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    // Convert encrypted data to ArrayBuffer
    const encryptedArrayBuffer = this.wordArrayToArrayBuffer(
      CryptoJS.enc.Base64.parse(encrypted.toString())
    );

    // Optionally encrypt the key with a master password (for additional security)
    const encryptedKey = this.encryptKey(fileKey);

    return {
      encryptedData: encryptedArrayBuffer,
      encryptedKey,
      iv,
    };
  }

  // Decrypt a file
  async decryptFile(
    encryptedData: ArrayBuffer,
    encryptedKey: string,
    iv: string,
    filename: string,
    mimeType: string
  ): Promise<DecryptedFile> {
    // Decrypt the key
    const fileKey = this.decryptKey(encryptedKey);

    // Convert ArrayBuffer to Base64 string for CryptoJS
    const encryptedBase64 = this.arrayBufferToBase64(encryptedData);

    // Decrypt the file data
    const decrypted = CryptoJS.AES.decrypt(encryptedBase64, fileKey, {
      iv: CryptoJS.enc.Hex.parse(iv),
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });

    // Convert decrypted WordArray to ArrayBuffer
    const decryptedArrayBuffer = this.wordArrayToArrayBuffer(decrypted);

    return {
      data: decryptedArrayBuffer,
      filename,
      mimeType,
    };
  }

  // Encrypt file in chunks for large files
  async encryptFileChunked(
    file: File,
    chunkSize: number = 5 * 1024 * 1024, // 5MB chunks
    onProgress?: (progress: number) => void
  ): Promise<EncryptedFile> {
    const fileKey = this.generateKey();
    const iv = this.generateIV();
    const chunks: ArrayBuffer[] = [];
    let offset = 0;

    while (offset < file.size) {
      const chunk = file.slice(offset, offset + chunkSize);
      const arrayBuffer = await chunk.arrayBuffer();
      
      // Encrypt chunk
      const wordArray = this.arrayBufferToWordArray(arrayBuffer);
      const encrypted = CryptoJS.AES.encrypt(wordArray, fileKey, {
        iv: CryptoJS.enc.Hex.parse(iv),
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });

      chunks.push(
        this.wordArrayToArrayBuffer(
          CryptoJS.enc.Base64.parse(encrypted.toString())
        )
      );

      offset += chunkSize;
      if (onProgress) {
        onProgress((offset / file.size) * 100);
      }
    }

    // Combine all chunks
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.byteLength, 0);
    const combined = new Uint8Array(totalLength);
    let position = 0;
    for (const chunk of chunks) {
      combined.set(new Uint8Array(chunk), position);
      position += chunk.byteLength;
    }

    return {
      encryptedData: combined.buffer,
      encryptedKey: this.encryptKey(fileKey),
      iv,
    };
  }

  // Helper: Encrypt the encryption key (optional master password protection)
  private encryptKey(key: string, masterPassword?: string): string {
    // If no master password, return key as-is (will be stored encrypted in DB)
    if (!masterPassword) {
      return key;
    }
    
    // Encrypt key with master password
    return CryptoJS.AES.encrypt(key, masterPassword).toString();
  }

  // Helper: Decrypt the encryption key
  private decryptKey(encryptedKey: string, masterPassword?: string): string {
    // If no master password, return key as-is
    if (!masterPassword) {
      return encryptedKey;
    }
    
    // Decrypt key with master password
    const decrypted = CryptoJS.AES.decrypt(encryptedKey, masterPassword);
    return decrypted.toString(CryptoJS.enc.Utf8);
  }

  // Helper: Convert ArrayBuffer to WordArray
  private arrayBufferToWordArray(arrayBuffer: ArrayBuffer): CryptoJS.lib.WordArray {
    const uint8Array = new Uint8Array(arrayBuffer);
    const words: number[] = [];
    
    for (let i = 0; i < uint8Array.length; i += 4) {
      const word = 
        (uint8Array[i] << 24) |
        (uint8Array[i + 1] << 16) |
        (uint8Array[i + 2] << 8) |
        uint8Array[i + 3];
      words.push(word);
    }

    return CryptoJS.lib.WordArray.create(words, uint8Array.length);
  }

  // Helper: Convert WordArray to ArrayBuffer
  private wordArrayToArrayBuffer(wordArray: CryptoJS.lib.WordArray): ArrayBuffer {
    const words = wordArray.words;
    const sigBytes = wordArray.sigBytes;
    const uint8Array = new Uint8Array(sigBytes);

    for (let i = 0; i < sigBytes; i++) {
      const byte = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff;
      uint8Array[i] = byte;
    }

    return uint8Array.buffer;
  }

  // Helper: Convert ArrayBuffer to Base64
  private arrayBufferToBase64(buffer: ArrayBuffer): string {
    const uint8Array = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < uint8Array.length; i++) {
      binary += String.fromCharCode(uint8Array[i]);
    }
    return btoa(binary);
  }

  // Helper: Convert Base64 to ArrayBuffer
  base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const uint8Array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      uint8Array[i] = binary.charCodeAt(i);
    }
    return uint8Array.buffer;
  }

  // Create a Blob from decrypted data
  createBlobFromDecrypted(decryptedFile: DecryptedFile): Blob {
    return new Blob([decryptedFile.data], { type: decryptedFile.mimeType });
  }

  // Download decrypted file
  downloadDecryptedFile(decryptedFile: DecryptedFile) {
    const blob = this.createBlobFromDecrypted(decryptedFile);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = decryptedFile.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}

// Export singleton instance
export const fileEncryption = new FileEncryption();