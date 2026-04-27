#!/bin/bash
set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"

echo "🌱 Seeding payroll production database..."
echo ""
echo "⚠️  This will create default admin users if they don't exist."
read -p "Continue? (yes/no): " confirm
[ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

# Run seed on production server via SSH
ssh -p 2488 aatilis.ir "docker exec atlas-payroll-prod node -e \"
const { PrismaClient } = require('@prisma/payroll-client');
const bcrypt = require('bcryptjs');

async function seed() {
  const prisma = new PrismaClient();
  try {
    const hashedPassword = await bcrypt.hash('ParsHoonam@2025!Secure', 10);
    
    await prisma.user.upsert({
      where: { email: 'aatilis@pars-hoonam.ir' },
      update: {},
      create: {
        email: 'aatilis@pars-hoonam.ir',
        name: 'مدیر سیستم - آتیلیس',
        password: hashedPassword,
        role: 'ADMIN',
        isActive: true
      }
    });
    
    await prisma.user.upsert({
      where: { email: 'zeynab.esfezari@pars-hoonam.ir' },
      update: {},
      create: {
        email: 'zeynab.esfezari@pars-hoonam.ir',
        name: 'زینب اسفزاری',
        password: hashedPassword,
        role: 'ADMIN',
        isActive: true
      }
    });
    
    console.log('✅ Users created: aatilis, zeynab.esfezari');
    console.log('🔐 Default password: ParsHoonam@2025!Secure');
  } finally {
    await prisma.\\\$disconnect();
  }
}

seed().catch(console.error);
\""

echo "✅ Payroll seed complete!"
