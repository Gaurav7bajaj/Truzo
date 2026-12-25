export type Landmark = {
  category: "SCHOOL" | "HOSPITAL" | "METRO" | "MALL" | "OFFICE" | "PARK" | "AIRPORT" | "ROAD";
  name: string;
  distanceKm: number;
  travelMinutes: number;
};

import { EXTRA_LOCALITIES } from "./heatmap-world";

export type LocalitySeed = {
  slug: string;
  city: string;
  zone: string;
  zoneSlug: string;
  locality: string;
  lat: number;
  lng: number;
  landmarks: Landmark[];
};

function places(
  locality: string,
  metro: string,
  hospital: string,
  mall: string,
  school: string,
  office: string,
  airportKm: number,
): Landmark[] {
  return [
    { category: "METRO", name: metro, distanceKm: 0.6, travelMinutes: 8 },
    { category: "HOSPITAL", name: hospital, distanceKm: 2.2, travelMinutes: 12 },
    { category: "MALL", name: mall, distanceKm: 1.5, travelMinutes: 9 },
    { category: "SCHOOL", name: school, distanceKm: 1.8, travelMinutes: 10 },
    { category: "OFFICE", name: office, distanceKm: 3.4, travelMinutes: 16 },
    { category: "PARK", name: `${locality} neighbourhood park`, distanceKm: 0.7, travelMinutes: 9 },
    { category: "MALL", name: `${locality} local market`, distanceKm: 0.5, travelMinutes: 7 },
    { category: "HOSPITAL", name: `${locality} clinic`, distanceKm: 1.1, travelMinutes: 8 },
    { category: "ROAD", name: "Nearest arterial road", distanceKm: 0.4, travelMinutes: 4 },
    { category: "AIRPORT", name: "Indira Gandhi International Airport", distanceKm: airportKm, travelMinutes: Math.round(airportKm * 2.2) },
    { category: "SCHOOL", name: `${locality} senior secondary`, distanceKm: 1.2, travelMinutes: 8 },
    { category: "OFFICE", name: `${locality} business district`, distanceKm: 4.1, travelMinutes: 18 },
  ];
}

