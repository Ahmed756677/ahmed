import { cp, mkdir, mkdtemp, rename, rm, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicFiles } from './public-files.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
if ((await readFile(path.join(root, 'CNAME'), 'utf8')).trim() !== 'ahmedabdullah.sa') {
  throw new Error('Unexpected custom domain');
}
const temporary = await mkdtemp(path.join(root, '.dist-build-'));
try {
  for (const file of publicFiles) {
    const dest = path.join(temporary, file);
    await mkdir(path.dirname(dest), { recursive: true });
    await cp(path.join(root, file), dest, { errorOnExist: true });
  }
  await rm(output, { recursive: true, force: true });
  try {
    await rename(temporary, output);
  } catch (error) {
    // Windows can refuse a directory rename while the local preview is open.
    // The staged tree contains only the public allowlist.
    if (process.platform !== 'win32' || error.code !== 'EPERM') throw error;
    await cp(temporary, output, { recursive: true });
  }
} finally {
  await rm(temporary, { recursive: true, force: true });
}
console.log(`Staged ${publicFiles.length} public files in dist/.`);
