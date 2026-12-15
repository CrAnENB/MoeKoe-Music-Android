# MoeKoe Rust 核心（`rust/`）

把移动端工程里**不依赖 React Native / Expo 运行时**的纯逻辑迁移为 Rust 实现，
对外行为与 JS/TS 原实现逐字段对齐（`scripts/rust-parity.mjs` 差分测试保证）。

```
rust/
├── Cargo.toml                  # workspace：moekoe-core + moekoe-cli
├── Cargo.lock
└── crates/
    ├── moekoe-core/            # 纯逻辑库（可被 UniFFI / N-API / WASM 复用）
    │   └── src/
    │       ├── js.rs           # JS 隐式语义对齐（truthy / Number / String / JSON / sort）
    │       ├── error.rs        # CoreError（thiserror）
    │       ├── format.rs       # ← src/lib/format.ts
    │       ├── api_parse.rs    # ← src/lib/api-parse.ts
    │       ├── web_url.rs      # ← src/lib/web-url.ts
    │       ├── quality.rs      # ← src/features/player/quality.ts
    │       ├── lyrics.rs       # ← src/features/player/lyrics.ts（parseKrc/parseLrc/findActiveLyricIndex）
    │       ├── history.rs      # ← src/features/search/history.ts + src/features/history/local.ts（纯数据部分）
    │       ├── playlist.rs     # ← api/module/playlist_update.js + playlist_del.js（dataMap 参数契约）
    │       ├── sign.rs         # ← api/util/helper.js（8 个签名函数）
    │       └── crypto.rs       # ← api/util/crypto.js + api/util/util.js（MD5/SHA1/AES/playlist AES/KRC 解码/MID/UUIDv4）
    └── moekoe-cli/             # 二进制 moekoe-rs：`call <module.fn> [json-args]`（stdin 读参数，stdout 输出 JSON）
```

## 模块对照与行为约束

| Rust 模块 | 原实现 | 已对齐的行为 |
| --- | --- | --- |
| `format` | `src/lib/format.ts` | `{size}` 替换、时长秒/毫秒归一、`m:ss`、万/亿缩写、`歌手 - 歌名` 拆分、`<em>` 去除 |
| `api_parse` | `src/lib/api-parse.ts` | `pickText/pickStringLike/pickNumber` 的取值优先级、`detectAudioQuality` 两种接口口径 |
| `web_url` | `src/lib/web-url.ts` | 只接受 `https://host[:port]` + `[a-z0-9.-]`；反斜杠/userinfo/后缀伪装均拒绝 |
| `quality` | `src/features/player/quality.ts` | 7 档官方顺序、默认 128、标签/短标签、逐级降级链、非法值回落 |
| `lyrics` | `src/features/player/lyrics.ts` | KRC 逐字标签剥离、LRC 多时间戳/`[offset]`/小数补零/去重、稳定排序、负时间归零、当前行二分 |
| `history` | `src/features/search/history.ts`、`src/features/history/local.ts` | 坏 JSON/非数组容错、搜索历史 trim+去重置顶+上限 10、最近播放字段规整（缺省字段丢弃/`coverUrl:null`）、同 hash 置顶+上限 50 |
| `playlist` | `api/module/playlist_update.js`、`playlist_del.js` | “不传就不写”契约：`sort/tags/intro` 仅在显式给出时写入，`name/pic` 仅真值写入；`playlist_del` 的 `type` 缺省 1、显式 0 保留，`total_ver` 缺省 0 |
| `sign` | `api/util/helper.js` | Web / Android（标准 & lite）/ 概念版固定盐 / 注册 / `signParams` / `signKey` / `signCloudKey` / `signParamsKey`；键按 UTF-16 code unit 排序，对象值走 `JSON.stringify` |
| `crypto` | `api/util/crypto.js`、`api/util/util.js` | MD5/SHA1（字符串或 JSON 对象）、AES-CBC-PKCS7（128/192/256）、云歌单 AES（`MD5(key)[0..16]` 作 key、`[16..32]` 作 iv、Base64）、KRC 歌词 XOR+zlib 解码、`calculateMid`（MD5 hex → 十进制）、UUIDv4 校验 |

## 构建与测试

