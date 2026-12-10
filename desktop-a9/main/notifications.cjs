"use strict";
const { Notification } = require('electron');

/** Shows a native OS notification (Windows toast / macOS banner) when supported. */
function notify(title, body) {
  if (!Notification.isSupported()) return false;
  new Notification({ title, body, silent: true }).show();
  return true;
}

module.exports = { notify };