const NCR_LOCALITIES: LocalitySeed[] = [
  ["delhi-pitampura", "Delhi", "North West Delhi", "north-west-delhi", "Pitampura", 28.7041, 77.149, places("Pitampura", "Pitampura Metro", "Max Hospital Shalimar Bagh", "Dilli Haat Pitampura", "Bal Bharati Public School", "Netaji Subhash Place", 18)],
  ["delhi-rohini-sector-9", "Delhi", "North West Delhi", "north-west-delhi", "Rohini Sector 9", 28.7162, 77.114, places("Rohini Sector 9", "Rohini East Metro", "Saroj Super Speciality Hospital", "Unity One Rohini", "Delhi Public School Rohini", "Netaji Subhash Place", 20)],
  ["delhi-rohini-sector-24", "Delhi", "North West Delhi", "north-west-delhi", "Rohini Sector 24", 28.7298, 77.0815, places("Rohini Sector 24", "Samaypur Badli Metro", "Bhagwan Mahavir Hospital", "Adventure Island", "Vikas Bharati School", "Mangolpuri Industrial Area", 24)],
  ["delhi-shalimar-bagh", "Delhi", "North West Delhi", "north-west-delhi", "Shalimar Bagh", 28.7186, 77.1608, places("Shalimar Bagh", "Shalimar Bagh Metro", "Fortis Hospital Shalimar Bagh", "DT City Centre", "St. Margaret School", "Netaji Subhash Place", 18)],
  ["delhi-vasant-kunj", "Delhi", "South Delhi", "south-delhi", "Vasant Kunj", 28.5194, 77.1588, places("Vasant Kunj", "Chhattarpur Metro", "Fortis Vasant Kunj", "Ambience Mall Vasant Kunj", "The Shri Ram School", "Vasant Kunj commercial belt", 12)],
  ["delhi-saket", "Delhi", "South Delhi", "south-delhi", "Saket", 28.5244, 77.2167, places("Saket", "Saket Metro", "Max Super Speciality Hospital Saket", "Select Citywalk", "Gyan Bharati School", "Saket District Centre", 14)],
  ["delhi-greater-kailash", "Delhi", "South Delhi", "south-delhi", "Greater Kailash", 28.5494, 77.2342, places("Greater Kailash", "Greater Kailash Metro", "Moolchand Medicity", "M Block Market", "Bluebells School", "Nehru Place", 16)],
  ["delhi-hauz-khas", "Delhi", "South Delhi", "south-delhi", "Hauz Khas", 28.5494, 77.2001, places("Hauz Khas", "Hauz Khas Metro", "Sitaram Bhartia Institute", "Hauz Khas Village", "Sanskriti School", "Green Park market", 15)],
  ["delhi-dwarka-sector-19b", "Delhi", "South West Delhi", "south-west-delhi", "Dwarka Sector 19B", 28.5788, 77.0492, places("Dwarka Sector 19B", "Dwarka Sector 21 Metro", "Ayushman Hospital", "Vegas Mall", "Mount Carmel School", "Dwarka Sector 21", 8)],
  ["delhi-dwarka-sector-23", "Delhi", "South West Delhi", "south-west-delhi", "Dwarka Sector 23", 28.5662, 77.0558, places("Dwarka Sector 23", "Dwarka Sector 10 Metro", "Venkateshwar Hospital", "City Centre Dwarka", "Venkateshwar International School", "Dwarka Sector 21", 9)],
  ["delhi-mayur-vihar", "Delhi", "East Delhi", "east-delhi", "Mayur Vihar", 28.6077, 77.2932, places("Mayur Vihar", "Mayur Vihar Phase 1 Metro", "Metro Hospital Preet Vihar", "Star City Mall", "ASN Senior Secondary", "Akshardham precinct", 22)],
  ["delhi-ip-extension", "Delhi", "East Delhi", "east-delhi", "IP Extension", 28.6295, 77.3055, places("IP Extension", "Anand Vihar Metro", "Max Hospital Patparganj", "Galleria Market", "St. Mary's School", "Patparganj Industrial Area", 23)],
  ["gurugram-golf-course-road", "Gurugram", "Golf Course Road", "golf-course-road", "Golf Course Road", 28.4428, 77.1012, places("Golf Course Road", "Rapid Metro Phase 3", "Fortis Memorial Research Institute", "Ambience Mall", "The Shri Ram School Aravali", "Cyber Hub", 16)],
  ["gurugram-golf-course-extension", "Gurugram", "Golf Course Ext. Road", "golf-course-ext-road", "Golf Course Extension Road", 28.4168, 77.0894, places("Golf Course Extension", "Sector 55-56 Metro", "Medanta The Medicity", "AIPL Joy Street", "Scottish High", "Golf Course Road offices", 20)],
  ["gurugram-expressway", "Gurugram", "Dwarka Expressway", "dwarka-expressway", "Dwarka Expressway", 28.5024, 77.0208, places("Dwarka Expressway", "Dwarka Sector 21 Metro", "Aarvy Hospital", "Airia Mall", "DPS Dwarka Expressway", "Cyber Hub", 14)],
  ["gurugram-sector-84", "Gurugram", "Dwarka Expressway", "dwarka-expressway", "Sector 84", 28.4092, 76.9642, places("Sector 84", "Dwarka Expressway corridor", "Park Hospital Gurugram", "Omaxe Celebration Mall", "Euro International", "Udyog Vihar", 22)],
  ["gurugram-sector-92", "Gurugram", "Dwarka Expressway", "dwarka-expressway", "Sector 92", 28.4184, 76.9124, places("Sector 92", "Kherki Daula expressway", "Miracles Apollo", "Sapphire 83 Mall", "Shalom Hills", "IMT Manesar", 28)],
  ["gurugram-sohna-road", "Gurugram", "Sohna Road", "sohna-road", "Sohna Road", 28.3932, 77.0468, places("Sohna Road", "Huda City Centre Metro", "Narayana Hospital", "Omaxe Gurgaon Mall", "Amity International", "Sector 48 offices", 26)],
  ["gurugram-spr", "Gurugram", "Sohna Road", "sohna-road", "Southern Peripheral Road", 28.4082, 77.0382, places("SPR", "Sector 55-56 Metro", "CK Birla Hospital", "Good Earth City Centre", "Pathways School", "Golf Course Extension offices", 24)],
  ["gurugram-sector-65", "Gurugram", "Sohna Road", "sohna-road", "Sector 65", 28.4026, 77.0686, places("Sector 65", "Sector 55-56 Metro", "W Pratiksha Hospital", "M3M Urbana market", "Heritage Xperiential", "Sector 44", 22)],
  ["gurugram-sector-57", "Gurugram", "Sohna Road", "sohna-road", "Sector 57", 28.4256, 77.0756, places("Sector 57", "Sector 54 Chowk Metro", "Artemis Hospital", "Hong Kong Bazaar", "Lancers International", "Golf Course Road", 20)],
  ["noida-sector-150", "Noida", "Sector 150 belt", "sector-150-belt", "Sector 150", 28.4288, 77.4822, places("Sector 150", "Sector 137 Metro", "Jaypee Hospital", "Gardens Galleria", "Shiv Nadar School", "Noida Sector 135 offices", 40)],
  ["noida-sector-137", "Noida", "Noida Expressway", "noida-expressway", "Sector 137", 28.5086, 77.4108, places("Sector 137", "Sector 137 Metro", "Felix Hospital", "Gardens Galleria", "Genesis Global School", "Noida Expressway offices", 36)],
  ["noida-sector-128", "Noida", "Noida Expressway", "noida-expressway", "Sector 128", 28.5292, 77.3562, places("Sector 128", "Noida Sector 137 Metro", "Kailash Hospital", "DLF Mall of India", "Step by Step School", "Film City", 34)],
  ["noida-sector-79", "Noida", "Central Noida", "central-noida", "Sector 79", 28.5768, 77.3836, places("Sector 79", "Noida Sector 76 Metro", "Felix Hospital", "Gaur City Mall", "Billabong High", "Sector 62 offices", 38)],
  ["noida-sector-76", "Noida", "Central Noida", "central-noida", "Sector 76", 28.5706, 77.3678, places("Sector 76", "Noida Sector 76 Metro", "Yatharth Hospital", "Logix City Centre", "Somerville School", "Sector 62", 36)],
  ["noida-sector-62", "Noida", "Central Noida", "central-noida", "Sector 62", 28.6272, 77.3712, places("Sector 62", "Noida Sector 62 Metro", "Fortis Hospital Noida", "Logix City Centre", "Delhi Public School Noida", "Sector 62 IT hub", 32)],
  ["noida-extension", "Noida", "Noida Extension", "noida-extension", "Noida Extension", 28.6056, 77.4296, places("Noida Extension", "Noida Sector 51 Metro", "Yatharth Hospital", "Gaur City Mall", "Sarvottam International", "Sector 62", 42)],
  ["noida-techzone-4", "Noida", "Noida Extension", "noida-extension", "Techzone 4", 28.5882, 77.4388, places("Techzone 4", "Noida Sector 51 Metro", "Numed Hospital", "Gaur City Centre", "Cambridge School", "Knowledge Park", 44)],
  ["ghaziabad-indirapuram", "Ghaziabad", "Trans Hindon", "ghaziabad-trans-hindon", "Indirapuram", 28.6415, 77.3714, places("Indirapuram", "Noida Sector 62 Metro", "Yashoda Super Speciality", "Shipra Mall", "DPS Indirapuram", "Noida Sector 62", 34)],
  ["ghaziabad-vaishali", "Ghaziabad", "Trans Hindon", "ghaziabad-trans-hindon", "Vaishali", 28.6454, 77.3392, places("Vaishali", "Vaishali Metro", "Yashoda Hospital", "Mahagun Metro Mall", "Bal Bharati Public School", "Anand Vihar", 30)],
  ["ghaziabad-raj-nagar-extension", "Ghaziabad", "NH-24", "ghaziabad-nh-24", "Raj Nagar Extension", 28.7048, 77.4358, places("Raj Nagar Extension", "Shaheed Sthal Metro", "Yashoda Hospital", "Opulent Mall", "DPSG Vasundhara", "Mohan Nagar", 40)],
  ["ghaziabad-crossings-republik", "Ghaziabad", "NH-24", "ghaziabad-nh-24", "Crossings Republik", 28.6232, 77.4352, places("Crossings Republik", "Noida Sector 62 Metro", "Yatharth Hospital", "Gaur City Mall", "Ryan International", "Noida Extension offices", 42)],
  ["ghaziabad-siddharth-vihar", "Ghaziabad", "NH-24", "ghaziabad-nh-24", "Siddharth Vihar", 28.6622, 77.4082, places("Siddharth Vihar", "Shaheed Sthal Metro", "Manipal Hospital", "Wave City Centre", "GD Goenka", "NH-24 commercial belt", 38)],
].map(([slug, city, zone, zoneSlug, locality, lat, lng, landmarks]) => ({
  slug: slug as string,
  city: city as string,
  zone: zone as string,
  zoneSlug: zoneSlug as string,
  locality: locality as string,
  lat: lat as number,
  lng: lng as number,
  landmarks: landmarks as Landmark[],
}));

