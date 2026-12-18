/**
 * Seeds 55 water purifier products into Firestore `products` collection.
 * Usage:
 *   FIREBASE_API_KEY=... FIREBASE_PROJECT_ID=... FIREBASE_APP_ID=... node scripts/seed-products.mjs
 * Or simply click "Seed 55 Products to Firestore" inside the Admin Panel -> Catalog tab!
 */
import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { doc, getFirestore, writeBatch } from 'firebase/firestore';

const catalogPath = path.resolve('shared/catalog-data.ts');
const raw = fs.readFileSync(catalogPath, 'utf8');

// Extract IMG constants and CATALOG_PRODUCTS array cleanly
const imgSection = raw.match(/const IMG = (\{[\s\S]*?\});/)?.[1];
const arrSection = raw.match(/export const CATALOG_PRODUCTS: Product\[\] = (\[[\s\S]*\]);/)?.[1];

if (!imgSection || !arrSection) {
  console.error('Could not parse shared/catalog-data.ts');
  process.exit(1);
}

const IMG = new Function(`return ${imgSection}`)();
const products = new Function('IMG', `return ${arrSection}`)(IMG);

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN || process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.FIREBASE_APP_ID || process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
  console.error(
    'Missing Firebase env vars. Set FIREBASE_API_KEY, FIREBASE_PROJECT_ID, FIREBASE_APP_ID — or use the 1-click Seed button in the Admin Panel!'
  );
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const batch = writeBatch(db);
for (const p of products) {
  batch.set(doc(db, 'products', p.id), p);
}

await batch.commit();
console.log(`Successfully seeded ${products.length} products into Firestore!`);
process.exit(0);
