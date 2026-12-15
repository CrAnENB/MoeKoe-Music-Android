//! 迁移自 `src/features/search/history.ts` 与 `src/features/history/local.ts`：
//! 搜索历史 / 最近播放的纯数据处理部分（存储读写留在 RN 侧 SecureStore）。

use serde_json::{Map, Value};

use crate::js::js_trim;

pub const SEARCH_HISTORY_MAX_ITEMS: usize = 10;
pub const PLAY_HISTORY_MAX_ITEMS: usize = 50;

/// `readSearchHistory`：坏数据（JSON 错误、非数组、非字符串项、空串）一律过滤掉。
pub fn search_history_read(raw: Option<&str>) -> Vec<String> {
    let Some(raw) = raw else {
        return Vec::new();
    };
    if raw.is_empty() {
        return Vec::new();
    }
    let Ok(parsed) = serde_json::from_str::<Value>(raw) else {
        return Vec::new();
    };
    let Some(items) = parsed.as_array() else {
        return Vec::new();
    };
    items
        .iter()
        .filter_map(|item| match item {
            Value::String(text) if !text.is_empty() => Some(text.clone()),
            _ => None,
        })
        .collect()
}

/// `addSearchHistory` 的纯逻辑：去重后置顶，最多 10 条；空白关键词不改动历史。
pub fn search_history_add(current: &[String], keyword: &str) -> Vec<String> {
    let trimmed = js_trim(keyword);
    if trimmed.is_empty() {
        return current.to_vec();
    }

    let mut next = Vec::with_capacity(current.len() + 1);
    next.push(trimmed.to_string());
    for item in current {
        if item != trimmed {
            next.push(item.clone());
        }
    }
    next.truncate(SEARCH_HISTORY_MAX_ITEMS);
    next
}

pub fn search_history_remove(current: &[String], keyword: &str) -> Vec<String> {
    current
        .iter()
        .filter(|item| item.as_str() != keyword)
        .cloned()
        .collect()
}

/// `sanitize`：最近播放条目规整；hash/title 缺失或非字符串则丢弃。
fn sanitize_track(item: &Value) -> Option<Value> {
    let record = item.as_object()?;
    let hash = record.get("hash").and_then(|v| v.as_str()).unwrap_or("");
    let title = record.get("title").and_then(|v| v.as_str()).unwrap_or("");
    if hash.is_empty() || title.is_empty() {
        return None;
    }

    let mut output = Map::new();
    output.insert("hash".to_string(), Value::String(hash.to_string()));
    output.insert("title".to_string(), Value::String(title.to_string()));
    output.insert(
        "artist".to_string(),
        Value::String(
            record
                .get("artist")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .to_string(),
        ),
    );
    if let Some(value) = record.get("album").and_then(|v| v.as_str()) {
        output.insert("album".to_string(), Value::String(value.to_string()));
    }
    output.insert(
        "coverUrl".to_string(),
        match record.get("coverUrl").and_then(|v| v.as_str()) {
            Some(value) => Value::String(value.to_string()),
            None => Value::Null,
        },
    );
    if let Some(value) = record.get("albumId").and_then(|v| v.as_str()) {
        output.insert("albumId".to_string(), Value::String(value.to_string()));
    }
    if let Some(value) = record.get("albumAudioId").and_then(|v| v.as_str()) {
        output.insert("albumAudioId".to_string(), Value::String(value.to_string()));
    }
    if let Some(value) = record.get("durationMs").filter(|v| v.is_number()) {
        output.insert("durationMs".to_string(), value.clone());
    }
    if let Some(value) = record.get("vip").filter(|v| v.is_boolean()) {
        output.insert("vip".to_string(), value.clone());
    }
    if let Some(value @ ("sq" | "hq")) = record.get("quality").and_then(|v| v.as_str()) {
        output.insert("quality".to_string(), Value::String(value.to_string()));
    }
    if record.get("source").and_then(|v| v.as_str()) == Some("cloud") {
        output.insert("source".to_string(), Value::String("cloud".to_string()));
    }

    Some(Value::Object(output))
}

/// `readPlayHistory`：读取并逐项规整，坏数据当作空列表。
pub fn play_history_read(raw: Option<&str>) -> Vec<Value> {
    let Some(raw) = raw else {
        return Vec::new();
    };
    if raw.is_empty() {
        return Vec::new();
    }
    let Ok(parsed) = serde_json::from_str::<Value>(raw) else {
        return Vec::new();
    };
    let Some(items) = parsed.as_array() else {
        return Vec::new();
    };
    items.iter().filter_map(sanitize_track).collect()
}