export const LOCALITIES: LocalitySeed[] = [...NCR_LOCALITIES, ...EXTRA_LOCALITIES];

export const CITIES = ["Delhi", "Gurugram", "Noida", "Ghaziabad", "Mumbai", "Pune", "Bengaluru", "Hyderabad", "Chennai"] as const;

export const DEVELOPERS = [
  { slug: "aravali-crest", name: "Aravali Crest Developers", year: 1998, delivered: 42, color: "#0F2A2E", about: "Delhi NCR developer known for mid-rise and high-rise homes with a measured, long construction record." },
  { slug: "yamuna-heights", name: "Yamuna Heights Group", year: 2004, delivered: 31, color: "#1E4A4F", about: "Noida and Ghaziabad specialist. Most of the group's work is family housing along the expressway and NH-24." },
  { slug: "kalyani", name: "Kalyani Infratech", year: 2001, delivered: 27, color: "#3E5C4B", about: "Gurugram builder focused on construction-linked plans and practical 2 and 3 BHK homes." },
  { slug: "navyug", name: "Navyug Estates", year: 1994, delivered: 54, color: "#243044", about: "One of the older names in the seed catalogue, with delivered stock across Dwarka, Indirapuram and central Noida." },
  { slug: "shaurya", name: "Shaurya Realty", year: 2008, delivered: 18, color: "#5C4632", about: "Smaller Gurugram and Noida practice. Recent work sits on Golf Course Road and Sector 150." },
  { slug: "prakriti", name: "Prakriti Habitats", year: 2011, delivered: 14, color: "#3F5E52", about: "Landscape-led housing. Projects tend to keep more ground open than the plot allows on paper." },
  { slug: "vihaan", name: "Vihaan Buildcon", year: 2006, delivered: 22, color: "#6B3A2A", about: "North and west Delhi builder. Pitampura and Shalimar Bagh are the group's home ground." },
  { slug: "sterling-arc", name: "Sterling Arc Homes", year: 1999, delivered: 36, color: "#3A332C", about: "Luxury and upper-mid housing. The reserve-style projects are the ones buyers ask for by name." },
  { slug: "indusline", name: "Indusline Properties", year: 2012, delivered: 11, color: "#1F3A4D", about: "Younger Noida practice. Most of the delivered work is in Sector 62 and the extension belt." },
  { slug: "veda-urban", name: "Veda Urban Developers", year: 2003, delivered: 19, color: "#4A3B2A", about: "Ghaziabad developer with ready stock in Vaishali and a newer launch at Crossings Republik." },
] as const;

