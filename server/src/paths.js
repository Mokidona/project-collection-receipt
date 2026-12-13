import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const seedImagesDir = path.join(__dirname, '..', 'seed-images');
