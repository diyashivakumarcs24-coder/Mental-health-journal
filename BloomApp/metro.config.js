// BloomApp/metro.config.js
// Metro bundler config — must extend expo/metro-config for Expo SDK 54

const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = config;
