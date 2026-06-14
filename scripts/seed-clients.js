/**
 * Seed dos logos de clientes estáticos da UI para o MySQL + Firebase Storage.
 *
 * Uso (a partir de backend/):
 *   npm run seed:clients
 *   npm run seed:clients -- --force     # reenvia logos e atualiza registros
 *   npm run seed:clients -- --dry-run   # só valida arquivos, sem upload/insert
 *
 * Requer no .env:
 *   DATABASE_URL, GOOGLE_APPLICATION_CREDENTIALS, FIREBASE_STORAGE_BUCKET
 */

const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getStorage } = require('firebase-admin/storage');

require('dotenv').config({ path: path.join(__dirname, '../.env') });

const prisma = new PrismaClient();

const ASSETS_DIR = path.resolve(
  __dirname,
  '../../frontend/src/assets/clientes',
);

const CLIENTS = [
  { slug: 'ambev', name: 'Ambev', imageFile: 'ambev.png', sortOrder: 1 },
  { slug: 'campo-bom', name: 'Campo Bom', imageFile: 'campo-bom.png', sortOrder: 2 },
  { slug: 'dmae', name: 'DMAE', imageFile: 'dmae.png', sortOrder: 3 },
  { slug: 'dolphin', name: 'Dolphin', imageFile: 'dolphin.png', sortOrder: 4 },
  { slug: 'gestamp', name: 'Gestamp', imageFile: 'gestamp.png', sortOrder: 5 },
  { slug: 'glp', name: 'GLP', imageFile: 'glp.png', sortOrder: 6 },
  { slug: 'gm', name: 'GM', imageFile: 'gm.png', sortOrder: 7 },
  { slug: 'griza', name: 'Griza', imageFile: 'griza.png', sortOrder: 8 },
  { slug: 'hds', name: 'HDS', imageFile: 'hds.png', sortOrder: 9 },
  { slug: 'heineken', name: 'Heineken', imageFile: 'heineken.png', sortOrder: 10 },
  { slug: 'inbetta', name: 'InBetta', imageFile: 'inBetta.png', sortOrder: 11 },
  { slug: 'lamb', name: 'Lamb', imageFile: 'lamb.png', sortOrder: 12 },
  { slug: 'pirelli', name: 'Pirelli', imageFile: 'pirelli.png', sortOrder: 13 },
  { slug: 'potencial', name: 'Potencial', imageFile: 'potencial.png', sortOrder: 14 },
  { slug: 'prometeon', name: 'Prometeon', imageFile: 'prometeon.png', sortOrder: 15 },
  { slug: 'random', name: 'Random', imageFile: 'random.png', sortOrder: 16 },
  { slug: 'renner', name: 'Renner', imageFile: 'renner.png', sortOrder: 17 },
  { slug: 'spm', name: 'SPM', imageFile: 'spm.png', sortOrder: 18 },
  { slug: 'unifertil', name: 'Unifertil', imageFile: 'unifertil.png', sortOrder: 19 },
  { slug: 'xpp', name: 'XPP', imageFile: 'xpp.png', sortOrder: 20 },
  { slug: 'zaffari', name: 'Zaffari', imageFile: 'zaffari.png', sortOrder: 21 },
];

function getContentType(fileName) {
  const ext = path.extname(fileName).toLowerCase();

  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';

  return 'application/octet-stream';
}

function initFirebase() {
  if (getApps().length > 0) {
    return;
  }

  const storageBucket = process.env.FIREBASE_STORAGE_BUCKET;

  if (!storageBucket) {
    throw new Error('FIREBASE_STORAGE_BUCKET não definido no .env');
  }

  const googleCredentials = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const serviceAccountPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

  if (googleCredentials) {
    const credentialsPath = path.isAbsolute(googleCredentials)
      ? googleCredentials
      : path.resolve(process.cwd(), googleCredentials);

    if (!fs.existsSync(credentialsPath)) {
      throw new Error(
        `Arquivo de credenciais não encontrado: ${credentialsPath}`,
      );
    }

    const serviceAccount = JSON.parse(
      fs.readFileSync(credentialsPath, 'utf8'),
    );

    initializeApp({
      credential: cert(serviceAccount),
      storageBucket,
    });

    return;
  }

  if (serviceAccountPath) {
    const absolutePath = path.resolve(process.cwd(), serviceAccountPath);

    if (!fs.existsSync(absolutePath)) {
      throw new Error(
        `Arquivo de credenciais não encontrado: ${absolutePath}`,
      );
    }

    const serviceAccount = JSON.parse(fs.readFileSync(absolutePath, 'utf8'));

    initializeApp({
      credential: cert(serviceAccount),
      storageBucket,
    });

    return;
  }

  throw new Error(
    'Configure GOOGLE_APPLICATION_CREDENTIALS ou FIREBASE_SERVICE_ACCOUNT_PATH no .env',
  );
}

