const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Administrador';

  if (!email || !password) {
    console.log('ADMIN_EMAIL e ADMIN_PASSWORD não definidos — seed ignorado.');
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { email: normalizedEmail },
    update: {
      name,
      password: hashedPassword,
      role: 'admin',
    },
    create: {
      email: normalizedEmail,
      name,
      password: hashedPassword,
      role: 'admin',
    },
  });

  console.log(`Usuário admin pronto: ${normalizedEmail}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
