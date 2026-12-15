//! `moekoe-rs`：Rust 核心库的命令行入口，供差分测试与脚本调用。
//!
//! 用法：`moekoe-rs call <module.fn> [json-args]`，参数缺省时从 stdin 读 JSON 数组。
//! 例：`moekoe-rs call webUrl.isTrustedUrl '["https://www.kugou.com/x"]'`

use std::io::Read;
use std::process::ExitCode;

use moekoe_core::{
    api_parse, crypto, format, history, js, lyrics, playlist, quality, sign, web_url,
};
use serde_json::{json, Value};

fn arg(args: &[Value], index: usize) -> Result<&Value, String> {
    args.get(index)
        .ok_or_else(|| format!("missing argument {index}"))
}

fn arg_str(args: &[Value], index: usize) -> Result<&str, String> {
    arg(args, index)?
        .as_str()
        .ok_or_else(|| format!("argument {index} must be a string"))
}

fn arg_opt_str(args: &[Value], index: usize) -> Result<Option<&str>, String> {
    match arg(args, index)? {
        Value::Null => Ok(None),
        Value::String(text) => Ok(Some(text.as_str())),
        _ => Err(format!("argument {index} must be a string or null")),
    }
}

fn arg_f64(args: &[Value], index: usize) -> Result<f64, String> {
    arg(args, index)?
        .as_f64()
        .ok_or_else(|| format!("argument {index} must be a number"))
}

fn arg_bool(args: &[Value], index: usize) -> Result<bool, String> {
    arg(args, index)?
        .as_bool()
        .ok_or_else(|| format!("argument {index} must be a boolean"))
}

fn arg_opt(args: &[Value], index: usize) -> Option<&Value> {
    args.get(index)
}

fn arg_vec<T: serde::de::DeserializeOwned>(args: &[Value], index: usize) -> Result<Vec<T>, String> {
    serde_json::from_value(arg(args, index)?.clone()).map_err(|error| error.to_string())
}

