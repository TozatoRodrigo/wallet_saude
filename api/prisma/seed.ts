import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
  { name: 'Exames', icon: 'FileSearch', color: '#2563eb', isDefault: true },
  { name: 'Receitas', icon: 'FileText', color: '#16a34a', isDefault: true },
  { name: 'Laudos', icon: 'ClipboardList', color: '#ca8a04', isDefault: true },
  { name: 'Vacinas', icon: 'Syringe', color: '#dc2626', isDefault: true },
  { name: 'Consultas', icon: 'Calendar', color: '#9333ea', isDefault: true },
  { name: 'Outros', icon: 'Folder', color: '#6b7280', isDefault: true },
];

async function main() {
  const existing = await prisma.category.count({ where: { isDefault: true } });
  if (existing > 0) {
    console.log('Seed: categorias padrão já existem.');
    return;
  }
  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((cat) => ({
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      isDefault: true,
    })),
  });
  console.log('Seed: categorias padrão criadas.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
