//! 核心库统一错误类型。

use thiserror::Error;

#[derive(Debug, Error)]
pub enum CoreError {
    #[error("invalid hex input")]
    InvalidHex,
    #[error("invalid base64 input: {0}")]
    InvalidBase64(String),
    #[error("unsupported AES key length: {0}")]
    UnsupportedKeyLength(usize),
    #[error("crypto error: {0}")]
    Crypto(String),
}

impl From<CoreError> for String {
    fn from(error: CoreError) -> Self {
        error.to_string()
    }
}