fn dispatch(name: &str, args: &[Value]) -> Result<Value, String> {
    match name {
        "js.trim" => Ok(Value::String(js::js_trim(arg_str(args, 0)?).to_string())),
        "js.number" => Ok(js::number_to_json(js::js_number(arg(args, 0)?))),
        "js.numberString" => Ok(Value::String(js::js_number_string(arg_f64(args, 0)?))),
        "js.toFixed" => {
            let digits = arg(args, 1)?
                .as_u64()
                .ok_or_else(|| "argument 1 must be a non-negative integer".to_string())?
                as usize;
            if digits > 100 {
                return Err("argument 1 must be between 0 and 100".to_string());
            }
            Ok(Value::String(js::js_to_fixed(arg_f64(args, 0)?, digits)))
        }
        "js.jsonStringify" => Ok(Value::String(js::json_stringify(arg(args, 0)?))),

        "format.sizedImage" => {
            let url = arg_opt_str(args, 0)?;
            let size = arg_f64(args, 1)?;
            Ok(match format::sized_image(url, size) {
                Some(value) => Value::String(value),
                None => Value::Null,
            })
        }
        "format.normalizeDurationMs" => Ok(json!(format::normalize_duration_ms(arg(args, 0)?))),
        "format.formatClock" => Ok(Value::String(format::format_clock(arg_f64(args, 0)?))),
        "format.formatPlayCount" => Ok(Value::String(format::format_play_count(arg(args, 0)?))),
        "format.splitArtistTitle" => {
            let (artist, title) = format::split_artist_title(arg_str(args, 0)?);
            Ok(json!({ "artist": artist, "title": title }))
        }
        "format.stripEmTags" => Ok(Value::String(format::strip_em_tags(arg_str(args, 0)?))),

        "apiParse.pickText" => Ok(Value::String(api_parse::pick_text(args))),
        "apiParse.pickStringLike" => Ok(Value::String(api_parse::pick_string_like(args))),
        "apiParse.pickNumber" => Ok(json!(api_parse::pick_number(args))),
        "apiParse.detectAudioQuality" => Ok(match api_parse::detect_audio_quality(arg(args, 0)?) {
            Some(quality) => json!(quality),
            None => Value::Null,
        }),

        "webUrl.readHost" => Ok(Value::String(web_url::read_host(arg_str(args, 0)?))),
        "webUrl.isTrustedUrl" => Ok(Value::Bool(web_url::is_trusted_url(arg_str(args, 0)?))),

        "quality.isAudioQuality" => Ok(Value::Bool(quality::is_audio_quality(arg(args, 0)?))),
        "quality.getQualityLabel" => {
            Ok(Value::String(quality::get_quality_label(arg_str(args, 0)?)))
        }
        "quality.getQualityTag" => Ok(Value::String(quality::get_quality_tag(arg_str(args, 0)?))),
        "quality.qualityChain" => Ok(json!(quality::quality_chain(arg_str(args, 0)?))),
        "quality.constants" => Ok(quality::constants_snapshot()),

        "lyrics.parseKrc" => serde_json::to_value(lyrics::parse_krc(arg_str(args, 0)?))
            .map_err(|error| error.to_string()),
        "lyrics.parseLrc" => serde_json::to_value(lyrics::parse_lrc(arg_str(args, 0)?))
            .map_err(|error| error.to_string()),
        "lyrics.findActiveLyricIndex" => {
            let lines: Vec<lyrics::LyricLine> = arg_vec(args, 0)?;
            Ok(json!(lyrics::find_active_lyric_index(
                &lines,
                arg_f64(args, 1)?
            )))
        }

        "history.search.read" => Ok(json!(history::search_history_read(arg_opt_str(args, 0)?))),
        "history.search.add" => {
            let current: Vec<String> = arg_vec(args, 0)?;
            Ok(json!(history::search_history_add(
                &current,
                arg_str(args, 1)?
            )))
        }
        "history.search.remove" => {
            let current: Vec<String> = arg_vec(args, 0)?;
            Ok(json!(history::search_history_remove(
                &current,
                arg_str(args, 1)?
            )))
        }
        "history.play.read" => Ok(json!(history::play_history_read(arg_opt_str(args, 0)?))),
        "history.play.record" => {
            let current: Vec<Value> = arg_vec(args, 0)?;
            Ok(json!(history::play_history_record(&current, arg(args, 1)?)))
        }

        "playlist.updateData" => Ok(playlist::playlist_update_data(arg(args, 0)?)),
        "playlist.delData" => Ok(playlist::playlist_del_data(arg(args, 0)?)),

        "sign.signatureWebParams" => Ok(Value::String(sign::signature_web_params(
            arg(args, 0)?,
            arg_opt_str(args, 1)?,
        ))),
        "sign.signatureAndroidParams" => Ok(Value::String(sign::signature_android_params(
            arg(args, 0)?,
            arg_opt_str(args, 1)?,
            arg_bool(args, 2)?,
        ))),
        "sign.signatureAndroidParamsBytes" => {
            Ok(Value::String(sign::signature_android_params_bytes(
                arg(args, 0)?,
                &arg_vec::<u8>(args, 1)?,
                arg_bool(args, 2)?,
            )))
        }
        "sign.signatureConceptAndroidParams" => Ok(Value::String(
            sign::signature_concept_android_params(arg(args, 0)?, arg_opt_str(args, 1)?),
        )),
        "sign.signatureRegisterParams" => Ok(Value::String(sign::signature_register_params(arg(
            args, 0,
        )?))),
        "sign.signParams" => Ok(Value::String(sign::sign_params(
            arg(args, 0)?,
            arg_opt_str(args, 1)?,
        ))),
        "sign.signKey" => Ok(Value::String(sign::sign_key(
            arg_str(args, 0)?,
            arg_str(args, 1)?,
            arg_opt(args, 2),
            arg_opt(args, 3),
            arg_bool(args, 4)?,
        ))),
        "sign.signCloudKey" => Ok(Value::String(sign::sign_cloud_key(
            arg_str(args, 0)?,
            arg_str(args, 1)?,
        ))),
        "sign.signParamsKey" => Ok(Value::String(sign::sign_params_key(
            arg(args, 0)?,
            arg_opt(args, 1),
            arg_opt(args, 2),
            arg_bool(args, 3)?,
        ))),

        "crypto.md5" => Ok(Value::String(crypto::crypto_md5(arg(args, 0)?))),
        "crypto.sha1" => Ok(Value::String(crypto::crypto_sha1(arg(args, 0)?))),
        "crypto.aesEncryptWithKey" => Ok(Value::String(crypto::crypto_aes_encrypt_with_key(
            arg(args, 0)?,
            arg_str(args, 1)?,
            arg_str(args, 2)?,
        )?)),
        "crypto.aesDecryptWithKey" => Ok(crypto::crypto_aes_decrypt_with_key(
            arg_str(args, 0)?,
            arg_str(args, 1)?,
            arg_str(args, 2)?,
        )?),
        "crypto.playlistAesEncryptWithKey" => Ok(crypto::playlist_aes_encrypt_with_key(
            arg(args, 0)?,
            arg_str(args, 1)?,
        )?),
        "crypto.playlistAesDecrypt" => Ok(crypto::playlist_aes_decrypt(
            arg_str(args, 0)?,
            arg_str(args, 1)?,
        )?),
        "crypto.decodeLyrics" => Ok(Value::String(crypto::decode_lyrics(arg_str(args, 0)?))),
        "crypto.calculateMid" => Ok(Value::String(crypto::calculate_mid(arg_str(args, 0)?))),
        "crypto.isUUIDv4" => Ok(Value::Bool(crypto::is_uuid_v4(arg_str(args, 0)?))),
        "crypto.rsaEncrypt" => Ok(Value::String(crypto::crypto_rsa_encrypt(
            arg(args, 0)?,
            arg_opt_str(args, 1)?,
            arg_bool(args, 2)?,
        )?)),
        "crypto.rsaEncrypt2" => Ok(Value::String(crypto::rsa_encrypt2(
            arg(args, 0)?,
            arg_bool(args, 1)?,
        )?)),
        "crypto.playlistAesEncrypt" => Ok(crypto::playlist_aes_encrypt(arg(args, 0)?)?),
        "crypto.randomString" => {
            let len = match args.first() {
                Some(value) => value
                    .as_u64()
                    .ok_or_else(|| "argument 0 must be a non-negative integer".to_string())?
                    as usize,
                None => 16,
            };
            Ok(Value::String(crypto::random_string(len)?))
        }
        "crypto.randomNumber" => {
            let len = match args.first() {
                Some(value) => value
                    .as_u64()
                    .ok_or_else(|| "argument 0 must be a non-negative integer".to_string())?
                    as usize,
                None => 16,
            };
            Ok(Value::String(crypto::random_number(len)?))
        }
        "crypto.getGuid" => Ok(Value::String(crypto::get_guid()?)),
        "crypto.generateWebGLHash" => Ok(Value::String(crypto::generate_webgl_hash()?)),

        other => Err(format!("unknown function: {other}")),
    }
}