export type BrokerSeed = {
  key: string;
  name: string;
  email: string;
  phone: string;
  rera: string;
  years: number;
  languages: string[];
  rating: number;
  response: number;
  luxury: boolean;
  city: string;
  bio: string;
  primary: string[];
  color: string;
};

export const BROKERS: BrokerSeed[] = [
  { key: "rohit", name: "Rohit Malhotra", email: "rohit.malhotra@example.com", phone: "+919000000201", rera: "DLRERA2026A0457", years: 11, languages: ["Hindi", "English", "Punjabi"], rating: 4.8, response: 6, luxury: false, city: "Delhi", bio: "Covers Pitampura and Rohini. Prefers a site visit before a long price discussion.", primary: ["delhi-pitampura", "delhi-rohini-sector-9", "delhi-rohini-sector-24", "delhi-shalimar-bagh"], color: "#0F2A2E" },
  { key: "pooja", name: "Pooja Nair", email: "pooja.nair@example.com", phone: "+919000000202", rera: "DLRERA2026A0462", years: 9, languages: ["Hindi", "English", "Malayalam"], rating: 4.7, response: 8, luxury: false, city: "Delhi", bio: "South Delhi primary for Saket, Vasant Kunj, Greater Kailash and Hauz Khas.", primary: ["delhi-vasant-kunj", "delhi-saket", "delhi-greater-kailash", "delhi-hauz-khas"], color: "#1E4A4F" },
  { key: "kabir", name: "Kabir Singhania", email: "kabir.singhania@example.com", phone: "+919000000203", rera: "DLRERA2026A0470", years: 14, languages: ["Hindi", "English"], rating: 4.9, response: 5, luxury: true, city: "Delhi", bio: "Luxury-certified for south Delhi. Private viewings, not open-house walks.", primary: [], color: "#5C4632" },
  { key: "vikram", name: "Vikram Sethi", email: "vikram.sethi@example.com", phone: "+919000000204", rera: "DLRERA2026A0481", years: 8, languages: ["Hindi", "English"], rating: 4.5, response: 11, luxury: false, city: "Delhi", bio: "Dwarka sectors. Knows which towers actually received the occupancy certificate.", primary: ["delhi-dwarka-sector-19b", "delhi-dwarka-sector-23"], color: "#243044" },
  { key: "dev", name: "Dev Patel", email: "dev.patel@example.com", phone: "+919000000205", rera: "DLRERA2026A0494", years: 7, languages: ["Hindi", "English", "Gujarati"], rating: 4.4, response: 12, luxury: false, city: "Delhi", bio: "East Delhi. Mayur Vihar and IP Extension, including the ready stock.", primary: ["delhi-mayur-vihar", "delhi-ip-extension"], color: "#3E5C4B" },
  { key: "rahul", name: "Rahul Deshmukh", email: "rahul.deshmukh@example.com", phone: "+919000000206", rera: "HRERA-PKL-REA-2214-2026", years: 10, languages: ["Hindi", "English", "Marathi"], rating: 4.6, response: 7, luxury: false, city: "Gurugram", bio: "Golf Course Road primary. Hands luxury enquiries to the certified broker.", primary: ["gurugram-golf-course-road", "gurugram-golf-course-extension"], color: "#3A332C" },
  { key: "ananya", name: "Ananya Kapoor", email: "ananya.kapoor@example.com", phone: "+919000000207", rera: "HRERA-PKL-REA-2219-2026", years: 12, languages: ["Hindi", "English"], rating: 4.9, response: 4, luxury: true, city: "Gurugram", bio: "Luxury-certified for Golf Course Road and the expressway's top inventory.", primary: [], color: "#6B3A2A" },
  { key: "ishita", name: "Ishita Menon", email: "ishita.menon@example.com", phone: "+919000000208", rera: "HRERA-PKL-REA-2230-2026", years: 8, languages: ["Hindi", "English", "Malayalam"], rating: 4.6, response: 9, luxury: false, city: "Gurugram", bio: "Dwarka Expressway, Sector 84 and Sector 92.", primary: ["gurugram-expressway", "gurugram-sector-84", "gurugram-sector-92"], color: "#1F3A4D" },
  { key: "arjun", name: "Arjun Reddy", email: "arjun.reddy@example.com", phone: "+919000000209", rera: "HRERA-PKL-REA-2244-2026", years: 9, languages: ["Hindi", "English", "Telugu"], rating: 4.5, response: 10, luxury: false, city: "Gurugram", bio: "Sohna Road, SPR, Sector 65 and Sector 57.", primary: ["gurugram-sohna-road", "gurugram-spr", "gurugram-sector-65", "gurugram-sector-57"], color: "#4A3B2A" },
  { key: "sana", name: "Sana Ali", email: "sana.ali@example.com", phone: "+919000000210", rera: "UPRERAAGT18842", years: 8, languages: ["Hindi", "English", "Urdu"], rating: 4.7, response: 7, luxury: false, city: "Noida", bio: "Noida Expressway sectors 150, 137 and 128.", primary: ["noida-sector-150", "noida-sector-137", "noida-sector-128"], color: "#1E4A4F" },
  { key: "meher", name: "Meher Qureshi", email: "meher.qureshi@example.com", phone: "+919000000211", rera: "UPRERAAGT18890", years: 13, languages: ["Hindi", "English"], rating: 4.8, response: 5, luxury: true, city: "Noida", bio: "Luxury-certified along the Noida Expressway.", primary: [], color: "#5C4632" },
  { key: "farhan", name: "Farhan Sheikh", email: "farhan.sheikh@example.com", phone: "+919000000212", rera: "UPRERAAGT18910", years: 7, languages: ["Hindi", "English"], rating: 4.4, response: 13, luxury: false, city: "Noida", bio: "Central Noida: sectors 79, 76 and 62.", primary: ["noida-sector-79", "noida-sector-76", "noida-sector-62"], color: "#243044" },
  { key: "neha", name: "Neha Bansal", email: "neha.bansal@example.com", phone: "+919000000213", rera: "UPRERAAGT18944", years: 6, languages: ["Hindi", "English"], rating: 4.6, response: 8, luxury: false, city: "Noida", bio: "Noida Extension and Techzone 4. Most of her buyers are end users.", primary: ["noida-extension", "noida-techzone-4"], color: "#3E5C4B" },
  { key: "aditya", name: "Aditya Joshi", email: "aditya.joshi@example.com", phone: "+919000000214", rera: "UPRERAAGT18970", years: 9, languages: ["Hindi", "English"], rating: 4.5, response: 11, luxury: false, city: "Ghaziabad", bio: "Raj Nagar Extension, Crossings Republik and Siddharth Vihar.", primary: ["ghaziabad-raj-nagar-extension", "ghaziabad-crossings-republik", "ghaziabad-siddharth-vihar"], color: "#4A3B2A" },
  { key: "simran", name: "Simran Kaur", email: "simran.kaur@example.com", phone: "+919000000215", rera: "UPRERAAGT19002", years: 10, languages: ["Hindi", "English", "Punjabi"], rating: 4.7, response: 6, luxury: false, city: "Ghaziabad", bio: "Indirapuram and Vaishali, including families moving out of a rented flat.", primary: ["ghaziabad-indirapuram", "ghaziabad-vaishali"], color: "#6B3A2A" },
];

