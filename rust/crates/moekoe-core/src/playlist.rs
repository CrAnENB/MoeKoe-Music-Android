//! 迁移自 `api/module/playlist_update.js` 与 `api/module/playlist_del.js`：
//! 云歌单修改 / 取消收藏请求的参数构造契约（“不传就不写”）。

use serde_json::{Map, Value};

use crate::js::{js_number, js_truthy, number_to_json};

pub const PLAYLIST_UPDATE_URL: &str = "/v1/modify_list";
pub const PLAYLIST_DELETE_URL: &str = "/v2/delete_list";

fn truthy_field<'a>(map: &'a Map<String, Value>, key: &str) -> Option<&'a Value> {
    map.get(key).filter(|value| js_truthy(value))
}

/// 构造 `playlist_update` 的 `dataMap`：
/// - `total_ver` / `listid` / `type` 恒写入（type 缺省 0）；
/// - `sort` / `tags` / `intro` 只有调用方显式给出（键存在）才写；
/// - `name` / `pic` 只有真值才写。
pub fn playlist_update_data(params: &Value) -> Value {
    let Some(map) = params.as_object() else {
        return Value::Object(Map::new());
    };

    let mut data = Map::new();
    let total_ver = match truthy_field(map, "total_ver") {
        Some(value) => js_number(value),
        None => 0.0,
    };
    data.insert("total_ver".to_string(), number_to_json(total_ver));

    let listid = match map.get("listid") {
        Some(value) => js_number(value),
        None => f64::NAN,
    };
    data.insert("listid".to_string(), number_to_json(listid));

    let playlist_type = match truthy_field(map, "type") {
        Some(value) => js_number(value),
        None => 0.0,
    };
    data.insert("type".to_string(), number_to_json(playlist_type));

    if let Some(value) = map.get("sort") {
        let parsed = if js_truthy(value) {
            js_number(value)
        } else {
            0.0
        };
        data.insert("sort".to_string(), number_to_json(parsed));
    }
    if let Some(value) = map.get("tags") {
        data.insert("tags".to_string(), value.clone());
    }
    if let Some(value) = map.get("intro") {
        data.insert("intro".to_string(), value.clone());
    }
    if let Some(value) = truthy_field(map, "name") {
        data.insert("name".to_string(), value.clone());
    }
    if let Some(value) = truthy_field(map, "pic") {
        data.insert("pic".to_string(), value.clone());
    }

    Value::Object(data)
}

/// 构造 `playlist_del` 的 `dataMap`：
/// - `listid` 直接 `Number()`；
/// - `type` 缺省/为 null 时保持旧默认 1（收藏），显式 0 时保留 0（自建）；
/// - `total_ver` 缺省/为 null 时 0。
pub fn playlist_del_data(params: &Value) -> Value {
    let Some(map) = params.as_object() else {
        return Value::Object(Map::new());
    };

    let mut data = Map::new();
    let listid = match map.get("listid") {
        Some(value) => js_number(value),
        None => f64::NAN,
    };
    data.insert("listid".to_string(), number_to_json(listid));

    let total_ver = match map.get("total_ver") {
        Some(value) if !value.is_null() => js_number(value),
        _ => 0.0,
    };
    data.insert("total_ver".to_string(), number_to_json(total_ver));

    let playlist_type = match map.get("type") {
        Some(value) if !value.is_null() => js_number(value),
        _ => 1.0,
    };
    data.insert("type".to_string(), number_to_json(playlist_type));

    Value::Object(data)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn update_omits_fields_not_given() {
        let data = playlist_update_data(&json!({"listid": 12345, "total_ver": 7}));
        assert_eq!(data, json!({"listid": 12345, "total_ver": 7, "type": 0}));
        assert!(data.get("intro").is_none());
        assert!(data.get("tags").is_none());
        assert!(data.get("sort").is_none());
        assert!(data.get("name").is_none());
    }

    #[test]
    fn update_writes_explicit_values_including_empty_and_zero() {
        let data = playlist_update_data(&json!({
            "listid": 12345,
            "total_ver": 7,
            "type": 1,
            "name": "新歌单名",
            "intro": "",
            "tags": "流行,轻音乐",
            "sort": 0,
            "pic": "custom/a.jpg"
        }));
        assert_eq!(
            data,
            json!({
                "listid": 12345,
                "total_ver": 7,
                "type": 1,
                "name": "新歌单名",
                "intro": "",
                "tags": "流行,轻音乐",
                "sort": 0,
                "pic": "custom/a.jpg"
            })
        );
    }

    #[test]
    fn update_ignores_empty_name_and_pic() {
        let data = playlist_update_data(&json!({"listid": 1, "name": "", "pic": ""}));
        assert!(data.get("name").is_none());
        assert!(data.get("pic").is_none());
    }

    #[test]
    fn delete_respects_type_zero_and_defaults() {
        assert_eq!(
            playlist_del_data(&json!({"listid": 7, "type": 0, "total_ver": 12})),
            json!({"listid": 7, "total_ver": 12, "type": 0})
        );
        assert_eq!(
            playlist_del_data(&json!({"listid": 7})),
            json!({"listid": 7, "total_ver": 0, "type": 1})
        );
        assert_eq!(
            playlist_del_data(&json!({"listid": 7, "type": null})),
            json!({"listid": 7, "total_ver": 0, "type": 1})
        );
    }
}
