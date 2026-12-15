#!/usr/bin/env node
/**
 * Rust 迁移差分测试：同一批用例分别跑 JS/TS 原实现与 Rust CLI（moekoe-rs），逐字段深比较。
 *
 * 覆盖：format / api-parse / web-url / quality / lyrics / search+play history /
 *      playlist_update+del 参数契约 / 请求签名 / 加解密与歌词解码。
 *
 *   node scripts/rust-parity.mjs [--no-build]
 *
 * 前置：cargo 在 PATH 中（本机为 F:\Langs\rust\bin，Windows 链接还需 MinGW：
 *       C:\toolchain\mingw64\bin）。脚本默认先 cargo build，可通过 --no-build 跳过。
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import zlib from 'node:zlib';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';

import ts from 'typescript';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const require = createRequire(pathToFileURL(path.join(ROOT, 'package.json')));

const noBuild = process.argv.includes('--no-build');
const BIN = path.join(
  ROOT,
  'rust',
  'target',
  'debug',
  process.platform === 'win32' ? 'moekoe-rs.exe' : 'moekoe-rs'
);

if (!noBuild) {
  const build = spawnSync(
    'cargo',
    ['build', '--manifest-path', path.join(ROOT, 'rust', 'Cargo.toml'), '-p', 'moekoe-cli'],
    { stdio: 'inherit' }
  );
  if (build.status !== 0) {
    console.error('cargo build 失败，无法继续差分测试');
    process.exit(1);
  }
}

if (!fs.existsSync(BIN)) {
  console.error(`找不到 Rust CLI：${BIN}（先运行 cargo build）`);
  process.exit(1);
}

/* ───────────────────────── 通用工具 ───────────────────────── */

let pass = 0;
let fail = 0;
const failures = [];

function normalize(value) {
  if (value === undefined) return null;
  return JSON.parse(JSON.stringify(value));
}

function rustCall(fn, args) {
  const result = spawnSync(BIN, ['call', fn], {
    input: JSON.stringify(args),
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    throw new Error(`moekoe-rs ${fn} 退出码 ${result.status}: ${(result.stderr || '').trim()}`);
  }
  const stdout = (result.stdout || '').trim();
  if (!stdout) return null;
  try {
    return JSON.parse(stdout);
  } catch (error) {
    throw new Error(`moekoe-rs ${fn} 输出不是合法 JSON: ${stdout}\n${error.message}`);
  }
}

async function compare(label, jsRunner, rustFn, rustArgs) {
  try {
    const jsResult = normalize(await jsRunner());
    const rustResult = normalize(rustCall(rustFn, rustArgs));
    assert.deepStrictEqual(rustResult, jsResult);
    pass += 1;
    console.log(`PASS  ${label}`);
  } catch (error) {
    fail += 1;
    failures.push({ label, message: error.message });
    console.log(`FAIL  ${label}\n      ${String(error.message).split('\n').slice(0, 8).join('\n      ')}`);
  }
}

/** 非确定性输出（随机/GUID 等）只校验形状与约束。 */
async function check(label, runner) {
  try {
    await runner();
    pass += 1;
    console.log(`PASS  ${label}`);
  } catch (error) {
    fail += 1;
    failures.push({ label, message: error.message });
    console.log(`FAIL  ${label}\n      ${String(error.message).split('\n').slice(0, 8).join('\n      ')}`);
  }
}

/** 用 typescript 转译 TS 源码成 CJS，在 vm 里按需注入 require mock。 */
function loadTsModule(relativeFile, mocks = {}) {
  const file = path.join(ROOT, relativeFile);
  const source = fs.readFileSync(file, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
    fileName: file,
  });
  const module = { exports: {} };
  const sandbox = {
    module,
    exports: module.exports,
    console,
    Buffer,
    process,
    URL,
    TextEncoder,
    TextDecoder,
    require: (id) => {
      if (Object.prototype.hasOwnProperty.call(mocks, id)) return mocks[id];
      throw new Error(`unexpected require('${id}') in ${relativeFile}`);
    },
  };
  vm.runInNewContext(outputText, sandbox, { filename: file });
  return module.exports;
}

/** 与 scripts/selftest.mjs 同样的方式加载 api/module/*.js，并捕获参数。 */
function loadApiModule(relativeFile, overrides = {}) {
  const file = path.join(ROOT, 'api', relativeFile);
  const code = fs.readFileSync(file, 'utf8');
  const sandbox = {
    module: { exports: {} },
    Number,
    Date,
    Buffer,
    console,
    require: () =>
      new Proxy(
        {},
        {
          get: (_target, key) => {
            if (Object.prototype.hasOwnProperty.call(overrides, key)) return overrides[key];
            return () => 'MOCK';
          },
        }
      ),
  };
  vm.runInNewContext(code, sandbox, { filename: file });
  return sandbox.module.exports;
}