export const BACKUPS: Record<string, [string, string]> = {
  "delhi-pitampura": ["vikram", "dev"],
  "delhi-rohini-sector-9": ["vikram", "dev"],
  "delhi-rohini-sector-24": ["vikram", "dev"],
  "delhi-shalimar-bagh": ["vikram", "dev"],
  "delhi-vasant-kunj": ["rohit", "vikram"],
  "delhi-saket": ["rohit", "vikram"],
  "delhi-greater-kailash": ["rohit", "vikram"],
  "delhi-hauz-khas": ["rohit", "vikram"],
  "delhi-dwarka-sector-19b": ["rohit", "dev"],
  "delhi-dwarka-sector-23": ["rohit", "dev"],
  "delhi-mayur-vihar": ["simran", "vikram"],
  "delhi-ip-extension": ["simran", "vikram"],
  "gurugram-golf-course-road": ["ishita", "arjun"],
  "gurugram-golf-course-extension": ["ishita", "arjun"],
  "gurugram-expressway": ["arjun", "rahul"],
  "gurugram-sector-84": ["arjun", "rahul"],
  "gurugram-sector-92": ["arjun", "rahul"],
  "gurugram-sohna-road": ["ishita", "rahul"],
  "gurugram-spr": ["ishita", "rahul"],
  "gurugram-sector-65": ["ishita", "rahul"],
  "gurugram-sector-57": ["ishita", "rahul"],
  "noida-sector-150": ["farhan", "neha"],
  "noida-sector-137": ["farhan", "neha"],
  "noida-sector-128": ["farhan", "neha"],
  "noida-sector-79": ["sana", "neha"],
  "noida-sector-76": ["sana", "neha"],
  "noida-sector-62": ["sana", "neha"],
  "noida-extension": ["aditya", "farhan"],
  "noida-techzone-4": ["aditya", "farhan"],
  "ghaziabad-indirapuram": ["aditya", "dev"],
  "ghaziabad-vaishali": ["aditya", "dev"],
  "ghaziabad-raj-nagar-extension": ["neha", "simran"],
  "ghaziabad-crossings-republik": ["neha", "simran"],
  "ghaziabad-siddharth-vihar": ["neha", "simran"],
};

