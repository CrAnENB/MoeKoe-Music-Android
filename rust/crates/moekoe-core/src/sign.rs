//! 迁移自 `api/util/helper.js`：酷狗接口请求签名算法（MD5 盐值 + 排序参数串）。

use serde_json::Value;

use crate::crypto::md5_hex;
use crate::js::{js_sorted_keys, js_string, js_truthy, json_stringify};

/// 标准版配置（与 `api/util/config.json` 一致）。
pub const APPID: &str = "1005";
pub const CLIENTVER: &str = "20489";
/// 概念版（lite）配置。
pub const LITE_APPID: &str = "3116";
pub const LITE_CLIENTVER: &str = "11440";

const WEB_SALT: &str = "NVPh5oo715z5DIWAeQlhMDsWXXQV4hwt";
const ANDROID_SALT: &str = "OIlwieks28dk2k092lksi2UIkp";
const CONCEPT_SALT: &str = "LnT6xpN3khm36zse0QzvmgTZ3waWdRSA";
const SIGN_PARAMS_SALT: &str = "R6snCXJgbCaj9WFRJKefTMIFp0ey6Gza";
const SIGN_KEY_SALT: &str = "57ae12eb6890223e355ccfcb74edf70d";
const SIGN_KEY_LITE_SALT: &str = "185672dd44712f60bb1736df5a377e82";
const CLOUD_KEY_SALT: &str = "ebd1ac3134c880bda6a2194537843caa0162e2e7";

/// `typeof params[key] === 'object' ? JSON.stringify(params[key]) : params[key]` 的字符串化。
fn android_param_value(value: &Value) -> String {
    match value {
        Value::Object(_) | Value::Array(_) | Value::Null => json_stringify(value),
        other => js_string(other),
    }
}

fn sorted_param_string(params: &Value, encode_value: fn(&Value) -> String) -> String {
    let mut out = String::new();
    if let Some(map) = params.as_object() {
        for key in js_sorted_keys(map) {
            out.push_str(key);
            out.push('=');
            out.push_str(&encode_value(&map[key]));
        }
    }
    out
}

/// Web 版请求签名：`MD5(盐 + 排序后的 key=value 串 + data + 盐)`。
pub fn signature_web_params(params: &Value, data: Option<&str>) -> String {
    let params_string = sorted_param_string(params, js_string);
    let data = data.unwrap_or("");
    md5_hex(format!("{WEB_SALT}{params_string}{data}{WEB_SALT}").as_bytes())
}

/// Android 版请求签名（标准版 / 概念版 lite 走不同盐值）。
pub fn signature_android_params(params: &Value, data: Option<&str>, is_lite: bool) -> String {
    let salt = if is_lite { CONCEPT_SALT } else { ANDROID_SALT };
    let params_string = sorted_param_string(params, android_param_value);
    let data = data.unwrap_or("");
    md5_hex(format!("{salt}{params_string}{data}{salt}").as_bytes())
}

/// `signatureAndroidParams(params, Buffer)`：请求体为原始字节时直接按字节参与 MD5。
pub fn signature_android_params_bytes(params: &Value, data: &[u8], is_lite: bool) -> String {
    let salt = if is_lite { CONCEPT_SALT } else { ANDROID_SALT };
    let params_string = sorted_param_string(params, android_param_value);
    let mut input = Vec::with_capacity(salt.len() * 2 + params_string.len() + data.len());
    input.extend_from_slice(salt.as_bytes());
    input.extend_from_slice(params_string.as_bytes());
    input.extend_from_slice(data);
    input.extend_from_slice(salt.as_bytes());
    md5_hex(&input)
}

/// 概念版固定盐签名（发现页卡片族 / youth 端点族专用）。
pub fn signature_concept_android_params(params: &Value, data: Option<&str>) -> String {
    let params_string = sorted_param_string(params, android_param_value);
    let data = data.unwrap_or("");
    md5_hex(format!("{CONCEPT_SALT}{params_string}{data}{CONCEPT_SALT}").as_bytes())
}

/// 设备注册接口签名：值排序后拼 `1014` + 串 + `1014` 取 MD5。
pub fn signature_register_params(params: &Value) -> String {
    // JS: Object.keys(params).map(k => params[k]).sort().join('')
    // - sort() 比较时用 String(value)（null → "null"）
    // - join('') 拼接时 null/undefined 变成空串
    let mut entries: Vec<(String, String)> = Vec::new();
    if let Some(map) = params.as_object() {
        for value in map.values() {
            let sort_key = js_string(value);
            let joined = if value.is_null() {
                String::new()
            } else {
                sort_key.clone()
            };
            entries.push((sort_key, joined));
        }
    }
    entries.sort_by(|left, right| {
        left.0
            .encode_utf16()
            .collect::<Vec<u16>>()
            .cmp(&right.0.encode_utf16().collect::<Vec<u16>>())
    });
    let joined: String = entries.into_iter().map(|(_, text)| text).collect();
    md5_hex(format!("1014{joined}1014").as_bytes())
}

/// 通用 sign 签名：`MD5(排序后 key+value 串 + data + 盐)`。
pub fn sign_params(params: &Value, data: Option<&str>) -> String {
    let mut params_string = String::new();
    if let Some(map) = params.as_object() {
        for key in js_sorted_keys(map) {
            params_string.push_str(key);
            params_string.push_str(&js_string(&map[key]));
        }
    }
    let data = data.unwrap_or("");
    md5_hex(format!("{params_string}{data}{SIGN_PARAMS_SALT}").as_bytes())
}