fn read_input(inline: Option<String>) -> Result<String, String> {
    match inline {
        Some(raw) => Ok(raw),
        None => {
            let mut buffer = String::new();
            std::io::stdin()
                .read_to_string(&mut buffer)
                .map_err(|error| error.to_string())?;
            Ok(buffer)
        }
    }
}

fn main() -> ExitCode {
    let mut iter = std::env::args().skip(1);
    let Some(first) = iter.next() else {
        eprintln!("usage: moekoe-rs call <module.fn> [json-args]");
        return ExitCode::from(2);
    };

    let (name, inline_json) = if first == "call" {
        let Some(name) = iter.next() else {
            eprintln!("usage: moekoe-rs call <module.fn> [json-args]");
            return ExitCode::from(2);
        };
        (name, iter.next())
    } else {
        (first, iter.next())
    };

    let input = match read_input(inline_json) {
        Ok(value) => value,
        Err(error) => {
            eprintln!("error: {error}");
            return ExitCode::from(1);
        }
    };

    let args: Vec<Value> = if input.trim().is_empty() {
        Vec::new()
    } else {
        match serde_json::from_str(&input) {
            Ok(Value::Array(items)) => items,
            Ok(_) => {
                eprintln!("error: arguments must be a JSON array");
                return ExitCode::from(1);
            }
            Err(error) => {
                eprintln!("error: invalid JSON arguments: {error}");
                return ExitCode::from(1);
            }
        }
    };

    match dispatch(&name, &args) {
        Ok(value) => {
            println!(
                "{}",
                serde_json::to_string(&value).unwrap_or_else(|_| "null".to_string())
            );
            ExitCode::SUCCESS
        }
        Err(error) => {
            eprintln!("error: {error}");
            ExitCode::from(1)
        }
    }
}