export const LUXURY_BROKER: Record<string, string> = {
  "delhi-vasant-kunj": "kabir",
  "delhi-saket": "kabir",
  "delhi-greater-kailash": "kabir",
  "delhi-hauz-khas": "kabir",
  "gurugram-golf-course-road": "ananya",
  "gurugram-golf-course-extension": "ananya",
  "gurugram-expressway": "ananya",
  "noida-sector-150": "meher",
  "noida-sector-137": "meher",
  "noida-sector-128": "meher",
};

export const AMENITIES: { name: string; icon: string; group: "LIFESTYLE" | "SPORTS" | "KIDS" | "SAFETY" | "GREEN" }[] = [
  { name: "Clubhouse", icon: "Building2", group: "LIFESTYLE" },
  { name: "Swimming pool", icon: "Waves", group: "LIFESTYLE" },
  { name: "Party lawn", icon: "Trees", group: "LIFESTYLE" },
  { name: "Mini theatre", icon: "Clapperboard", group: "LIFESTYLE" },
  { name: "Cafe", icon: "Coffee", group: "LIFESTYLE" },
  { name: "Co-working lounge", icon: "Laptop", group: "LIFESTYLE" },
  { name: "Guest rooms", icon: "BedDouble", group: "LIFESTYLE" },
  { name: "Indoor games", icon: "Puzzle", group: "LIFESTYLE" },
  { name: "Gymnasium", icon: "Dumbbell", group: "SPORTS" },
  { name: "Yoga lawn", icon: "Flower2", group: "SPORTS" },
  { name: "Tennis court", icon: "CircleDot", group: "SPORTS" },
  { name: "Badminton court", icon: "Activity", group: "SPORTS" },
  { name: "Jogging track", icon: "Footprints", group: "SPORTS" },
  { name: "Cricket practice net", icon: "Target", group: "SPORTS" },
  { name: "Kids' play area", icon: "Puzzle", group: "KIDS" },
  { name: "Creche", icon: "Baby", group: "KIDS" },
  { name: "Sand pit", icon: "Shovel", group: "KIDS" },
  { name: "Skating rink", icon: "PersonStanding", group: "KIDS" },
  { name: "24×7 security", icon: "Shield", group: "SAFETY" },
  { name: "CCTV", icon: "Cctv", group: "SAFETY" },
  { name: "Video door phone", icon: "Video", group: "SAFETY" },
  { name: "Fire fighting system", icon: "Flame", group: "SAFETY" },
  { name: "Intercom", icon: "Phone", group: "SAFETY" },
  { name: "Boom barriers", icon: "Fence", group: "SAFETY" },
  { name: "Landscaped gardens", icon: "Trees", group: "GREEN" },
  { name: "Rainwater harvesting", icon: "CloudRain", group: "GREEN" },
  { name: "Organic waste converter", icon: "Recycle", group: "GREEN" },
  { name: "Solar lighting", icon: "Sun", group: "GREEN" },
  { name: "Meditation garden", icon: "Leaf", group: "GREEN" },
  { name: "EV charging", icon: "Plug", group: "GREEN" },
  { name: "Power backup", icon: "Zap", group: "SAFETY" },
  { name: "Covered parking", icon: "Car", group: "LIFESTYLE" },
];

