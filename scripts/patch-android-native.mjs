#!/usr/bin/env node
/**
 * 重放 android/ 原生补丁。
 *
 * 背景：`/android` 与 `/ios` 在 .gitignore 里（expo prebuild 生成物），
 * 所以 `npx expo prebuild --clean` 一旦重跑，下面这些本机必需的原生改动会全部丢失：
 *   1. settings.gradle / build.gradle 的阿里云 maven 源（直连 repo.maven.apache.org 只有 ~10KB/s）
 *   2. build.gradle 的 subprojects buildToolsVersion=36.0.0（本机没有 35.0.0）
 *   3. gradle.properties 的 JDK 17 路径（RN 0.86 硬要求 17）
 *   4. app/build.gradle 的 release 签名（否则出的是 debug 签名，无法覆盖升级已安装的 1.1.0）
 *   5. 把 moekoe.jks 复制进 android/app/
 *
 * 本脚本幂等：重复执行不会重复插入，已打过补丁时逐项输出 skip。
 *
 *   node scripts/patch-android-native.mjs           # 打补丁
 *   node scripts/patch-android-native.mjs --dry-run # 只报告将做什么
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const ANDROID = path.join(ROOT, 'android');
const DRY = process.argv.includes('--dry-run');

const KEY_SRC = process.env.MOEKOE_KEY_SRC || 'C:/dev/ca/moekoe.jks';
const KEY_DEST = path.join(ANDROID, 'app', 'moekoe.jks');
const STORE_PASS = process.env.MOEKOE_STORE_PASSWORD || 'moekoe2026';
const KEY_PASS = process.env.MOEKOE_KEY_PASSWORD || STORE_PASS;
const KEY_ALIAS = process.env.MOEKOE_KEY_ALIAS || 'moekoe';
const JDK_HOME = process.env.MOEKOE_JDK_HOME || 'C:/Android/jdk17/jdk-17.0.2';

const log = [];
function note(state, what, detail = '') {
  log.push({ state, what, detail });
  const tail = detail ? `  ${detail}` : '';
  console.log(`[${state}] ${what}${tail}`);
}

if (!fs.existsSync(ANDROID)) {
  console.error(`找不到 ${ANDROID}：先执行 npx expo prebuild -p android`);
  process.exit(1);
}

/** 从 start 位置找配对的右大括号下标（跳过字符串与注释里的大括号） */
function findBlockEnd(text, start) {
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '/' && text[i + 1] === '/') {
      const nl = text.indexOf('\n', i);
      if (nl === -1) break;
      i = nl;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** 在锚点匹配范围内的最后一个 '{' 之后插入（保证落在 repositories/signingConfigs 块内） */
function insertAfterBrace(text, anchorRegex, block, label) {
  const m = anchorRegex.exec(text);
  if (!m) throw new Error(`${label}: 找不到锚点 ${anchorRegex}`);
  const rel = m[0].lastIndexOf('{');
  if (rel === -1) throw new Error(`${label}: 锚点里没有 '{'`);
  const braceAt = m.index + rel;
  const end = findBlockEnd(text, braceAt);
  if (end === -1) throw new Error(`${label}: 大括号不配对`);
  return `${text.slice(0, braceAt + 1)}\n${block}${text.slice(braceAt + 1)}`;
}

function writeIfChanged(file, before, after) {
  if (before === after) return false;
  if (!DRY) fs.writeFileSync(file, after, 'utf8');
  return true;
}

const ALIYUN = [
  "    maven { url 'https://maven.aliyun.com/repository/google' }",
  "    maven { url 'https://maven.aliyun.com/repository/public' }",
  "    maven { url 'https://maven.aliyun.com/repository/gradle-plugin' }",
].join('\n');

// ── 1. settings.gradle：pluginManagement 仓库前置阿里云 ────────────────────
// 注意：expo 57 的 prebuild 模板里 pluginManagement 根本没有 repositories 块，
// 所以不能只往里插行，得整块补上（含原有的 gradlePluginPortal/google/mavenCentral 兜底）。
{
  const file = path.join(ANDROID, 'settings.gradle');
  const before = fs.readFileSync(file, 'utf8');
  if (before.includes('maven.aliyun.com')) {
    note('skip', 'settings.gradle 阿里云源');
  } else {
    const FULL_BLOCK = [
      '  repositories {',
      "    maven { url 'https://maven.aliyun.com/repository/gradle-plugin' }",
      "    maven { url 'https://maven.aliyun.com/repository/google' }",
      "    maven { url 'https://maven.aliyun.com/repository/public' }",
      '    gradlePluginPortal()',
      '    google()',
      '    mavenCentral()',
      '  }',
    ].join('\n');
    const pmMatch = /pluginManagement\s*\{/.exec(before);
    if (!pmMatch) throw new Error('settings.gradle: 找不到 pluginManagement');
    const pmOpen = pmMatch.index + pmMatch[0].lastIndexOf('{');
    const pmClose = findBlockEnd(before, pmOpen);
    const hasRepoBlock = /repositories\s*\{/.test(before.slice(pmOpen, pmClose + 1));
    const after = hasRepoBlock
      ? insertAfterBrace(before, /pluginManagement\s*\{[\s\S]*?repositories\s*\{/, ALIYUN, 'settings.gradle')
      : insertAfterBrace(before, /pluginManagement\s*\{/, FULL_BLOCK, 'settings.gradle');
    writeIfChanged(file, before, after);
    note('patch', 'settings.gradle 阿里云源', hasRepoBlock ? '插行' : '补整块 repositories');
  }
}

// ── 2. build.gradle：buildscript / allprojects 仓库 + buildToolsVersion 兜底 ──
{
  const file = path.join(ANDROID, 'build.gradle');
  const before = fs.readFileSync(file, 'utf8');
  let text = before;
  let touched = false;

  if (!text.includes('maven.aliyun.com')) {
    text = insertAfterBrace(text, /buildscript\s*\{[\s\S]{0,80}?repositories\s*\{/, ALIYUN, 'buildscript');
    text = insertAfterBrace(text, /allprojects\s*\{[\s\S]{0,80}?repositories\s*\{/, ALIYUN, 'allprojects');
    touched = true;
  }

  const MATCH_BLOCK = `
// 本机只装了 build-tools 36.0.0；个别模块默认请求 35.0.0，不做下载（dl.google.com 本机 ~10KB/s）。
// 用 plugins.withId 而非 afterEvaluate：后者在子项目已评估时会直接报错。
subprojects { subproject ->
  ['com.android.application', 'com.android.library'].each { pluginId ->
    subproject.plugins.withId(pluginId) {
      try {
        subproject.android.buildToolsVersion = '36.0.0'
      } catch (ignored) {
      }
    }
  }
}
`;
  if (!text.includes("subproject.android.buildToolsVersion = '36.0.0'")) {
    text = `${text.trimEnd()}\n${MATCH_BLOCK}`;
    touched = true;
  }

  if (!touched) {
    note('skip', 'build.gradle 阿里云源 + buildToolsVersion');
  } else {
    writeIfChanged(file, before, text);
    note('patch', 'build.gradle 阿里云源 + buildToolsVersion');
  }
}

// ── 3. gradle.properties：JDK 17 + release 签名密码 ────────────────────────
{
  const file = path.join(ANDROID, 'gradle.properties');
  const before = fs.readFileSync(file, 'utf8');
  const wanted = [
    ['org.gradle.java.installations.paths', JDK_HOME],
    ['org.gradle.java.installations.auto-download', 'false'],
    ['moekoe.storePassword', STORE_PASS],
    ['moekoe.keyAlias', KEY_ALIAS],
    ['moekoe.keyPassword', KEY_PASS],
  ];
  const missing = wanted.filter(([k]) => !new RegExp(`^${k.replace(/\./g, '\\.')}=`, 'm').test(before));
  if (missing.length === 0) {
    note('skip', 'gradle.properties JDK17 + 签名口令');
  } else {
    const block = `\n# ── 本机必需（scripts/patch-android-native.mjs 重放）──\n${missing
      .map(([k, v]) => `${k}=${v}`)
      .join('\n')}\n`;
    writeIfChanged(file, before, `${before.trimEnd()}\n${block}`);
    note('patch', 'gradle.properties', missing.map(([k]) => k).join(', '));
  }
}

// ── 4. app/build.gradle：signingConfigs.release + release 指向它 ───────────
{
  const file = path.join(ANDROID, 'app', 'build.gradle');
  const before = fs.readFileSync(file, 'utf8');
  let text = before;
  let touched = false;

  if (!text.includes("file('moekoe.jks')")) {
    const RELEASE_BLOCK = `        // 与已安装的 1.1.0 同一证书，覆盖升级不失败；密码在 gradle.properties。
        release {
            storeFile file('moekoe.jks')
            storePassword findProperty('moekoe.storePassword') ?: ''
            keyAlias findProperty('moekoe.keyAlias') ?: 'moekoe'
            keyPassword findProperty('moekoe.keyPassword') ?: ''
            // AGP 默认只签 v2；v3 需显式开启，否则每次出包都得手工 apksigner 补签。
            enableV2Signing true
            enableV3Signing true
        }`;
    text = insertAfterBrace(text, /signingConfigs\s*\{/, RELEASE_BLOCK, 'signingConfigs');
    touched = true;
  } else if (!text.includes('enableV3Signing')) {
    // 老树（release 块已在但没开 v3）：只在 moekoe 那个子块里补两行
    const sig = /signingConfigs\s*\{/.exec(text);
    if (sig) {
      const sigStart = text.indexOf('{', sig.index);
      const sigEnd = findBlockEnd(text, sigStart);
      const sigBlock = text.slice(sigStart, sigEnd + 1);
      const rel = /\brelease\s*\{/.exec(sigBlock);
      if (rel) {
        const relStart = sigBlock.indexOf('{', rel.index);
        const relEnd = findBlockEnd(sigBlock, relStart);
        const relBlock = sigBlock.slice(relStart, relEnd + 1);
        if (relBlock.includes("file('moekoe.jks')")) {
          const withV3 = relBlock.replace(
            /(\n\s*\})\s*$/,
            '\n            enableV2Signing true\n            enableV3Signing true$1',
          );
          text = text.slice(0, sigStart + relStart) + withV3 + sigBlock.slice(relEnd + 1) + text.slice(sigEnd + 1);
          touched = true;
        }
      }
    }
  }

  // prebuild 模板里 buildTypes.release 指向 signingConfigs.debug —— 这是 debug 签名的根因。
  // 注意：buildTypes.debug 段里也有同样的字样，不能全局替换，必须只动 release 子块。
  const bt = /buildTypes\s*\{/.exec(text);
  if (bt) {
    const btStart = text.indexOf('{', bt.index);
    const btEnd = findBlockEnd(text, btStart);
    if (btEnd > btStart) {
      const btBlock = text.slice(btStart, btEnd + 1);
      const rel = /\brelease\s*\{/.exec(btBlock);
      if (rel) {
        const relStart = btBlock.indexOf('{', rel.index);
        const relEnd = findBlockEnd(btBlock, relStart);
        if (relEnd > relStart) {
          const relBlock = btBlock.slice(relStart, relEnd + 1);
          if (/signingConfig signingConfigs\.debug/.test(relBlock)) {
            const fixed = relBlock.replace(/signingConfig signingConfigs\.debug/, 'signingConfig signingConfigs.release');
            text = text.slice(0, btStart + relStart) + fixed + text.slice(btStart + relEnd + 1);
            touched = true;
          }
        }
      }
    }
  }

  if (!touched) {
    note('skip', 'app/build.gradle release 签名');
  } else {
    writeIfChanged(file, before, text);
    note('patch', 'app/build.gradle release 签名');
  }
}

// ── 5. local.properties：SDK 路径（prebuild --clean 不会生成它）──
{
  const file = path.join(ANDROID, 'local.properties');
  const sdkDir = process.env.MOEKOE_ANDROID_SDK || 'C:/Android/sdk';
  // local.properties 是 Java properties：反斜杠与冒号都要转义
  const escaped = sdkDir.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/\//g, '\\\\');
  const want = `sdk.dir=${escaped}\n`;
  const before = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  if (before.trim() === want.trim()) {
    note('skip', 'local.properties sdk.dir');
  } else if (!fs.existsSync(path.join(sdkDir, 'platform-tools'))) {
    note('fail', 'Android SDK 目录不存在', sdkDir);
  } else {
    if (!DRY) fs.writeFileSync(file, want, 'utf8');
    note('patch', 'local.properties sdk.dir', want.trim());
  }
}

// ── 6. 复制签名密钥 ────────────────────────────────────────────────────────
{
  if (fs.existsSync(KEY_DEST)) {
    note('skip', 'android/app/moekoe.jks 已存在');
  } else if (!fs.existsSync(KEY_SRC)) {
    note('fail', '找不到签名密钥', `${KEY_SRC}（可用 MOEKOE_KEY_SRC 指定）`);
  } else {
    if (!DRY) fs.copyFileSync(KEY_SRC, KEY_DEST);
    note('patch', 'android/app/moekoe.jks 已复制', KEY_SRC);
  }
}

// ── 摘要 ───────────────────────────────────────────────────────────────────
const failed = log.filter((l) => l.state === 'fail');
const changed = log.filter((l) => l.state === 'patch').length;
console.log('');
console.log(
  `${DRY ? '[dry-run] ' : ''}完成：${changed} 项打补丁，${log.filter((l) => l.state === 'skip').length} 项已就绪，${failed.length} 项失败`,
);
if (failed.length > 0) process.exit(1);
