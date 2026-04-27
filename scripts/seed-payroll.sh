#!/bin/bash
set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"

echo "🌱 Seeding payroll production database..."
echo ""
echo "⚠️  This will create default admin users if they don't exist."
read -p "Continue? (yes/no): " confirm
[ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

# Install bcryptjs if missing, then run seed
docker exec atlas-payroll-prod sh -c "
  npm list bcryptjs > /dev/null 2>&1 || npm install bcryptjs --no-save
  node -e \"
    const { PrismaClient } = require('@prisma/payroll-client');
    const bcrypt = require('bcryptjs');
    
    async function seed() {
      const prisma = new PrismaClient();
      try {
        const hashedPassword = await bcrypt.hash('123456', 10);
        
        await prisma.user.upsert({
          where: { email: 'admin@payroll.local' },
          update: {},
          create: {
            email: 'admin@payroll.local',
            name: 'Admin',
            password: hashedPassword,
            role: 'ADMIN'
          }
        });
        
        console.log('✅ Admin user created/verified');
      } finally {
        await prisma.\\\$disconnect();
      }
    }
    
    seed().catch(console.error);
  \"
"

echo "✅ Payroll seed complete!"
