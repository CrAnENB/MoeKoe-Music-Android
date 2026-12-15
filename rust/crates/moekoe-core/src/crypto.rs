//! 迁移自 `api/util/crypto.js` 与 `api/util/util.js` 的纯加密/编码部分：
//! MD5 / SHA1 / AES-CBC(PKCS7) / 云歌单 AES 协议 / RSA / KRC 歌词解码 / MID 计算 /
//! UUIDv4 校验 / 随机串与 GUID。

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

/// 标准版 RSA 公钥（与 `api/util/crypto.js` 一致）。
pub const PUBLIC_RSA_KEY: &str = "-----BEGIN PUBLIC KEY-----\nMIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDIAG7QOELSYoIJvTFJhMpe1s/gbjDJX51HBNnEl5HXqTW6lQ7LC8jr9fWZTwusknp+sVGzwd40MwP6U5yDE27M/X1+UR4tvOGOqp94TJtQ1EPnWGWXngpeIW5GxoQGao1rmYWAu6oi1z9XkChrsUdC6DJE5E221wf/4WLFxwAtRQIDAQAB\n-----END PUBLIC KEY-----";
/// 概念版（lite）RSA 公钥。
pub const PUBLIC_LITE_RSA_KEY: &str = "-----BEGIN PUBLIC KEY-----\nMIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDECi0Np2UR87scwrvTr72L6oO01rBbbBPriSDFPxr3Z5syug0O24QyQO8bg27+0+4kBzTBTBOZ/WWU0WryL1JSXRTXLgFVxtzIY41Pe7lPOgsfTCn5kZcvKhYKJesKnnJDNr5/abvTGf+rHG3YRwsCHcQ08/q6ifSioBszvb3QiwIDAQAB\n-----END PUBLIC KEY-----";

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
        let high = (pair[0] as char)
            .to_digit(16)
            .ok_or(CoreError::InvalidHex)?;
        let low = (pair[1] as char)
            .to_digit(16)
            .ok_or(CoreError::InvalidHex)?;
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
pub fn crypto_aes_decrypt_with_key(
    data_hex: &str,
    key: &str,
    iv: &str,
) -> Result<Value, CoreError> {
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

/* ───────────────────────── RSA（PKCS#1 v1.5） ───────────────────────── */

struct RsaPublicKey {
    modulus: BigUint,
    exponent: BigUint,
    byte_len: usize,
}

/// 读取 DER TLV：返回 `(tag, content_start, content_end)`。
fn read_der_tlv(bytes: &[u8], offset: usize) -> Result<(u8, usize, usize), CoreError> {
    let tag = *bytes.get(offset).ok_or(CoreError::InvalidPublicKey)?;
    let first = *bytes.get(offset + 1).ok_or(CoreError::InvalidPublicKey)?;
    let (length, header_end) = if first & 0x80 == 0 {
        (first as usize, offset + 2)
    } else {
        let count = (first & 0x7f) as usize;
        if count == 0 || count > 4 {
            return Err(CoreError::InvalidPublicKey);
        }
        let mut length = 0usize;
        for index in 0..count {
            let byte = *bytes
                .get(offset + 2 + index)
                .ok_or(CoreError::InvalidPublicKey)?;
            length = (length << 8) | byte as usize;
        }
        (length, offset + 2 + count)
    };
    let content_end = header_end
        .checked_add(length)
        .ok_or(CoreError::InvalidPublicKey)?;
    if content_end > bytes.len() {
        return Err(CoreError::InvalidPublicKey);
    }
    Ok((tag, header_end, content_end))
}

fn parse_rsa_public_key(pem: &str) -> Result<RsaPublicKey, CoreError> {
    let body: String = pem
        .lines()
        .filter(|line| !line.trim_start().starts_with("-----"))
        .map(str::trim)
        .collect();
    let der = base64::engine::general_purpose::STANDARD
        .decode(body)
        .map_err(|_| CoreError::InvalidPublicKey)?;

    // 兼容两种 PEM：SubjectPublicKeyInfo（BEGIN PUBLIC KEY）与 PKCS#1 RSAPublicKey（BEGIN RSA PUBLIC KEY）。
    let (tag, sequence_start, sequence_end) = read_der_tlv(&der, 0)?;
    if tag != 0x30 || sequence_end != der.len() {
        return Err(CoreError::InvalidPublicKey);
    }
    let first_inner_tag = *der.get(sequence_start).ok_or(CoreError::InvalidPublicKey)?;
    let (key_start, key_end) = if first_inner_tag == 0x02 {
        // PKCS#1：整个 SEQUENCE 就是 RSAPublicKey。
        (sequence_start, sequence_end)
    } else {
        // SubjectPublicKeyInfo ::= SEQUENCE { algorithm SEQUENCE, subjectPublicKey BIT STRING }
        let (tag, _, algorithm_end) = read_der_tlv(&der, sequence_start)?;
        if tag != 0x30 {
            return Err(CoreError::InvalidPublicKey);
        }
        let (tag, bit_start, bit_end) = read_der_tlv(&der, algorithm_end)?;
        if tag != 0x03 || bit_start >= bit_end || der[bit_start] != 0 {
            return Err(CoreError::InvalidPublicKey);
        }

        // RSAPublicKey ::= SEQUENCE { modulus INTEGER, publicExponent INTEGER }
        let (tag, key_start, key_end) = read_der_tlv(&der, bit_start + 1)?;
        if tag != 0x30 || key_end != bit_end {
            return Err(CoreError::InvalidPublicKey);
        }
        (key_start, key_end)
    };
    let (tag, modulus_start, modulus_end) = read_der_tlv(&der, key_start)?;
    if tag != 0x02 {
        return Err(CoreError::InvalidPublicKey);
    }
    let (tag, exponent_start, exponent_end) = read_der_tlv(&der, modulus_end)?;
    if tag != 0x02 || exponent_end != key_end {
        return Err(CoreError::InvalidPublicKey);
    }

    let modulus = BigUint::from_bytes_be(&der[modulus_start..modulus_end]);
    let exponent = BigUint::from_bytes_be(&der[exponent_start..exponent_end]);
    if modulus.bits() == 0 || exponent.bits() == 0 {
        return Err(CoreError::InvalidPublicKey);
    }
    let byte_len = modulus.bits().div_ceil(8) as usize;
    Ok(RsaPublicKey {
        modulus,
        exponent,
        byte_len,
    })
}

fn rsa_public_encrypt(key: &RsaPublicKey, message: &BigUint) -> String {
    let encrypted = message.modpow(&key.exponent, &key.modulus);
    format!("{:0>width$x}", encrypted, width = key.byte_len * 2)
}

fn select_public_key(public_key: Option<&str>, is_lite: bool) -> &str {
    match public_key {
        Some(pem) if !pem.is_empty() => pem,
        _ => {
            if is_lite {
                PUBLIC_LITE_RSA_KEY
            } else {
                PUBLIC_RSA_KEY
            }
        }
    }
}

/// `cryptoRSAEncrypt(data, publicKey)`：左补零后做原始 RSA（无填充），输出定长小写 hex。
pub fn crypto_rsa_encrypt(
    data: &Value,
    public_key: Option<&str>,
    is_lite: bool,
) -> Result<String, CoreError> {
    let buffer = stringify_input(data).into_bytes();
    let key = parse_rsa_public_key(select_public_key(public_key, is_lite))?;
    if buffer.len() > key.byte_len {
        return Err(CoreError::DataTooLong);
    }

    let mut padded = vec![0u8; key.byte_len];
    padded[..buffer.len()].copy_from_slice(&buffer);
    let message = BigUint::from_bytes_be(&padded);
    Ok(rsa_public_encrypt(&key, &message))
}

fn fill_random(bytes: &mut [u8]) -> Result<(), CoreError> {
    getrandom::getrandom(bytes).map_err(|error| CoreError::Random(error.to_string()))
}

fn random_f64() -> Result<f64, CoreError> {
    let mut bytes = [0u8; 8];
    fill_random(&mut bytes)?;
    // 与 JS Math.random 一致：53 bit 精度、范围 [0, 1)
    let value = u64::from_le_bytes(bytes) >> 11;
    Ok(value as f64 / (1u64 << 53) as f64)
}

fn random_from_pool(len: usize, pool: &[u8]) -> Result<String, CoreError> {
    let mut out = String::with_capacity(len);
    for _ in 0..len {
        // JS 原实现：Math.ceil((pool.length - 1) * Math.random())
        let index = (((pool.len() - 1) as f64) * random_f64()?).ceil() as usize;
        out.push(pool[index.min(pool.len() - 1)] as char);
    }
    Ok(out)
}

/// `randomString(len = 16)`：字符池 `1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ`。
pub fn random_string(len: usize) -> Result<String, CoreError> {
    const POOL: &[u8] = b"1234567890ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    random_from_pool(len, POOL)
}

/// `randomNumber(len = 16)`：字符池 `1234567890`。
pub fn random_number(len: usize) -> Result<String, CoreError> {
    random_from_pool(len, b"1234567890")
}

fn guid_part() -> Result<String, CoreError> {
    // JS: ((65536 * (1 + Math.random())) | 0).toString(16).substring(1)
    let value = (65536.0 * (1.0 + random_f64()?)) as i64;
    Ok(format!("{value:x}").chars().skip(1).collect())
}

/// `getGuid()`：`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`（原实现随机来源，非严格 UUID v4）。
pub fn get_guid() -> Result<String, CoreError> {
    Ok(format!(
        "{}{}-{}-{}-{}-{}{}{}",
        guid_part()?,
        guid_part()?,
        guid_part()?,
        guid_part()?,
        guid_part()?,
        guid_part()?,
        guid_part()?,
        guid_part()?
    ))
}

/// `generateWebGLHash()` 的非浏览器分支：随机 uint64 十进制字符串。
/// Rust 环境没有 WebGL 上下文，浏览器真实指纹分支不在迁移范围。
pub fn generate_webgl_hash() -> Result<String, CoreError> {
    let hi = (random_f64()? * 4_294_967_295.0).floor() as u64;
    let lo = (random_f64()? * 4_294_967_295.0).floor() as u64;
    Ok(((hi << 32) | lo).to_string())
}

/// `rsaEncrypt2(data)`：RSAES-PKCS1-V1_5 加密，输出定长小写 hex。
pub fn rsa_encrypt2(data: &Value, is_lite: bool) -> Result<String, CoreError> {
    let buffer = stringify_input(data).into_bytes();
    let key = parse_rsa_public_key(select_public_key(None, is_lite))?;
    if buffer.len() + 11 > key.byte_len {
        return Err(CoreError::MessageTooLong);
    }

    let padding_len = key.byte_len - buffer.len() - 3;
    let mut encoded = Vec::with_capacity(key.byte_len);
    encoded.push(0x00);
    encoded.push(0x02);
    let mut padding = vec![0u8; padding_len];
    for byte in &mut padding {
        loop {
            fill_random(std::slice::from_mut(byte))?;
            if *byte != 0 {
                break;
            }
        }
    }
    encoded.extend_from_slice(&padding);
    encoded.push(0x00);
    encoded.extend_from_slice(&buffer);

    let message = BigUint::from_bytes_be(&encoded);
    Ok(rsa_public_encrypt(&key, &message))
}

/// `playlistAesEncrypt(data)`：随机生成 6 位小写 key，再按云歌单 AES 协议加密。
pub fn playlist_aes_encrypt(data: &Value) -> Result<Value, CoreError> {
    let key = random_string(6)?.to_lowercase();
    playlist_aes_encrypt_with_key(data, &key)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn md5_and_sha1_match_known_vectors() {
        assert_eq!(md5_hex(b"abc"), "900150983cd24fb0d6963f7d28e17f72");
        assert_eq!(sha1_hex(b"abc"), "a9993e364706816aba3e25717850c26c9cd0d89d");
        assert_eq!(
            crypto_md5(&json!("abc")),
            "900150983cd24fb0d6963f7d28e17f72"
        );
        assert_eq!(
            crypto_md5(&json!({"b": 2, "a": 1})),
            md5_hex(br#"{"b":2,"a":1}"#)
        );
    }

    #[test]
    fn aes_with_explicit_key_roundtrips_hex() {
        let key = "0123456789abcdef0123456789abcdef"; // 32 字节 → AES-256
        let iv = "abcdef0123456789";
        let cipher =
            crypto_aes_encrypt_with_key(&json!({"hello": "世界", "n": 1}), key, iv).unwrap();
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
        assert_eq!(
            calculate_mid("abc"),
            "191415658344158766168031473277922803570"
        );
    }

    #[test]
    fn uuid_v4_validation() {
        assert!(is_uuid_v4("550e8400-e29b-41d4-a716-446655440000"));
        assert!(is_uuid_v4("550E8400-E29B-41D4-A716-446655440000"));
        assert!(!is_uuid_v4("550e8400-e29b-11d4-a716-446655440000"));
        assert!(!is_uuid_v4("550e8400-e29b-41d4-c716-446655440000"));
        assert!(!is_uuid_v4("nope"));
    }

    #[test]
    fn rsa_raw_encrypt_matches_js_vectors() {
        // 已知答案来自 api/util/crypto.js 的 cryptoRSAEncrypt。
        assert_eq!(
            crypto_rsa_encrypt(&json!("hello"), None, false).unwrap(),
            "3ac06cbca358fc2c260d18af04120c33e75f1ce34f6acb94bb5b793525c18aaf90b2a936cba33ffdaddd06d59801b1535f22d9c074b764a7cfbe7a96032c4e0d0836aedbced5d275b31a8659dac38d339149ec8468911bc51aa06bcb539f8929913148c446872f46540e2c59a15e2178921a066a6d983432d37d73bc868a406d"
        );
        assert_eq!(
            crypto_rsa_encrypt(&json!("hello"), None, true).unwrap(),
            "282084cff58d2abba5a09433444ae049daa9f88ed4d79175e939e551613b5bd654b875897b54c6f998feeace203d1589953920ddaab80d00469dbbf03d3f2c29057f7d2816fd0c7040a52e59bbf9aaf48d69e6b8d2f4f1a0849c317ef3373c263d6a698c30b387c727811c9d4e1d77a242e47e09741eb885f56866af32eb4023"
        );
        assert_eq!(
            crypto_rsa_encrypt(&json!("hello"), Some(""), false).unwrap(),
            crypto_rsa_encrypt(&json!("hello"), None, false).unwrap()
        );
        assert!(matches!(
            crypto_rsa_encrypt(&json!("x".repeat(200)), None, false),
            Err(CoreError::DataTooLong)
        ));
    }

    #[test]
    fn rsa_pkcs1_pem_is_accepted_too() {
        // 从标准公钥的 SPKI DER 中抽出 RSAPublicKey SEQUENCE，改写成 PKCS#1 PEM，结果应一致。
        let body: String = PUBLIC_RSA_KEY
            .lines()
            .filter(|line| !line.trim_start().starts_with("-----"))
            .collect();
        let der = base64::engine::general_purpose::STANDARD
            .decode(body)
            .unwrap();
        let (_, sequence_start, _) = read_der_tlv(&der, 0).unwrap();
        let (_, _, algorithm_end) = read_der_tlv(&der, sequence_start).unwrap();
        let (_, bit_start, bit_end) = read_der_tlv(&der, algorithm_end).unwrap();
        let (_, _, key_end) = read_der_tlv(&der, bit_start + 1).unwrap();
        assert_eq!(key_end, bit_end);
        // BIT STRING 内容里就是完整的 RSAPublicKey SEQUENCE（含 TLV 头）。
        let pkcs1 = base64::engine::general_purpose::STANDARD.encode(&der[bit_start + 1..bit_end]);
        let pem = format!("-----BEGIN RSA PUBLIC KEY-----\n{pkcs1}\n-----END RSA PUBLIC KEY-----");
        assert_eq!(
            crypto_rsa_encrypt(&json!("hello"), Some(&pem), false).unwrap(),
            crypto_rsa_encrypt(&json!("hello"), None, false).unwrap()
        );
    }

    #[test]
    fn rsa_pkcs1_v15_produces_fixed_length_hex() {
        let cipher = rsa_encrypt2(&json!("hello"), false).unwrap();
        assert_eq!(cipher.len(), 256);
        assert!(cipher
            .bytes()
            .all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f')));
        assert_ne!(
            cipher,
            crypto_rsa_encrypt(&json!("hello"), None, false).unwrap()
        );
    }

    #[test]
    fn random_helpers_match_shapes() {
        let text = random_string(16).unwrap();
        assert_eq!(text.len(), 16);
        assert!(text
            .chars()
            .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit()));
        let digits = random_number(6).unwrap();
        assert_eq!(digits.len(), 6);
        assert!(digits.chars().all(|c| c.is_ascii_digit()));
        assert!(random_string(0).unwrap().is_empty());

        let guid = get_guid().unwrap();
        let parts: Vec<&str> = guid.split('-').collect();
        assert_eq!(
            parts.iter().map(|part| part.len()).collect::<Vec<_>>(),
            vec![8, 4, 4, 4, 12]
        );
        assert!(guid.chars().all(|c| c == '-' || c.is_ascii_hexdigit()));
        assert!(guid.chars().all(|c| !c.is_ascii_uppercase()));
        assert!(generate_webgl_hash().unwrap().parse::<u64>().is_ok());

        let encrypted = playlist_aes_encrypt(&json!({"listid": 7})).unwrap();
        let key = encrypted["key"].as_str().unwrap();
        assert_eq!(key.len(), 6);
        assert!(key
            .chars()
            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit()));
        let decrypted = playlist_aes_decrypt(encrypted["str"].as_str().unwrap(), key).unwrap();
        assert_eq!(decrypted, json!({"listid": 7}));
    }
}
