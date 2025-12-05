import cookingClass from "@/assets/cooking-class.jpg";
import paintingClass from "@/assets/painting-class.jpg";
import yogaClass from "@/assets/yoga-class.jpg";
import heroFitness from "@/assets/hero-fitness.jpg";
import danceClass from "@/assets/dance-class.jpg";
import musicClass from "@/assets/music-class.jpg";
import potteryClass from "@/assets/pottery-class.jpg";
import photographyClass from "@/assets/photography-class.jpg";
import meditationClass from "@/assets/meditation-class.jpg";
import languageClass from "@/assets/language-class.jpg";
import pastaPerfection from "@/assets/pasta-perfection.jpg";

export interface Instructor {
  id: string;
  name: string;
  title: string;
  bio: string;
  avatar: string;
  experience: string;
  students: string;
  rating: number;
}

export interface Class {
  id: string;
  title: string;
  instructor: string;
  instructorId: string;
  category: string;
  duration: string;
  location: string;
  spots: number;
  rating: number;
  credits: number;
  image: string;
  description: string;
  learningOutcomes: string[];
  requirements: string[];
  nextSession: string;
  reviews: number;
}

export const instructorsData: Record<string, Instructor> = {
  "eric-mathew": {
    id: "eric-mathew",
    name: "Eric Mathew",
    title: "Master Chef & Culinary Expert",
    bio: "With over 15 years of experience in Michelin-starred restaurants, Eric brings world-class culinary expertise to every class. He specializes in fusion cuisine and molecular gastronomy.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Eric",
    experience: "15+ years",
    students: "2,500+",
    rating: 4.9
  },
  "arnav-sonawane": {
    id: "arnav-sonawane",
    name: "Arnav Sonawane",
    title: "Contemporary Artist & Art Therapist",
    bio: "Arnav is an internationally acclaimed artist whose work has been featured in galleries across Europe and Asia. He believes in art as a medium for self-expression and healing.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Arnav",
    experience: "12+ years",
    students: "1,800+",
    rating: 4.8
  },
  "yash-chavan": {
    id: "yash-chavan",
    name: "Yash Chavan",
    title: "Certified Yoga Instructor & Wellness Coach",
    bio: "Yash completed his 500-hour teacher training in Rishikesh, India. He combines traditional Hatha yoga with modern wellness practices for a holistic approach to health.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Yash",
    experience: "8+ years",
    students: "3,200+",
    rating: 4.7
  },
  "arpit-sharma": {
    id: "arpit-sharma",
    name: "Arpit Sharma",
    title: "Fitness Expert & Personal Trainer",
    bio: "Arpit is a certified strength and conditioning specialist with expertise in HIIT, CrossFit, and functional fitness. He has trained professional athletes and fitness enthusiasts alike.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Arpit",
    experience: "10+ years",
    students: "4,500+",
    rating: 4.6
  },
  "dhruv-purohit": {
    id: "dhruv-purohit",
    name: "Dhruv Purohit",
    title: "Professional Dancer & Choreographer",
    bio: "Dhruv has performed with renowned dance companies worldwide and choreographed for major Bollywood productions. He specializes in contemporary, hip-hop, and Indian classical fusion.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Dhruv",
    experience: "14+ years",
    students: "2,100+",
    rating: 4.9
  },
  "sarah-johnson": {
    id: "sarah-johnson",
    name: "Sarah Johnson",
    title: "Music Producer & Sound Engineer",
    bio: "Sarah has produced tracks for Grammy-nominated artists and teaches the art of music production using industry-standard software and techniques.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah",
    experience: "11+ years",
    students: "1,500+",
    rating: 4.8
  },
  "priya-patel": {
    id: "priya-patel",
    name: "Priya Patel",
    title: "Ceramic Artist & Potter",
    bio: "Priya runs her own pottery studio and has exhibited her work internationally. She specializes in both functional pottery and sculptural ceramics.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Priya",
    experience: "9+ years",
    students: "900+",
    rating: 4.7
  },
  "alex-chen": {
    id: "alex-chen",
    name: "Alex Chen",
    title: "Professional Photographer",
    bio: "Alex is an award-winning photographer specializing in portrait, landscape, and street photography. His work has been featured in National Geographic and TIME.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Alex",
    experience: "13+ years",
    students: "2,800+",
    rating: 4.9
  },
  "maya-williams": {
    id: "maya-williams",
    name: "Maya Williams",
    title: "Meditation Teacher & Life Coach",
    bio: "Maya is a certified mindfulness instructor who has studied with Buddhist monks in Tibet. She combines ancient wisdom with modern psychology.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Maya",
    experience: "7+ years",
    students: "3,500+",
    rating: 4.8
  },
  "carlos-rodriguez": {
    id: "carlos-rodriguez",
    name: "Carlos Rodriguez",
    title: "Polyglot & Language Coach",
    bio: "Carlos speaks 8 languages fluently and has developed innovative methods for rapid language acquisition. He makes learning languages fun and practical.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Carlos",
    experience: "10+ years",
    students: "2,200+",
    rating: 4.7
  }
};

