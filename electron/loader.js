'use strict';

/**
 * Sepanj Browser — Protected Entrypoint Loader (electron/loader.js)
 * Crafted by KeyXerxes
 *
 * This is the sole "main" entrypoint for the packaged Electron application.
 * It initializes the Bytenode V8 bytecode loader and executes the compiled
 * binary main.jsc so raw main.js source code is never shipped in the .exe build.
 */

const fs = require('node:fs');
const path = require('node:path');
const { app, dialog } = require('electron');

const compiledMainPath = path.join(__dirname, 'main.jsc');
const sourceMainPath = path.join(__dirname, 'main.js');

function boot() {
  if (fs.existsSync(compiledMainPath)) {
    try {
      require('bytenode');
      require(compiledMainPath);
      return;
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      console.error('[Sepanj Loader] Failed to load main.jsc:', message);
      app.whenReady().then(() => {
        dialog.showErrorBox(
          'خطای اجرای مرورگر سپنج',
          'بارگذاری هسته محافظت‌شده برنامه (main.jsc) با خطا مواجه شد. لطفاً برنامه را مجدداً نصب کنید.'
        );
        app.exit(1);
      });
      return;
    }
  }

  // Allow plain main.js ONLY during local unpackaged development
  if (!app.isPackaged && fs.existsSync(sourceMainPath)) {
    require(sourceMainPath);
    return;
  }

  app.whenReady().then(() => {
    dialog.showErrorBox(
      'فایل هسته برنامه یافت نشد',
      'فایل باینری main.jsc در بسته نصب یافت نشد. لطفاً نسخه رسمی مرورگر سپنج را دریافت کنید.'
    );
    app.exit(1);
  });
}

boot();
