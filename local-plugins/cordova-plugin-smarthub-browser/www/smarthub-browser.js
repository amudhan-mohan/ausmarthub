var exec = require('cordova/exec');

var SmartHubBrowser = {
    open: function (url, options, onEvent, onError) {
        if (typeof options === 'function') {
            onError = onEvent;
            onEvent = options;
            options = {};
        }
        options = options || {};
        exec(onEvent || function () {}, onError || function () {}, 'SmartHubBrowser', 'open', [url, options]);
    },

    close: function (onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'close', []);
    },

    setAdBlockEnabled: function (enabled, onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'setAdBlockEnabled', [!!enabled]);
    },

    isAvailable: function (onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'isAvailable', []);
    },

    setSystemBars: function (isDark, onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'setSystemBars', [!!isDark]);
    },

    openExternal: function (url, onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'openExternal', [url]);
    },

    setOrientation: function (mode, onSuccess, onError) {
        exec(onSuccess || function () {}, onError || function () {}, 'SmartHubBrowser', 'setOrientation', [mode || 'unspecified']);
    }
};

module.exports = SmartHubBrowser;
