/**
 * 应用内网页容器（/web）的域名白名单。
 *
 * 这个容器会被自定义链接 moekoe://web?url= 唤起，若不设白名单，
 * 任何人都能构造一条链接在你的 App 里打开钓鱼页面。
 */
const TRUSTED_HOST_SUFFIXES = ['.kugou.com', '.kgimg.com', '.qq.com', '.kugou.com.cn', '.qcloud.com'];

/**
 * 取 URL 的主机名。只接受 `https://host[:port]` 开头、且 host 仅由 [a-z0-9.-] 组成的 URL：
 * 反斜杠（`https://evil.com\@www.kugou.com/` 会被 WebView 解析成主机 evil.com）、
 * userinfo（`https://www.kugou.com@evil.com/`）等写法一律直接判为不匹配。
 */
export function readHost(target: string): string {
  const matched = /^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:[/?#]|$)/i.exec(target);
  if (!matched) {
    return '';
  }

  return matched[1].toLowerCase().replace(/\.$/, '');
}

export function isTrustedUrl(target: string): boolean {
  const host = readHost(target);
  if (!host) {
    return false;
  }

  return TRUSTED_HOST_SUFFIXES.some(
    (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
  );
}
