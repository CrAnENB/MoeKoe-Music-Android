//! 迁移自 `src/lib/web-url.ts`：应用内网页容器（/web）的域名白名单。

use std::sync::OnceLock;

use regex::Regex;

/// 允许在应用内打开的域名后缀。
pub const TRUSTED_HOST_SUFFIXES: [&str; 5] = [
    ".kugou.com",
    ".kgimg.com",
    ".qq.com",
    ".kugou.com.cn",
    ".qcloud.com",
];

fn host_pattern() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        // 只接受 https://host[:port] 开头、host 仅由 [a-z0-9.-] 组成；
        // 反斜杠、userinfo（@）等写法一律判为不匹配（与 TS 版本一致）。
        Regex::new(r"(?i)^https://([a-z0-9.-]+)(?::[0-9]+)?(?:[/?#]|$)").expect("valid host regex")
    })
}

/// 取 URL 主机名；不合法返回空串。
pub fn read_host(target: &str) -> String {
    let Some(captures) = host_pattern().captures(target) else {
        return String::new();
    };
    let host = captures
        .get(1)
        .map(|matched| matched.as_str().to_lowercase())
        .unwrap_or_default();
    if host.ends_with('.') {
        return host[..host.len() - 1].to_string();
    }
    host
}

/// 判断 URL 是否落在应用内白名单域名内。
pub fn is_trusted_url(target: &str) -> bool {
    let host = read_host(target);
    if host.is_empty() {
        return false;
    }
    TRUSTED_HOST_SUFFIXES.iter().any(|suffix| {
        let bare = &suffix[1..];
        host == bare || host.ends_with(suffix)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_parser_bypasses() {
        assert_eq!(read_host("https://evil.com\\@www.kugou.com/"), "");
        assert!(!is_trusted_url("https://evil.com\\@www.kugou.com/"));
        assert!(!is_trusted_url("https://www.kugou.com@evil.com/"));
        assert!(!is_trusted_url("https://www.kugou.com\\@evil.com/"));
        assert!(!is_trusted_url("https://evil-kugou.com/"));
        assert!(!is_trusted_url("https://www.kugou.com.evil.com/"));
        assert!(!is_trusted_url("http://www.kugou.com/"));
    }

    #[test]
    fn accepts_trusted_hosts() {
        assert_eq!(read_host("https://www.kugou.com/x"), "www.kugou.com");
        assert_eq!(read_host("https://WWW.KuGou.COM:443/x"), "www.kugou.com");
        assert_eq!(read_host("https://www.kugou.com./x"), "www.kugou.com");
        assert!(is_trusted_url("https://www.kugou.com/x"));
        assert!(is_trusted_url("https://www.kugou.com:443/x"));
        assert!(is_trusted_url("https://kugou.com"));
        assert!(is_trusted_url("https://www.kugou.com./x"));
        assert!(is_trusted_url("https://x.kgimg.com/a.png"));
        assert!(is_trusted_url("https://x.qq.com/a"));
    }
}
