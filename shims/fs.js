'use strict';

/**
 * Node `fs` 的 RN 桩。
 *
 * 只有 api/module/playlist_pic_upload.js（本地图片上传，手机端不走这条路）会用到。
 * existsSync 返回 false，调用方会自己走"读不到文件"的分支，不会误判成功。
 */

function unsupported(name) {
  return () => {
    throw new Error(`[shim/fs] ${name} is not available on React Native`);
  };
}

module.exports = {
  existsSync: () => false,
  statSync: unsupported('statSync'),
  readFileSync: unsupported('readFileSync'),
  writeFileSync: unsupported('writeFileSync'),
  createReadStream: unsupported('createReadStream'),
  createWriteStream: unsupported('createWriteStream'),
  promises: {
    readFile: () => Promise.reject(new Error('[shim/fs] readFile is not available on React Native')),
    writeFile: () => Promise.reject(new Error('[shim/fs] writeFile is not available on React Native')),
    stat: () => Promise.reject(new Error('[shim/fs] stat is not available on React Native')),
  },
};
