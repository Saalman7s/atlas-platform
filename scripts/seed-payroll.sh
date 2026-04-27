#!/bin/bash
# Seed payroll database in production
# Usage: ./scripts/seed-payroll.sh
set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"

echo "🌱 Seeding payroll production database..."
echo ""
echo "⚠️  This will create default admin users if they don't exist."
read -p "Continue? (yes/no): " confirm
[ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

# Run seed script inside the container
docker exec atlas-payroll-prod node -e "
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
      await prisma.\$disconnect();
    }
  }
  
  seed().catch(console.error);
"

echo "✅ Payroll seed complete!"
