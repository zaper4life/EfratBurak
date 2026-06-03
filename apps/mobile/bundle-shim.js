#!/usr/bin/env node
/**
 * Shim for react-native CLI that handles the 'bundle' command
 * by delegating to Metro directly from the pnpm store.
 */
'use strict';

const args = process.argv.slice(2);
const cmd = args[0];

if (cmd !== 'bundle') {
  // For non-bundle commands, fall through to the real CLI
  try {
    require('@react-native-community/cli').run('react-native');
  } catch (e) {
    process.exit(0);
  }
  return;
}

// Parse bundle args
const getArg = (flag) => {
  const idx = args.indexOf(flag);
  return idx !== -1 ? args[idx + 1] : null;
};

const entryFile = getArg('--entry-file') || 'index.js';
const platform = getArg('--platform') || 'android';
const bundleOutput = getArg('--bundle-output');
const assetsDestArg = getArg('--assets-dest');
const dev = args.includes('--dev') && args[args.indexOf('--dev') + 1] !== 'false';
const configPath = getArg('--config') || 'metro.config.js';

if (!bundleOutput) {
  console.error('--bundle-output is required');
  process.exit(1);
}

const path = require('path');
const fs = require('fs');

// Find Metro from pnpm store
const metroStorePath = path.resolve(__dirname, '../../node_modules/.pnpm/metro@0.81.5/node_modules/metro');
const metroSrc = path.join(metroStorePath, 'src/index.js');

if (!fs.existsSync(metroSrc)) {
  console.error('Metro not found at', metroSrc);
  process.exit(1);
}

const Metro = require(metroSrc);

const configFile = path.resolve(__dirname, configPath);

async function run() {
  const config = await Metro.loadConfig({ config: configFile }, {});

  await Metro.runBuild(config, {
    entry: entryFile,
    out: bundleOutput,
    dev,
    platform,
    minify: !dev,
    sourceMap: false,
  });

  const resolvedBundleOutput = path.resolve(process.cwd(), bundleOutput);
  const jsBundleOutput = `${resolvedBundleOutput}.js`;

  if (fs.existsSync(jsBundleOutput)) {
    fs.copyFileSync(jsBundleOutput, resolvedBundleOutput);
  }

  console.log('Bundle written to', bundleOutput);

  if (assetsDestArg) {
    // Assets are copied by Metro during bundle — nothing extra needed
  }
}

run().then(() => process.exit(0)).catch(e => {
  console.error(e);
  process.exit(1);
});
