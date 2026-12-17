import type { Prisma, TeacherRequest } from "@prisma/client";

type RequestData = Pick<
  TeacherRequest,
  "fullName" | "phone" | "bio" | "wilayaId" | "communeId" | "subjectIds" | "schoolYearIds"
>;

export function parseIdList(raw: string | null | undefined): string[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch {
    return [];
  }
}

/**
 * Fill empty profile fields and add missing subjects/school years from a
 * teacher request. Existing profile data is never overwritten.
 */
export async function applyRequestToProfile(
  tx: Prisma.TransactionClient,
  profileId: string,
  request: RequestData
) {
  const profile = await tx.teacherProfile.findUniqueOrThrow({ where: { id: profileId } });
  const data: Prisma.TeacherProfileUpdateInput = {};
  if (!profile.fullName && request.fullName) data.fullName = request.fullName;
  if (!profile.phone && request.phone) data.phone = request.phone;
  if (!profile.bio && request.bio) data.bio = request.bio;
  if (!profile.wilayaId && request.wilayaId) data.wilaya = { connect: { id: request.wilayaId } };
  if (!profile.communeId && request.communeId) data.commune = { connect: { id: request.communeId } };
  if (Object.keys(data).length > 0) {
    await tx.teacherProfile.update({ where: { id: profileId }, data });
  }

  const subjectIds = parseIdList(request.subjectIds);
  if (subjectIds.length > 0) {
    await tx.teacherSubject.createMany({
      data: subjectIds.map((subjectId) => ({ teacherId: profileId, subjectId })),
      skipDuplicates: true,
    });
  }

  const schoolYearIds = parseIdList(request.schoolYearIds);
  if (schoolYearIds.length > 0) {
    await tx.teacherSchoolYear.createMany({
      data: schoolYearIds.map((schoolYearId) => ({ teacherId: profileId, schoolYearId })),
      skipDuplicates: true,
    });
  }
}
