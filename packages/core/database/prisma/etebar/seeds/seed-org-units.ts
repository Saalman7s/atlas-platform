import { PrismaClient } from '@prisma/etebar-client'
import { readFileSync } from 'fs'
import { join } from 'path'

const prisma = new PrismaClient()

interface OrgUnitNode {
  code: string
  title: string
  children?: OrgUnitNode[]
}

interface OrgStructure {
  organization_name: string
  structure: OrgUnitNode[]
}

async function seedOrganizationalUnits() {
  const orgId = process.env.ORGANIZATION_ID
  if (!orgId) {
    throw new Error('ORGANIZATION_ID environment variable is required')
  }

  const jsonPath = join(__dirname, 'organizational-units.json')
  const data: OrgStructure = JSON.parse(readFileSync(jsonPath, 'utf-8'))

  console.log(`Seeding organizational units for: ${data.organization_name}`)

  // حذف واحدهای قبلی
  await prisma.organizationalUnit.deleteMany({
    where: { organizationId: orgId }
  })

  // تابع بازگشتی برای insert
  async function insertNode(node: OrgUnitNode, parentId: string | null, level: number) {
    const unit = await prisma.organizationalUnit.create({
      data: {
        organizationId: orgId,
        code: node.code,
        title: node.title,
        parentId,
        level,
        isActive: true,
      }
    })

    if (node.children) {
      for (const child of node.children) {
        await insertNode(child, unit.id, level + 1)
      }
    }
  }

  // insert تمام نودها
  for (const rootNode of data.structure) {
    await insertNode(rootNode, null, 0)
  }

  const count = await prisma.organizationalUnit.count({
    where: { organizationId: orgId }
  })

  console.log(`✅ Seeded ${count} organizational units`)
}

seedOrganizationalUnits()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
