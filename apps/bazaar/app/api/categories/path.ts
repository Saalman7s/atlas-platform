// فاز ۲۷ کارت ۲۷ — path/depth ماتریالیزه برای هر Category تازه، همان الگوی migration
// ۲۰۲۶۱۱۱۰۰۰۰۰۰۰_category_tree: `path` = رشتهٔ id نیاکان با «/» در ابتدا/انتها
// («/uuidA/uuidB/»)، `depth` = تعداد نیاکان (ریشه=۰). CHECK کارت ۰۱
// (`Category_path_contains_own_id_check`) قبول می‌کند چون id پیش از insert ساخته
// می‌شود و در path خودش هم می‌آید.
//
// والد با همان کلاینتی خوانده می‌شود که insert را می‌زند (Db یا Tx) — برای دستهٔ
// فرزند یعنی خوانش path/depth والد باید در همان تراکنش insert باشد، وگرنه جابه‌جایی
// هم‌زمان والد (کارت ۱۰، هنوز نیست) می‌تواند path را از رده خارج کند. دستهٔ ریشه
// (parentId=null) هیچ خوانشی لازم ندارد — فقط id تازه.
import { randomUUID } from 'crypto'
import type { Db } from '@/lib/db'

type CategoryPathClient = Pick<Db, 'category'>

export interface CategoryPath {
  id: string
  path: string
  depth: number
}

export async function computeCategoryPath(client: CategoryPathClient, parentId: string | null): Promise<CategoryPath> {
  const id = randomUUID()
  if (!parentId) return { id, path: `/${id}/`, depth: 0 }

  const parent = await client.category.findUniqueOrThrow({
    where: { id: parentId },
    select: { path: true, depth: true },
  })
  return { id, path: `${parent.path}${id}/`, depth: parent.depth + 1 }
}
