const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  // Delete all existing data (order matters due to relations)
  await prisma.review.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.class.deleteMany();
  await prisma.instructor.deleteMany();

  // Ensure admin user exists for approving instructor applications
  const adminEmail = "admin@klasskart.local";
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: adminEmail,
        password: "" , // blank password for seeded admin (dev only), use login token in tests
        name: "Admin",
        role: "ADMIN",
        credits: 0,
      },
    });
    console.log("Created admin user:", adminEmail);
  }


  // Yoga
  await prisma.instructor.create({
    data: {
      name: "Alice Smith",
      title: "Yoga Expert",
      bio: "Certified yoga instructor with 10 years of experience.",
      avatar: "https://randomuser.me/api/portraits/women/1.jpg",
      experience: "10 years",
      rating: 4.9,
      students: "200+",
      classes: {
        create: [{
          title: "Morning Yoga Flow",
          category: "Yoga",
          duration: "1h",
          location: "Studio 1",
          spots: 20,
          rating: 4.8,
          credits: 11,
          image: "yoga-class.jpg",
          description: "Start your day with a refreshing yoga session.",
          learningOutcomes: ["Flexibility", "Strength", "Mindfulness"],
          requirements: ["Yoga mat"],
          nextSession: new Date(Date.now() + 86400000),
        }]
      }
    }
  });

  // Cooking
  await prisma.instructor.create({
    data: {
      name: "Bob Lee",
      title: "Cooking Master",
      bio: "Award-winning chef and cooking teacher.",
      avatar: "https://randomuser.me/api/portraits/men/2.jpg",
      experience: "15 years",
      rating: 4.7,
      students: "500+",
      classes: {
        create: [{
          title: "Italian Cooking Basics",
          category: "Cooking",
          duration: "2h",
          location: "Kitchen Lab",
          spots: 15,
          rating: 4.7,
          credits: 14,
          image: "cooking-class.jpg",
          description: "Learn to cook classic Italian dishes.",
          learningOutcomes: ["Pasta", "Sauces", "Italian cuisine"],
          requirements: ["Apron"],
          nextSession: new Date(Date.now() + 172800000),
        },
        {
          title: "Pasta Perfection",
          category: "Cooking",
          duration: "1.5h",
          location: "Kitchen Lab",
          spots: 12,
          rating: 4.9,
          credits: 12,
          image: "cooking-class.jpg",
          description: "Master the art of making fresh pasta from scratch.",
          learningOutcomes: ["Fresh pasta", "Sauce pairing", "Italian tradition"],
          requirements: ["Apron", "Rolling pin"],
          nextSession: new Date(Date.now() + 259200000),
        }]
      }
    }
  });

  // Photography
  await prisma.instructor.create({
    data: {
      name: "Clara Evans",
      title: "Photography Pro",
      bio: "Award-winning photographer and teacher.",
      avatar: "https://randomuser.me/api/portraits/women/3.jpg",
      experience: "8 years",
      rating: 4.8,
      students: "300+",
      classes: {
        create: [{
          title: "Photography Essentials",
          category: "Photography",
          duration: "2h",
          location: "Photo Studio",
          spots: 10,
          rating: 4.8,
          credits: 13,
          image: "photography-class.jpg",
          description: "Learn the basics of camera settings, lighting, and composition.",
          learningOutcomes: ["Camera basics", "Lighting", "Composition"],
          requirements: ["Camera (any type)"],
          nextSession: new Date(Date.now() + 345600000),
        }]
      }
    }
  });

  // Spanish Communication
  await prisma.instructor.create({
    data: {
      name: "Miguel Torres",
      title: "Language Coach",
      bio: "Native Spanish speaker and communication expert.",
      avatar: "https://randomuser.me/api/portraits/men/4.jpg",
      experience: "12 years",
      rating: 4.6,
      students: "150+",
      classes: {
        create: [{
          title: "Spanish Communication",
          category: "Language",
          duration: "1.5h",
          location: "Language Lab",
          spots: 18,
          rating: 4.6,
          credits: 12,
          image: "language-class.jpg",
          description: "Boost your Spanish speaking and listening skills.",
          learningOutcomes: ["Conversational Spanish", "Listening", "Pronunciation"],
          requirements: ["Notebook"],
          nextSession: new Date(Date.now() + 432000000),
        }]
      }
    }
  });

  // Dance
  await prisma.instructor.create({
    data: {
      name: "Priya Nair",
      title: "Dance Instructor",
      bio: "Professional dancer and choreographer.",
      avatar: "https://randomuser.me/api/portraits/women/5.jpg",
      experience: "6 years",
      rating: 4.7,
      students: "220+",
      classes: {
        create: [{
          title: "Modern Dance Moves",
          category: "Dance",
          duration: "1h",
          location: "Dance Studio",
          spots: 16,
          rating: 4.7,
          credits: 13,
          image: "dance-class.jpg",
          description: "Learn energetic modern dance routines.",
          learningOutcomes: ["Choreography", "Rhythm", "Fitness"],
          requirements: ["Comfortable clothes"],
          nextSession: new Date(Date.now() + 518400000),
        }]
      }
    }
  });

  // Pottery
  await prisma.instructor.create({
    data: {
      name: "Liam Carter",
      title: "Pottery Artist",
      bio: "Studio potter and ceramics teacher.",
      avatar: "https://randomuser.me/api/portraits/men/6.jpg",
      experience: "9 years",
      rating: 4.8,
      students: "110+",
      classes: {
        create: [{
          title: "Pottery for Beginners",
          category: "Art",
          duration: "2h",
          location: "Art Studio",
          spots: 8,
          rating: 4.8,
          credits: 15,
          image: "pottery-class.jpg",
          description: "Get hands-on with clay and create your first pottery piece.",
          learningOutcomes: ["Clay basics", "Wheel throwing", "Glazing"],
          requirements: ["Apron"],
          nextSession: new Date(Date.now() + 604800000),
        }]
      }
    }
  });

  // Meditation
  await prisma.instructor.create({
    data: {
      name: "Sofia Kim",
      title: "Meditation Guide",
      bio: "Mindfulness and meditation coach.",
      avatar: "https://randomuser.me/api/portraits/women/7.jpg",
      experience: "7 years",
      rating: 4.9,
      students: "180+",
      classes: {
        create: [{
          title: "Guided Meditation",
          category: "Wellness",
          duration: "1h",
          location: "Wellness Room",
          spots: 25,
          rating: 4.9,
          credits: 11,
          image: "meditation-class.jpg",
          description: "Relax and recharge with guided meditation techniques.",
          learningOutcomes: ["Mindfulness", "Relaxation", "Focus"],
          requirements: ["Yoga mat", "Cushion"],
          nextSession: new Date(Date.now() + 691200000),
        }]
      }
    }
  });

  // Workout
  await prisma.instructor.create({
    data: {
      name: "Jake Miller",
      title: "Fitness Trainer",
      bio: "Certified personal trainer and group fitness coach.",
      avatar: "https://randomuser.me/api/portraits/men/8.jpg",
      experience: "11 years",
      rating: 4.8,
      students: "350+",
      classes: {
        create: [{
          title: "Total Body Workout",
          category: "Fitness",
          duration: "1h",
          location: "Gym Hall",
          spots: 20,
          rating: 4.8,
          credits: 13,
          image: "hero-fitness.jpg",
          description: "A high-energy workout for all fitness levels.",
          learningOutcomes: ["Strength", "Endurance", "Mobility"],
          requirements: ["Water bottle", "Towel"],
          nextSession: new Date(Date.now() + 777600000),
        }]
      }
    }
  });

  console.log("Seeded instructors and classes.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
