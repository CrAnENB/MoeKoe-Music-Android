//! 迁移自 `src/lib/api-parse.ts`：接口返回值取值与音质判定。

use serde_json::Value;

use crate::js::{js_number, js_number_string, js_trim};

/// `pickText`：取第一个非空字符串并 trim。
pub fn pick_text(values: &[Value]) -> String {
    for value in values {
        if let Value::String(text) = value {
            let trimmed = js_trim(text);
            if !trimmed.is_empty() {
                return trimmed.to_string();
            }
        }
    }
    String::new()
}

/// `pickStringLike`：字符串取 trim 后非空值，数字取有限非零值转字符串。
pub fn pick_string_like(values: &[Value]) -> String {
    for value in values {
        match value {
            Value::String(text) => {
                let trimmed = js_trim(text);
                if !trimmed.is_empty() {
                    return trimmed.to_string();
                }
            }
            Value::Number(_) => {
                let parsed = js_number(value);
                if parsed.is_finite() && parsed != 0.0 {
                    return js_number_string(parsed);
                }
            }
            _ => {}
        }
    }
    String::new()
}

/// `pickNumber`：有限数字直接取；字符串可解析则取；否则 0。
pub fn pick_number(values: &[Value]) -> f64 {
    for value in values {
        match value {
            Value::Number(_) => {
                let parsed = js_number(value);
                if parsed.is_finite() {
                    return parsed;
                }
            }
            Value::String(text) if !js_trim(text).is_empty() => {
                let parsed = js_number(value);
                if parsed.is_finite() {
                    return parsed;
                }
            }
            _ => {}
        }
    }
    0.0
}

fn field(record: &Value, key: &str) -> Value {
    record.get(key).cloned().unwrap_or(Value::Null)
}

/// `detectAudioQuality`：按歌单/搜索两种接口口径判断最高可用音质。
pub fn detect_audio_quality(record: &Value) -> Option<&'static str> {
    let goods_count = record
        .get("relate_goods")
        .and_then(|value| value.as_array())
        .map(|items| items.len())
        .unwrap_or(0);

    let sq_text = pick_text(&[
        field(record, "SQFileHash"),
        field(record, "sqhash"),
        field(record, "hash_flac"),
    ]);
    if goods_count > 2 || !sq_text.is_empty() {
        return Some("sq");
    }

    let hq_text = pick_text(&[field(record, "HQFileHash"), field(record, "hash_320")]);
    if goods_count > 1 || !hq_text.is_empty() {
        return Some("hq");
    }

    None
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn pickers_follow_js_precedence() {
        assert_eq!(
            pick_text(&[json!(""), json!("  "), json!(" x "), json!("y")]),
            "x"
        );
        assert_eq!(
            pick_string_like(&[json!(""), json!(0), json!(12), json!("y")]),
            "12"
        );
        assert_eq!(pick_number(&[json!("abc"), json!(" 7.5 "), json!(9)]), 7.5);
        assert_eq!(pick_number(&[json!(null), json!(true), json!({})]), 0.0);
    }

    #[test]
    fn detect_audio_quality_covers_goods_and_hash_fields() {
        assert_eq!(
            detect_audio_quality(&json!({"relate_goods": [1, 2, 3]})),
            Some("sq")
        );
        assert_eq!(
            detect_audio_quality(&json!({"relate_goods": [1, 2]})),
            Some("hq")
        );
        assert_eq!(
            detect_audio_quality(&json!({"SQFileHash": "abc"})),
            Some("sq")
        );
        assert_eq!(
            detect_audio_quality(&json!({"hash_320": "abc"})),
            Some("hq")
        );
        assert_eq!(
            detect_audio_quality(&json!({"relate_goods": [1], "HQFileHash": " "})),
            None
        );
        assert_eq!(detect_audio_quality(&json!({})), None);
    }
}
