//! 迁移自 `src/lib/format.ts`：展示层格式化与文本规整。

use serde_json::Value;

use crate::js::{js_number, js_number_string, js_trim};

/// `sizedImage`：替换封面 URL 里的 `{size}` 占位符；空串返回 `None`。
pub fn sized_image(url: Option<&str>, size: f64) -> Option<String> {
    let url = url?;
    if js_trim(url).is_empty() {
        return None;
    }
    let size_text = js_number_string(size);
    Some(url.replace("{size}", &size_text))
}

/// `normalizeDurationMs`：秒/毫秒两种口径统一为毫秒，非法值归零。
pub fn normalize_duration_ms(value: &Value) -> f64 {
    let parsed = match value {
        Value::Number(_) => js_number(value),
        Value::String(_) => js_number(value),
        _ => f64::NAN,
    };
    if !parsed.is_finite() || parsed <= 0.0 {
        return 0.0;
    }
    if parsed < 10_000.0 {
        (parsed * 1000.0).round()
    } else {
        parsed.round()
    }
}

/// `formatClock`：毫秒转 `m:ss`。
pub fn format_clock(ms: f64) -> String {
    let total_seconds = (ms / 1000.0).floor().max(0.0);
    let minutes = (total_seconds / 60.0).floor();
    let seconds = total_seconds % 60.0;
    format!(
        "{}:{:02}",
        js_number_string(minutes),
        seconds as i64
    )
}

fn to_fixed_one(value: f64) -> String {
    // JS toFixed(1) 对正数在 .x5 处向上取整；先放大取整再格式化，避免 Rust 的 banker's rounding。
    let rounded = (value * 10.0).round() / 10.0;
    format!("{rounded:.1}")
}

/// `formatPlayCount`：播放量人类可读化（万/亿）。
pub fn format_play_count(value: &Value) -> String {
    let count = match value {
        Value::Number(_) => js_number(value),
        Value::String(_) => js_number(value),
        _ => 0.0,
    };
    if !count.is_finite() || count <= 0.0 {
        return String::new();
    }
    if count >= 100_000_000.0 {
        return format!("{}亿", to_fixed_one(count / 100_000_000.0));
    }
    if count >= 10_000.0 {
        return format!("{}万", to_fixed_one(count / 10_000.0));
    }
    js_number_string(count)
}

/// `splitArtistTitle`：拆分“歌手 - 歌名”，歌名里的 ` - ` 保留。
pub fn split_artist_title(value: &str) -> (String, String) {
    let parts: Vec<&str> = value.split(" - ").collect();
    if parts.len() < 2 {
        return (String::new(), js_trim(value).to_string());
    }
    let artist = js_trim(parts[0]).to_string();
    let title = js_trim(&parts[1..].join(" - ")).to_string();
    (artist, title)
}

/// `stripEmTags`：去掉搜索接口返回文本里的 `<em>` 高亮标记。
pub fn strip_em_tags(value: &str) -> String {
    js_trim(&value.replace("<em>", "").replace("</em>", "")).to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn sized_image_replaces_placeholder_and_rejects_blank() {
        assert_eq!(
            sized_image(Some("https://x/{size}/a.jpg"), 300.0),
            Some("https://x/300/a.jpg".to_string())
        );
        assert_eq!(sized_image(Some("https://x/a.jpg"), 300.0), Some("https://x/a.jpg".to_string()));
        assert_eq!(sized_image(Some("   "), 300.0), None);
        assert_eq!(sized_image(None, 300.0), None);
    }

    #[test]
    fn normalize_duration_handles_seconds_and_millis() {
        assert_eq!(normalize_duration_ms(&json!(215)), 215_000.0);
        assert_eq!(normalize_duration_ms(&json!("215")), 215_000.0);
        assert_eq!(normalize_duration_ms(&json!(215_000)), 215_000.0);
        assert_eq!(normalize_duration_ms(&json!(0)), 0.0);
        assert_eq!(normalize_duration_ms(&json!(-5)), 0.0);
        assert_eq!(normalize_duration_ms(&json!("abc")), 0.0);
        assert_eq!(normalize_duration_ms(&json!(null)), 0.0);
        assert_eq!(normalize_duration_ms(&json!(true)), 0.0);
    }

    #[test]
    fn format_clock_pads_seconds() {
        assert_eq!(format_clock(0.0), "0:00");
        assert_eq!(format_clock(65_000.0), "1:05");
        assert_eq!(format_clock(3_599_999.0), "59:59");
        assert_eq!(format_clock(-1_000.0), "0:00");
    }

    #[test]
    fn format_play_count_abbreviates() {
        assert_eq!(format_play_count(&json!(0)), "");
        assert_eq!(format_play_count(&json!(999)), "999");
        assert_eq!(format_play_count(&json!(12_345)), "1.2万");
        assert_eq!(format_play_count(&json!(250_000_000)), "2.5亿");
        assert_eq!(format_play_count(&json!("12345")), "1.2万");
        assert_eq!(format_play_count(&json!("abc")), "");
    }

    #[test]
    fn split_artist_title_keeps_extra_dashes_in_title() {
        assert_eq!(
            split_artist_title("周杰伦 - 晴天"),
            ("周杰伦".to_string(), "晴天".to_string())
        );
        assert_eq!(
            split_artist_title("a - b - c"),
            ("a".to_string(), "b - c".to_string())
        );
        assert_eq!(split_artist_title("  only title  "), (String::new(), "only title".to_string()));
    }

    #[test]
    fn strip_em_tags_removes_only_em_markers() {
        assert_eq!(strip_em_tags("<em>周杰伦</em> - 晴天"), "周杰伦 - 晴天");
        assert_eq!(strip_em_tags("  <em>abc</em>  "), "abc");
    }
}