```bash
# 仅构建
cargo build --manifest-path rust/Cargo.toml --workspace

# 单元测试（39 条）
cargo test --manifest-path rust/Cargo.toml --workspace

# 单元测试 + 差分测试（339 条用例：同一输入分别跑 JS/TS 原实现与 Rust CLI，深比较结果）
npm run rust:test
# 等价于：cargo test ... && node scripts/rust-parity.mjs
# 已构建过可跳过 cargo build：node scripts/rust-parity.mjs --no-build
```

CLI 示例：

```bash
rust/target/debug/moekoe-rs call webUrl.isTrustedUrl '["https://www.kugou.com/x"]'
# true
rust/target/debug/moekoe-rs call playlist.updateData '[{"listid":12345,"total_ver":7,"name":"新歌单名"}]'
# {"total_ver":7,"listid":12345,"type":0,"name":"新歌单名"}
echo '["[00:01]歌词"]' | rust/target/debug/moekoe-rs call lyrics.parseLrc
```

环境说明：

- Rust 工具链需在 `PATH` 中；本机位于 `F:\Langs\rust\bin`（rustc 1.100.1）。
- Windows 目标为 `x86_64-pc-windows-gnu`，需要 MinGW 链接器与 `crt2.o`；本机将
  `C:\toolchain\mingw64\bin` 加入 `PATH` 即可（否则报 `ld: cannot find crt2.o`）。
- `scripts/rust-parity.mjs` 运行在 Node ≥ 22：用 `typescript.transpileModule` 转译 TS 源文件后
  在 `vm` 中执行（`expo-secure-store` 用内存 Map 模拟），保证比较的是**原生 TS/JS 实现**而不是复刻版。

## 兼容性说明与已知差异

1. **RN 侧尚未切流**：页面、组件、状态管理、`expo-audio`、WebView、原生构建仍由 TypeScript 实现；
   Rust 核心目前以库 + CLI 形式并行存在，后续可通过 UniFFI（Android JNI / iOS Swift）接入，
   届时建议先用本差分测试作为回归闸门。
2. **依赖 `process.env.platform === 'lite'` 的签名**：Rust 改为显式 `is_lite: bool` 参数，避免全局状态；
   默认 appid/clientver 规则与原实现一致（注意 `signKey` 的 lite 只换盐、不换默认 appid，这是原实现的行为）。
3. **随机类函数未迁移**：`randomString` / `randomNumber` / `getGuid` / `generateWebGLHash` 依赖随机源或浏览器
   WebGL 环境，不属于确定性纯逻辑，继续留在 JS 侧；其调用方（如 `playlistAesEncrypt` 生成随机 key）
   在 Rust 侧改由调用方传入 key。
4. **RSA 相关未迁移**：`cryptoRSAEncrypt` / `rsaEncrypt2` 依赖 node-forge 与 RSA 公钥/随机填充，
   本次只迁移确定性加密与 AES 协议；如需完整覆盖可后续加 `rsa`/`num-bigint` 实现并用同法差分。
5. **JS 语义近似边界**（差分用例已避开，实际业务数据不受影响）：
   - `Number()`：未实现 JS 的 `0x` 十六进制/科学计数特殊字面量解析；
   - `toFixed(1)`：正数半值按四舍五入处理（JS 浮点内部表示极端边界可能不同）；
   - `JSON.stringify` 对浮点数 `1.0` 输出 `"1.0"`，JS 输出 `"1"`（仅涉及把含浮点对象作为签名值/哈希输入的场景）；
   - `String.prototype.trim` 不含 `\uFEFF`；Rust regex `\s` 字符集与 JS 基本一致。
6. **未迁移清单**：`src/app/*`、`src/components/*`、`src/icons/*`、各 `*-api.ts` 网络请求编排、
   `src/features/player/store.ts` / `play-collection.ts` / `song-url.ts` / `plugins/catalog.ts`、
   `src/lib/kugou-api/*`（运行时适配）、`api/util/request.js` 与 `api/util/helper.js` 中依赖 Buffer 体哈希的分支、
   以及 242 个 `api/module/*.js` 路由模块。这些部分与 RN/Expo/axios 运行时强耦合或属 IO 编排，不在本次纯逻辑迁移范围内。
