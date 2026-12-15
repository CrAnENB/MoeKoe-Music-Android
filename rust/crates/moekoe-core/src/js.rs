//! 与 JavaScript 语义对齐的小工具函数。
//!
//! 迁移自 TypeScript/JavaScript 的纯逻辑时，最容易出错的是 JS 的隐式语义
//! （truthy、`Number()`、模板字符串、`JSON.stringify`、默认 `sort()`）。
//! 这里集中实现这些语义，供各业务模块复用，保证与 JS 原实现逐字段一致。

use num_bigint::BigUint;
use num_traits::ToPrimitive;
use serde_json::{Map, Number, Value};

/// JS `String.prototype.trim()`：ECMAScript WhiteSpace + LineTerminator。
/// 与 Rust `trim()` 的差异：包含 U+FEFF（BOM），不包含 U+0085（NEL）。
pub fn js_trim(value: &str) -> &str {
    value.trim_matches(|c: char| c == '\u{feff}' || (c.is_whitespace() && c != '\u{0085}'))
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

/// JS `String(number)` / `Number.prototype.toString()`（ECMAScript Number::toString）。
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

    let negative = value < 0.0;
    // Rust 的 `{:e}` 输出最短往返有效数字（与 JS 的 dtoa 同为 shortest round-trip）。
    let raw = format!("{:e}", value.abs());
    let (mantissa, exponent_text) = raw.split_once('e').expect("LowerExp always has exponent");
    let digits: String = mantissa
        .chars()
        .filter(|character| *character != '.')
        .collect();
    let exponent: i32 = exponent_text.parse().expect("valid exponent");
    let digit_count = digits.len() as i32;
    let point_position = exponent + 1;

    let body = if digit_count <= point_position && point_position <= 21 {
        format!(
            "{digits}{}",
            "0".repeat((point_position - digit_count) as usize)
        )
    } else if 0 < point_position && point_position <= 21 {
        let split = point_position as usize;
        format!("{}.{}", &digits[..split], &digits[split..])
    } else if -6 < point_position && point_position <= 0 {
        format!("0.{}{}", "0".repeat((-point_position) as usize), digits)
    } else if digit_count == 1 {
        format!(
            "{digits}e{}{}",
            if point_position > 0 { "+" } else { "-" },
            (point_position - 1).abs()
        )
    } else {
        format!(
            "{}.{}e{}{}",
            &digits[..1],
            &digits[1..],
            if point_position > 0 { "+" } else { "-" },
            (point_position - 1).abs()
        )
    };

    if negative {
        format!("-{body}")
    } else {
        body
    }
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
        // JS: ToNumber(array) 先转成 join(',') 字符串再解析 → [] => 0，[5] => 5，[1,2] => NaN。
        Value::Array(_) => js_string_to_number(&js_string(value)),
        Value::Object(_) => f64::NAN,
    }
}

/// JS 数字字面量语法（十进制，可带符号/小数点/指数）。
fn is_js_decimal_literal(text: &str) -> bool {
    let bytes = text.as_bytes();
    let mut index = 0;
    if index < bytes.len() && (bytes[index] == b'+' || bytes[index] == b'-') {
        index += 1;
    }

    let mut int_digits = 0;
    while index < bytes.len() && bytes[index].is_ascii_digit() {
        index += 1;
        int_digits += 1;
    }

    let mut frac_digits = 0;
    if index < bytes.len() && bytes[index] == b'.' {
        index += 1;
        while index < bytes.len() && bytes[index].is_ascii_digit() {
            index += 1;
            frac_digits += 1;
        }
    }
    if int_digits == 0 && frac_digits == 0 {
        return false;
    }

    if index < bytes.len() && (bytes[index] == b'e' || bytes[index] == b'E') {
        index += 1;
        if index < bytes.len() && (bytes[index] == b'+' || bytes[index] == b'-') {
            index += 1;
        }
        let mut exp_digits = 0;
        while index < bytes.len() && bytes[index].is_ascii_digit() {
            index += 1;
            exp_digits += 1;
        }
        if exp_digits == 0 {
            return false;
        }
    }

    index == bytes.len()
}