export const BANKS = [
  { slug: "sbi", name: "SBI", fee: 0.35, feeLabel: "0.35% of the loan", tenure: 30, ltv: 75, benefit: "Extra 0.05% off via GAP", from: 8.1, to: 8.6, color: "#22409A" },
  { slug: "hdfc", name: "HDFC Bank", fee: 0.5, feeLabel: "0.50% or ₹3,000, whichever is higher", tenure: 30, ltv: 80, benefit: "Extra 0.10% off via GAP", from: 8.35, to: 8.9, color: "#004C8F" },
  { slug: "icici", name: "ICICI Bank", fee: 0.5, feeLabel: "0.50% of the loan", tenure: 30, ltv: 80, benefit: "Processing fee capped for GAP buyers", from: 8.4, to: 9.0, color: "#B02A30" },
  { slug: "axis", name: "Axis Bank", fee: 1, feeLabel: "Up to 1% of the loan", tenure: 30, ltv: 75, benefit: "Extra 0.10% off via GAP", from: 8.45, to: 9.1, color: "#971237" },
  { slug: "kotak", name: "Kotak Mahindra Bank", fee: 0.5, feeLabel: "0.50% of the loan", tenure: 25, ltv: 80, benefit: "Digital sanction desk for GAP", from: 8.5, to: 9.15, color: "#ED1C24" },
  { slug: "bob", name: "Bank of Baroda", fee: 0.25, feeLabel: "0.25% of the loan", tenure: 30, ltv: 80, benefit: "Extra 0.05% off via GAP", from: 8.15, to: 8.7, color: "#F15A22" },
  { slug: "lic-hfl", name: "LIC Housing Finance", fee: 0.25, feeLabel: "0.25% of the loan", tenure: 30, ltv: 90, benefit: "Higher LTV on ready homes", from: 8.25, to: 8.85, color: "#003366" },
  { slug: "pnb-housing", name: "PNB Housing Finance", fee: 0.5, feeLabel: "0.50% of the loan", tenure: 30, ltv: 90, benefit: "Extra 0.10% off via GAP", from: 8.5, to: 9.5, color: "#F47920" },
] as const;

