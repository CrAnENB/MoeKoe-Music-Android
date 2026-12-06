'use strict';

/**
 * Node `zlib` 的 RN 等价实现，内部用 pako（纯 JS）。
 * api/module/user_listen_report.js 只用 deflateSync / inflateSync / gzip 族同步接口。
 */

const { Buffer } = require('buffer');
const pako = require('pako');

function deflateSync(input) {
  return Buffer.from(pako.deflate(toUint8(input)));
}

function inflateSync(input) {
  return Buffer.from(pako.inflate(toUint8(input)));
}

function gzipSync(input) {
  return Buffer.from(pako.gzip(toUint8(input)));
}

function gunzipSync(input) {
  return Buffer.from(pako.ungzip(toUint8(input)));
}

function deflateRawSync(input) {
  return Buffer.from(pako.deflateRaw(toUint8(input)));
}

function inflateRawSync(input) {
  return Buffer.from(pako.inflateRaw(toUint8(input)));
}

function toUint8(input) {
  if (Buffer.isBuffer(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  if (typeof input === 'string') return new Uint8Array(Buffer.from(input, 'binary'));
  throw new TypeError('[shim/zlib] unsupported input type');
}

module.exports = {
  deflateSync,
  inflateSync,
  gzipSync,
  gunzipSync,
  deflateRawSync,
  inflateRawSync,
};
