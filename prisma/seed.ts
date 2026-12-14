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
      ownerContactEmail: process.env.OWNER_EMAIL || "owner@tutorlink.dz",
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

  // 5. Owner Account (strictly DB-backed)
  const ownerEmail = (process.env.OWNER_EMAIL || "owner@tutorlink.dz").toLowerCase();
  const ownerPasswordHash = await bcrypt.hash("Owner@2026!", 10);

  const owner = await prisma.user.upsert({
    where: { email: ownerEmail },
    update: { role: UserRole.OWNER },
    create: {
      name: "صاحب المنصة - TutorLink",
      email: ownerEmail,
      passwordHash: ownerPasswordHash,
      role: UserRole.OWNER,
    },
  });

  // Skip demo teacher seeding if already seeded
  const existingTeachers = await prisma.teacherProfile.count();
  if (existingTeachers > 0) {
    console.log("Demo data already present. Seed complete.");
    return;
  }

  // Fetch lookup entities
  const algiers = await prisma.wilaya.findUnique({ where: { code: "16" }, include: { communes: true } });
  const oran = await prisma.wilaya.findUnique({ where: { code: "31" }, include: { communes: true } });
  const constantine = await prisma.wilaya.findUnique({ where: { code: "25" }, include: { communes: true } });
  const blida = await prisma.wilaya.findUnique({ where: { code: "09" }, include: { communes: true } });

  const math = await prisma.subject.findUniqueOrThrow({ where: { slug: "mathematics" } });
  const physics = await prisma.subject.findUniqueOrThrow({ where: { slug: "physics" } });
  const sciences = await prisma.subject.findUniqueOrThrow({ where: { slug: "natural-sciences" } });
  const arabic = await prisma.subject.findUniqueOrThrow({ where: { slug: "arabic" } });
  const english = await prisma.subject.findUniqueOrThrow({ where: { slug: "english" } });
  const french = await prisma.subject.findUniqueOrThrow({ where: { slug: "french" } });

  const y2am = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "2am" } });
  const y3am = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "3am" } });
  const y4am = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "4am" } });
  const y1as = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "1as" } });
  const y2as = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "2as" } });
  const y3as = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "3as" } });
  const y5ap = await prisma.schoolYear.findUniqueOrThrow({ where: { slug: "5ap" } });

  const demoPassword = await bcrypt.hash("Tutor@2026!", 10);
  const now = new Date();
  const addDays = (days: number) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  // Sample Normal Users (Students/Parents)
  const student1 = await prisma.user.create({
    data: {
      name: "أمينة بن محمد",
      email: "amina.student@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.NORMAL_USER,
    },
  });

  const student2 = await prisma.user.create({
    data: {
      name: "ياسين عبد القادر",
      email: "yacine.parent@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.NORMAL_USER,
    },
  });

  const applicantUser = await prisma.user.create({
    data: {
      name: "نادية بلقاسم",
      email: "nadia.applicant@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.NORMAL_USER,
    },
  });

  // Teacher 1: Bilal Abaziz (matching prompt example)
  const t1User = await prisma.user.create({
    data: {
      name: "بلال أبعزيز",
      email: "bilal.abaziz@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.TEACHER,
    },
  });

  const t1Profile = await prisma.teacherProfile.create({
    data: {
      userId: t1User.id,
      fullName: "الأستاذ بلال أبعزيز",
      bio: "أستاذ تعليم متوسط وثانوي بخبرة تزيد عن 10 سنوات في تدريس الرياضيات والفيزياء، متخصص في التحضير المكثف لشهادتي التعليم المتوسط (BEM) والبكالوريا بأسلوب مبسط وتمارين نموذجية.",
      yearsOfExperience: 10,
      phone: "0551 23 45 67",
      contactEmail: "bilal.abaziz@tutorlink.dz",
      whatsapp: "213551234567",
      teachingLocationDesc: "مدرسة النجاح للدعم المدرسي - بالقرب من محطة القبة",
      approximateAddress: "حي المنظر الجميل، القبة، الجزائر",
      showPhonePublicly: true,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      teachingMode: TeachingMode.BOTH,
      lessonTypes: LessonType.BOTH,
      wilayaId: algiers?.id,
      communeId: algiers?.communes.find((c) => c.nameFr === "Kouba")?.id || algiers?.communes[0]?.id,
      isFeatured: true,
      isSearchVisible: true,
      profileViews: 342,
      averageRating: 4.9,
      totalReviews: 2,
      subjects: {
        create: [{ subjectId: math.id }, { subjectId: physics.id }],
      },
      schoolYears: {
        create: [
          { schoolYearId: y2am.id },
          { schoolYearId: y3am.id },
          { schoolYearId: y4am.id },
          { schoolYearId: y3as.id },
        ],
      },
      schedules: {
        create: [
          {
            dayOfWeek: DayOfWeek.SATURDAY,
            startTime: "15:30",
            durationMinutes: 90,
            subjectId: math.id,
            schoolYearId: y3am.id,
            bookingStatus: SlotBookingStatus.OPEN,
            notes: "فوج صباحي/مسائي صغير (حد أقصى 12 تلميذ)",
          },
          {
            dayOfWeek: DayOfWeek.SUNDAY,
            startTime: "17:00",
            durationMinutes: 90,
            subjectId: math.id,
            schoolYearId: y4am.id,
            bookingStatus: SlotBookingStatus.LIMITED,
            notes: "تحضير شهادة التعليم المتوسط BEM - بقي مقعدان",
          },
          {
            dayOfWeek: DayOfWeek.MONDAY,
            startTime: "16:00",
            durationMinutes: 90,
            subjectId: physics.id,
            schoolYearId: y2am.id,
            bookingStatus: SlotBookingStatus.OPEN,
            notes: "دروس وتطبيقات مخبرية مبسطة",
          },
          {
            dayOfWeek: DayOfWeek.WEDNESDAY,
            startTime: "14:30",
            durationMinutes: 90,
            subjectId: math.id,
            schoolYearId: y3am.id,
            bookingStatus: SlotBookingStatus.FULL,
            notes: "الفوج مكتمل حالياً",
          },
        ],
      },
    },
  });

  const sub1 = await prisma.subscription.create({
    data: {
      teacherId: t1Profile.id,
      planType: PlanType.MONTHLY,
      price: 14.99,
      startDate: addDays(-10),
      endDate: addDays(20),
      status: SubscriptionStatus.ACTIVE,
      notes: "اشتراك شهري مفعل",
    },
  });

  await prisma.payment.create({
    data: {
      userId: t1User.id,
      teacherId: t1Profile.id,
      subscriptionId: sub1.id,
      amount: 14.99,
      planType: PlanType.MONTHLY,
      paymentMethod: "BaridiMob",
      referenceCode: "BM-2026-8841",
      status: PaymentStatus.VERIFIED,
      paidAt: addDays(-10),
      verifiedAt: addDays(-10),
    },
  });

  // Teacher 2: Sara Benali (Yearly Plan - Oran)
  const t2User = await prisma.user.create({
    data: {
      name: "سارة بن علي",
      email: "sara.benali@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.TEACHER,
    },
  });

  const t2Profile = await prisma.teacherProfile.create({
    data: {
      userId: t2User.id,
      fullName: "الأستاذة سارة بن علي",
      bio: "أستاذة علوم طبيعية للطور الثانوي والرابعة متوسط. شرح مبسط للمنهجية الجديدة للإجابة في البكالوريا مع ملخصات شاملة.",
      yearsOfExperience: 8,
      phone: "0662 44 19 80",
      contactEmail: "sara.benali@tutorlink.dz",
      whatsapp: "213662441980",
      teachingLocationDesc: "أكاديمية النور - بئر الجير، وهران",
      approximateAddress: "حي الياسمين، بئر الجير",
      showPhonePublicly: true,
      availabilityStatus: AvailabilityStatus.AVAILABLE,
      teachingMode: TeachingMode.BOTH,
      lessonTypes: LessonType.GROUP,
      wilayaId: oran?.id,
      communeId: oran?.communes.find((c) => c.nameFr === "Bir El Djir")?.id || oran?.communes[0]?.id,
      isFeatured: true,
      isSearchVisible: true,
      profileViews: 289,
      averageRating: 4.8,
      totalReviews: 1,
      subjects: { create: [{ subjectId: sciences.id }] },
      schoolYears: { create: [{ schoolYearId: y4am.id }, { schoolYearId: y2as.id }, { schoolYearId: y3as.id }] },
      schedules: {
        create: [
          {
            dayOfWeek: DayOfWeek.TUESDAY,
            startTime: "16:30",
            durationMinutes: 120,
            subjectId: sciences.id,
            schoolYearId: y3as.id,
            bookingStatus: SlotBookingStatus.OPEN,
            notes: "منهجية الإجابة العلمية لشعبة علوم تجريبية",
          },
          {
            dayOfWeek: DayOfWeek.FRIDAY,
            startTime: "15:00",
            durationMinutes: 90,
            subjectId: sciences.id,
            schoolYearId: y4am.id,
            bookingStatus: SlotBookingStatus.OPEN,
            notes: "مراجعة شاملة للفصل",
          },
        ],
      },
    },
  });

  const sub2 = await prisma.subscription.create({
    data: {
      teacherId: t2Profile.id,
      planType: PlanType.YEARLY,
      price: 169.88,
      startDate: addDays(-60),
      endDate: addDays(305),
      status: SubscriptionStatus.ACTIVE,
      notes: "اشتراك سنوي",
    },
  });

  await prisma.payment.create({
    data: {
      userId: t2User.id,
      teacherId: t2Profile.id,
      subscriptionId: sub2.id,
      amount: 169.88,
      planType: PlanType.YEARLY,
      paymentMethod: "CCP",
      referenceCode: "CCP-2026-1092",
      status: PaymentStatus.VERIFIED,
      paidAt: addDays(-60),
      verifiedAt: addDays(-60),
    },
  });

  // Teacher 3: Karim Mansouri (Constantine - English & French)
  const t3User = await prisma.user.create({
    data: {
      name: "كريم منصوري",
      email: "karim.mansouri@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.TEACHER,
    },
  });

  const t3Profile = await prisma.teacherProfile.create({
    data: {
      userId: t3User.id,
      fullName: "الأستاذ كريم منصوري",
      bio: "متخصص في تدريس اللغتين الإنجليزية والفرنسية لجميع المستويات مع التركيز على القواعد والتعبير الكتابي والتحضير للامتحانات الرسمية.",
      yearsOfExperience: 7,
      phone: "0770 81 92 33",
      contactEmail: "karim.mansouri@tutorlink.dz",
      teachingLocationDesc: "المدينة الجديدة علي منجلي - قسنطينة",
      approximateAddress: "الوحدة الجوارية 07، علي منجلي",
      showPhonePublicly: true,
      availabilityStatus: AvailabilityStatus.LIMITED,
      teachingMode: TeachingMode.ONLINE,
      lessonTypes: LessonType.BOTH,
      wilayaId: constantine?.id,
      communeId: constantine?.communes.find((c) => c.nameFr === "Ali Mendjeli")?.id || constantine?.communes[0]?.id,
      isFeatured: true,
      isSearchVisible: true,
      profileViews: 194,
      averageRating: 4.7,
      totalReviews: 1,
      subjects: { create: [{ subjectId: english.id }, { subjectId: french.id }] },
      schoolYears: { create: [{ schoolYearId: y5ap.id }, { schoolYearId: y4am.id }, { schoolYearId: y1as.id }, { schoolYearId: y3as.id }] },
      schedules: {
        create: [
          {
            dayOfWeek: DayOfWeek.THURSDAY,
            startTime: "18:00",
            durationMinutes: 60,
            subjectId: english.id,
            schoolYearId: y3as.id,
            bookingStatus: SlotBookingStatus.OPEN,
            notes: "دروس عن بعد عبر Google Meet",
          },
        ],
      },
    },
  });

  const sub3 = await prisma.subscription.create({
    data: {
      teacherId: t3Profile.id,
      planType: PlanType.YEARLY,
      price: 169.88,
      startDate: addDays(-30),
      endDate: addDays(335),
      status: SubscriptionStatus.ACTIVE,
    },
  });

  await prisma.payment.create({
    data: {
      userId: t3User.id,
      teacherId: t3Profile.id,
      subscriptionId: sub3.id,
      amount: 169.88,
      planType: PlanType.YEARLY,
      paymentMethod: "BaridiMob",
      referenceCode: "BM-2026-4410",
      status: PaymentStatus.VERIFIED,
      paidAt: addDays(-30),
      verifiedAt: addDays(-30),
    },
  });

  // Teacher 4: Expired Teacher (Blida - Arabic) - hidden from search!
  const t4User = await prisma.user.create({
    data: {
      name: "يوسف بوزيد",
      email: "youssef.bouzid@tutorlink.dz",
      passwordHash: demoPassword,
      role: UserRole.TEACHER,
    },
  });

  const t4Profile = await prisma.teacherProfile.create({
    data: {
      userId: t4User.id,
      fullName: "الأستاذ يوسف بوزيد",
      bio: "أستاذ اللغة العربية وآدابها للطورين المتوسط والثانوي.",
      yearsOfExperience: 12,
      phone: "0559 11 22 33",
      contactEmail: "youssef.bouzid@tutorlink.dz",
      teachingLocationDesc: "وسط مدينة البليدة",
      wilayaId: blida?.id,
      communeId: blida?.communes[0]?.id,
      isFeatured: false,
      isSearchVisible: false,
      availabilityStatus: AvailabilityStatus.UNAVAILABLE,
      subjects: { create: [{ subjectId: arabic.id }] },
      schoolYears: { create: [{ schoolYearId: y4am.id }, { schoolYearId: y3as.id }] },
    },
  });

  const sub4 = await prisma.subscription.create({
    data: {
      teacherId: t4Profile.id,
      planType: PlanType.MONTHLY,
      price: 14.99,
      startDate: addDays(-35),
      endDate: addDays(-5),
      status: SubscriptionStatus.EXPIRED,
      notes: "انتهى الاشتراك تلقائياً",
    },
  });

  await prisma.payment.create({
    data: {
      userId: t4User.id,
      teacherId: t4Profile.id,
      subscriptionId: sub4.id,
      amount: 14.99,
      planType: PlanType.MONTHLY,
      paymentMethod: "CCP",
      referenceCode: "CCP-2026-0091",
      status: PaymentStatus.VERIFIED,
      paidAt: addDays(-35),
      verifiedAt: addDays(-35),
    },
  });

  // Pending Teacher Join Request
  const pendingReq = await prisma.teacherRequest.create({
    data: {
      userId: applicantUser.id,
      planType: PlanType.YEARLY,
      amount: 169.88,
      fullName: "نادية بلقاسم",
      phone: "0554 77 88 99",
      wilayaId: algiers?.id,
      communeId: algiers?.communes.find((c) => c.nameFr === "Hydra")?.id || algiers?.communes[0]?.id,
      subjectsSummary: "الفيزياء والكيمياء - التعليم الثانوي",
      bio: "أستاذة فيزياء خبرة 6 سنوات في ثانويات الجزائر العاصمة.",
      paymentMethod: "BaridiMob",
      paymentNote: "تم التحويل من حساب بريدي موب رقم 007999990044556677",
      status: RequestStatus.PENDING,
    },
  });

  await prisma.payment.create({
    data: {
      userId: applicantUser.id,
      requestId: pendingReq.id,
      amount: 169.88,
      planType: PlanType.YEARLY,
      paymentMethod: "BaridiMob",
      referenceCode: "BM-PENDING-9921",
      status: PaymentStatus.PENDING,
      notes: "طلب انضمام أستاذ جديد بانتظار المراجعة",
    },
  });

  // Sample Inquiries & Verified Reviews
  await prisma.inquiry.create({
    data: {
      teacherId: t1Profile.id,
      studentId: student1.id,
      senderName: student1.name,
      senderEmail: student1.email,
      senderPhone: "0558 10 20 30",
      shareContactConsent: true,
      subjectId: math.id,
      schoolYearId: y3am.id,
      message: "السلام عليكم أستاذ بلال، هل يوجد مقعد متاح في فوج يوم السبت الساعة 15:30 للسنة الثالثة متوسط؟",
      status: InquiryStatus.REPLIED,
      teacherReply: "وعليكم السلام أمينة، نعم يوجد مقعدان متاحان حالياً. مرحباً بكم.",
      repliedAt: addDays(-2),
    },
  });

  await prisma.inquiry.create({
    data: {
      teacherId: t1Profile.id,
      studentId: student2.id,
      senderName: student2.name,
      senderEmail: student2.email,
      senderPhone: "0661 99 88 77",
      shareContactConsent: true,
      subjectId: math.id,
      schoolYearId: y4am.id,
      message: "أرغب في تسجيل ابني في فوج التحضير لشهادة التعليم المتوسط (BEM).",
      status: InquiryStatus.NEW,
    },
  });

  await prisma.inquiry.create({
    data: {
      teacherId: t2Profile.id,
      studentId: student1.id,
      senderName: student1.name,
      senderEmail: student1.email,
      shareContactConsent: true,
      subjectId: sciences.id,
      schoolYearId: y3as.id,
      message: "هل توجد حصص مراجعة عن بعد لشعبة العلوم التجريبية؟",
      status: InquiryStatus.REPLIED,
      teacherReply: "نعم، نقدم حصصاً تفاعلية كل أسبوع.",
      repliedAt: addDays(-3),
    },
  });

  await prisma.inquiry.create({
    data: {
      teacherId: t3Profile.id,
      studentId: student2.id,
      senderName: student2.name,
      senderEmail: student2.email,
      shareContactConsent: true,
      subjectId: english.id,
      schoolYearId: y3as.id,
      message: "هل يمكن التسجيل في حصص اللغة الإنجليزية عن بعد؟",
      status: InquiryStatus.REPLIED,
      teacherReply: "بالتأكيد، الحصص متاحة كل خميس.",
      repliedAt: addDays(-1),
    },
  });

  await prisma.review.createMany({
    data: [
      {
        teacherId: t1Profile.id,
        studentId: student1.id,
        rating: 5,
        comment: "أستاذ متمكن جداً وشرحه مبسط، استفاد أخي كثيراً في مادة الرياضيات.",
        isVerifiedInteraction: true,
      },
      {
        teacherId: t1Profile.id,
        studentId: student2.id,
        rating: 5,
        comment: "تنظيم ممتاز للحصص ومتابعة مستمرة لتقدم التلاميذ.",
        isVerifiedInteraction: true,
      },
      {
        teacherId: t2Profile.id,
        studentId: student1.id,
        rating: 5,
        comment: "منهجية رائعة في العلوم الطبيعية للبكالوريا.",
        isVerifiedInteraction: true,
      },
      {
        teacherId: t3Profile.id,
        studentId: student2.id,
        rating: 5,
        comment: "أستاذ محترف في الإنجليزية عن بعد والتزام تام بالمواعيد.",
        isVerifiedInteraction: true,
      },
    ],
  });

  // Sample Notifications
  await prisma.notification.createMany({
    data: [
      {
        userId: owner.id,
        type: "NEW_TEACHER_REQUEST",
        titleAr: "طلب انضمام أستاذ جديد",
        titleFr: "Nouvelle demande d'enseignant",
        titleEn: "New teacher join request",
        bodyAr: "قدمت نادية بلقاسم طلباً للاشتراك السنوي ($169.88) عبر BaridiMob.",
        bodyFr: "Nadia Belkacem a soumis une demande d'abonnement annuel ($169.88).",
        bodyEn: "Nadia Belkacem submitted a Yearly subscription request ($169.88).",
        link: "/owner/requests",
      },
      {
        userId: owner.id,
        type: "SUBSCRIPTION_EXPIRED",
        titleAr: "انتهاء اشتراك أستاذ",
        titleFr: "Abonnement expiré",
        titleEn: "Teacher subscription expired",
        bodyAr: "انتهى اشتراك الأستاذ يوسف بوزيد وتم إخفاء ملفه تلقائياً من نتائج البحث.",
        bodyFr: "L'abonnement de Youssef Bouzid a expiré.",
        bodyEn: "Youssef Bouzid's subscription expired and was hidden from search.",
        link: "/owner/subscriptions",
      },
      {
        userId: t1User.id,
        type: "NEW_INQUIRY",
        titleAr: "استفسار جديد من تلميذ/ولي أمر",
        titleFr: "Nouvelle demande de renseignement",
        titleEn: "New student inquiry",
        bodyAr: "أرسل ياسين عبد القادر استفساراً حول التحضير لشهادة التعليم المتوسط.",
        bodyFr: "Yacine Abdelkader a envoyé un message.",
        bodyEn: "Yacine Abdelkader sent an inquiry about BEM preparation.",
        link: "/teacher/inquiries",
      },
      {
        userId: t4User.id,
        type: "SUBSCRIPTION_EXPIRED",
        titleAr: "انتهى اشتراكك في TutorLink",
        titleFr: "Votre abonnement a expiré",
        titleEn: "Your TutorLink subscription expired",
        bodyAr: "يرجى تجديد اشتراكك ليظهر ملفك الشخصي مجدداً للتلاميذ في نتائج البحث.",
        bodyFr: "Veuillez renouveler votre abonnement pour réapparaître dans les recherches.",
        bodyEn: "Please renew your subscription to appear in public search results again.",
        link: "/teacher/subscription",
      },
    ],
  });

  console.log("TutorLink database seeded successfully!");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
