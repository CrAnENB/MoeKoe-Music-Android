//! MoeKoe Music 移动端纯逻辑核心（Rust 迁移版）。
//!
//! 模块与 TypeScript / JavaScript 原实现一一对应，行为约束见各模块文档与
//! `scripts/rust-parity.mjs` 的差分测试（同一批用例分别跑 JS 原实现与 Rust CLI）。

pub mod api_parse;
pub mod crypto;
pub mod error;
pub mod format;
pub mod history;
pub mod js;
pub mod lyrics;
pub mod playlist;
pub mod quality;
pub mod sign;
pub mod web_url;