async function main() {
  /* ───────────────────────── JS 隐式语义（rust js.rs） ───────────────────────── */
  console.log('\n── js（JS 隐式语义对齐）──');

  for (const value of [
    '  abc  ',
    '\uFEFF\u00A0abc\uFEFF',
    '\u0085abc\u0085',
    '\t\n\r\u2028\u2029abc\u3000',
    '',
    ' ',
  ]) {
    await compare(
      `js.trim(${JSON.stringify(value)})`,
      () => value.trim(),
      'js.trim',
      [value]
    );
  }

  const numberInputs = [
    '',
    '  ',
    '12.5',
    '0x10',
    '0XfF',
    '0b11',
    '0B101',
    '0o10',
    '0O7',
    '-0x10',
    '+0x10',
    '0x',
    '0b2',
    'inf',
    'Infinity',
    '-Infinity',
    '+Infinity',
    'NaN',
    '1e3',
    '1E-2',
    '.5',
    '5.',
    '+.5',
    '-.5',
    '1_000',
    '  12  ',
    '\uFEFF12',
    '0x1fffffffffffffffff',
    '1e400',
    '-0',
    0,
    1.5,
    -3,
    true,
    false,
    null,
    [],
    [5],
    [1, 2],
    { a: 1 },
  ];
  for (const value of numberInputs) {
    await compare(
      `js.number(${JSON.stringify(value)})`,
      () => {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
      },
      'js.number',
      [value]
    );
  }

  const numberValues = [
    0,
    -0,
    1,
    150,
    0.1,
    0.15,
    1.25,
    1e21,
    1e-7,
    1e-6,
    123456789012345680000,
    123.45,
    1.2345678901234568e20,
    5e-324,
    1.7976931348623157e308,
    -1e-7,
    1e20,
    9.999999999999999e20,
    -123.456,
  ];
  for (const value of numberValues) {
    await compare(
      `js.numberString(${JSON.stringify(value)})`,
      () => String(value),
      'js.numberString',
      [value]
    );
  }

  const toFixedCases = [
    [0.15, 1],
    [1.25, 1],
    [-1.25, 1],
    [2.5, 0],
    [1.005, 2],
    [0.05, 1],
    [-0.05, 1],
    [-0.04, 1],
    [9.99, 1],
    [12345 / 10000, 1],
    [1e21, 2],
    [0, 2],
    [123.456, 2],
    [0.9999, 3],
    [1.15, 1],
    [2.675, 2],
    [999.95, 1],
    [-0.0, 1],
    [0.1, 20],
    [0.1, 100],
    [1.25, 20],
    [1e-7, 3],
  ];
  for (const [value, digits] of toFixedCases) {
    await compare(
      `js.toFixed(${value}, ${digits})`,
      () => value.toFixed(digits),
      'js.toFixed',
      [value, digits]
    );
  }

  const stringifyCases = [
    null,
    true,
    false,
    0,
    -0,
    1,
    1.5,
    1e21,
    1e-7,
    123456789012345680000,
    'plain',
    'line\nquote"slash\\tab\t',
    '中文\u2028\u2029',
    [1, 2.5, null, 'a'],
    { a: 1, b: 0.15, c: 1e21, d: 1e-7, e: [1, 2.5] },
    { b: 1, 2: 'two', a: 2, 1: 'one', '01': 'leading', '4294967295': 'max' },
    { nested: { x: [true, null, { y: 'z' }] } },
  ];
  for (const value of stringifyCases) {
    await compare(
      `js.jsonStringify(${JSON.stringify(value).slice(0, 50)})`,
      () => JSON.stringify(value),
      'js.jsonStringify',
      [value]
    );
  }

  /* ───────────────────────── format.ts ───────────────────────── */
  const fmt = loadTsModule('src/lib/format.ts');
  console.log('\n── format（src/lib/format.ts）──');

  for (const [url, size] of [
    ['https://img/{size}/a.jpg', 300],
    ['https://img/a.jpg', 150],
    ['   ', 300],
    ['', 300],
    [null, 300],
    ['https://img/{size}/{size}.jpg', 640.5],
  ]) {
    await compare(
      `format.sizedImage(${JSON.stringify(url)}, ${size})`,
      () => fmt.sizedImage(url, size),
      'format.sizedImage',
      [url, size]
    );
  }

  for (const value of [
    215,
    '215',
    215000,
    0,
    -5,
    9999,
    10000,
    'abc',
    null,
    true,
    1.2345,
    ' 12.5 ',
    '',
    '214.999',
  ]) {
    await compare(
      `format.normalizeDurationMs(${JSON.stringify(value)})`,
      () => fmt.normalizeDurationMs(value),
      'format.normalizeDurationMs',
      [value]
    );
  }

  for (const ms of [0, 59999, 60000, 65000, 3599999, -1000, 1234567.8]) {
    await compare(
      `format.formatClock(${ms})`,
      () => fmt.formatClock(ms),
      'format.formatClock',
      [ms]
    );
  }

  for (const value of [0, -1, 1, 999, 9999, 12345, 9999999, 250000000, '12345', 'abc', null, true, '']) {
    await compare(
      `format.formatPlayCount(${JSON.stringify(value)})`,
      () => fmt.formatPlayCount(value),
      'format.formatPlayCount',
      [value]
    );
  }

  for (const value of [
    '周杰伦 - 晴天',
    'a - b - c',
    '  only title  ',
    ' - ',
    'a -  b ',
    '',
    '歌手 - ',
    ' - 歌名',
  ]) {
    await compare(
      `format.splitArtistTitle(${JSON.stringify(value)})`,
      () => fmt.splitArtistTitle(value),
      'format.splitArtistTitle',
      [value]
    );
  }

  for (const value of ['<em>周杰伦</em> - 晴天', '  <em>abc</em>  ', '', '<EM>x</EM>', '<em></em>', 'a<em>b</em>c']) {
    await compare(
      `format.stripEmTags(${JSON.stringify(value)})`,
      () => fmt.stripEmTags(value),
      'format.stripEmTags',
      [value]
    );
  }

  /* ───────────────────────── api-parse.ts ───────────────────────── */
  const apiParse = loadTsModule('src/lib/api-parse.ts');
  console.log('\n── api-parse（src/lib/api-parse.ts）──');

  for (const args of [
    ['', '  ', ' x ', 'y'],
    [null, 1, {}, 'z'],
    [],
    ['   ', null],
    ['  a  '],
  ]) {
    await compare(
      `apiParse.pickText(${JSON.stringify(args)})`,
      () => apiParse.pickText(...args),
      'apiParse.pickText',
      args
    );
  }

  for (const args of [
    ['', 0, 12, 'y'],
    [null, true, 0, ''],
    [12.5],
    ['  '],
    [0, '  ', ' v '],
    [],
  ]) {
    await compare(
      `apiParse.pickStringLike(${JSON.stringify(args)})`,
      () => apiParse.pickStringLike(...args),
      'apiParse.pickStringLike',
      args
    );
  }

  for (const args of [['abc', ' 7.5 ', 9], ['', '3'], [null, true, {}], [42], [], ['  ']]) {
    await compare(
      `apiParse.pickNumber(${JSON.stringify(args)})`,
      () => apiParse.pickNumber(...args),
      'apiParse.pickNumber',
      args
    );
  }

  for (const record of [
    { relate_goods: [1, 2, 3] },
    { relate_goods: [1, 2] },
    { relate_goods: [1] },
    { relate_goods: '123' },
    { SQFileHash: 'abc' },
    { sqhash: '  ' },
    { hash_flac: 'z' },
    { HQFileHash: 'q' },
    { hash_320: 'h' },
    { relate_goods: [1], HQFileHash: ' ' },
    {},
  ]) {
    await compare(
      `apiParse.detectAudioQuality(${JSON.stringify(record)})`,
      () => apiParse.detectAudioQuality(record) ?? null,
      'apiParse.detectAudioQuality',
      [record]
    );
  }

  /* ───────────────────────── web-url.ts ───────────────────────── */
  const webUrl = loadTsModule('src/lib/web-url.ts');
  console.log('\n── web-url（src/lib/web-url.ts）──');

  const urls = [
    'https://evil.com\\@www.kugou.com/',
    'https://www.kugou.com@evil.com/',
    'https://www.kugou.com\\@evil.com/',
    'https://evil-kugou.com/',
    'https://www.kugou.com.evil.com/',
    'http://www.kugou.com/',
    'https://www.kugou.com/x',
    'https://www.kugou.com:443/x',
    'https://kugou.com',
    'https://www.kugou.com./x',
    'https://WWW.KuGou.COM/x',
    'HTTPS://www.kugou.com/x',
    'https://x.kgimg.com/a.png',
    'https://x.qq.com/a',
    'https://x.qcloud.com/a',
    'https://x.kugou.com.cn/a',
    'https://kugou.com.evil.com',
    'https://www.kugou.com#frag',
    'https://www.kugou.com?q=1',
    'https://www.kugou.com:bad/',
    'ftp://www.kugou.com',
    'https://www.kugou.com.evil.com?x=https://www.kugou.com',
    'https://user:pass@www.kugou.com/',
    'https://',
    '',
  ];
  for (const url of urls) {
    await compare(
      `webUrl.readHost(${JSON.stringify(url)})`,
      () => webUrl.readHost(url),
      'webUrl.readHost',
      [url]
    );
    await compare(
      `webUrl.isTrustedUrl(${JSON.stringify(url)})`,
      () => webUrl.isTrustedUrl(url),
      'webUrl.isTrustedUrl',
      [url]
    );
  }

  /* ───────────────────────── quality.ts ───────────────────────── */
  const quality = loadTsModule('src/features/player/quality.ts');
  console.log('\n── quality（src/features/player/quality.ts）──');

  await compare(
    'quality.constants',
    () => ({
      order: quality.QUALITY_ORDER,
      default: quality.DEFAULT_QUALITY,
      options: quality.QUALITY_OPTIONS,
    }),
    'quality.constants',
    []
  );

  for (const value of [
    '128',
    '320',
    'flac',
    'high',
    'viper_atmos',
    'viper_clear',
    'viper_tape',
    'unknown',
    '',
    '128k',
    128,
    null,
    true,
  ]) {
    await compare(
      `quality.isAudioQuality(${JSON.stringify(value)})`,
      () => quality.isAudioQuality(value),
      'quality.isAudioQuality',
      [value]
    );
  }
  for (const value of ['128', 'flac', 'viper_tape', 'unknown', '']) {
    await compare(
      `quality.getQualityLabel(${JSON.stringify(value)})`,
      () => quality.getQualityLabel(value),
      'quality.getQualityLabel',
      [value]
    );
    await compare(
      `quality.getQualityTag(${JSON.stringify(value)})`,
      () => quality.getQualityTag(value),
      'quality.getQualityTag',
      [value]
    );
    await compare(
      `quality.qualityChain(${JSON.stringify(value)})`,
      () => quality.qualityChain(value),
      'quality.qualityChain',
      [value]
    );
  }

  /* ───────────────────────── lyrics.ts ───────────────────────── */
  const lyricsMod = loadTsModule('src/features/player/lyrics.ts', {
    '@/lib/kugou-api': { mobileApi: {} },
  });
  console.log('\n── lyrics（src/features/player/lyrics.ts）──');

  const krcSamples = [
    '[1000,500]<0,200,0>你<200,300,0>好\n[500,500]<0,500,0>世界\n[500,500]<0,500,0>世界\n[abc]坏行',
    '',
    '[1000,50]<0,50,0>\r\n[2000,50]<0,50,0>有效\r\n',
    '[3000,100]<0,100,0>c\n[1000,100]<0,100,0>a\n[2000,100]<0,100,0>b',
    '[100,50]<0,50,0>同一时间A\n[100,50]<0,50,0>同一时间B\n[100,50]<0,50,0>同一时间A',
    '[99999999999999999999999999999999999999999999,1]<0,1,0>超大时间',
    '[123,45]纯文本无逐字标签',
  ];
  for (const content of krcSamples) {
    await compare(
      `lyrics.parseKrc(${JSON.stringify(content.slice(0, 26))}…)`,
      () => lyricsMod.parseKrc(content),
      'lyrics.parseKrc',
      [content]
    );
  }

  const lrcSamples = [
    '[offset:500]\n[00:01.50]第一句\n[00:02][00:03.5]重复句\n[00:04]   \n[ti:标题]',
    '[offset:-5000]\n[00:01]早',
    '[00:01]无小数\n[00:01.5]一位\n[00:01.50]两位\n[00:01:500]冒号\n[0:1.05]短分钟',
    '[00:01]歌[词]',
    '[00:01.50]重复\n[00:01.50]重复\n[00:01.50]不同\n[00:01.50]重复',
    '[00:01.00]A\n[offset:1000]\n[00:02.00]B\n[offset:0]\n[00:03.00]C',
    '[00:00.00]零\n[100:59.999]最大分钟',
    '没有时间戳\n[ar:歌手]\n\n',
    '[00:01]前后空格   \n  [00:02]带前导空格',
  ];
  for (const content of lrcSamples) {
    await compare(
      `lyrics.parseLrc(${JSON.stringify(content.slice(0, 26))}…)`,
      () => lyricsMod.parseLrc(content),
      'lyrics.parseLrc',
      [content]
    );
  }

  const lyricLines = lyricsMod.parseLrc('[00:01]a\n[00:02]b\n[00:03]c');
  for (const position of [-1, 0, 999, 1000, 1001, 1500, 2000, 2999, 3000, 99999]) {
    await compare(
      `lyrics.findActiveLyricIndex(…, ${position})`,
      () => lyricsMod.findActiveLyricIndex(lyricLines, position),
      'lyrics.findActiveLyricIndex',
      [lyricLines, position]
    );
  }
  await compare(
    'lyrics.findActiveLyricIndex([], 1000)',
    () => lyricsMod.findActiveLyricIndex([], 1000),
    'lyrics.findActiveLyricIndex',
    [[], 1000]
  );

  /* ───────────────────────── history（搜索 / 播放） ───────────────────────── */
  const store = new Map();
  const secureStoreMock = {
    getItemAsync: async (key) => (store.has(key) ? store.get(key) : null),
    setItemAsync: async (key, value) => {
      store.set(key, value);
    },
    deleteItemAsync: async (key) => {
      store.delete(key);
    },
  };
  const searchHistory = loadTsModule('src/features/search/history.ts', {
    'expo-secure-store': secureStoreMock,
  });
  const playHistory = loadTsModule('src/features/history/local.ts', {
    'expo-secure-store': secureStoreMock,
  });
  console.log('\n── history（搜索历史 / 最近播放纯逻辑）──');

  const SEARCH_KEY = 'moekoe.search.history';
  const PLAY_KEY = 'moekoe.play.history';

  for (const raw of [
    null,
    '',
    '{oops',
    '{"a":1}',
    '["jay","",1,null,"晴天"]',
    '"str"',
    '[]',
    '["a","a","b"]',
  ]) {
    await compare(
      `history.search.read(${JSON.stringify(raw)})`,
      async () => {
        if (raw === null) store.delete(SEARCH_KEY);
        else store.set(SEARCH_KEY, raw);
        return searchHistory.readSearchHistory();
      },
      'history.search.read',
      [raw]
    );
  }

  const searchCurrents = [
    ['jay', '晴天'],
    ['jay', '晴天'],
    Array.from({ length: 10 }, (_, index) => `k${index}`),
    [],
    ['a', 'b'],
    ['a', 'b', 'c'],
  ];
  const searchKeywords = ['  晴天  ', '   ', 'new', 'a', 'c', ' 周杰伦 '];
  for (let index = 0; index < searchCurrents.length; index += 1) {
    const current = searchCurrents[index];
    const keyword = searchKeywords[index];
    await compare(
      `history.search.add(${JSON.stringify(current)}, ${JSON.stringify(keyword)})`,
      async () => {
        store.set(SEARCH_KEY, JSON.stringify(current));
        return searchHistory.addSearchHistory(keyword);
      },
      'history.search.add',
      [current, keyword]
    );
    await compare(
      `history.search.remove(${JSON.stringify(current)}, ${JSON.stringify(keyword)})`,
      async () => {
        store.set(SEARCH_KEY, JSON.stringify(current));
        return searchHistory.removeSearchHistory(keyword);
      },
      'history.search.remove',
      [current, keyword]
    );
  }

  const playRawSamples = [
    null,
    '',
    'not json',
    '{"a":1}',
    `[
      {"hash":"h1","title":"晴天","artist":"周杰伦","coverUrl":"c","album":1,"durationMs":"bad","vip":true,"quality":"sq","source":"cloud"},
      {"hash":"","title":"no hash"},
      {"hash":"h2"},
      "not-an-object",
      [1,2],
      null,
      {"hash":"h3","title":"t3","quality":"hq","source":"other","vip":"yes","durationMs":123,"album":"专辑","albumId":7,"albumAudioId":"x","extra":"drop"}
    ]`,
    '[]',
    '[{"hash":"h","title":"t","artist":5,"coverUrl":5}]',
  ];
  for (const raw of playRawSamples) {
    await compare(
      `history.play.read(${raw === null ? 'null' : JSON.stringify(raw.slice(0, 30)) + '…'})`,
      async () => {
        if (raw === null) store.delete(PLAY_KEY);
        else store.set(PLAY_KEY, raw);
        return playHistory.readPlayHistory();
      },
      'history.play.read',
      [raw]
    );
  }

  const baseTracks = [
    { hash: 'h1', title: '晴天', artist: '周杰伦' },
    { hash: 'h2', title: '告白气球', artist: '周杰伦' },
  ];
  const recordCases = [
    [baseTracks, { hash: 'h2', title: '告白气球', artist: '周杰伦' }],
    [baseTracks, { hash: 'h9', title: '新歌', artist: '某人', extra: 'kept' }],
    [baseTracks, { hash: '', title: '无 hash' }],
    [baseTracks, { hash: 'h9' }],
    [[], { hash: 'first', title: '第一首' }],
    [
      Array.from({ length: 50 }, (_, index) => ({ hash: `h${index}`, title: 't', artist: '' })),
      { hash: 'new', title: '新的', artist: 'x' },
    ],
  ];
  for (let index = 0; index < recordCases.length; index += 1) {
    const [current, track] = recordCases[index];
    // JS recordPlayed 会先通过 readPlayHistory() 规整当前列表（补齐 coverUrl:null 等字段），
    // 传给 Rust 的 current 也必须是规整后的形态，才是在比较同一条输入。
    store.set(PLAY_KEY, JSON.stringify(current));
    const sanitizedCurrent = normalize(await playHistory.readPlayHistory());
    await compare(
      `history.play.record(#${index} ${track.hash || 'empty'})`,
      async () => {
        store.set(PLAY_KEY, JSON.stringify(sanitizedCurrent));
        await playHistory.recordPlayed(track);
        return JSON.parse(store.get(PLAY_KEY));
      },
      'history.play.record',
      [sanitizedCurrent, track]
    );
  }

  /* ───────────────────────── playlist 参数契约 ───────────────────────── */
  console.log('\n── playlist（api/module/playlist_update.js / playlist_del.js）──');

  const updateFile = path.join(ROOT, 'api/module/playlist_update.js');
  const updateCode = fs.readFileSync(updateFile, 'utf8');
  const capturedUpdate = [];
  const updateSandbox = {
    module: { exports: {} },
    Number,
    console,
    require: () =>
      new Proxy(
        {},
        {
          get: (_target, key) => {
            if (key === 'createCloudRequest') {
              return (args) => {
                capturedUpdate.push(args);
                return args;
              };
            }
            return () => 'MOCK';
          },
        }
      ),
  };
  vm.runInNewContext(updateCode, updateSandbox, { filename: updateFile });
  const playlistUpdate = updateSandbox.module.exports;

  const updateCases = [
    { listid: 12345, total_ver: 7, name: '新歌单名' },
    { listid: 12345, total_ver: 7, name: '新歌单名', intro: '原简介', tags: '流行,轻音乐', sort: 3 },
    { listid: 12345, total_ver: 7, intro: '', tags: '' },
    { listid: 12345, total_ver: 7, sort: 0 },
    { listid: 12345, total_ver: 7, type: 1 },
    { listid: 12345, total_ver: 7, intro: '只有简介' },
    { listid: 12345, total_ver: 7, name: '', pic: '' },
    { listid: '12345', total_ver: '7', type: '1', sort: '2', name: '字符串数字' },
    { listid: 12345, total_ver: 7, tags: null },
    { listid: 12345, total_ver: 7, pic: 'custom/a.jpg' },
    { listid: 12345, total_ver: 0, type: 0 },
  ];
  for (const params of updateCases) {
    await compare(
      `playlist.updateData(${JSON.stringify(params).slice(0, 60)})`,
      () => {
        capturedUpdate.length = 0;
        playlistUpdate(params, () => {});
        assert.equal(capturedUpdate.length, 1, '应恰好发出一次请求');
        assert.equal(capturedUpdate[0].url, '/v1/modify_list', 'url 不对');
        return capturedUpdate[0].data;
      },
      'playlist.updateData',
      [params]
    );
  }

  const deleteFile = path.join(ROOT, 'api/module/playlist_del.js');
  const deleteCode = fs.readFileSync(deleteFile, 'utf8');
  const seenDelete = [];
  const deleteSandbox = {
    module: { exports: {} },
    Number,
    Date,
    Buffer,
    console,
    require: () => ({
      playlistAesEncrypt: (dataMap) => {
        seenDelete.push(dataMap);
        return { key: 'aeskey', str: 'CIPHERTEXT' };
      },
      playlistAesDecrypt: () => ({ status: 1, data: 'ok' }),
      rsaEncrypt2: () => 'P',
      signParamsKey: () => 'S',
      clientver: 20489,
      appid: 1005,
    }),
  };
  vm.runInNewContext(deleteCode, deleteSandbox, { filename: deleteFile });
  const playlistDelete = deleteSandbox.module.exports;

  const deleteCases = [
    { listid: 7, type: 0, total_ver: 12 },
    { listid: 7 },
    { listid: 7, type: 1, total_ver: 0 },
    { listid: 7, type: null, total_ver: null },
    { listid: '7', type: '0', total_ver: '3' },
    { listid: 99, type: 0, total_ver: 12 },
  ];
  for (const params of deleteCases) {
    await compare(
      `playlist.delData(${JSON.stringify(params)})`,
      async () => {
        seenDelete.length = 0;
        await playlistDelete(params, async () => ({ body: Buffer.from(''), cookie: [] }));
        assert.equal(seenDelete.length, 1, '应构造一次 dataMap');
        return seenDelete[0];
      },
      'playlist.delData',
      [params]
    );
  }

  /* ───────────────────────── 请求签名（api/util/helper.js） ───────────────────────── */
  const helper = require('./api/util/helper.js');
  console.log('\n── sign（api/util/helper.js）──');

  function withPlatform(isLite, runner) {
    const previous = process.env.platform;
    if (isLite) process.env.platform = 'lite';
    else delete process.env.platform;
    try {
      return runner();
    } finally {
      if (previous === undefined) delete process.env.platform;
      else process.env.platform = previous;
    }
  }

  const signParamsCases = [
    [{ a: '1', b: '2' }, 'D'],
    [{ a: '1', b: '2' }, null],
    [{ B: 1, a: true, c: null, d: [1, 'x', null], e: { x: 1, y: 'z' } }, 'body'],
    [{ '歌': '周杰伦', artist: '晴天', z: 0, flag: false }, '数据'],
    [{ n: 123456, f: 1.5, s: 'a b' }, ''],
    [{}, null],
  ];
  for (const [params, data] of signParamsCases) {
    await compare(
      `sign.signatureWebParams(${JSON.stringify(params).slice(0, 40)}, ${JSON.stringify(data)})`,
      () => helper.signatureWebParams(params, data ?? undefined),
      'sign.signatureWebParams',
      [params, data]
    );
    await compare(
      `sign.signatureConceptAndroidParams(${JSON.stringify(params).slice(0, 40)}, ${JSON.stringify(data)})`,
      () => helper.signatureConceptAndroidParams(params, data ?? undefined),
      'sign.signatureConceptAndroidParams',
      [params, data]
    );
    await compare(
      `sign.signParams(${JSON.stringify(params).slice(0, 40)}, ${JSON.stringify(data)})`,
      () => helper.signParams(params, data ?? undefined),
      'sign.signParams',
      [params, data]
    );
    for (const isLite of [false, true]) {
      await compare(
        `sign.signatureAndroidParams(${JSON.stringify(params).slice(0, 40)}, ${JSON.stringify(data)}, lite=${isLite})`,
        () => withPlatform(isLite, () => helper.signatureAndroidParams(params, data ?? undefined)),
        'sign.signatureAndroidParams',
        [params, data, isLite]
      );
    }
  }

  for (const params of [
    { a: '1', b: 2 },
    { x: 'b', y: 'a' },
    { k: 10, m: '2' },
    { '键': '值', z: true, n: null },
  ]) {
    await compare(
      `sign.signatureRegisterParams(${JSON.stringify(params)})`,
      () => helper.signatureRegisterParams(params),
      'sign.signatureRegisterParams',
      [params]
    );
  }

  const rawSignData = [
    Buffer.from('体数据abc', 'utf8'),
    Buffer.alloc(0),
    Buffer.from([0, 1, 2, 255]),
  ];
  const rawSignParams = { a: '1', b: '2', 键: '值', nested: { z: 1 } };
  for (const bytes of rawSignData) {
    for (const isLite of [false, true]) {
      await compare(
        `sign.signatureAndroidParamsBytes(${bytes.length}B, lite=${isLite})`,
        () => withPlatform(isLite, () => helper.signatureAndroidParams(rawSignParams, bytes)),
        'sign.signatureAndroidParamsBytes',
        [rawSignParams, [...bytes], isLite]
      );
    }
  }

  for (const [hash, mid, userid, appid, isLite] of [
    ['h', 'm', 0, 0, false],
    ['h', 'm', 123, 456, false],
    ['h', 'm', null, null, true],
    ['h', 'm', 12345, '', false],
    ['hash值', 'mid值', '0', '3116', true],
    ['h', 'm', 7, null, true],
  ]) {
    await compare(
      `sign.signKey(${hash}, ${mid}, ${userid}, ${appid}, lite=${isLite})`,
      () => withPlatform(isLite, () => helper.signKey(hash, mid, userid, appid)),
      'sign.signKey',
      [hash, mid, userid, appid, isLite]
    );
  }

  for (const [hash, pid] of [
    ['h', 'pid'],
    ['', ''],
    ['abc123', 'pid_值'],
  ]) {
    await compare(`sign.signCloudKey(${hash}, ${pid})`, () => helper.signCloudKey(hash, pid), 'sign.signCloudKey', [
      hash,
      pid,
    ]);
  }

  for (const [data, appid, clientver, isLite] of [
    [1700000000, null, null, false],
    [1700000000, null, null, true],
    ['abc', 123, 999, false],
    ['', 0, 0, true],
    [0, null, null, false],
  ]) {
    await compare(
      `sign.signParamsKey(${JSON.stringify(data)}, ${appid}, ${clientver}, lite=${isLite})`,
      () => withPlatform(isLite, () => helper.signParamsKey(data, appid, clientver)),
      'sign.signParamsKey',
      [data, appid, clientver, isLite]
    );
  }

  /* ───────────────────────── crypto / decodeLyrics / util ───────────────────────── */
  const cryptoJs = require('./api/util/crypto.js');
  const utilJs = require('./api/util/util.js');
  console.log('\n── crypto（api/util/crypto.js + util.js）──');

  const hashInputs = [
    'abc',
    '',
    '你好世界',
    { a: 1, b: [1, 'x', null], s: '中文' },
    [1, 2, 3],
    null,
  ];
  for (const data of hashInputs) {
    await compare(
      `crypto.md5(${JSON.stringify(data)})`,
      () => cryptoJs.cryptoMd5(data),
      'crypto.md5',
      [data]
    );
    await compare(
      `crypto.sha1(${JSON.stringify(data)})`,
      () => cryptoJs.cryptoSha1(data),
      'crypto.sha1',
      [data]
    );
  }

  const rsaInputs = ['hello', '', { a: 1, b: '中文' }, [1, 2, 3]];
  for (const data of rsaInputs) {
    for (const isLite of [false, true]) {
      await compare(
        `crypto.rsaEncrypt(${JSON.stringify(data).slice(0, 24)}, lite=${isLite})`,
        () => withPlatform(isLite, () => cryptoJs.cryptoRSAEncrypt(data)),
        'crypto.rsaEncrypt',
        [data, null, isLite]
      );
    }
    await compare(
      `crypto.rsaEncrypt(${JSON.stringify(data).slice(0, 24)}, 显式标准公钥)`,
      () => withPlatform(true, () => cryptoJs.cryptoRSAEncrypt(data, cryptoJs.publicRasKey)),
      'crypto.rsaEncrypt',
      [data, cryptoJs.publicRasKey, true]
    );
  }

  const aesCases = [
    [{ hello: '世界', n: 1 }, '0123456789abcdef0123456789abcdef', 'abcdef0123456789'],
    ['plain text', '0123456789abcdef0123456789abcdef', 'abcdef0123456789'],
    [{ a: 'x' }, '0123456789abcdef', 'abcdef0123456789'],
    [{ b: 2, a: 1 }, '0123456789abcdef01234567', 'abcdef0123456789'],
  ];
  for (const [data, key, iv] of aesCases) {
    let cipherHex = '';
    await compare(
      `crypto.aesEncryptWithKey(${JSON.stringify(data).slice(0, 30)}, keyLen=${key.length})`,
      () => {
        cipherHex = cryptoJs.cryptoAesEncrypt(data, { key, iv });
        return cipherHex;
      },
      'crypto.aesEncryptWithKey',
      [data, key, iv]
    );
    await compare(
      `crypto.aesDecryptWithKey(cipher, keyLen=${key.length})`,
      () => cryptoJs.cryptoAesDecrypt(cipherHex, key, iv),
      'crypto.aesDecryptWithKey',
      [cipherHex, key, iv]
    );
  }

  const playlistCases = [
    [{ listid: 7, total_ver: 12, type: 0 }, 'abc123'],
    [{ listid: 99, type: 1, name: '歌单' }, 'k9z0ab'],
    ['not json text', 'abcdef'],
    [{ '中文': '值' }, '102030'],
  ];
  for (const [data, key] of playlistCases) {
    await compare(
      `crypto.playlistAesEncryptWithKey(${JSON.stringify(data).slice(0, 30)}, ${key})`,
      () => {
        const digest = cryptoJs.cryptoMd5(key);
        const encryptKey = digest.slice(0, 16);
        const iv = digest.slice(16, 32);
        const hex = cryptoJs.cryptoAesEncrypt(data, { key: encryptKey, iv });
        const str = Buffer.from(hex, 'hex').toString('base64');
        return { key, str };
      },
      'crypto.playlistAesEncryptWithKey',
      [data, key]
    );
    const rustEncrypted = rustCall('crypto.playlistAesEncryptWithKey', [data, key]);
    await compare(
      `crypto.playlistAesDecrypt(Rust 密文, ${key}) 对照 JS playlistAesEncrypt 可解`,
      () => cryptoJs.playlistAesDecrypt({ key, str: rustEncrypted.str }),
      'crypto.playlistAesDecrypt',
      [rustEncrypted.str, key]
    );
    await compare(
      `crypto.playlistAesDecrypt(Rust 密文, ${key}) 对照 JS playlistAesDecrypt`,
      () => cryptoJs.playlistAesDecrypt({ key, str: rustEncrypted.str }),
      'crypto.playlistAesDecrypt',
      [rustEncrypted.str, key]
    );
    // 反向交叉验证：JS 随机 key 加密（key 由明文业务数据 + 随机串决定）→ Rust 解密
    const jsEncrypted = cryptoJs.playlistAesEncrypt(data);
    try {
      assert.deepStrictEqual(
        normalize(rustCall('crypto.playlistAesDecrypt', [jsEncrypted.str, jsEncrypted.key])),
        normalize(data)
      );
      pass += 1;
      console.log(`PASS  JS playlistAesEncrypt 随机 key 产出 → Rust 解密`);
    } catch (error) {
      fail += 1;
      failures.push({ label: 'JS playlistAesEncrypt → Rust 解密', message: error.message });
      console.log(`FAIL  JS playlistAesEncrypt 随机 key 产出 → Rust 解密\n      ${error.message}`);
    }
  }

  // decodeLyrics：构造 zlib + 4 字节头 + XOR + base64 的 KRC 载荷
  const enKey = [64, 71, 97, 119, 94, 50, 116, 71, 81, 54, 49, 45, 206, 210, 110, 105];
  function buildKrcPayload(plain) {
    const compressed = zlib.deflateSync(Buffer.from(plain, 'utf8'));
    const body = Buffer.concat([Buffer.from([0, 0, 0, 0]), compressed]);
    for (let index = 4; index < body.length; index += 1) {
      body[index] ^= enKey[(index - 4) % enKey.length];
    }
    return body.toString('base64');
  }
  for (const plain of [
    '[1000,500]<0,200,0>你好\n[2000,500]<0,500,0>世界\n',
    '[offset:0]\n[00:01.00]歌词内容',
    '',
  ]) {
    const payload = buildKrcPayload(plain);
    await compare(
      `crypto.decodeLyrics(${JSON.stringify(plain.slice(0, 18))}…)`,
      () => utilJs.decodeLyrics(payload),
      'crypto.decodeLyrics',
      [payload]
    );
  }
  for (const bad of ['not-base64!!!', Buffer.from([1, 2, 3]).toString('base64'), Buffer.from([0, 0, 0, 0, 1, 2, 3, 4]).toString('base64')]) {
    await compare(
      `crypto.decodeLyrics(坏数据 ${bad.slice(0, 12)})`,
      () => utilJs.decodeLyrics(bad),
      'crypto.decodeLyrics',
      [bad]
    );
  }

  for (const input of ['abc', '550e8400-e29b-41d4-a716-446655440000', '', '设备指纹', 'a'.repeat(64)]) {
    await compare(
      `crypto.calculateMid(${JSON.stringify(input.slice(0, 20))})`,
      () => utilJs.calculateMid(input),
      'crypto.calculateMid',
      [input]
    );
  }

  for (const input of [
    '550e8400-e29b-41d4-a716-446655440000',
    '550E8400-E29B-41D4-A716-446655440000',
    '550e8400-e29b-11d4-a716-446655440000',
    '550e8400-e29b-41d4-c716-446655440000',
    'nope',
    '',
  ]) {
    await compare(
      `crypto.isUUIDv4(${JSON.stringify(input)})`,
      () => utilJs.isUUIDv4(input),
      'crypto.isUUIDv4',
      [input]
    );
  }

  for (const isLite of [false, true]) {
    await check(`crypto.rsaEncrypt2('hello', lite=${isLite}) 形状与长度`, () => {
      const jsCipher = withPlatform(isLite, () => cryptoJs.rsaEncrypt2('hello'));
      const rustCipher = rustCall('crypto.rsaEncrypt2', ['hello', isLite]);
      assert.equal(typeof rustCipher, 'string');
      assert.equal(rustCipher.length, jsCipher.length);
      assert.match(rustCipher, /^[0-9a-f]+$/);
      assert.notEqual(rustCipher, jsCipher);
      assert.notEqual(rustCipher, rustCall('crypto.rsaEncrypt', ['hello', null, isLite]));
    });
  }

  for (const len of [0, 8, 16, 32]) {
    await check(`crypto.randomString(${len}) 字符集与长度`, () => {
      const jsText = utilJs.randomString(len);
      const rustText = rustCall('crypto.randomString', [len]);
      assert.equal(rustText.length, len);
      assert.match(rustText, /^[0-9A-Z]*$/);
      assert.equal(jsText.length, len);
      if (len >= 8) assert.notEqual(rustText, jsText);
    });
    await check(`crypto.randomNumber(${len}) 字符集与长度`, () => {
      const jsText = utilJs.randomNumber(len);
      const rustText = rustCall('crypto.randomNumber', [len]);
      assert.equal(rustText.length, len);
      assert.match(rustText, /^[0-9]*$/);
      assert.equal(jsText.length, len);
      if (len >= 8) assert.notEqual(rustText, jsText);
    });
  }

  await check('crypto.getGuid() 形状', () => {
    for (const value of [utilJs.getGuid(), rustCall('crypto.getGuid', [])]) {
      assert.match(value, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    }
  });

  await check('crypto.generateWebGLHash() 随机 uint64 十进制', () => {
    for (const value of [utilJs.generateWebGLHash(), rustCall('crypto.generateWebGLHash', [])]) {
      assert.match(value, /^\d+$/);
      const parsed = BigInt(value);
      assert.ok(parsed >= 0n && parsed < 1n << 64n);
    }
  });

  await check('crypto.playlistAesEncrypt(随机 key) 双向互解', () => {
    const data = { listid: 7, total_ver: 12, type: 0, name: '随机密钥' };
    const rustEncrypted = rustCall('crypto.playlistAesEncrypt', [data]);
    assert.match(rustEncrypted.key, /^[0-9a-z]{6}$/);
    assert.deepStrictEqual(
      normalize(cryptoJs.playlistAesDecrypt(rustEncrypted)),
      normalize(data)
    );
    const jsEncrypted = cryptoJs.playlistAesEncrypt(data);
    assert.deepStrictEqual(
      normalize(rustCall('crypto.playlistAesDecrypt', [jsEncrypted.str, jsEncrypted.key])),
      normalize(data)
    );
  });

  /* ───────────────────────── 汇总 ───────────────────────── */
  console.log('\n── 结果 ──');
  console.log(`${pass} pass / ${fail} fail`);
  if (fail > 0) {
    console.log('\n失败明细：');
    for (const item of failures) {
      console.log(`- ${item.label}: ${String(item.message).split('\n')[0]}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
