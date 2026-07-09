#!/bin/bash

# Script to seed organizational units for a given organization (etebar only —
# OrganizationalUnit is an etebar-specific data model, not shared across apps)
# Usage: ./scripts/dev/seed-org-units-etebar.sh [organization-id]

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🌱 Seed Organizational Units${NC}"
echo "================================"

# Check if organization ID is provided
if [ -z "$1" ]; then
  echo -e "${YELLOW}No organization ID provided. Fetching first organization...${NC}"
  ORG_ID=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -t -c "SELECT id FROM \"Organization\" LIMIT 1;" | xargs)
  
  if [ -z "$ORG_ID" ]; then
    echo -e "${RED}❌ No organization found in database${NC}"
    echo "Please create an organization first or provide an organization ID"
    exit 1
  fi
  
  echo -e "${GREEN}✓ Found organization: ${ORG_ID}${NC}"
else
  ORG_ID=$1
  echo -e "${GREEN}Using organization ID: ${ORG_ID}${NC}"
fi

# Check if organization exists
ORG_EXISTS=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -t -c "SELECT COUNT(*) FROM \"Organization\" WHERE id = '$ORG_ID';" | xargs)

if [ "$ORG_EXISTS" = "0" ]; then
  echo -e "${RED}❌ Organization with ID $ORG_ID not found${NC}"
  exit 1
fi

# Get organization name
ORG_NAME=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -t -c "SELECT name FROM \"Organization\" WHERE id = '$ORG_ID';" | xargs)
echo -e "Organization name: ${GREEN}${ORG_NAME}${NC}"

# Check current unit count
CURRENT_COUNT=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -t -c "SELECT COUNT(*) FROM \"OrganizationalUnit\" WHERE \"organizationId\" = '$ORG_ID';" | xargs)
echo -e "Current units: ${YELLOW}${CURRENT_COUNT}${NC}"

if [ "$CURRENT_COUNT" != "0" ]; then
  read -p "$(echo -e ${YELLOW}⚠️  Organization already has $CURRENT_COUNT units. Delete and re-seed? [y/N]: ${NC})" -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}Aborted.${NC}"
    exit 0
  fi
fi

echo -e "${YELLOW}Creating seed script...${NC}"

# Create a temporary Node.js script
cat > /tmp/seed-org-units-dev.js << 'EOFJS'
const { PrismaClient } = require("@prisma/etebar-client");
const fs = require("fs");

const prisma = new PrismaClient();
const ORGANIZATION_ID = process.env.ORG_ID;

async function seedOrganizationalUnits() {
  const data = JSON.parse(fs.readFileSync("/app/organizational-units.json", "utf-8"));
  
  console.log(`Seeding organizational units for: ${data.organization_name}`);

  const deleted = await prisma.organizationalUnit.deleteMany({
    where: { organizationId: ORGANIZATION_ID }
  });
  console.log(`Deleted ${deleted.count} existing units`);

  async function insertNode(node, parentId, level) {
    const unit = await prisma.organizationalUnit.create({
      data: {
        organizationId: ORGANIZATION_ID,
        code: node.code,
        title: node.title,
        parentId,
        level,
        isActive: true,
      }
    });

    if (node.children) {
      for (const child of node.children) {
        await insertNode(child, unit.id, level + 1);
      }
    }
  }

  for (const rootNode of data.structure) {
    await insertNode(rootNode, null, 0);
  }

  const count = await prisma.organizationalUnit.count({
    where: { organizationId: ORGANIZATION_ID }
  });

  console.log(`✅ Seeded ${count} organizational units`);
}

seedOrganizationalUnits()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
EOFJS

echo -e "${GREEN}✓ Seed script created${NC}"

# Copy files to container
echo -e "${YELLOW}Copying files to container...${NC}"
docker cp /tmp/seed-org-units-dev.js atlas-etebar-dev:/app/
docker cp packages/core/database/prisma/etebar/seeds/organizational-units.json atlas-etebar-dev:/app/

echo -e "${GREEN}✓ Files copied${NC}"

# Run the seed script
echo -e "${YELLOW}Running seed script...${NC}"
docker exec -e ORG_ID="$ORG_ID" atlas-etebar-dev sh -c "cd /app && node seed-org-units-dev.js"

# Verify
NEW_COUNT=$(docker exec atlas-postgres-dev psql -U atlas -d etebar_db -t -c "SELECT COUNT(*) FROM \"OrganizationalUnit\" WHERE \"organizationId\" = '$ORG_ID';" | xargs)
echo ""
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}✅ Seed completed successfully!${NC}"
echo -e "${GREEN}Total units: ${NEW_COUNT}${NC}"
echo -e "${GREEN}================================${NC}"

# Cleanup
rm -f /tmp/seed-org-units-dev.js
docker exec atlas-etebar-dev rm -f /app/seed-org-units-dev.js /app/organizational-units.json 2>/dev/null || true

