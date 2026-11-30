import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { syncWorks } from './sync-works.ts';

const ROOT_DIR = process.cwd();
const HUGO_DIR = path.join(ROOT_DIR, 'hugo');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const WORKS_DIR = path.join(ROOT_DIR, 'works');
const PORT = 3000;

function buildStaticSite(): void {
  const summary = syncWorks();
  execSync(`hugo --source "${HUGO_DIR}" --destination "${DIST_DIR}" --cleanDestinationDir`, {
    stdio: 'inherit',
  });
  console.log(
    `[hugo] Built pure static site -> dist/ (${summary.categories} categories, ${summary.works} works, ${summary.images} images)`
  );
}

buildStaticSite();

const app = express();
app.use(express.static(DIST_DIR));

// Fallback to 404 or index cleanly
app.use((_req, res) => {
  const notFound = path.join(DIST_DIR, '404.html');
  if (fs.existsSync(notFound)) {
    res.status(404).sendFile(notFound);
  } else {
    res.status(404).send('Not found');
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Pure static Hugo site running at http://0.0.0.0:${PORT}`);
});

// Watch works/ and hugo/layouts|static|hugo.toml for changes when DISABLE_HMR !== 'true'
if (process.env.DISABLE_HMR !== 'true') {
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  const triggerRebuild = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      try {
        buildStaticSite();
      } catch (err) {
        console.error('[hugo] Rebuild failed:', err);
      }
    }, 250);
  };

  [
    WORKS_DIR,
    path.join(HUGO_DIR, 'layouts'),
    path.join(HUGO_DIR, 'static'),
    path.join(HUGO_DIR, 'hugo.toml'),
  ].forEach((watchTarget) => {
    if (fs.existsSync(watchTarget)) {
      fs.watch(watchTarget, { recursive: true }, triggerRebuild);
    }
  });
}
