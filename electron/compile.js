#!/usr/bin/env node
'use strict';

/**
 * Sepanj Browser — Bytenode V8 Bytecode Compiler (electron/compile.js)
 * Crafted by KeyXerxes
 *
 * Compiles sensitive Electron main-process JavaScript files into V8 binary
 * bytecode (.jsc) bound to the exact Electron Chromium/V8 version installed.
 *
 * Targets:
 *  - electron/main.js -> electron/main.jsc
 *
 * Usage:
 *   node electron/compile.js
 */

const fs = require('node:fs');
const path = require('node:path');

let bytenode;
try {
  bytenode = require('bytenode');
} catch {
  console.error('❌ پکیج bytenode نصب نیست. ابتدا آن را نصب کنید:');
  console.error('   npm install bytenode');
  process.exit(1);
}

const TARGETS = [
  {
    src: path.join(__dirname, 'main.js'),
    out: path.join(__dirname, 'main.jsc'),
    label: 'main.js',
  },
];

async function compileAll() {
  console.log('🛡️ شروع کامپایل بایت‌کد امن Electron با Bytenode...');
  console.log('');

  for (const target of TARGETS) {
    if (!fs.existsSync(target.src)) {
      console.error(`❌ فایل مبدا پیدا نشد: ${target.src}`);
      process.exit(1);
    }

    // Remove stale .jsc artifact before compiling
    if (fs.existsSync(target.out)) {
      fs.unlinkSync(target.out);
    }

    console.log(`⚙️ در حال تبدیل ${target.label} به بایت‌کد باینری...`);

    await bytenode.compileFile({
      filename: target.src,
      output: target.out,
      electron: true,
      compileAsModule: true,
    });

    if (!fs.existsSync(target.out)) {
      console.error(`❌ فایل خروجی ساخته نشد: ${target.out}`);
      process.exit(1);
    }

    const sizeKb = (fs.statSync(target.out).size / 1024).toFixed(1);
    console.log(`✅ ساخته شد: ${path.basename(target.out)} (${sizeKb} KB)`);
  }

  console.log('');
  console.log('✅ کامپایل بایت‌کد V8 (.jsc) با موفقیت انجام شد.');
}

compileAll().catch((err) => {
  console.error('❌ خطا هنگام کامپایل با Bytenode:');
  console.error(err && err.stack ? err.stack : String(err));
  process.exit(1);
});
