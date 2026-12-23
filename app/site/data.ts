export const IOS = "https://apps.apple.com/app/hype-the-ai-hangout-platform/id6742203827";
export const ANDROID = "https://play.google.com/store/apps/details?id=com.thc.bump";

export const FEATURES = [
  { id: "people", name: "People", dot: "#2e7bd1", text: "See who is around you right now. Hype matches you by vibe, interests and personality, so the first hello is easier." },
  { id: "places", name: "Places", dot: "#2bb3a3", text: "Cafes, courts and corners worth leaving the house for, with the details that decide it: seating, Wi-Fi, parking, distance." },
  { id: "events", name: "Events", dot: "#f26a21", text: "Find a plan happening near you, or host your own. Chat, memories, games and a ride are all in one place." },
  { id: "premium", name: "Premium", dot: "#7a45b8", text: "Hype is free. Premium adds unlimited connects, travel mode, event discounts and a look at who connected with you." },
  { id: "pass", name: "Social Pass", dot: "#e5357f", text: "Every season brings missions: join a hangout, bring a friend, share a memory. Finish them and the next month of Premium is free." },
];

export const MORE = [
  ["QR tickets", "Show the code at the door and you're checked in."],
  ["Host your own", "Set the place, the time and who it's for."],
  ["Group chat", "Everyone who's coming, in one thread."],
  ["Shared memories", "Photos from the night, kept with the event."],
  ["Party games", "Something to do when the table goes quiet."],
  ["Rides", "Book your way there from the event."],
  ["Personality test", "Twelve quick questions that shape who you match with."],
  ["Travel mode", "Meet people in the next city before you land."],
  ["Member discounts", "Money off events and places."],
];

export const FAQ = [
  ["Who is Ammar Montaser?", "Ammar Montaser is a Dubai-based software engineer and the founder of Hype, the AI hangout app. Ammar grew up between the US, Saudi Arabia and Egypt, and studied computer science at the British University in Egypt, graduating with first-class honours."],
  ["What is Hype?", "Hype is an AI hangout app for iPhone and Android. It helps people meet others nearby, discover places, and find or host real events. It matches people by vibe, interests and personality."],
  ["Who founded Hype?", "Hype was founded by Ammar Montaser, a software engineer based in Dubai. Ammar sketched the first version in a notebook in 2020."],
  ["Where is Hype available?", "Hype is live in Dubai, Abu Dhabi, Sharjah and Cairo. More than 6,500 people use it, and they have created over 600 hangouts."],
  ["What can you do on Hype?", "On Hype you can meet people nearby, join or host events, find cafes and other places, chat with the group, play games, save shared memories, and earn rewards through the Social Pass. Popular plans include padel, coffee meetups, sunrise hikes, book clubs, run clubs and game nights."],
  ["Is Hype free?", "Yes. Hype is free to download and use. Hype Premium is an optional subscription with unlimited connects, travel mode and event discounts."],
  ["Who is Maya?", "Maya is Hype's AI agent. Tell her your mood in English or Arabic and she suggests real places and events near you."],
  ["How did Hype start?", "Hype began as a notebook sketch in 2020, became a graduation project called The Hub, and won first place in software engineering at Abu Dhabi University in 2022. It was rebuilt as Bump in 2024 and renamed Hype in 2025, the year it joined AUC Venture Lab and Antler's residency in Riyadh."],
];

/** 1 October 2030, midnight in Dubai. */
export const TURNS_30 = Date.parse("2030-10-01T00:00:00+04:00");

/** Each chapter shows a photo (img) or something drawn (art). */
export type Chapter = { year: string; title: string; text: string; img?: string; alt?: string; w?: number; h?: number; art?: "countdown" | "hype" | "tags" };

/** Newest first: from the next step back to where it started. */
export const STORY: Chapter[] = [
  { year: "Before 2030", title: "Forbes 30 Under 30", text: "One step in a bigger picture: getting people everywhere off their phones and out together.", art: "countdown" },
  { year: "2026", title: "Live in four cities", text: "Dubai, Abu Dhabi, Sharjah and Cairo. 6,500+ people and 600+ hangouts created so far.", art: "hype" },
  { year: "2025", title: "Bump becomes Hype", text: "AUC Venture Lab, a demo-day stage and a new name. Then Antler's residency in Riyadh.", img: "/story/2025-vlab.webp", alt: "Ammar on stage at the AUC Venture Lab demo day", w: 1300, h: 1093 },
  { year: "2024", title: "Rebuilt as Bump", text: "I came back and rebuilt the whole thing from scratch.", img: "/story/2024-bump.webp", alt: "Two phones showing the Bump app", w: 1100, h: 786 },
  { year: "2023", title: "Launch paused, boots on", text: "Military service came first. I spent the year leading a small team that turned the base's paperwork into software.", art: "tags" },
  { year: "2022", title: "The Hub wins first place", text: "The notebook became The Hub, my graduation project. It took first place in software engineering at Abu Dhabi University.", img: "/story/2022-first.webp", alt: "Ammar presenting beside a slide announcing the first place win", w: 1087, h: 487 },
  { year: "2020", title: "An idea in a notebook", text: "Making plans with people was harder than it should be. I sketched a fix by hand, screen by screen.", img: "/story/2020-notebook.webp", alt: "Three notebook pages of hand-drawn app screens", w: 1100, h: 553 },
  { year: "2016", title: "First pitch, grade 8", text: "I built an Android app for my school and stood up in class to pitch it. I haven't really stopped since.", img: "/story/2016-samis.webp", alt: "Ammar as a schoolboy presenting his SAMIS Android app on a projector", w: 960, h: 720 },
];

