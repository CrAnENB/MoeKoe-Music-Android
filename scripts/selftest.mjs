#!/usr/bin/env node
/**
 * 离线自测：不打设备、不联网，直接跑可验证的纯逻辑。
 *
 * 重点是 playlist_update 的参数构造 —— 第八轮「重命名会把简介和标签清空」
 * 就是这个模块无条件写 tags='' / intro='' / sort=0 导致的，
 * 这里把「不传就不写」的契约钉死，防止以后又被改回去。
 *
 *   node scripts/selftest.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');

let pass = 0;
let fail = 0;
const failures = [];

function check(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      return result.then(
        () => {
          pass += 1;
          console.log(`PASS  ${name}`);
        },
        (error) => {
          fail += 1;
          failures.push({ name, message: error.message });
          console.log(`FAIL  ${name}\n      ${error.message}`);
        },
      );
    }
    pass += 1;
    console.log(`PASS  ${name}`);
  } catch (error) {
    fail += 1;
    failures.push({ name, message: error.message });
    console.log(`FAIL  ${name}\n      ${error.message}`);
  }
  return Promise.resolve();
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) throw new Error(`${message}（期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}）`);
}

/** 用 vm 把 api 模块加载出来，require 换成假实现，捕获发给服务端的参数 */
function loadApiModule(relativeFile, overrides = {}) {
  const file = path.join(ROOT, 'api', relativeFile);
  const code = fs.readFileSync(file, 'utf8');
  const captured = [];
  const sandbox = {
    module: { exports: {} },
    require: () =>
      new Proxy(
        {},
        {
          get: (_t, key) => {
            if (Object.prototype.hasOwnProperty.call(overrides, key)) return overrides[key];
            if (key === 'createCloudRequest') {
              return (args) => {
                captured.push(args);
                return { body: { status: 1, data: { total_ver: 11 } } };
              };
            }
            return () => 'MOCK';
          },
        },
      ),
    Number,
    Date,
    Buffer,
    console,
  };
  vm.runInNewContext(code, sandbox, { filename: file });
  return { fn: sandbox.module.exports, captured };
}

const { fn: playlistUpdate, captured } = loadApiModule('module/playlist_update.js');

function callUpdate(params) {
  captured.length = 0;
  playlistUpdate({ listid: 12345, total_ver: 7, ...params });
  assertEqual(captured.length, 1, '应恰好发出一次请求');
  return captured[0];
}

console.log('── playlist_update：未给出的字段不得写进请求 ──');

check('只改名：请求里不出现 intro / tags / sort', () => {
  const req = callUpdate({ name: '新歌单名', intro: undefined, tags: undefined, sort: undefined });
  assert(!('intro' in req.data), `intro 不该出现，实际 ${JSON.stringify(req.data)}`);
  assert(!('tags' in req.data), `tags 不该出现，实际 ${JSON.stringify(req.data)}`);
  assert(!('sort' in req.data), `sort 不该出现，实际 ${JSON.stringify(req.data)}`);
  assertEqual(req.data.name, '新歌单名', 'name 应写入');
  assertEqual(req.data.total_ver, 7, 'total_ver 应回传');
  assertEqual(req.data.listid, 12345, 'listid 应为数字');
  assertEqual(req.data.type, 0, 'type 缺省应为 0（自建）');
});

check('只改名：url 走云歌单协议 /v1/modify_list', () => {
  const req = callUpdate({ name: 'x' });
  assertEqual(req.url, '/v1/modify_list', 'url 不对');
});

check('调用方显式回传原值：三个字段都要写进去', () => {
  const req = callUpdate({ name: 'x', intro: '原简介', tags: '流行,轻音乐', sort: 3 });
  assertEqual(req.data.intro, '原简介', 'intro 应写入');
  assertEqual(req.data.tags, '流行,轻音乐', 'tags 应写入');
  assertEqual(req.data.sort, 3, 'sort 应写入');
});

check('显式传空字符串：允许清空（用户主动清空简介/标签）', () => {
  const req = callUpdate({ intro: '', tags: '' });
  assertEqual(req.data.intro, '', 'intro 应为空串');
  assertEqual(req.data.tags, '', 'tags 应为空串');
});

check('sort 传 0 与不传要区分开', () => {
  const withZero = callUpdate({ sort: 0 });
  assertEqual(withZero.data.sort, 0, 'sort=0 应写入');
  const withoutSort = callUpdate({ sort: undefined });
  assert(!('sort' in withoutSort.data), 'sort 未给出时不该出现');
});

check('type=1 表示收藏歌单', () => {
  const req = callUpdate({ type: 1 });
  assertEqual(req.data.type, 1, 'type 应透传');
});

