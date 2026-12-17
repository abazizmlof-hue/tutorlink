import type { Prisma, PrismaClient } from "@prisma/client";
import { isSubjectAllowedForLevel } from "./subject-levels";

type Db = PrismaClient | Prisma.TransactionClient;

/**
 * Returns an Arabic error message when any subject is not allowed in the level
 * of any selected school year, otherwise null.
 */
export async function validateSubjectLevels(
  db: Db,
  subjectIds: string[],
  schoolYearIds: string[]
): Promise<string | null> {
  if (subjectIds.length === 0 || schoolYearIds.length === 0) return null;

  const [subjects, years] = await Promise.all([
    db.subject.findMany({
      where: { id: { in: subjectIds } },
      select: { slug: true, nameAr: true },
    }),
    db.schoolYear.findMany({
      where: { id: { in: schoolYearIds } },
      select: {
        slug: true,
        nameAr: true,
        educationLevel: { select: { slug: true, nameAr: true } },
      },
    }),
  ]);

  for (const subject of subjects) {
    for (const year of years) {
      if (!isSubjectAllowedForLevel(subject.slug, year.educationLevel.slug)) {
        return `المادة "${subject.nameAr}" غير متوافقة مع الطور "${year.educationLevel.nameAr}"`;
      }
    }
  }
  return null;
}
