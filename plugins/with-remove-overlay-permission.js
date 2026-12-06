/**
 * 移除发布包里不该存在的悬浮窗权限。
 *
 * 背景：expo prebuild 生成的 app/src/main/AndroidManifest.xml 里带着
 * `android.permission.SYSTEM_ALERT_WINDOW`（React Native 模板遗留，本来是给
 * debug 的 dev overlay 用的）。它会一路合并进 release 包：
 *
 *   manifest-merger-release-report.txt:
 *     uses-permission#android.permission.SYSTEM_ALERT_WINDOW
 *     ADDED from app/src/main/AndroidManifest.xml:8:3-75
 *
 * 本 App 没有任何悬浮窗功能，留着这条权限的后果：
 *   1. 上架审核（Google Play 的「在其他应用上层显示」属敏感权限）会被追问用途；
 *   2. 用户侧权限列表里多出一条高风险项，影响信任。
 *
 * 这里在 manifest 生成阶段把它剔掉。注意 android/ 不入版本库，
 * 所以必须用 config plugin 而不是手工改生成出来的 manifest。
 */
const { withAndroidManifest } = require('@expo/config-plugins');

/** 确认无用后要剔除的权限。新增条目需要先查 manifest-merger-release-report.txt 的来源。 */
const REMOVED_PERMISSIONS = ['android.permission.SYSTEM_ALERT_WINDOW'];

function withRemoveOverlayPermission(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const permissions = manifest['uses-permission'];

    if (Array.isArray(permissions)) {
      manifest['uses-permission'] = permissions.filter((item) => {
        const name = item && item.$ && item.$['android:name'];
        return !REMOVED_PERMISSIONS.includes(name);
      });
    }

    return cfg;
  });
}

module.exports = withRemoveOverlayPermission;
