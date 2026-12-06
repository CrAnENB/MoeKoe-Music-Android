'use strict';

/**
 * Node `crypto` 的 RN 等价实现。
 *
 * 只覆盖 api/ 实际出现的用法：
 *   createHash / randomBytes / randomUUID / createPublicKey / publicEncrypt
 *   createCipheriv / createDecipheriv（aes-256-cbc）
 *
 * 哈希走 node-forge，AES 与 HMAC 走 crypto-js，RSA 走 node-forge。
 * 这三者都是纯 JS，能跑在 Hermes 上；不使用任何 Node 内建。
 */

const { Buffer } = require('buffer');
const forge = require('node-forge');
const CryptoJS = require('crypto-js');

const RSA_PKCS1_PADDING = 1;
const RSA_NO_PADDING = 3;

function toBinary(data) {
  if (data == null) return '';
  if (typeof data === 'string') return Buffer.from(data, 'utf8').toString('binary');
  if (Buffer.isBuffer(data)) return data.toString('binary');
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString('binary');
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString('binary');
  }
  throw new TypeError('[shim/crypto] unsupported input type');
}

function toBuffer(data) {
  return Buffer.from(toBinary(data), 'binary');
}

function createHash(algorithm) {
  const name = String(algorithm).toLowerCase().replace(/-/g, '');
  const digestMap = {
    md5: forge.md.md5,
    sha1: forge.md.sha1,
    sha256: forge.md.sha256,
    sha384: forge.md.sha384,
    sha512: forge.md.sha512,
  };
  const factory = digestMap[name];

  if (!factory) {
    throw new Error(`[shim/crypto] unsupported hash algorithm: ${algorithm}`);
  }

  const md = factory.create();
  let finished = false;

  return {
    update(chunk) {
      md.update(toBinary(chunk));
      return this;
    },
    digest(encoding) {
      if (finished) throw new Error('[shim/crypto] digest() already called');
      finished = true;
      const digest = md.digest();
      if (encoding === 'hex') return digest.toHex();
      if (encoding === 'base64') return Buffer.from(digest.getBytes(), 'binary').toString('base64');
      return Buffer.from(digest.getBytes(), 'binary');
    },
  };
}

function createHmac(algorithm, key) {
  const name = String(algorithm).toLowerCase().replace(/-/g, '');
  const hmacMap = {
    md5: CryptoJS.HmacMD5,
    sha1: CryptoJS.HmacSHA1,
    sha256: CryptoJS.HmacSHA256,
  };
  const factory = hmacMap[name];

  if (!factory) {
    throw new Error(`[shim/crypto] unsupported hmac algorithm: ${algorithm}`);
  }

  let pending = null;
  const keyWordArray = CryptoJS.enc.Latin1.parse(toBinary(key));

  return {
    update(chunk) {
      const wordArray = CryptoJS.enc.Latin1.parse(toBinary(chunk));
      pending = pending ? pending.concat(wordArray) : wordArray;
      return this;
    },
    digest(encoding) {
      const result = factory(pending || CryptoJS.lib.WordArray.create(), keyWordArray);
      if (encoding === 'hex') return result.toString(CryptoJS.enc.Hex);
      if (encoding === 'base64') return result.toString(CryptoJS.enc.Base64);
      return Buffer.from(result.toString(CryptoJS.enc.Latin1), 'binary');
    },
  };
}

function randomBytes(size) {
  const length = Number(size) || 0;
  return Buffer.from(forge.random.getBytesSync(length), 'binary');
}

function randomUUID() {
  const bytes = forge.random.getBytesSync(16);
  const hex = Buffer.from(bytes, 'binary').toString('hex');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(13, 16)}`,
    `${((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16)}${hex.slice(18, 20)}`,
    hex.slice(20, 32),
  ].join('-');
}

function padRaw(binary, bitLength) {
  const byteLength = Math.ceil(bitLength / 8);
  if (binary.length >= byteLength) return binary;
  return '\x00'.repeat(byteLength - binary.length) + binary;
}

function rsaEncryptBinary(publicKey, binary, padding) {
  if (padding === RSA_NO_PADDING) {
    return publicKey.encrypt(padRaw(binary, publicKey.n.bitLength()), 'RAW');
  }
  return publicKey.encrypt(binary, 'RSAES-PKCS1-V1_5');
}

function publicEncrypt(options, buffer) {
  const keyOption = options && options.key != null ? options.key : options;
  const padding = options && options.padding != null ? options.padding : RSA_PKCS1_PADDING;
  const pem = typeof keyOption === 'string' ? keyOption : keyOption.pem;
  const publicKey = forge.pki.publicKeyFromPem(pem);

  return Buffer.from(rsaEncryptBinary(publicKey, toBinary(buffer), padding), 'binary');
}

function createPublicKey(pem) {
  const publicKey = forge.pki.publicKeyFromPem(pem);

  return {
    pem,
    encrypt(buffer, padding) {
      return Buffer.from(
        rsaEncryptBinary(publicKey, toBinary(buffer), padding == null ? RSA_PKCS1_PADDING : padding),
        'binary'
      );
    },
  };
}

function createCipheriv(algorithm, key, iv) {
  const name = String(algorithm).toLowerCase();
  if (name !== 'aes-256-cbc' && name !== 'aes-128-cbc') {
    throw new Error(`[shim/crypto] unsupported cipher: ${algorithm}`);
  }

  const keyWordArray = CryptoJS.enc.Latin1.parse(toBinary(key));
  const ivWordArray = CryptoJS.enc.Latin1.parse(toBinary(iv));

  return {
    update(chunk) {
      const encrypted = CryptoJS.AES.encrypt(
        CryptoJS.enc.Latin1.parse(toBinary(chunk)),
        keyWordArray,
        { iv: ivWordArray, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }
      );
      return Buffer.from(encrypted.ciphertext.toString(CryptoJS.enc.Latin1), 'binary');
    },
    final() {
      return Buffer.alloc(0);
    },
  };
}

function createDecipheriv(algorithm, key, iv) {
  const name = String(algorithm).toLowerCase();
  if (name !== 'aes-256-cbc' && name !== 'aes-128-cbc') {
    throw new Error(`[shim/crypto] unsupported cipher: ${algorithm}`);
  }

  const keyWordArray = CryptoJS.enc.Latin1.parse(toBinary(key));
  const ivWordArray = CryptoJS.enc.Latin1.parse(toBinary(iv));

  return {
    update(chunk) {
      const cipherParams = CryptoJS.lib.CipherParams.create({
        ciphertext: CryptoJS.enc.Latin1.parse(toBinary(chunk)),
      });
      const decrypted = CryptoJS.AES.decrypt(cipherParams, keyWordArray, {
        iv: ivWordArray,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });
      return Buffer.from(decrypted.toString(CryptoJS.enc.Latin1), 'binary');
    },
    final() {
      return Buffer.alloc(0);
    },
  };
}

module.exports = {
  constants: {
    RSA_PKCS1_PADDING,
    RSA_NO_PADDING,
  },
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  publicEncrypt,
  createPublicKey,
  createCipheriv,
  createDecipheriv,
  toBinary,
  toBuffer,
};