pub fn js_string_to_number(text: &str) -> f64 {
    let trimmed = js_trim(text);
    if trimmed.is_empty() {
        return 0.0;
    }
    match trimmed {
        "Infinity" | "+Infinity" => return f64::INFINITY,
        "-Infinity" => return f64::NEG_INFINITY,
        _ => {}
    }

    // 0x / 0b / 0o 进制字面量：不允许符号，至少一位数字。
    let bytes = trimmed.as_bytes();
    if bytes.len() > 2 && bytes[0] == b'0' {
        let radix = match bytes[1] {
            b'x' | b'X' => Some(16u32),
            b'b' | b'B' => Some(2),
            b'o' | b'O' => Some(8),
            _ => None,
        };
        if let Some(radix) = radix {
            let digits = &trimmed[2..];
            if digits.is_empty() || !digits.bytes().all(|byte| (byte as char).is_digit(radix)) {
                return f64::NAN;
            }
            return BigUint::parse_bytes(digits.as_bytes(), radix)
                .and_then(|value| value.to_f64())
                .unwrap_or(f64::INFINITY);
        }
    }

    if !is_js_decimal_literal(trimmed) {
        return f64::NAN;
    }
    trimmed.parse::<f64>().unwrap_or(f64::NAN)
}

/// `Number.prototype.toFixed(digits)`：按二进制精确值做十进制舍入，半值远离零。
pub fn js_to_fixed(value: f64, digits: usize) -> String {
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
    // JS 规范：|x| >= 1e21 时直接返回 Number::toString 的指数形式。
    if value.abs() >= 1e21 {
        return js_number_string(value);
    }

    let negative = value < 0.0;
    let abs = value.abs();
    // 多取 25 位保护位，避免在目标小数位上被二次舍入（如 0.15 的二进制精确值是
    // 0.14999999999999999444…，直接格式化成 2 位会被抬成 "0.15" 而误判进位）。
    let precision = digits + 25;
    let rendered = format!("{:.*}", precision, abs);
    let (int_part, frac_part) = rendered
        .split_once('.')
        .expect("fixed format has decimal point");
    let frac_bytes = frac_part.as_bytes();
    let guard = *frac_bytes.get(digits).unwrap_or(&b'0');
    let mut all_digits: Vec<u8> = int_part
        .bytes()
        .chain(frac_bytes.iter().copied().take(digits))
        .collect();

    // JS 规范对正负号取绝对值后“平局取较大的 n”，即半值远离零。
    if guard >= b'5' {
        let mut index = all_digits.len();
        loop {
            if index == 0 {
                all_digits.insert(0, b'1');
                break;
            }
            index -= 1;
            if all_digits[index] == b'9' {
                all_digits[index] = b'0';
            } else {
                all_digits[index] += 1;
                break;
            }
        }
    }

    let text = String::from_utf8(all_digits).expect("ascii digits");
    let (int_part, frac_part) = if digits == 0 {
        (text.as_str(), "")
    } else {
        let split = text.len() - digits;
        text.split_at(split)
    };

    let mut out = String::new();
    if negative {
        out.push('-');
    }
    out.push_str(if int_part.is_empty() { "0" } else { int_part });
    if digits > 0 {
        out.push('.');
        out.push_str(frac_part);
    }
    out
}