export const classesData: Class[] = [
  {
    id: "cooking-masterclass",
    title: "Beginner's Cooking Masterclass",
    instructor: "Eric Mathew",
    instructorId: "eric-mathew",
    category: "Cooking",
    duration: "90 min",
    location: "Downtown Kitchen Studio",
    spots: 5,
    rating: 4.9,
  credits: 12,
    image: cookingClass,
    description: "Master the fundamentals of cooking with Chef Eric Mathew. Learn essential knife skills, basic cooking techniques, and create delicious dishes from scratch. Perfect for beginners who want to build confidence in the kitchen.",
    learningOutcomes: [
      "Master basic knife skills and cutting techniques",
      "Understand fundamental cooking methods (sautéing, roasting, braising)",
      "Learn to balance flavors and season properly",
      "Create a complete three-course meal",
      "Gain confidence in following and adapting recipes"
    ],
    requirements: [
      "No prior cooking experience needed",
      "Bring an apron (or purchase one at the studio)",
      "All ingredients and equipment provided"
    ],
    nextSession: "Tomorrow, 6:00 PM",
    reviews: 245
  },
  {
    id: "watercolor-workshop",
    title: "Watercolor Painting Workshop",
    instructor: "Arnav Sonawane",
    instructorId: "arnav-sonawane",
    category: "Art",
    duration: "2 hours",
    location: "Art Studio District",
    spots: 8,
    rating: 4.8,
  credits: 14,
    image: paintingClass,
    description: "Explore the beautiful world of watercolor painting with renowned artist Arnav Sonawane. Learn various techniques including wet-on-wet, dry brush, and color blending to create stunning artworks.",
    learningOutcomes: [
      "Master basic watercolor techniques",
      "Understand color theory and mixing",
      "Learn composition and design principles",
      "Create 2-3 complete paintings",
      "Develop your unique artistic style"
    ],
    requirements: [
      "All materials provided",
      "Wear clothes that can get messy",
      "Bring your creativity and enthusiasm"
    ],
    nextSession: "Saturday, 2:00 PM",
    reviews: 189
  },
  {
    id: "mindful-yoga",
    title: "Mindful Yoga Flow",
    instructor: "Yash Chavan",
    instructorId: "yash-chavan",
    category: "Wellness",
    duration: "60 min",
    location: "Zen Wellness Center",
    spots: 2,
    rating: 4.7,
  credits: 10,
    image: yogaClass,
    description: "Join Yash Chavan for a transformative yoga experience that combines traditional asanas with mindfulness practices. Suitable for all levels, this class focuses on breath, alignment, and inner peace.",
    learningOutcomes: [
      "Learn proper alignment in basic yoga poses",
      "Develop breath awareness and control",
      "Improve flexibility and strength",
      "Practice mindfulness and meditation techniques",
      "Reduce stress and increase mental clarity"
    ],
    requirements: [
      "Bring your own yoga mat",
      "Wear comfortable, stretchy clothing",
      "Come with an open mind"
    ],
    nextSession: "Today, 7:00 AM",
    reviews: 312
  },
  {
    id: "hiit-bootcamp",
    title: "High-Intensity Bootcamp",
    instructor: "Arpit Sharma",
    instructorId: "arpit-sharma",
    category: "Fitness",
    duration: "45 min",
    location: "FitZone Gym",
    spots: 0,
    rating: 4.6,
  credits: 13,
    image: heroFitness,
    description: "Push your limits with Arpit Sharma's high-energy bootcamp. This intensive workout combines cardio, strength training, and functional movements for maximum results.",
    learningOutcomes: [
      "Master proper form for compound exercises",
      "Improve cardiovascular endurance",
      "Build functional strength",
      "Learn HIIT programming principles",
      "Develop mental toughness"
    ],
    requirements: [
      "Basic fitness level required",
      "Bring water and towel",
      "Athletic shoes mandatory"
    ],
    nextSession: "Monday, 6:30 AM",
    reviews: 428
  },
  {
    id: "contemporary-dance",
    title: "Contemporary Dance Fusion",
    instructor: "Dhruv Purohit",
    instructorId: "dhruv-purohit",
    category: "Dance",
    duration: "75 min",
    location: "Urban Dance Studio",
    spots: 10,
    rating: 4.9,
  credits: 13,
    image: danceClass,
    description: "Experience the freedom of movement with Dhruv Purohit's contemporary dance class. Blend modern dance techniques with elements of ballet, jazz, and Indian classical dance.",
    learningOutcomes: [
      "Learn fundamental contemporary dance techniques",
      "Develop body awareness and expression",
      "Master floor work and transitions",
      "Improve flexibility and coordination",
      "Create your own choreographic sequences"
    ],
    requirements: [
      "No dance experience necessary",
      "Wear comfortable dance attire",
      "Bare feet or dance socks recommended"
    ],
    nextSession: "Thursday, 7:00 PM",
    reviews: 267
  },
  {
    id: "music-production",
    title: "Electronic Music Production",
    instructor: "Sarah Johnson",
    instructorId: "sarah-johnson",
    category: "Music",
    duration: "2.5 hours",
    location: "SoundLab Studios",
    spots: 6,
    rating: 4.8,
  credits: 16,
    image: musicClass,
    description: "Dive into the world of electronic music production with Sarah Johnson. Learn to use professional DAWs, synthesizers, and effects to create your own tracks.",
    learningOutcomes: [
      "Navigate professional DAW software",
      "Understand synthesis and sound design",
      "Master mixing and mastering basics",
      "Create drum patterns and basslines",
      "Complete your first electronic track"
    ],
    requirements: [
      "Bring headphones",
      "Laptop recommended but not required",
      "Basic computer skills helpful"
    ],
    nextSession: "Sunday, 3:00 PM",
    reviews: 156
  },
  {
    id: "pottery-basics",
    title: "Pottery Wheel Fundamentals",
    instructor: "Priya Patel",
    instructorId: "priya-patel",
    category: "Art",
    duration: "3 hours",
    location: "Clay Works Studio",
    spots: 4,
    rating: 4.7,
  credits: 15,
    image: potteryClass,
    description: "Get your hands dirty with Priya Patel's pottery class. Learn wheel throwing techniques and create beautiful functional pieces from clay.",
    learningOutcomes: [
      "Master centering clay on the wheel",
      "Learn to throw basic forms (bowls, cups)",
      "Understand glazing techniques",
      "Create 2-3 finished pieces",
      "Learn proper studio practices"
    ],
    requirements: [
      "Wear old clothes or bring an apron",
      "Short nails recommended",
      "All materials and firing included"
    ],
    nextSession: "Saturday, 10:00 AM",
    reviews: 98
  },
  {
    id: "portrait-photography",
    title: "Portrait Photography Masterclass",
    instructor: "Alex Chen",
    instructorId: "alex-chen",
    category: "Photography",
    duration: "2 hours",
    location: "Photo Studio Central",
    spots: 7,
    rating: 4.9,
  credits: 13,
    image: photographyClass,
    description: "Learn the art of portrait photography with Alex Chen. Master lighting, composition, and how to direct subjects for stunning portraits.",
    learningOutcomes: [
      "Master natural and studio lighting",
      "Understand composition rules",
      "Learn posing and direction techniques",
      "Post-processing basics",
      "Build a portrait portfolio"
    ],
    requirements: [
      "Bring your camera (DSLR or mirrorless preferred)",
      "Basic camera operation knowledge helpful",
      "Models provided"
    ],
    nextSession: "Friday, 5:00 PM",
    reviews: 234
  },
  {
    id: "meditation-mindfulness",
    title: "Meditation & Mindfulness Journey",
    instructor: "Maya Williams",
    instructorId: "maya-williams",
    category: "Wellness",
    duration: "90 min",
    location: "Serenity Center",
    spots: 12,
    rating: 4.8,
  credits: 11,
    image: meditationClass,
    description: "Embark on a transformative journey with Maya Williams. Learn various meditation techniques and mindfulness practices for stress reduction and inner peace.",
    learningOutcomes: [
      "Master breathing techniques",
      "Learn various meditation styles",
      "Develop daily mindfulness practices",
      "Manage stress and anxiety",
      "Improve focus and clarity"
    ],
    requirements: [
      "Bring a meditation cushion or mat",
      "Wear loose, comfortable clothing",
      "Open mind and willingness to learn"
    ],
    nextSession: "Wednesday, 6:00 PM",
    reviews: 389
  },
  {
    id: "spanish-conversation",
    title: "Spanish Conversation Club",
    instructor: "Carlos Rodriguez",
    instructorId: "carlos-rodriguez",
    category: "Language",
    duration: "90 min",
    location: "Language Learning Hub",
    spots: 9,
    rating: 4.7,
  credits: 12,
    image: languageClass,
    description: "Practice Spanish conversation with native speaker Carlos Rodriguez. Perfect for intermediate learners wanting to improve fluency and confidence.",
    learningOutcomes: [
      "Improve conversational fluency",
      "Learn colloquial expressions",
      "Master pronunciation",
      "Expand vocabulary",
      "Gain cultural insights"
    ],
    requirements: [
      "Basic Spanish knowledge required",
      "Notebook for new vocabulary",
      "Willingness to participate actively"
    ],
    nextSession: "Tuesday, 7:00 PM",
    reviews: 178
  },
  {
    id: "italian-pasta",
    title: "Italian Pasta Making",
    instructor: "Eric Mathew",
    instructorId: "eric-mathew",
    category: "Cooking",
    duration: "2 hours",
    location: "Little Italy Culinary",
    spots: 6,
    rating: 4.9,
  credits: 14,
    image: cookingClass,
    description: "Learn the art of making fresh pasta from scratch with Chef Eric Mathew. Create various pasta shapes and pair them with authentic Italian sauces.",
    learningOutcomes: [
      "Make fresh pasta dough from scratch",
      "Create different pasta shapes",
      "Prepare classic Italian sauces",
      "Understand pasta and sauce pairings",
      "Master plating techniques"
    ],
    requirements: [
      "Bring an apron",
      "All ingredients provided",
      "Take home what you make"
    ],
    nextSession: "Sunday, 11:00 AM",
    reviews: 203
  },
  {
    id: "abstract-art",
    title: "Abstract Art Exploration",
    instructor: "Arnav Sonawane",
    instructorId: "arnav-sonawane",
    category: "Art",
    duration: "2.5 hours",
    location: "Modern Art Space",
    spots: 4,
    rating: 4.5,
  credits: 18,
    image: paintingClass,
    description: "Unleash your creativity with Arnav Sonawane's abstract art class. Experiment with different mediums and techniques to create unique abstract compositions.",
    learningOutcomes: [
      "Explore various abstract techniques",
      "Work with mixed media",
      "Develop personal artistic voice",
      "Understand color relationships",
      "Create 2-3 abstract pieces"
    ],
    requirements: [
      "All materials provided",
      "Wear clothes suitable for painting",
      "Open to experimentation"
    ],
    nextSession: "Saturday, 4:00 PM",
    reviews: 145
  }
];