import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const WORKS_DIR = path.join(ROOT_DIR, 'works');
const HUGO_CONTENT_WORKS_DIR = path.join(ROOT_DIR, 'hugo', 'content', 'works');

const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.svg',
  '.avif',
]);

const WORK_EXTENSIONS = ['.mcpaint', '.mcpreset'];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function syncWorks(): { categories: number; works: number; images: number } {
  if (!fs.existsSync(WORKS_DIR)) {
    fs.mkdirSync(WORKS_DIR, { recursive: true });
  }

  // Clean generated Hugo content/works directory so removed works/categories stay in sync
  fs.rmSync(HUGO_CONTENT_WORKS_DIR, { recursive: true, force: true });
  fs.mkdirSync(HUGO_CONTENT_WORKS_DIR, { recursive: true });

  fs.writeFileSync(
    path.join(HUGO_CONTENT_WORKS_DIR, '_index.md'),
    `---\ntitle: "All Works"\n---\n`,
    'utf8'
  );

  const entries = fs.readdirSync(WORKS_DIR, { withFileTypes: true });
  const categoryDirs = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

  let totalCategories = 0;
  let totalWorks = 0;
  let totalImages = 0;

  categoryDirs.forEach((catEntry, catIndex) => {
    const categoryName = catEntry.name;
    const categorySourceDir = path.join(WORKS_DIR, categoryName);
    const categoryHugoDir = path.join(HUGO_CONTENT_WORKS_DIR, categoryName);

    fs.mkdirSync(categoryHugoDir, { recursive: true });
    fs.writeFileSync(
      path.join(categoryHugoDir, '_index.md'),
      `---\ntitle: ${JSON.stringify(categoryName)}\nweight: ${catIndex + 1}\n---\n`,
      'utf8'
    );
    totalCategories += 1;

    const catItems = fs.readdirSync(categorySourceDir, { withFileTypes: true });
    const workFileEntries = catItems
      .filter((item) => {
        if (!item.isFile()) return false;
        const lowerName = item.name.toLowerCase();
        return WORK_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));

    workFileEntries.forEach((fileEntry, workIndex) => {
      const mcpaintFileName = fileEntry.name;
      const workExt =
        WORK_EXTENSIONS.find((ext) => mcpaintFileName.toLowerCase().endsWith(ext)) ?? '';
      const workName = mcpaintFileName.slice(0, -workExt.length);
      const mcpaintSourcePath = path.join(categorySourceDir, mcpaintFileName);
      const mcpaintStat = fs.statSync(mcpaintSourcePath);

      const workHugoDir = path.join(categoryHugoDir, workName);
      const workFilesDir = path.join(workHugoDir, 'files');
      const workPlatesDir = path.join(workHugoDir, 'plates');

      fs.mkdirSync(workFilesDir, { recursive: true });
      fs.mkdirSync(workPlatesDir, { recursive: true });

      // Copy original .mcpaint deliverable into Hugo leaf bundle
      fs.copyFileSync(mcpaintSourcePath, path.join(workFilesDir, mcpaintFileName));

      // Look for same-named folder <works>/<category>/<workName>/ containing display images
      const imagesSourceDir = path.join(categorySourceDir, workName);
      let imageCount = 0;

      if (fs.existsSync(imagesSourceDir) && fs.statSync(imagesSourceDir).isDirectory()) {
        const imgEntries = fs
          .readdirSync(imagesSourceDir, { withFileTypes: true })
          .filter((img) => {
            if (!img.isFile() || img.name.startsWith('.')) return false;
            const ext = path.extname(img.name).toLowerCase();
            return IMAGE_EXTENSIONS.has(ext);
          })
          .sort((a, b) =>
            a.name.localeCompare(b.name, 'zh-CN', { numeric: true, sensitivity: 'base' })
          );

        imgEntries.forEach((img, idx) => {
          const prefix = String(idx + 1).padStart(3, '0');
          // Keep original filename readable while prefix ensures exact natural sort in Hugo
          const destName = `${prefix}_${img.name}`;
          fs.copyFileSync(
            path.join(imagesSourceDir, img.name),
            path.join(workPlatesDir, destName)
          );
          imageCount += 1;
          totalImages += 1;
        });
      }

      const frontmatter = [
        '---',
        `title: ${JSON.stringify(workName)}`,
        `category: ${JSON.stringify(categoryName)}`,
        `mcpaintName: ${JSON.stringify(mcpaintFileName)}`,
        `mcpaintSize: ${JSON.stringify(formatBytes(mcpaintStat.size))}`,
        `updatedDate: ${JSON.stringify(formatDate(mcpaintStat.mtime))}`,
        `imageCount: ${imageCount}`,
        `weight: ${workIndex + 1}`,
        '---',
        '',
      ].join('\n');

      fs.writeFileSync(path.join(workHugoDir, 'index.md'), frontmatter, 'utf8');
      totalWorks += 1;
    });
  });

  return { categories: totalCategories, works: totalWorks, images: totalImages };
}

// Run directly if executed as CLI
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isDirectExecution) {
  const result = syncWorks();
  console.log(
    `[sync-works] Synced ${result.categories} categories, ${result.works} works, ${result.images} showcase images into hugo/content/works.`
  );
}