async function uploadToFirebase(storagePath, buffer, contentType) {
  const bucket = getStorage().bucket(process.env.FIREBASE_STORAGE_BUCKET);
  const file = bucket.file(storagePath);
  const downloadToken = randomUUID();

  await file.save(buffer, {
    metadata: {
      contentType,
      metadata: {
        firebaseStorageDownloadTokens: downloadToken,
      },
    },
  });

  const encodedPath = encodeURIComponent(storagePath);

  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodedPath}?alt=media&token=${downloadToken}`;
}

function resolveImagePath(imageFile) {
  const absolutePath = path.join(ASSETS_DIR, imageFile);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Logo não encontrado: ${absolutePath}`);
  }

  return absolutePath;
}

async function seedClient(client, { dryRun, force }) {
  const localImagePath = resolveImagePath(client.imageFile);
  const extension = path.extname(client.imageFile);
  const storagePath = `clients/${client.slug}/logo${extension}`;

  const existing = await prisma.client.findFirst({
    where: { name: client.name },
  });

  if (existing && !force) {
    console.log(`↷ Ignorado (já existe): ${client.name}`);
    return { action: 'skipped' };
  }

  if (dryRun) {
    console.log(
      `✓ OK (dry-run): ${client.name} [ordem ${client.sortOrder}] → ${storagePath}`,
    );
    return { action: 'dry-run' };
  }

  const buffer = fs.readFileSync(localImagePath);
  const contentType = getContentType(client.imageFile);
  const imageUrl = await uploadToFirebase(storagePath, buffer, contentType);

  if (existing) {
    await prisma.client.update({
      where: { id: existing.id },
      data: {
        image: imageUrl,
        sortOrder: client.sortOrder,
      },
    });

    console.log(`↺ Atualizado: ${client.name}`);
    return { action: 'updated' };
  }

  await prisma.client.create({
    data: {
      name: client.name,
      image: imageUrl,
      sortOrder: client.sortOrder,
    },
  });

  console.log(`✓ Criado: ${client.name}`);
  return { action: 'created' };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');

  console.log(`Clientes a importar: ${CLIENTS.length}`);
  console.log(`Assets: ${ASSETS_DIR}`);
  console.log(`Modo: ${dryRun ? 'dry-run' : force ? 'force' : 'normal'}\n`);

  if (!fs.existsSync(ASSETS_DIR)) {
    throw new Error(`Pasta de assets não encontrada: ${ASSETS_DIR}`);
  }

  for (const client of CLIENTS) {
    resolveImagePath(client.imageFile);
  }

  if (!dryRun) {
    initFirebase();
  }

  const summary = {
    created: 0,
    updated: 0,
    skipped: 0,
    dryRun: 0,
  };

  for (const client of CLIENTS) {
    const result = await seedClient(client, { dryRun, force });
    summary[`${result.action}`] = (summary[`${result.action}`] || 0) + 1;
  }

  console.log('\nResumo:');
  console.log(`  Criados:     ${summary.created || 0}`);
  console.log(`  Atualizados: ${summary.updated || 0}`);
  console.log(`  Ignorados:   ${summary.skipped || 0}`);
  if (dryRun) {
    console.log(`  Validados (dry-run): ${summary['dry-run'] || 0}`);
  }
}

main()
  .catch((error) => {
    console.error('\nErro no seed de clientes:');
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
