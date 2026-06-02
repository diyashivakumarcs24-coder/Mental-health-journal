// BloomApp/babel.config.js
// Babel config for Expo SDK 54 + Reanimated 4

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // react-native-reanimated MUST be the last plugin
      'react-native-reanimated/plugin',
    ],
  };
};
