//! 迁移自 `api/util/crypto.js` 与 `api/util/util.js` 的纯加密/编码部分：
//! MD5 / SHA1 / AES-CBC(PKCS7) / 云歌单 AES 协议 / KRC 歌词解码 / MID 计算 / UUIDv4 校验。

use std::io::Read;
use std::sync::OnceLock;

use aes::cipher::{block_padding::Pkcs7, BlockDecryptMut, BlockEncryptMut, KeyIvInit};
use base64::Engine as _;
use md5::{Digest, Md5};
use num_bigint::BigUint;
use regex::Regex;
use serde_json::Value;

use crate::error::CoreError;
use crate::js::{js_string, json_stringify};

pub const LYRIC_XOR_KEY: [u8; 16] = [
    64, 71, 97, 119, 94, 50, 116, 71, 81, 54, 49, 45, 206, 210, 110, 105,
];

pub fn md5_hex(bytes: &[u8]) -> String {
    let mut hasher = Md5::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

pub fn sha1_hex(bytes: &[u8]) -> String {
    let mut hasher = sha1::Sha1::new();
    hasher.update(bytes);
    format!("{:x}", hasher.finalize())
}

fn hex_encode(bytes: &[u8]) -> String {
    let mut out = String::with_capacity(bytes.len() * 2);
    for byte in bytes {
        out.push_str(&format!("{byte:02x}"));
    }
    out
}

fn hex_decode(text: &str) -> Result<Vec<u8>, CoreError> {
    if !text.len().is_multiple_of(2) {
        return Err(CoreError::InvalidHex);
    }
    let bytes = text.as_bytes();
    let mut out = Vec::with_capacity(bytes.len() / 2);
    for pair in bytes.chunks(2) {
        let high = (pair[0] as char).to_digit(16).ok_or(CoreError::InvalidHex)?;
        let low = (pair[1] as char).to_digit(16).ok_or(CoreError::InvalidHex)?;
        out.push(((high << 4) | low) as u8);
    }
    Ok(out)
}

/// JS：`typeof data === 'object' ? JSON.stringify(data) : data`，再统一成 UTF-8 文本。
fn stringify_input(data: &Value) -> String {
    match data {
        Value::String(text) => text.clone(),
        Value::Object(_) | Value::Array(_) | Value::Null => json_stringify(data),
        other => js_string(other),
    }
}

pub fn crypto_md5(data: &Value) -> String {
    md5_hex(stringify_input(data).as_bytes())
}

pub fn crypto_sha1(data: &Value) -> String {
    sha1_hex(stringify_input(data).as_bytes())
}

fn aes_cbc_encrypt(plain: &[u8], key: &[u8], iv: &[u8]) -> Result<Vec<u8>, CoreError> {
    match key.len() {
        16 => Ok(cbc::Encryptor::<aes::Aes128>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .encrypt_padded_vec_mut::<Pkcs7>(plain)),
        24 => Ok(cbc::Encryptor::<aes::Aes192>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .encrypt_padded_vec_mut::<Pkcs7>(plain)),
        32 => Ok(cbc::Encryptor::<aes::Aes256>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .encrypt_padded_vec_mut::<Pkcs7>(plain)),
        len => Err(CoreError::UnsupportedKeyLength(len)),
    }
}

fn aes_cbc_decrypt(cipher: &[u8], key: &[u8], iv: &[u8]) -> Result<Vec<u8>, CoreError> {
    match key.len() {
        16 => cbc::Decryptor::<aes::Aes128>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .decrypt_padded_vec_mut::<Pkcs7>(cipher)
            .map_err(|error| CoreError::Crypto(error.to_string())),
        24 => cbc::Decryptor::<aes::Aes192>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .decrypt_padded_vec_mut::<Pkcs7>(cipher)
            .map_err(|error| CoreError::Crypto(error.to_string())),
        32 => cbc::Decryptor::<aes::Aes256>::new_from_slices(key, iv)
            .map_err(|error| CoreError::Crypto(error.to_string()))?
            .decrypt_padded_vec_mut::<Pkcs7>(cipher)
            .map_err(|error| CoreError::Crypto(error.to_string())),
        len => Err(CoreError::UnsupportedKeyLength(len)),
    }
}

fn parse_json_or_text(text: &str) -> Value {
    serde_json::from_str::<Value>(text).unwrap_or_else(|_| Value::String(text.to_string()))
}

/// `cryptoAesEncrypt(data, { key, iv })`：显式 key/iv 时返回 hex 密文。
pub fn crypto_aes_encrypt_with_key(data: &Value, key: &str, iv: &str) -> Result<String, CoreError> {
    let plain = stringify_input(data);
    let cipher = aes_cbc_encrypt(plain.as_bytes(), key.as_bytes(), iv.as_bytes())?;
    Ok(hex_encode(&cipher))
}

/// `cryptoAesDecrypt(data, key, iv)`：`data` 为 hex 密文；能 JSON.parse 就返回解析值，否则返回原文。
pub fn crypto_aes_decrypt_with_key(data_hex: &str, key: &str, iv: &str) -> Result<Value, CoreError> {
    let cipher = hex_decode(data_hex)?;
    let plain = aes_cbc_decrypt(&cipher, key.as_bytes(), iv.as_bytes())?;
    Ok(parse_json_or_text(&String::from_utf8_lossy(&plain)))
}

/// `playlistAesEncrypt` 的确定性版本（key 由调用方给出）：
/// `encryptKey = MD5(key)[0..16]`、`iv = MD5(key)[16..32]`，AES-CBC-PKCS7 后 Base64。
pub fn playlist_aes_encrypt_with_key(data: &Value, key: &str) -> Result<Value, CoreError> {
    let plain = stringify_input(data);
    let digest = md5_hex(key.as_bytes());
    let encrypt_key = &digest[0..16];
    let iv = &digest[16..32];
    let cipher = aes_cbc_encrypt(plain.as_bytes(), encrypt_key.as_bytes(), iv.as_bytes())?;
    let encoded = base64::engine::general_purpose::STANDARD.encode(cipher);
    Ok(serde_json::json!({ "key": key, "str": encoded }))
}

/// `playlistAesDecrypt({ key, str })`：Base64 密文解密，能 JSON.parse 就返回解析值，否则返回原文。
pub fn playlist_aes_decrypt(data_b64: &str, key: &str) -> Result<Value, CoreError> {
    let digest = md5_hex(key.as_bytes());
    let encrypt_key = &digest[0..16];
    let iv = &digest[16..32];
    let cipher = base64::engine::general_purpose::STANDARD
        .decode(data_b64)
        .map_err(|error| CoreError::Crypto(error.to_string()))?;
    let plain = aes_cbc_decrypt(&cipher, encrypt_key.as_bytes(), iv.as_bytes())?;
    Ok(parse_json_or_text(&String::from_utf8_lossy(&plain)))
}

/// `decodeLyrics`：Base64 → 跳过 4 字节文件头 → 16 字节循环 XOR → zlib 解压 → UTF-8。
/// 解码失败返回空字符串（与 JS 一致）。
pub fn decode_lyrics(input: &str) -> String {
    let Ok(bytes) = base64::engine::general_purpose::STANDARD.decode(input) else {
        return String::new();
    };
    if bytes.len() <= 4 {
        return String::new();
    }
    let krc_bytes: Vec<u8> = bytes[4..]
        .iter()
        .enumerate()
        .map(|(index, byte)| byte ^ LYRIC_XOR_KEY[index % LYRIC_XOR_KEY.len()])
        .collect();

    let mut decoder = flate2::read::ZlibDecoder::new(&krc_bytes[..]);
    let mut out = Vec::new();
    if decoder.read_to_end(&mut out).is_err() {
        return String::new();
    }
    String::from_utf8_lossy(&out).to_string()
}

/// `calculateMid`：MD5(GUID) 的 32 位 hex 当作大整数转十进制字符串。
pub fn calculate_mid(input: &str) -> String {
    let digest = md5_hex(input.as_bytes());
    BigUint::parse_bytes(digest.as_bytes(), 16)
        .map(|value| value.to_string())
        .unwrap_or_else(|| "0".to_string())
}

fn uuid_v4_re() -> &'static Regex {
    static RE: OnceLock<Regex> = OnceLock::new();
    RE.get_or_init(|| {
        Regex::new(r"(?i)^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$")
            .expect("valid uuid v4 regex")
    })
}

