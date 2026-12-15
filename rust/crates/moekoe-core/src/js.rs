//! 与 JavaScript 语义对齐的小工具函数。
//!
//! 迁移自 TypeScript/JavaScript 的纯逻辑时，最容易出错的是 JS 的隐式语义
//! （truthy、`Number()`、模板字符串、`JSON.stringify`、默认 `sort()`）。
//! 这里集中实现这些语义，供各业务模块复用，保证与 JS 原实现逐字段一致。

use serde_json::{Map, Number, Value};

/// JS `String.prototype.trim()` 的近似实现（Rust `trim` 覆盖 Unicode White_Space）。
pub fn js_trim(value: &str) -> &str {
    value.trim()
}

/// JS 真值判断：`false / 0 / "" / null / undefined / NaN` 为假，其余为真。
pub fn js_truthy(value: &Value) -> bool {
    match value {
        Value::Null => false,
        Value::Bool(flag) => *flag,
        Value::Number(number) => number
            .as_f64()
            .map(|f| f != 0.0 && !f.is_nan())
            .unwrap_or(false),
        Value::String(text) => !text.is_empty(),
        Value::Array(_) | Value::Object(_) => true,
    }
}

/// JS `String(number)`：整数不带 `.0`，`-0` 输出 `0`。
pub fn js_number_string(value: f64) -> String {
    if value.is_nan() {
        return "NaN".to_string();
    }
    if value.is_infinite() {
        return if value > 0.0 {
            "Infinity".to_string()
        } else {
            "-Infinity".to_string()
        };
    }
    if value == 0.0 {
        return "0".to_string();
    }
    format!("{value}")
}

/// JS `Number(value)`，覆盖迁移模块里会出现的 JSON 类型。
pub fn js_number(value: &Value) -> f64 {
    match value {
        Value::Number(number) => number.as_f64().unwrap_or(f64::NAN),
        Value::String(text) => js_string_to_number(text),
        Value::Bool(flag) => {
            if *flag {
                1.0
            } else {
                0.0
            }
        }
        Value::Null => 0.0,
        Value::Array(_) | Value::Object(_) => f64::NAN,
    }
}

pub fn js_string_to_number(text: &str) -> f64 {
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return 0.0;
    }
    match trimmed {
        "Infinity" | "+Infinity" => return f64::INFINITY,
        "-Infinity" => return f64::NEG_INFINITY,
        _ => {}
    }
    trimmed.parse::<f64>().unwrap_or(f64::NAN)
}

/// JS `String(value)` / 模板字符串 `${value}`。
pub fn js_string(value: &Value) -> String {
    match value {
        Value::Null => "null".to_string(),
        Value::Bool(flag) => flag.to_string(),
        Value::Number(number) => {
            js_number_string(number.as_f64().unwrap_or(f64::NAN))
        }
        Value::String(text) => text.clone(),
        Value::Array(items) => items
            .iter()
            .map(|item| match item {
                Value::Null => String::new(),
                other => js_string(other),
            })
            .collect::<Vec<_>>()
            .join(","),
        Value::Object(_) => "[object Object]".to_string(),
    }
}

/// JS `JSON.stringify(value)`（紧凑格式；对象顺序依赖 `preserve_order`）。
pub fn json_stringify(value: &Value) -> String {
    serde_json::to_string(value).unwrap_or_else(|_| "null".to_string())
}

/// JS 数组默认 `sort()`：按 UTF-16 code unit 升序比较字符串。
pub fn js_sort_strings(values: &mut [String]) {
    values.sort_by(|left, right| {
        left.encode_utf16()
            .collect::<Vec<u16>>()
            .cmp(&right.encode_utf16().collect::<Vec<u16>>())
    });
}

/// JS 对象键的默认 `sort()` 顺序。
pub fn js_sorted_keys(map: &Map<String, Value>) -> Vec<&String> {
    let mut keys: Vec<&String> = map.keys().collect();
    keys.sort_by(|left, right| {
        left.encode_utf16()
            .collect::<Vec<u16>>()
            .cmp(&right.encode_utf16().collect::<Vec<u16>>())
    });
    keys
}

/// 将 f64 转成 JSON 值：NaN / Infinity 与 `JSON.stringify` 一样落为 `null`。
pub fn number_to_json(value: f64) -> Value {
    if !value.is_finite() {
        return Value::Null;
    }
    if value.fract() == 0.0 && value.abs() < 9_007_199_254_740_992.0 {
        return Value::from(value as i64);
    }
    Number::from_f64(value)
        .map(Value::Number)
        .unwrap_or(Value::Null)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn truthiness_matches_js() {
        assert!(!js_truthy(&Value::Null));
        assert!(!js_truthy(&json!(false)));
        assert!(!js_truthy(&json!(0)));
        assert!(!js_truthy(&json!("")));
        assert!(js_truthy(&json!("0")));
        assert!(js_truthy(&json!([])));
        assert!(js_truthy(&json!({})));
    }

    #[test]
    fn number_and_string_forms_match_js() {
        assert_eq!(js_number(&json!("12.5")), 12.5);
        assert_eq!(js_number(&json!("")), 0.0);
        assert!(js_number(&json!("abc")).is_nan());
        assert_eq!(js_number_string(150.0), "150");
        assert_eq!(js_number_string(-0.0), "0");
        assert_eq!(js_string(&json!(null)), "null");
        assert_eq!(js_string(&json!([1, null, "a"])), "1,,a");
        assert_eq!(js_string(&json!({"a": 1})), "[object Object]");
    }

    #[test]
    fn sort_is_utf16_code_unit_order() {
        let mut values = vec!["b".to_string(), "A".to_string(), "a".to_string()];
        js_sort_strings(&mut values);
        assert_eq!(values, vec!["A", "a", "b"]);
    }
}
