const { playlistAesEncrypt, playlistAesDecrypt, rsaEncrypt2, signParamsKey, clientver, appid } = require('../util');

// 取消收藏歌单
module.exports = (params, useAxios) => {
  const answer = { status: 500, body: {}, cookie: [] };
  return new Promise(async (resolve) => {
    try {
      const userid = params?.userid || params?.cookie?.userid || 0;
      const token = params?.token || params.cookie?.token || '';
      const clienttime = Math.floor(Date.now() / 1000);

      // type: 0=自建/我喜欢，1=收藏。原来写死 1，导致删自建歌单走错分支；
      // 客户端 library-api 一直有传 type，这里却没用，属于参数丢弃。
      // total_ver 同理：原写死 0，服务端乐观锁拿不到真实版本号。
      const dataMap = {
        listid: Number(params.listid),
        total_ver: Number(params.total_ver ?? 0),
        type: Number(params.type ?? 1),
      };

      const aesEncrypt = playlistAesEncrypt(dataMap);

      const p = rsaEncrypt2({ aes: aesEncrypt.key, uid: userid, token }).toUpperCase();

      const paramsMap = {
        clienttime,
        key: signParamsKey(clienttime.toString()),
        last_area: 'gztx',
        clientver,
        appid,
        last_time: clienttime,
        p,
      };

      const respone = await useAxios({
        url: '/v2/delete_list',
        params: paramsMap,
        data: aesEncrypt.str,
        method: 'post',
        encryptType: 'android',
        headers: { 'x-router': 'cloudlist.service.kugou.com' },
        responseType: 'arraybuffer',
        cookie: params?.cookie || {},
      });

      respone.body = playlistAesDecrypt({ str: respone.body.toString('base64'), key: aesEncrypt.key });

      resolve(respone);
    } catch (error) {
      console.log(error);
      answer.body = error;
      resolve(answer);
    }
  });
};
