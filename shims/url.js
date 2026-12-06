'use strict';

/**
 * Node `url` 的 RN 等价实现。
 *
 * api/util/runtime.js 只用 `new URL(代理地址)` 取 protocol / hostname / port /
 * username / password，而移动端不会设置 KUGOU_API_PROXY，这条分支实际不会执行。
 * 这里给一个够用的解析器，保证模块加载期不抛错。
 */

const URL_PATTERN = /^([a-zA-Z][a-zA-Z0-9+.-]*:)\/\/(?:([^:@/]*)(?::([^@/]*))?@)?([^:/?#]*)(?::(\d+))?([^?#]*)(?:\?([^#]*))?(?:#(.*))?$/;

function parseUrl(input) {
  const raw = String(input);
  const match = raw.match(URL_PATTERN);

  if (!match) {
    throw new TypeError(`[shim/url] Invalid URL: ${raw}`);
  }

  const [, protocol, username = '', password = '', hostname = '', port = '', pathname = '/', search = '', hash = ''] = match;

  return {
    href: raw,
    protocol: protocol.toLowerCase(),
    username,
    password,
    hostname,
    host: port ? `${hostname}:${port}` : hostname,
    port,
    pathname: pathname || '/',
    search: search ? `?${search}` : '',
    hash: hash ? `#${hash}` : '',
    origin: `${protocol}//${hostname}${port ? `:${port}` : ''}`,
  };
}

class URLShim {
  constructor(input) {
    Object.assign(this, parseUrl(input));
  }

  toString() {
    return this.href;
  }

  toJSON() {
    return this.href;
  }
}

function parse(input) {
  try {
    return parseUrl(input);
  } catch {
    return null;
  }
}

function resolve(from, to) {
  return String(to).startsWith('http') ? String(to) : `${String(from).replace(/\/+$/, '')}/${String(to).replace(/^\/+/, '')}`;
}

function format(parsed) {
  return parsed && parsed.href ? String(parsed.href) : '';
}

module.exports = {
  URL: URLShim,
  parse,
  resolve,
  format,
};