/// 请求密钥签名：`MD5(hash + 盐 + appid + mid + userid)`。
pub fn sign_key(
    hash: &str,
    mid: &str,
    userid: Option<&Value>,
    appid: Option<&Value>,
    is_lite: bool,
) -> String {
    let salt = if is_lite {
        SIGN_KEY_LITE_SALT
    } else {
        SIGN_KEY_SALT
    };
    let appid_text = match appid {
        Some(value) if js_truthy(value) => js_string(value),
        // 注意：JS 原实现 signKey 里 `appid || useAppid` 固定用标准版 appid，
        // 概念版只换盐值（与 signParamsKey 的默认 appid 规则不同）。
        _ => APPID.to_string(),
    };
    let userid_text = match userid {
        Some(value) if js_truthy(value) => js_string(value),
        _ => "0".to_string(),
    };
    md5_hex(format!("{hash}{salt}{appid_text}{mid}{userid_text}").as_bytes())
}

/// 云盘接口密钥签名：`MD5("musicclound" + hash + pid + 盐)`。
pub fn sign_cloud_key(hash: &str, pid: &str) -> String {
    md5_hex(format!("musicclound{hash}{pid}{CLOUD_KEY_SALT}").as_bytes())
}

/// 参数密钥签名：`MD5(appid + 盐 + clientver + data)`。
pub fn sign_params_key(
    data: &Value,
    appid: Option<&Value>,
    clientver: Option<&Value>,
    is_lite: bool,
) -> String {
    let salt = if is_lite { CONCEPT_SALT } else { ANDROID_SALT };
    let appid_text = match appid {
        Some(value) if js_truthy(value) => js_string(value),
        _ => (if is_lite { LITE_APPID } else { APPID }).to_string(),
    };
    let clientver_text = match clientver {
        Some(value) if js_truthy(value) => js_string(value),
        _ => (if is_lite { LITE_CLIENTVER } else { CLIENTVER }).to_string(),
    };
    md5_hex(format!("{appid_text}{salt}{clientver_text}{}", js_string(data)).as_bytes())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn known_vectors_match_js_implementation() {
        // 已知答案由 `api/util/helper.js` 实测得到（见 scripts/rust-parity.mjs 差分校验）。
        let params = json!({"a": "1", "b": "2"});
        assert_eq!(
            signature_web_params(&params, Some("D")),
            "7382685c4659acef0a6c8769cf725003"
        );
        assert_eq!(
            signature_android_params(&params, Some("D"), false),
            "8acf167f5de2fcf9e9386cbfb330d0de"
        );
        assert_eq!(
            signature_android_params(&params, Some("D"), true),
            "c76110277c37d5fd2d1bbf2f39c5c1c5"
        );
        assert_eq!(
            signature_concept_android_params(&params, Some("D")),
            "c76110277c37d5fd2d1bbf2f39c5c1c5"
        );
        assert_eq!(
            signature_register_params(&json!({"a": "1", "b": 2})),
            "3be0f2ebde7da28161927749ab76ba88"
        );
        assert_eq!(
            sign_params(&params, Some("D")),
            "46f0aa32cf02dbfb7752f64ae9c091ec"
        );
        assert_eq!(
            sign_key("h", "m", None, None, false),
            "4451a8b7a026bc5676cb65423ae620c1"
        );
        assert_eq!(
            sign_key("h", "m", None, None, true),
            "061a323e7d264e56861c36912825f0cf"
        );
        assert_eq!(
            sign_cloud_key("h", "pid"),
            "77a8afee59e6ef48c35c7f1de4c2dc9a"
        );
        assert_eq!(
            sign_params_key(&json!(1_700_000_000), None, None, false),
            "a1f65b6a8fe7e191521406ce8661ae02"
        );
        assert_eq!(
            sign_params_key(&json!(1_700_000_000), None, None, true),
            "bad0ee207bf429bd91402b77fc8f7a5b"
        );
    }

    #[test]
    fn register_params_sorts_values_not_keys() {
        // 值 "b"、"a" 在参数顺序中是倒序，排序后应和 {"a":"a","b":"b"} 一致。
        assert_eq!(
            signature_register_params(&json!({"x": "b", "y": "a"})),
            signature_register_params(&json!({"x": "a", "y": "b"}))
        );
    }

    #[test]
    fn empty_and_absent_data_are_equivalent() {
        let params = json!({"a": "1"});
        assert_eq!(
            signature_android_params(&params, None, false),
            signature_android_params(&params, Some(""), false)
        );
    }

    #[test]
    fn android_params_accept_raw_bytes() {
        // 与 helper.signatureAndroidParams({a:'1',b:'2'}, Buffer.from('体数据abc')) 一致。
        let params = json!({"a": "1", "b": "2"});
        assert_eq!(
            signature_android_params_bytes(&params, "体数据abc".as_bytes(), false),
            "0adfe637cde97f1ac9ab8d4d3c7de6ad"
        );
        assert_eq!(
            signature_android_params_bytes(&params, b"", false),
            signature_android_params(&params, Some(""), false)
        );
    }
}