/** Lead projects: YouTube id, title, line, poster, length. */
export const FILMS = [
  { id: "4FateBynGmg", t: "A day at work with Maya", d: "Meet Maya, your AI friend on Hype. She finds the plan, you show up.", img: "/work/film-maya.webp", time: "0:37" },
  { id: "hKMIp0pz44U", t: "Hype Studio: From idea to posted", d: "A look inside Hype Studio, our team's own content tool.", img: "/work/film-studio.webp", time: "1:28" },
];

export const BUILDS = [
  { t: "Project Vault", d: "A smart RFID locker for Amazon's biggest warehouse in Egypt, circuit included.", img: "/work/vault-circuit.webp", w: 900, h: 675, href: "https://youtube.com/shorts/2If3yzoiN1Q" },
  { t: "Range manager", d: "Shooting-range software for the army.", img: "/work/range.webp", w: 900, h: 487, href: "https://youtu.be/-UDzBKMahzM" },
  { t: "DAPE", d: "A community crypto game.", img: "/work/dape.webp", w: 900, h: 481, href: "https://youtu.be/sINNpwfH4kc" },
  { t: "Spiral", d: "My first 3D game.", img: "/work/spiral.webp", w: 900, h: 409, href: "https://youtu.be/vZRJ5T3iBMc" },
];

export const SOCIALS = [
  ["LinkedIn", "https://www.linkedin.com/in/ammar-montaser/"],
  ["Instagram", "https://www.instagram.com/ammar.montaser/"],
  ["GitHub", "https://github.com/Ammar-Montaser"],
  ["WhatsApp", "https://wa.me/201068103196"],
];

export const HYPE_LINKS = [
  ["hypeapp.me", "https://hypeapp.me"],
  ["Get the app", "https://hypeapp.me/download"],
  ["Events", "https://hypeapp.me/events"],
  ["Host an event", "https://hypeapp.me/events/new"],
  ["Meet Maya", "https://hypeapp.me/maya"],
  ["Personality quiz", "https://hypeapp.me/quiz"],
  ["Hype's story", "https://hypeapp.me/story"],
  ["Partner with us", "https://hypeapp.me/partners"],
  ["Safety", "https://hypeapp.me/safety"],
  ["Blog", "https://hypeapp.me/blogs"],
];

export const BIO = [
  "I'm a software engineer turned founder, living in Dubai. I grew up between the US, Saudi Arabia and Egypt, so I know what it's like to land somewhere new and have to find your people.",
  "I pitched my first app to my class in grade 8 and never really stopped building. These days that's Hype, and when I'm not working on it I'm usually out meeting the people it's for.",
];

/** Interest, icon name in icons.ts. */
export const INTERESTS: [string, string][] = [
  ["Startups", "Rocket"], ["Entrepreneurship", "Bulb"], ["AI", "Chip"], ["Development", "Code"], ["Graphic design", "Pen"], ["Video editing", "Film"],
  ["Travel", "Plane"], ["Hip-hop", "Mic"], ["Coffee spots", "Cup"], ["Gaming", "Gamepad"], ["Politics", "Landmark"], ["Activism", "Megaphone"],
];

/** Favourite songs, picked by Ammar: title, artist, Spotify track id. */
export const SONGS: { title: string; artist: string; id: string }[] = [
  { title: "Mr. Rager", artist: "Kid Cudi", id: "2ncLdwTd8qzkxiJjlbiOgC" },
  { title: "Wants and Needs", artist: "Drake, Lil Baby", id: "65OVbaJR5O1RmwOQx0875b" },
  { title: "Wish You Were Here", artist: "Pink Floyd", id: "6mFkJmJqdDVQ1REhVfGgd1" },
  { title: "Wish (Trippie Mix)", artist: "Diplo, Trippie Redd", id: "0c0YHn3DIQLl1opsQDd9kO" },
  { title: "Swimming Pools (Drank)", artist: "Kendrick Lamar", id: "6REbwUNlppTfcnV4d4ZoZi" },
];

export type Moment = { id: string; alt: string; w: number; h: number; video?: boolean };

/** Two desktop rows, each in the order phones show them. */
export const MOMENTS: Moment[][] = [
  [
    { id: "talk", alt: "Ammar mid-conversation with two people at an event", w: 1400, h: 934 },
    { id: "museum", alt: "Ammar talking to camera on the road by the Museum of the Future in Dubai", w: 608, h: 1080, video: true },
    { id: "cafe", alt: "Ammar sitting in a warmly lit Dubai cafe, talking to camera", w: 608, h: 1080, video: true },
    { id: "trio", alt: "Ammar with two other guests at an event", w: 1400, h: 934 },
    { id: "car", alt: "Ammar getting out of a car on display in a mall and standing beside it", w: 608, h: 1080, video: true },
  ],
  [
    { id: "room", alt: "A busy event, with Ammar laughing at the bar", w: 1400, h: 934 },
    { id: "neon", alt: "Ammar walking down a corridor lit in purple neon", w: 608, h: 1080, video: true },
    { id: "phone", alt: "Ammar showing something on a phone to another guest", w: 934, h: 1400 },
    { id: "circle", alt: "Ammar listening in a small group at an event", w: 1400, h: 934 },
  ],
];

export const HYPE_SOCIALS = [
  ["Instagram", "https://www.instagram.com/hypeapp.me"],
  ["TikTok", "https://www.tiktok.com/@hypeapp.me"],
  ["YouTube", "https://www.youtube.com/channel/UC5EcOCF9-9O_R2fI11s5uig"],
  ["LinkedIn", "https://www.linkedin.com/company/hype-app-me/"],
];
