//! 迁移自 `src/features/player/quality.ts`：官方音质档位与降级链。

use serde_json::{json, Value};

/// 官方音质取值（与官方客户端 settings.quality 一致）。
pub const QUALITY_ORDER: [&str; 7] = [
    "128",
    "320",
    "flac",
    "high",
    "viper_atmos",
    "viper_clear",
    "viper_tape",
];

/// 官方默认音质。
pub const DEFAULT_QUALITY: &str = "128";

pub struct QualityOption {
    pub value: &'static str,
    pub label: &'static str,
    pub tag: &'static str,
}

pub const QUALITY_OPTIONS: [QualityOption; 7] = [
    QualityOption {
        value: "128",
        label: "标准音质 - 128Kbps",
        tag: "标准",
    },
    QualityOption {
        value: "320",
        label: "高品音质 - 320Kbps",
        tag: "高品",
    },
    QualityOption {
        value: "flac",
        label: "FLAC 无损",
        tag: "FLAC",
    },
    QualityOption {
        value: "high",
        label: "Hi-Res 无损",
        tag: "Hi-Res",
    },
    QualityOption {
        value: "viper_atmos",
        label: "蝰蛇全景",
        tag: "全景声",
    },
    QualityOption {
        value: "viper_clear",
        label: "蝰蛇超清",
        tag: "超清",
    },
    QualityOption {
        value: "viper_tape",
        label: "蝰蛇母带",
        tag: "母带",
    },
];

/// 合法音质取值判断；非法值回落到 128。
pub fn is_audio_quality(value: &Value) -> bool {
    value
        .as_str()
        .map(|text| QUALITY_ORDER.contains(&text))
        .unwrap_or(false)
}

pub fn get_quality_label(value: &str) -> String {
    QUALITY_OPTIONS
        .iter()
        .find(|option| option.value == value)
        .map(|option| option.label)
        .unwrap_or("标准音质 - 128Kbps")
        .to_string()
}

pub fn get_quality_tag(value: &str) -> String {
    QUALITY_OPTIONS
        .iter()
        .find(|option| option.value == value)
        .map(|option| option.tag)
        .unwrap_or("标准")
        .to_string()
}

/// 官方降级链：从当前档位逐级下探到 128；未知值只返回 `["128"]`。
pub fn quality_chain(value: &str) -> Vec<String> {
    let index = QUALITY_ORDER.iter().position(|item| *item == value);
    let end = match index {
        Some(position) => position + 1,
        None => 1,
    };
    let mut chain: Vec<String> = QUALITY_ORDER[..end]
        .iter()
        .rev()
        .map(|item| item.to_string())
        .collect();
    chain.shrink_to_fit();
    chain
}

/// 导出常量快照（供差分校验使用）。
pub fn constants_snapshot() -> Value {
    json!({
        "order": QUALITY_ORDER,
        "default": DEFAULT_QUALITY,
        "options": QUALITY_OPTIONS.iter().map(|option| json!({
            "value": option.value,
            "label": option.label,
            "tag": option.tag,
        })).collect::<Vec<_>>(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn validates_quality_values() {
        assert!(is_audio_quality(&json!("viper_tape")));
        assert!(is_audio_quality(&json!("128")));
        assert!(!is_audio_quality(&json!("128k")));
        assert!(!is_audio_quality(&json!(128)));
        assert!(!is_audio_quality(&json!(null)));
    }

    #[test]
    fn labels_and_tags_fall_back_to_default() {
        assert_eq!(get_quality_label("flac"), "FLAC 无损");
        assert_eq!(get_quality_label("unknown"), "标准音质 - 128Kbps");
        assert_eq!(get_quality_tag("viper_atmos"), "全景声");
        assert_eq!(get_quality_tag("unknown"), "标准");
    }

    #[test]
    fn quality_chain_degrades_in_official_order() {
        assert_eq!(quality_chain("128"), vec!["128"]);
        assert_eq!(quality_chain("flac"), vec!["flac", "320", "128"]);
        assert_eq!(quality_chain("viper_tape").len(), 7);
        assert_eq!(quality_chain("unknown"), vec!["128"]);
    }
}
