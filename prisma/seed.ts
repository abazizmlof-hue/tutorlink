import {
  PrismaClient,
  UserRole,
  PlanType,
  SubscriptionStatus,
  PaymentStatus,
  RequestStatus,
  AvailabilityStatus,
  TeachingMode,
  LessonType,
  DayOfWeek,
  SlotBookingStatus,
  InquiryStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { ALGERIA_WILAYAS } from "../src/data/algeria-locations";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding TutorLink database...");

  // 1. Platform Settings
  await prisma.platformSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      siteName: "TutorLink",
      monthlyPrice: 14.99,
      yearlyPrice: 169.88,
      ownerContactPhone: "+213 550 12 34 56",
      ownerContactWhatsApp: "+213550123456",
      ownerContactEmail: (process.env.OWNER_EMAIL || "abazizmlof@gmail.com").trim().toLowerCase(),
      ccpAccount: "00799999 0012345678 90",
      baridiMobRip: "00799999001234567890",
    },
  });

  // 2. Wilayas & Communes (58 Wilayas)
  for (const w of ALGERIA_WILAYAS) {
    const wilaya = await prisma.wilaya.upsert({
      where: { code: w.code },
      update: { nameAr: w.nameAr, nameFr: w.nameFr, nameEn: w.nameEn },
      create: {
        code: w.code,
        nameAr: w.nameAr,
        nameFr: w.nameFr,
        nameEn: w.nameEn,
      },
    });

    const existingCommunes = await prisma.commune.count({
      where: { wilayaId: wilaya.id },
    });

    if (existingCommunes === 0) {
      await prisma.commune.createMany({
        data: w.communes.map((c) => ({
          wilayaId: wilaya.id,
          nameAr: c.nameAr,
          nameFr: c.nameFr,
          nameEn: c.nameEn,
        })),
      });
    }
  }

  // 3. Education Levels & School Years
  const levelsData = [
    {
      slug: "primary",
      nameAr: "التعليم الابتدائي",
      nameFr: "Primaire",
      nameEn: "Primary School",
      sortOrder: 1,
      years: [
        { slug: "1ap", nameAr: "السنة الأولى ابتدائي", nameFr: "1ère Année Primaire", nameEn: "First Year Primary School", sortOrder: 1 },
        { slug: "2ap", nameAr: "السنة الثانية ابتدائي", nameFr: "2ème Année Primaire", nameEn: "Second Year Primary School", sortOrder: 2 },
        { slug: "3ap", nameAr: "السنة الثالثة ابتدائي", nameFr: "3ème Année Primaire", nameEn: "Third Year Primary School", sortOrder: 3 },
        { slug: "4ap", nameAr: "السنة الرابعة ابتدائي", nameFr: "4ème Année Primaire", nameEn: "Fourth Year Primary School", sortOrder: 4 },
        { slug: "5ap", nameAr: "السنة الخامسة ابتدائي", nameFr: "5ème Année Primaire", nameEn: "Fifth Year Primary School", sortOrder: 5 },
      ],
    },
    {
      slug: "middle",
      nameAr: "التعليم المتوسط",
      nameFr: "Moyen (CEM)",
      nameEn: "Middle School",
      sortOrder: 2,
      years: [
        { slug: "1am", nameAr: "السنة الأولى متوسط", nameFr: "1ère Année Moyenne", nameEn: "First Year Middle School", sortOrder: 1 },
        { slug: "2am", nameAr: "السنة الثانية متوسط", nameFr: "2ème Année Moyenne", nameEn: "Second Year Middle School", sortOrder: 2 },
        { slug: "3am", nameAr: "السنة الثالثة متوسط", nameFr: "3ème Année Moyenne", nameEn: "Third Year Middle School", sortOrder: 3 },
        { slug: "4am", nameAr: "السنة الرابعة متوسط (BEM)", nameFr: "4ème Année Moyenne (BEM)", nameEn: "Fourth Year Middle School", sortOrder: 4 },
      ],
    },
    {
      slug: "secondary",
      nameAr: "التعليم الثانوي",
      nameFr: "Secondaire (Lycée)",
      nameEn: "Secondary School",
      sortOrder: 3,
      years: [
        { slug: "1as", nameAr: "السنة الأولى ثانوي", nameFr: "1ère Année Secondaire", nameEn: "First Year Secondary School", sortOrder: 1 },
        { slug: "2as", nameAr: "السنة الثانية ثانوي", nameFr: "2ème Année Secondaire", nameEn: "Second Year Secondary School", sortOrder: 2 },
        { slug: "3as", nameAr: "السنة الثالثة ثانوي (BAC)", nameFr: "3ème Année Secondaire (BAC)", nameEn: "Third Year Secondary School", sortOrder: 3 },
      ],
    },
  ];

  for (const lvl of levelsData) {
    const level = await prisma.educationLevel.upsert({
      where: { slug: lvl.slug },
      update: { nameAr: lvl.nameAr, nameFr: lvl.nameFr, nameEn: lvl.nameEn, sortOrder: lvl.sortOrder },
      create: {
        slug: lvl.slug,
        nameAr: lvl.nameAr,
        nameFr: lvl.nameFr,
        nameEn: lvl.nameEn,
        sortOrder: lvl.sortOrder,
      },
    });

    for (const yr of lvl.years) {
      await prisma.schoolYear.upsert({
        where: { slug: yr.slug },
        update: {
          educationLevelId: level.id,
          nameAr: yr.nameAr,
          nameFr: yr.nameFr,
          nameEn: yr.nameEn,
          sortOrder: yr.sortOrder,
        },
        create: {
          educationLevelId: level.id,
          slug: yr.slug,
          nameAr: yr.nameAr,
          nameFr: yr.nameFr,
          nameEn: yr.nameEn,
          sortOrder: yr.sortOrder,
        },
      });
    }
  }

  // 4. Subjects
  const subjectsData = [
    { slug: "mathematics", nameAr: "الرياضيات", nameFr: "Mathématiques", nameEn: "Mathematics", icon: "Calculator", sortOrder: 1 },
    { slug: "physics", nameAr: "الفيزياء", nameFr: "Physique", nameEn: "Physics", icon: "Atom", sortOrder: 2 },
    { slug: "natural-sciences", nameAr: "العلوم الطبيعية", nameFr: "Sciences Naturelles", nameEn: "Natural Sciences", icon: "Microscope", sortOrder: 3 },
    { slug: "arabic", nameAr: "اللغة العربية", nameFr: "Langue Arabe", nameEn: "Arabic", icon: "BookOpen", sortOrder: 4 },
    { slug: "french", nameAr: "اللغة الفرنسية", nameFr: "Langue Française", nameEn: "French", icon: "Languages", sortOrder: 5 },
    { slug: "english", nameAr: "اللغة الإنجليزية", nameFr: "Langue Anglaise", nameEn: "English", icon: "Globe", sortOrder: 6 },
    { slug: "history-geography", nameAr: "التاريخ والجغرافيا", nameFr: "Histoire-Géographie", nameEn: "History and Geography", icon: "Compass", sortOrder: 7 },
    { slug: "islamic-education", nameAr: "التربية الإسلامية", nameFr: "Éducation Islamique", nameEn: "Islamic Education", icon: "MoonStar", sortOrder: 8 },
    { slug: "philosophy", nameAr: "الفلسفة", nameFr: "Philosophie", nameEn: "Philosophy", icon: "Lightbulb", sortOrder: 9 },
    { slug: "computer-science", nameAr: "الإعلام الآلي", nameFr: "Informatique", nameEn: "Computer Science", icon: "Laptop", sortOrder: 10 },
  ];

  for (const s of subjectsData) {
    await prisma.subject.upsert({
      where: { slug: s.slug },
      update: { nameAr: s.nameAr, nameFr: s.nameFr, nameEn: s.nameEn, icon: s.icon, sortOrder: s.sortOrder },
      create: s,
    });
  }

  // 5. Owner Account (strictly DB-backed, no demo data seeded)
  const ownerEmail = (process.env.OWNER_EMAIL || "abazizmlof@gmail.com").trim().toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || "@#&ab2010";
  const ownerPasswordHash = await bcrypt.hash(ownerPassword, 10);

  await prisma.user.upsert({
    where: { email: ownerEmail },
    // Never overwrite the owner's password on re-seed; only the initial create sets it.
    update: { role: UserRole.OWNER, status: "ACTIVE" },
    create: {
      name: "صاحب المنصة - TutorLink",
      email: ownerEmail,
      passwordHash: ownerPasswordHash,
      role: UserRole.OWNER,
    },
  });

  console.log("TutorLink database seeded successfully (reference data + owner account only).");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