pub fn is_uuid_v4(value: &str) -> bool {
    uuid_v4_re().is_match(value)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn md5_and_sha1_match_known_vectors() {
        assert_eq!(md5_hex(b"abc"), "900150983cd24fb0d6963f7d28e17f72");
        assert_eq!(sha1_hex(b"abc"), "a9993e364706816aba3e25717850c26c9cd0d89d");
        assert_eq!(crypto_md5(&json!("abc")), "900150983cd24fb0d6963f7d28e17f72");
        assert_eq!(
            crypto_md5(&json!({"b": 2, "a": 1})),
            md5_hex(br#"{"b":2,"a":1}"#)
        );
    }

    #[test]
    fn aes_with_explicit_key_roundtrips_hex() {
        let key = "0123456789abcdef0123456789abcdef"; // 32 字节 → AES-256
        let iv = "abcdef0123456789";
        let cipher = crypto_aes_encrypt_with_key(&json!({"hello": "世界", "n": 1}), key, iv).unwrap();
        assert_eq!(cipher.len() % 32, 0);
        let back = crypto_aes_decrypt_with_key(&cipher, key, iv).unwrap();
        assert_eq!(back, json!({"hello": "世界", "n": 1}));
    }

    #[test]
    fn playlist_aes_roundtrips_with_derived_key_iv() {
        let data = json!({"listid": 7, "total_ver": 12, "type": 0});
        let encrypted = playlist_aes_encrypt_with_key(&data, "abc123").unwrap();
        let cipher_text = encrypted["str"].as_str().unwrap();
        let decrypted = playlist_aes_decrypt(cipher_text, "abc123").unwrap();
        assert_eq!(decrypted, data);
    }

    #[test]
    fn aes_accepts_16_24_32_byte_keys() {
        let iv = "abcdef0123456789";
        for key in [
            "0123456789abcdef",
            "0123456789abcdef01234567",
            "0123456789abcdef0123456789abcdef",
        ] {
            let cipher = crypto_aes_encrypt_with_key(&json!("payload"), key, iv).unwrap();
            let back = crypto_aes_decrypt_with_key(&cipher, key, iv).unwrap();
            assert_eq!(back, json!("payload"));
        }
    }

    #[test]
    fn decode_lyrics_roundtrips_xor_and_zlib() {
        let plain = "[1000,500]<0,200,0>你好\n";
        // 反向构造：zlib 压缩 → 前面加 4 字节头 → XOR → base64。
        let mut encoder =
            flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
        std::io::Write::write_all(&mut encoder, plain.as_bytes()).unwrap();
        let compressed = encoder.finish().unwrap();
        let mut payload = vec![0u8, 0u8, 0u8, 0u8];
        payload.extend_from_slice(&compressed);
        let body_start = 4;
        for (index, byte) in payload[body_start..].iter_mut().enumerate() {
            *byte ^= LYRIC_XOR_KEY[index % LYRIC_XOR_KEY.len()];
        }
        let encoded = base64::engine::general_purpose::STANDARD.encode(&payload);
        assert_eq!(decode_lyrics(&encoded), plain);
        assert_eq!(decode_lyrics("not-base64!!!"), "");
    }

    #[test]
    fn calculate_mid_matches_js_vector() {
        assert_eq!(calculate_mid("abc"), "191415658344158766168031473277922803570");
    }

    #[test]
    fn uuid_v4_validation() {
        assert!(is_uuid_v4("550e8400-e29b-41d4-a716-446655440000"));
        assert!(is_uuid_v4("550E8400-E29B-41D4-A716-446655440000"));
        assert!(!is_uuid_v4("550e8400-e29b-11d4-a716-446655440000"));
        assert!(!is_uuid_v4("550e8400-e29b-41d4-c716-446655440000"));
        assert!(!is_uuid_v4("nope"));
    }
}