/// `recordPlayed` 的纯逻辑：同 hash 去重置顶，最多 50 条；非法条目不做任何改动。
pub fn play_history_record(current: &[Value], track: &Value) -> Vec<Value> {
    let Some(record) = track.as_object() else {
        return current.to_vec();
    };
    let hash = record.get("hash").and_then(|v| v.as_str()).unwrap_or("");
    let title = record.get("title").and_then(|v| v.as_str()).unwrap_or("");
    if hash.is_empty() || title.is_empty() {
        return current.to_vec();
    }

    let mut next = Vec::with_capacity(current.len() + 1);
    next.push(track.clone());
    for item in current {
        let item_hash = item.get("hash").and_then(|v| v.as_str());
        if item_hash != Some(hash) {
            next.push(item.clone());
        }
    }
    next.truncate(PLAY_HISTORY_MAX_ITEMS);
    next
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn search_history_read_tolerates_bad_data() {
        assert_eq!(search_history_read(None), Vec::<String>::new());
        assert_eq!(search_history_read(Some("")), Vec::<String>::new());
        assert_eq!(search_history_read(Some("{oops")), Vec::<String>::new());
        assert_eq!(
            search_history_read(Some(r#"{"a":1}"#)),
            Vec::<String>::new()
        );
        assert_eq!(
            search_history_read(Some(r#"["jay","",1,null,"晴天"]"#)),
            vec!["jay".to_string(), "晴天".to_string()]
        );
    }

    #[test]
    fn search_history_add_trims_dedupes_and_caps() {
        let current: Vec<String> = vec!["jay".to_string(), "晴天".to_string()];
        assert_eq!(
            search_history_add(&current, "  晴天  "),
            vec!["晴天".to_string(), "jay".to_string()]
        );
        assert_eq!(search_history_add(&current, "   "), current);

        let mut many: Vec<String> = (0..10).map(|index| format!("k{index}")).collect();
        many = search_history_add(&many, "new");
        assert_eq!(many.len(), 10);
        assert_eq!(many[0], "new");
        assert!(many.contains(&"k8".to_string()));
        assert!(!many.contains(&"k9".to_string()));
    }

    #[test]
    fn search_history_remove_drops_matching_keyword() {
        let current = vec!["a".to_string(), "b".to_string()];
        assert_eq!(search_history_remove(&current, "a"), vec!["b".to_string()]);
    }

    #[test]
    fn play_history_read_sanitizes_entries() {
        let raw = r#"[
            {"hash":"h1","title":"晴天","artist":"周杰伦","coverUrl":"c","album":1,"durationMs":"bad","vip":true,"quality":"sq","source":"cloud"},
            {"hash":"","title":"no hash"},
            {"hash":"h2"},
            "not-an-object",
            [1,2],
            {"hash":"h3","title":"t3","quality":"hq","source":"other","vip":"yes"}
        ]"#;
        let list = play_history_read(Some(raw));
        assert_eq!(list.len(), 2);
        assert_eq!(list[0]["hash"], "h1");
        assert_eq!(list[0]["title"], "晴天");
        assert_eq!(list[0]["artist"], "周杰伦");
        assert_eq!(list[0]["coverUrl"], "c");
        assert!(list[0].get("album").is_none());
        assert!(list[0].get("durationMs").is_none());
        assert_eq!(list[0]["vip"], true);
        assert_eq!(list[0]["quality"], "sq");
        assert_eq!(list[0]["source"], "cloud");
        assert_eq!(
            list[1],
            json!({"hash":"h3","title":"t3","artist":"","coverUrl":null,"quality":"hq"})
        );
    }

    #[test]
    fn play_history_record_dedupes_and_caps() {
        let current = vec![
            json!({"hash":"h1","title":"a"}),
            json!({"hash":"h2","title":"b"}),
        ];
        let next = play_history_record(&current, &json!({"hash":"h2","title":"b"}));
        assert_eq!(next.len(), 2);
        assert_eq!(next[0]["hash"], "h2");
        assert_eq!(next[1]["hash"], "h1");

        assert_eq!(
            play_history_record(&current, &json!({"hash":"","title":"x"})),
            current
        );
        assert_eq!(
            play_history_record(&current, &json!({"hash":"h9"})),
            current
        );

        let many: Vec<Value> = (0..50)
            .map(|index| json!({"hash": format!("h{index}"), "title": "t"}))
            .collect();
        let capped = play_history_record(&many, &json!({"hash":"new","title":"t"}));
        assert_eq!(capped.len(), 50);
        assert_eq!(capped[0]["hash"], "new");
    }
}
