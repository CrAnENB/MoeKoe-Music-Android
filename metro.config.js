const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');
const { withTamagui } = require('@tamagui/metro-plugin');

const config = getDefaultConfig(__dirname);

/**
 * api 目录自带一套 Node 侧依赖（axios / crypto-js / node-forge / pako / qrcode 等），
 * 装在 api/node_modules 下，不进主 package.json。
 * 把该目录加入包名搜索链，shim 与 api/util/request.js 才能解析到它们。
 */
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(__dirname, 'api/node_modules'),
];

/**
 * api/module 与 api/util 是酷狗服务端的 Node 代码，里面有少量 Node 内建模块引用。
 * 手机端只用到其中一部分接口，但 modules.js 会静态 require 全部模块，
 * 因此这里必须给这些内建名提供 RN 可执行的等价实现，否则 Metro 打包直接失败。
 * 只拦截精确的 6 个名字，其余解析走默认逻辑。
 */
const NODE_CORE_SHIMS = {
  crypto: path.resolve(__dirname, 'shims/crypto.js'),
  fs: path.resolve(__dirname, 'shims/fs.js'),
  net: path.resolve(__dirname, 'shims/net.js'),
  path: path.resolve(__dirname, 'shims/path.js'),
  url: path.resolve(__dirname, 'shims/url.js'),
  zlib: path.resolve(__dirname, 'shims/zlib.js'),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (Object.prototype.hasOwnProperty.call(NODE_CORE_SHIMS, moduleName)) {
    return { type: 'sourceFile', filePath: NODE_CORE_SHIMS[moduleName] };
  }

  return context.resolveRequest(context, moduleName, platform);
};

module.exports = withTamagui(config);