/// JS `String(value)` / 模板字符串 `${value}`。
pub fn js_string(value: &Value) -> String {
    match value {
        Value::Null => "null".to_string(),
        Value::Bool(flag) => flag.to_string(),
        Value::Number(number) => js_number_string(number.as_f64().unwrap_or(f64::NAN)),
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

/// JS 对象自有键顺序：数组下标键（0..2^32-2）升序在前，其余按插入顺序。
fn js_array_index(key: &str) -> Option<u32> {
    if key.is_empty() || key.len() > 10 {
        return None;
    }
    if key.len() > 1 && key.starts_with('0') {
        return None;
    }
    if !key.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    key.parse::<u32>().ok().filter(|value| *value < u32::MAX)
}

fn js_own_keys(map: &Map<String, Value>) -> Vec<&String> {
    let mut index_keys: Vec<(u32, &String)> = Vec::new();
    let mut other_keys: Vec<&String> = Vec::new();
    for key in map.keys() {
        match js_array_index(key) {
            Some(index) => index_keys.push((index, key)),
            None => other_keys.push(key),
        }
    }
    index_keys.sort_by_key(|(index, _)| *index);
    index_keys
        .into_iter()
        .map(|(_, key)| key)
        .chain(other_keys)
        .collect()
}

fn write_json(value: &Value, out: &mut String) {
    match value {
        Value::Null => out.push_str("null"),
        Value::Bool(flag) => out.push_str(if *flag { "true" } else { "false" }),
        Value::Number(number) => {
            let parsed = number.as_f64().unwrap_or(f64::NAN);
            if parsed.is_finite() {
                out.push_str(&js_number_string(parsed));
            } else {
                out.push_str("null");
            }
        }
        Value::String(text) => {
            out.push_str(&serde_json::to_string(text).unwrap_or_else(|_| "\"\"".to_string()));
        }
        Value::Array(items) => {
            out.push('[');
            for (index, item) in items.iter().enumerate() {
                if index > 0 {
                    out.push(',');
                }
                write_json(item, out);
            }
            out.push(']');
        }
        Value::Object(map) => {
            out.push('{');
            for (index, key) in js_own_keys(map).iter().enumerate() {
                if index > 0 {
                    out.push(',');
                }
                out.push_str(&serde_json::to_string(key).unwrap_or_else(|_| "\"\"".to_string()));
                out.push(':');
                write_json(&map[*key], out);
            }
            out.push('}');
        }
    }
}

/// JS `JSON.stringify(value)`（紧凑格式）：数字按 JS 规则输出、对象键按 JS 顺序。
pub fn json_stringify(value: &Value) -> String {
    let mut out = String::new();
    write_json(value, &mut out);
    out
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
        assert_eq!(js_number(&json!("0x10")), 16.0);
        assert_eq!(js_number(&json!("0b11")), 3.0);
        assert_eq!(js_number(&json!("0o10")), 8.0);
        assert!(js_number(&json!("-0x10")).is_nan());
        assert!(js_number(&json!("+0x10")).is_nan());
        assert!(js_number(&json!("0x")).is_nan());
        assert!(js_number(&json!("inf")).is_nan());
        assert_eq!(js_number(&json!(" 1e3 ")), 1000.0);
        assert_eq!(js_number(&json!(".5")), 0.5);
        assert_eq!(js_number(&json!("5.")), 5.0);
        assert_eq!(js_number(&json!([])), 0.0);
        assert_eq!(js_number(&json!([5])), 5.0);
        assert!(js_number(&json!([1, 2])).is_nan());
        assert!(js_number(&json!({"a": 1})).is_nan());
        assert_eq!(js_number_string(150.0), "150");
        assert_eq!(js_number_string(-0.0), "0");
        assert_eq!(js_number_string(1e21), "1e+21");
        assert_eq!(js_number_string(1e-7), "1e-7");
        assert_eq!(js_number_string(1e-6), "0.000001");
        assert_eq!(
            js_number_string(123456789012345680000.0),
            "123456789012345680000"
        );
        assert_eq!(js_string(&json!(null)), "null");
        assert_eq!(js_string(&json!([1, null, "a"])), "1,,a");
        assert_eq!(js_string(&json!({"a": 1})), "[object Object]");
    }

    #[test]
    fn to_fixed_matches_js_rounding() {
        assert_eq!(js_to_fixed(0.15, 1), "0.1");
        assert_eq!(js_to_fixed(1.25, 1), "1.3");
        assert_eq!(js_to_fixed(-1.25, 1), "-1.3");
        assert_eq!(js_to_fixed(2.5, 0), "3");
        assert_eq!(js_to_fixed(1.005, 2), "1.00");
        assert_eq!(js_to_fixed(12345.0 / 10000.0, 1), "1.2");
        assert_eq!(js_to_fixed(9.99, 1), "10.0");
        assert_eq!(js_to_fixed(1e21, 1), "1e+21");
    }

    #[test]
    fn trim_matches_js_whitespace() {
        assert_eq!(js_trim(" \u{feff}\u{00a0}x\u{feff} "), "x");
        assert_eq!(js_trim("\u{0085}x\u{0085}"), "\u{0085}x\u{0085}");
        assert_eq!(js_trim("\t\n\r\u{2028}x"), "x");
    }

    #[test]
    fn json_stringify_matches_js_numbers_and_key_order() {
        assert_eq!(
            json_stringify(&json!({"a": 1.0, "b": 0.15, "c": 1e21, "d": 1e-7, "e": [1.0, 2.5]})),
            r#"{"a":1,"b":0.15,"c":1e+21,"d":1e-7,"e":[1,2.5]}"#
        );
        assert_eq!(
            json_stringify(&json!({"b": 1, "2": "two", "a": 2, "1": "one"})),
            r#"{"1":"one","2":"two","b":1,"a":2}"#
        );
        assert_eq!(
            json_stringify(&json!({"s": "line\nquote\"slash\\"})),
            r#"{"s":"line\nquote\"slash\\"}"#
        );
    }

    #[test]
    fn sort_is_utf16_code_unit_order() {
        let mut values = vec!["b".to_string(), "A".to_string(), "a".to_string()];
        js_sort_strings(&mut values);
        assert_eq!(values, vec!["A", "a", "b"]);
    }
}
