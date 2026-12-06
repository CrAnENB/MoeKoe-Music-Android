'use strict';

/**
 * Node `path` 的 RN 等价实现（POSIX 语义）。
 * 只覆盖 api/ 出现的 resolve / join / basename / extname / dirname / sep。
 */

const SEP = '/';

function normalize(parts) {
  const joined = parts
    .filter((part) => typeof part === 'string' && part !== '')
    .join(SEP);
  const isAbsolute = joined.startsWith(SEP);
  const segments = [];

  for (const segment of joined.split(SEP)) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (segments.length > 0 && segments[segments.length - 1] !== '..') {
        segments.pop();
      } else if (!isAbsolute) {
        segments.push('..');
      }
      continue;
    }
    segments.push(segment);
  }

  const result = segments.join(SEP);
  if (isAbsolute) return `${SEP}${result}`;
  return result === '' ? '.' : result;
}

function resolve(...parts) {
  let resolved = '';

  for (let index = parts.length - 1; index >= 0; index -= 1) {
    const part = parts[index];
    if (typeof part !== 'string' || part === '') continue;
    resolved = resolved === '' ? part : `${part}${SEP}${resolved}`;
    if (part.startsWith(SEP)) break;
  }

  return normalize([resolved || SEP]);
}

function join(...parts) {
  return normalize(parts);
}

function basename(filePath, ext) {
  const trimmed = String(filePath).replace(/\/+$/, '');
  const name = trimmed.slice(trimmed.lastIndexOf(SEP) + 1);
  if (ext && name.endsWith(ext)) return name.slice(0, -ext.length);
  return name;
}

function extname(filePath) {
  const name = basename(filePath);
  const index = name.lastIndexOf('.');
  return index <= 0 ? '' : name.slice(index);
}

function dirname(filePath) {
  const trimmed = String(filePath).replace(/\/+$/, '');
  const index = trimmed.lastIndexOf(SEP);
  if (index < 0) return '.';
  if (index === 0) return SEP;
  return trimmed.slice(0, index);
}

module.exports = {
  sep: SEP,
  delimiter: ':',
  resolve,
  join,
  normalize: (value) => normalize([String(value)]),
  basename,
  extname,
  dirname,
  isAbsolute: (value) => String(value).startsWith(SEP),
};