check('没有 name 时不得写入空名字段', () => {
  const req = callUpdate({ intro: '只有简介' });
  assert(!('name' in req.data), 'name 不该出现');
  assertEqual(req.data.intro, '只有简介', 'intro 应写入');
});

console.log('\n── playlist_del / 收藏相关：参数契约 ──');

await check('playlist_del：type 与 total_ver 按调用方透传', async () => {
  const { fn } = loadApiModule('module/playlist_del.js');
  // 该模块自己调 useAxios（第二个入参），所以要从这里捕获请求
  const sent = [];
  await fn(
    { listid: 99, type: 0, total_ver: 12, cookie: { userid: 1, token: 't' } },
    async (args) => {
      sent.push(args);
      return { body: Buffer.from(''), cookie: [] };
    },
  );
  assertEqual(sent.length, 1, '应发出请求');
  assertEqual(sent[0].url, '/v2/delete_list', 'url 不对');
  assertEqual(sent[0].method, 'post', 'method 应为 post');
  assertEqual(sent[0].headers['x-router'], 'cloudlist.service.kugou.com', 'x-router 不对');
});

await check('playlist_del：自建歌单传 type=0 不再退化成 1', async () => {
  const seen = [];
  const { fn } = loadApiModule('module/playlist_del.js', {
    playlistAesEncrypt: (dataMap) => {
      seen.push(dataMap);
      return { key: 'aeskey', str: 'CIPHERTEXT' };
    },
    playlistAesDecrypt: () => ({ status: 1, data: 'ok' }),
  });
  const sent = [];
  await fn({ listid: 7, type: 0, total_ver: 12, cookie: { userid: 1, token: 't' } }, async (args) => {
    sent.push(args);
    return { body: Buffer.from(''), cookie: [] };
  });
  assertEqual(seen.length, 1, '应构造一次 dataMap');
  assertEqual(seen[0].type, 0, 'type 应透传为 0（自建），不能退化成 1');
  assertEqual(seen[0].total_ver, 12, 'total_ver 应透传，不能写死 0');
  assertEqual(seen[0].listid, 7, 'listid 应为数字');
  assertEqual(sent[0].data, 'CIPHERTEXT', 'data 应是 AES 加密串');
});

await check('playlist_del：不传 type 时保持旧默认 1（收藏）', async () => {
  const seen = [];
  const { fn } = loadApiModule('module/playlist_del.js', {
    playlistAesEncrypt: (dataMap) => {
      seen.push(dataMap);
      return { key: 'k', str: 'CT' };
    },
    playlistAesDecrypt: () => ({ status: 1 }),
  });
  await fn({ listid: 7, cookie: { userid: 1, token: 't' } }, async () => ({ body: Buffer.from(''), cookie: [] }));
  assertEqual(seen[0].type, 1, '未给 type 时应为 1');
});

console.log('\n── web-url：应用内网页域名白名单 ──');

const { isTrustedUrl } = await import(new URL('../src/lib/web-url.ts', import.meta.url).href);

check('反斜杠绕过必须被拦截（WebView 会把 \\ 当 /，真实主机是 evil.com）', () => {
  assertEqual(isTrustedUrl('https://evil.com\\@www.kugou.com/'), false, '反斜杠绕过不该放行');
});

check('userinfo 绕过必须被拦截', () => {
  assertEqual(isTrustedUrl('https://www.kugou.com@evil.com/'), false, 'userinfo 伪装不该放行');
  assertEqual(isTrustedUrl('https://www.kugou.com\\@evil.com/'), false, 'userinfo 伪装不该放行');
});

check('后缀伪装必须被拦截', () => {
  assertEqual(isTrustedUrl('https://evil-kugou.com/'), false, 'evil-kugou.com 不该放行');
  assertEqual(isTrustedUrl('https://www.kugou.com.evil.com/'), false, 'kugou.com.evil.com 不该放行');
  assertEqual(isTrustedUrl('http://www.kugou.com/'), false, 'http 不该放行');
});

check('合法白名单域名正常放行', () => {
  assertEqual(isTrustedUrl('https://www.kugou.com/x'), true, 'www.kugou.com 应放行');
  assertEqual(isTrustedUrl('https://www.kugou.com:443/x'), true, '带端口应放行');
  assertEqual(isTrustedUrl('https://kugou.com'), true, '裸域应放行');
  assertEqual(isTrustedUrl('https://www.kugou.com./x'), true, '末尾点应放行');
});

console.log('\n── 结果 ──');
console.log(`${pass} pass / ${fail} fail`);
if (fail > 0) {
  console.log('\n失败明细：');
  for (const f of failures) console.log(`- ${f.name}: ${f.message}`);
  process.exit(1);
}
