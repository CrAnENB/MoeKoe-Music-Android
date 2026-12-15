//! 迁移自 `src/features/player/lyrics.ts`：KRC / LRC 歌词解析与当前行定位。

use std::cmp::Ordering;
use std::sync::OnceLock;

use regex::Regex;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct LyricLine {
    #[serde(rename = "timeMs")]
    pub time_ms: f64,
    pub text: String,
}

fn krc_line_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"^\[([0-9]+),[0-9]+\](.*)$").expect("valid krc line regex"))
}

fn krc_word_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"<[0-9]+,[0-9]+,[0-9]+>").expect("valid krc word regex"))
}

fn lrc_timestamp_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"\[([0-9]{1,3}):([0-9]{1,2})(?:[.:]([0-9]{1,3}))?\]")
            .expect("valid lrc timestamp regex")
    })
}

fn lrc_offset_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"(?i)^\[offset:\s*(-?[0-9]+)\s*\]").expect("valid lrc offset regex")
    })
}

fn lrc_bracket_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| Regex::new(r"\[[^\]]*\]").expect("valid lrc bracket regex"))
}

fn lines_of(content: &str) -> Vec<&str> {
    content
        .split('\n')
        .map(|line| line.strip_suffix('\r').unwrap_or(line))
        .collect()
}

/// 按时间排序（稳定），并去掉相邻的「时间与文字都相同」的重复行。
fn normalize_lines(mut lines: Vec<LyricLine>) -> Vec<LyricLine> {
    lines.sort_by(|left, right| {
        left.time_ms
            .partial_cmp(&right.time_ms)
            .unwrap_or(Ordering::Equal)
    });

    let mut result = Vec::with_capacity(lines.len());
    for (index, line) in lines.iter().enumerate() {
        if index == 0
            || line.time_ms != lines[index - 1].time_ms
            || line.text != lines[index - 1].text
        {
            result.push(line.clone());
        }
    }
    result
}

/// 解析逐字歌词 KRC（`[startMs,duration]<word...>text`）。
pub fn parse_krc(content: &str) -> Vec<LyricLine> {
    let mut lines = Vec::new();

    for raw_line in lines_of(content) {
        let Some(captures) = krc_line_re().captures(raw_line) else {
            continue;
        };

        let time_ms = captures[1].parse::<f64>().unwrap_or(f64::INFINITY);
        let text = krc_word_re()
            .replace_all(&captures[2], "")
            .trim()
            .to_string();
        if time_ms.is_finite() && !text.is_empty() {
            lines.push(LyricLine { time_ms, text });
        }
    }

    normalize_lines(lines)
}

/// 解析标准 LRC；一行多时间戳拆成多行，`[offset:ms]` 生效。
pub fn parse_lrc(content: &str) -> Vec<LyricLine> {
    let mut lines = Vec::new();
    let mut offset_ms = 0.0;

    for raw_line in lines_of(content) {
        if let Some(captures) = lrc_offset_re().captures(raw_line) {
            let parsed = captures[1].parse::<f64>().unwrap_or(0.0);
            offset_ms = if parsed == 0.0 { 0.0 } else { parsed };
            continue;
        }

        let stamps: Vec<regex::Captures> = lrc_timestamp_re().captures_iter(raw_line).collect();
        if stamps.is_empty() {
            continue;
        }

        let text = lrc_bracket_re()
            .replace_all(raw_line, "")
            .trim()
            .to_string();
        if text.is_empty() {
            continue;
        }

        for stamp in stamps {
            let minutes = stamp[1].parse::<f64>().unwrap_or(f64::NAN);
            let seconds = stamp[2].parse::<f64>().unwrap_or(f64::NAN);
            let fraction_raw = stamp.get(3).map(|m| m.as_str()).unwrap_or("0");
            let mut fraction = fraction_raw.to_string();
            while fraction.len() < 3 {
                fraction.push('0');
            }
            fraction.truncate(3);
            let fraction_ms = fraction.parse::<f64>().unwrap_or(f64::NAN);

            let time_ms = (minutes * 60.0 + seconds) * 1000.0 + fraction_ms + offset_ms;
            if time_ms.is_finite() {
                lines.push(LyricLine {
                    time_ms: time_ms.max(0.0),
                    text: text.clone(),
                });
            }
        }
    }

    normalize_lines(lines)
}

/// 二分查找当前应高亮的歌词行下标；小于首行时间或空列表返回 -1。
pub fn find_active_lyric_index(lines: &[LyricLine], position_ms: f64) -> i64 {
    if lines.is_empty() {
        return -1;
    }

    let mut low: i64 = 0;
    let mut high: i64 = lines.len() as i64 - 1;
    let mut result: i64 = -1;

    while low <= high {
        let middle = (low + high) >> 1;
        if lines[middle as usize].time_ms <= position_ms {
            result = middle;
            low = middle + 1;
        } else {
            high = middle - 1;
        }
    }

    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_krc_and_strips_word_tags() {
        let content = "[1000,500]<0,200,0>你<200,300,0>好\n[500,500]<0,500,0>世界\n[500,500]<0,500,0>世界\n[abc]坏行";
        let lines = parse_krc(content);
        assert_eq!(
            lines,
            vec![
                LyricLine {
                    time_ms: 500.0,
                    text: "世界".to_string()
                },
                LyricLine {
                    time_ms: 1000.0,
                    text: "你好".to_string()
                },
            ]
        );
    }

    #[test]
    fn parses_lrc_with_multiple_stamps_and_offset() {
        let content =
            "[offset:500]\n[00:01.50]第一句\n[00:02][00:03.5]重复句\n[00:04]   \n[ti:标题]";
        let lines = parse_lrc(content);
        assert_eq!(
            lines,
            vec![
                LyricLine {
                    time_ms: 2000.0,
                    text: "第一句".to_string()
                },
                LyricLine {
                    time_ms: 2500.0,
                    text: "重复句".to_string()
                },
                LyricLine {
                    time_ms: 4000.0,
                    text: "重复句".to_string()
                },
            ]
        );
    }

    #[test]
    fn negative_offset_clamps_to_zero() {
        let lines = parse_lrc("[offset:-5000]\n[00:01]早");
        assert_eq!(
            lines,
            vec![LyricLine {
                time_ms: 0.0,
                text: "早".to_string()
            }]
        );
    }

    #[test]
    fn finds_active_line_by_position() {
        let lines = vec![
            LyricLine {
                time_ms: 1000.0,
                text: "a".into(),
            },
            LyricLine {
                time_ms: 2000.0,
                text: "b".into(),
            },
            LyricLine {
                time_ms: 3000.0,
                text: "c".into(),
            },
        ];
        assert_eq!(find_active_lyric_index(&lines, 999.0), -1);
        assert_eq!(find_active_lyric_index(&lines, 1000.0), 0);
        assert_eq!(find_active_lyric_index(&lines, 2500.0), 1);
        assert_eq!(find_active_lyric_index(&lines, 9999.0), 2);
        assert_eq!(find_active_lyric_index(&[], 1000.0), -1);
    }
}
