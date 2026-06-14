/**
 * Seed dos projetos estáticos da UI para o MySQL + Firebase Storage.
 *
 * Uso (a partir de backend/):
 *   npm run seed:projects
 *   npm run seed:projects -- --force     # reenvia imagens e atualiza registros
 *   npm run seed:projects -- --dry-run   # só valida arquivos, sem upload/insert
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
  '../../frontend/src/assets/projetos',
);

const MONTHS = {
  janeiro: 1,
  fevereiro: 2,
  marco: 3,
  março: 3,
  abril: 4,
  maio: 5,
  junho: 6,
  julho: 7,
  agosto: 8,
  setembro: 9,
  outubro: 10,
  novembro: 11,
  dezembro: 12,
};

const PROJECTS = [
  {
    slug: 'ambev-se-69kv',
    name: 'Comissionamento SE 69kV',
    description:
      "Estudo e Comissionamento SE's Ambev. A RSI Engenharia realizou o comissionamento e substituição do relé de proteção da subestação de 69kV da empresa Ambev, localizada em Itapissuma – Pernambuco.",
    dateLabel: 'novembro 28, 2020',
    imageFile: 'comissionamento-se-69kv-melhorado.jpg',
  },
  {
    slug: 'zaffari-se-5500kva',
    name: 'Comissionamento SE 5.500 kVA',
    description:
      'Comissionamento Subestação 13.8kV. A RSI Engenharia realizou o comissionamento da subestação de 13.8kV da empresa Zaffari Teresópolis, localizada no Rio Grande do Sul. Como resultado, apresentamos um excelente trabalho.',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'comissionamento-se-5.500-kva-melhorado.jpg',
  },
  {
    slug: 'curto-circuito-1500kva',
    name: 'Estudos de Curto Circuito e Seletividade 1.500kVA',
    description:
      'Estudos de curto circuito e seletividade para subestação de 1.500kVA / 13.8kV. Desenvolvimento de ECS de subesta; Elaboração de Coordenadogramas; Ajustes de Relé de Proteção de Fase e Neutro;',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'estudo-de-curto-circuito-se-1.500kva-melhorado.jpg',
  },
  {
    slug: 'hidraulico-bim',
    name: 'Projeto Hidráulico em BIM',
    description:
      'A RSI Engenharia conta com diversas soluções em projeto Hidráulico em BIM Projeto Drenagem BIM; Projeto Hidráulico BIM; Projeto Pluvial BIM; Memorial Descritivo; Listagem de Material; Projeto Elétrico das Bombas.',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'hidraulico-em-bim-marista-santo-antonio-melhorado.jpg',
  },
  {
    slug: 'ppci-bim',
    name: 'Projeto de PPCI em BIM',
    description:
      'Local: Agro Indústria – PR Elaboração de Projetos de PPCI em BIM Projeto de SPK em BIM; Projeto de Hidrantes em BIM; Projeto de Alarme de Incêndio em BIM;',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'ppci-em-bim-agro-industria-pr-melhorado.jpg',
  },
  {
    slug: 'sala-eletrica-bim-klabin',
    name: 'Projeto Sala Elétrica em BIM-1000kVA/690V',
    description:
      'Local: Klabin – PR Projeto Sala Elétrica em BIM-1000kVA/690V Projeto Elétrico da sala em BIM; Estudo de curto circuito e seletividade; Estudo de ATPV; Dimensionamento de condutores; Diagrama unifilar',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'sala-eletrica-klabin-melhorado.jpg',
  },
  {
    slug: 'nova-fabrica-randon-triel-ht',
    name: 'Projeto de Nova Fábrica Randon Triel-HT',
    description:
      'Local: Erechim/RS Estudo luminotécnico realizado para nova fábrica da Triel-HT em Erechim/RS Área total em torno de 40.183,46m² Modelamento 3D de toda planta Avaliação dos índices luminotécnicos',
    dateLabel: 'novembro 28, 2020',
    imageFile: 'nova-fabrica-randon-triel-ht-banner-melhorado.jpg',
  },
  {
    slug: 'ar-condicionado-nova-salas',
    name: 'Projeto de Ar Condicionados para Nova Salas',
    description:
      'Local: Campo Bom/RS Cargas Instaladas 100kVA Projeto elétrico completo para instalação Cálculo de alimentadores BT Projeto de painéis elétricos Adequação do QGBT',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-ar-condionados-melhorado.jpg',
  },
  {
    slug: 'renner-otavio-rocha',
    name: 'Adequação de Projetos Elétricos Renner Otávio Rocha',
    description:
      'Local: Porto Alegre/RS Adequação dos projetos para elaboração de documentação para concorrência Elaboração de projetos elétricos Memorial descritivo para concorrência Cálculo de alimentadores BT e MT Levantamento de campo',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-eletrico-renner-otavio-rocha-banner.png',
  },
  {
    slug: 'glp-suape-ii',
    name: 'Projeto Elétrico e Hidráulico Nova Planta GLP Suape II',
    description:
      'Local: Ipojuca/PE Área total: 36.386,13m² Projeto elétrico e hidráulico Potência elétrica de BT completo para o empreendimento; Projetos eluviais e água potável completos para o empreendimento; Projetos hidrossanitários completos',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-eletrico-hidraulico-nova-planta-glp-banner.png',
  },
  {
    slug: 'zaffari-500kva',
    name: 'Projeto Nova Subestação 500kVA CIA Zaffari Comércio e Indústria – Central de Distribuição',
    description:
      'Local: São Paulo/SP Projeto Elétrico Nova Subestação Transformadora Potência Instalada 500kVA Projeto Elétrico Completo Cálculo de Alimentadores BT e MT Toda documentação técnica para aprovação na ENEL',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-nova-subestacao-cia-zaffari-banner-melhorado.jpg',
  },
  {
    slug: 'yapp-3750kva',
    name: 'Projeto Subestação 3,75MVA Yapp Automotive',
    description:
      'Local: Cachoeirinha/RS Projeto Elétrico Nova Subestação Transformadora Potenciada Instalada 3750kVA Projeto Elétrico Completo Cálculo de Alimentadores BT e MT Levantamento de Campo',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-subestacao-yapp-automotive-banner-melhorado.jpg',
  },
  {
    slug: 'souza-cruz-filtro-manga',
    name: 'Projeto Filtro de Manga – Souza Cruz',
    description:
      'Local: Cachoeirinha/RS Projeto de filtro de manga – Solidworks Projeto Mecânico no Solidworks Detalhamento de peças para fabricação Levantamento de campo para projeto',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-filtro-de-manga-souza-cruz-banner-melhorado.jpg',
  },
  {
    slug: 'sl-brasil-ampliacao',
    name: 'Projeto de Ampliação da empresa SL do Brasil',
    description:
      'Local: Gravataí/RS Área total 5.769,86m² Área ampliada: 1.500m² Projeto de PPCI área total 5.769,86m² Aprovação nos Bombeiros Projetos Elétrico Projetos Luminotécnico Projetos de Aterramento Projetos Hidrossanitários Projetos de Utilidades',
    dateLabel: 'setembro 13, 2020',
    imageFile: 'projeto-ampliacao-sl-do-brasil-banner-melhorado.jpg',
  },
];

function parsePortugueseDate(label) {
  const match = label
    .trim()
    .toLowerCase()
    .match(/^([a-zç]+)\s+(\d{1,2}),\s*(\d{4})$/);

  if (!match) {
    throw new Error(`Formato de data inválido: "${label}"`);
  }

  const month = MONTHS[match[1]];

  if (!month) {
    throw new Error(`Mês não reconhecido em: "${label}"`);
  }

  const day = Number(match[2]);
  const year = Number(match[3]);

  return new Date(Date.UTC(year, month - 1, day));
}

function getContentType(fileName) {
  const ext = path.extname(fileName).toLowerCase();

  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';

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
    throw new Error(`Imagem não encontrada: ${absolutePath}`);
  }

  return absolutePath;
}

async function seedProject(project, { dryRun, force }) {
  const conclusionDate = parsePortugueseDate(project.dateLabel);
  const localImagePath = resolveImagePath(project.imageFile);
  const extension = path.extname(project.imageFile);
  const storagePath = `projects/${project.slug}/cover${extension}`;

  const existing = await prisma.project.findFirst({
    where: { name: project.name },
  });

  if (existing && !force) {
    console.log(`↷ Ignorado (já existe): ${project.name}`);
    return { action: 'skipped' };
  }

  if (dryRun) {
    console.log(`✓ OK (dry-run): ${project.name} → ${storagePath}`);
    return { action: 'dry-run' };
  }

  const buffer = fs.readFileSync(localImagePath);
  const contentType = getContentType(project.imageFile);
  const imageUrl = await uploadToFirebase(storagePath, buffer, contentType);

  if (existing) {
    await prisma.project.update({
      where: { id: existing.id },
      data: {
        description: project.description,
        image: imageUrl,
        conclusionDate,
      },
    });

    console.log(`↺ Atualizado: ${project.name}`);
    return { action: 'updated' };
  }

  await prisma.project.create({
    data: {
      name: project.name,
      description: project.description,
      image: imageUrl,
      conclusionDate,
    },
  });

  console.log(`✓ Criado: ${project.name}`);
  return { action: 'created' };
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const force = args.includes('--force');

  console.log(`Projetos a importar: ${PROJECTS.length}`);
  console.log(`Assets: ${ASSETS_DIR}`);
  console.log(`Modo: ${dryRun ? 'dry-run' : force ? 'force' : 'normal'}\n`);

  if (!fs.existsSync(ASSETS_DIR)) {
    throw new Error(`Pasta de assets não encontrada: ${ASSETS_DIR}`);
  }

  for (const project of PROJECTS) {
    resolveImagePath(project.imageFile);
    parsePortugueseDate(project.dateLabel);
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

  for (const project of PROJECTS) {
    const result = await seedProject(project, { dryRun, force });
    summary[`${result.action}`] = (summary[`${result.action}`] || 0) + 1;
  }

  console.log('\nResumo:');
  console.log(`  Criados:   ${summary.created || 0}`);
  console.log(`  Atualizados: ${summary.updated || 0}`);
  console.log(`  Ignorados: ${summary.skipped || 0}`);
  if (dryRun) {
    console.log(`  Validados (dry-run): ${summary['dry-run'] || 0}`);
  }
}

main()
  .catch((error) => {
    console.error('\nErro no seed de projetos:');
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