export const GIFTS: { model: string; category: string; mrp: number }[] = [
  { model: "Neo QLED 8K 75\" QN900F", category: "Television", mrp: 749990 },
  { model: "OLED 65\" S95F", category: "Television", mrp: 329990 },
  { model: "Neo QLED 65\" QN90F", category: "Television", mrp: 249990 },
  { model: "The Frame 65\"", category: "Television", mrp: 164990 },
  { model: "Crystal 4K 55\"", category: "Television", mrp: 52990 },
  { model: "Bespoke 4-door refrigerator 641 L", category: "Refrigerator", mrp: 239990 },
  { model: "Bespoke French door 637 L", category: "Refrigerator", mrp: 189990 },
  { model: "Bespoke side-by-side 633 L", category: "Refrigerator", mrp: 154990 },
  { model: "Bespoke AI washer-dryer 11 kg", category: "Laundry", mrp: 124990 },
  { model: "Bespoke AI front load 9 kg", category: "Laundry", mrp: 54990 },
  { model: "WindFree AC 1.5 ton", category: "Air conditioner", mrp: 52990 },
  { model: "WindFree AC 2.0 ton", category: "Air conditioner", mrp: 68990 },
  { model: "Galaxy S25 Ultra 256 GB", category: "Phone", mrp: 129999 },
  { model: "Galaxy S25 Ultra 512 GB", category: "Phone", mrp: 141999 },
  { model: "Galaxy S25+", category: "Phone", mrp: 99999 },
  { model: "Galaxy Z Fold7", category: "Phone", mrp: 164999 },
  { model: "Galaxy Z Flip7", category: "Phone", mrp: 109999 },
  { model: "Galaxy Tab S10 Ultra", category: "Tablet", mrp: 108999 },
  { model: "Galaxy Tab S10+", category: "Tablet", mrp: 84999 },
  { model: "Galaxy Watch Ultra", category: "Watch", mrp: 59999 },
  { model: "Galaxy Watch7", category: "Watch", mrp: 32999 },
  { model: "Galaxy Buds3 Pro", category: "Audio", mrp: 19999 },
  { model: "Galaxy Book5 Pro 16\"", category: "Laptop", mrp: 159990 },
  { model: "HW-Q990F soundbar", category: "Audio", mrp: 129990 },
  { model: "Bespoke Jet cordless vacuum", category: "Home", mrp: 49990 },
];

export const FIRST_NAMES = ["Aditi", "Rohan", "Meera", "Kunal", "Anjali", "Siddharth", "Tara", "Nikhil", "Rhea", "Ayaan", "Ishaan", "Diya", "Varun", "Kavya", "Manav", "Sneha", "Arnav", "Pallavi", "Harsh", "Naina"];
export const LAST_NAMES = ["Mehra", "Kapoor", "Iyer", "Bose", "Gill", "Chopra", "Reddy", "Khan", "Joshi", "Das", "Malhotra", "Nair"];

export const LOST_REASONS = ["Budget changed", "Bought elsewhere", "Loan not sanctioned", "Possession timeline", "Not interested"];

export const CHAT_LINES = [
  "Sir, kal 11 baje site visit possible hai?",
  "Ji, 11 baje ka slot free hai. Main gate se aana.",
  "Price sheet bhej dijiye please.",
  "Parking included hai kya, ya alag se lagegi?",
  "Budget mera is range mein hai. 3 BHK dikha dena.",
  "Club charges waived ho jayenge is deal mein?",
  "Madam, inventory abhi 4 units hai is tower mein.",
  "Loan SBI se pre-approved hai is project pe?",
  "Video tour Friday ko ho sakta hai?",
  "Theek hai, main shortlist kar leta hoon.",
  "Possession date confirm hai ya shift ho sakti hai?",
  "Aaj sham ko call kar lijiye, main office se nikalta hoon.",
];
