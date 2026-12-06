'use strict';

/**
 * Node `net` 的 RN 等价实现。
 * api/module/user_listen_report.js 只用到 isIP（校验局域网 IP 是否合法）。
 */

const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV6_PATTERN = /^[0-9a-fA-F:]+$/;

function isIP(value) {
  if (typeof value !== 'string' || value === '') return 0;

  const v4 = value.match(IPV4_PATTERN);
  if (v4) {
    const valid = v4.slice(1).every((part) => Number(part) >= 0 && Number(part) <= 255);
    return valid ? 4 : 0;
  }

  if (value.includes(':') && IPV6_PATTERN.test(value)) {
    return 6;
  }

  return 0;
}

module.exports = { isIP };
