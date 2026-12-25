import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const PHOTOS = [
  "photo-1600596542815-ffad4c1539a9",
  "photo-1600585154340-be6161a56a0c",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1512917774080-9991f1c4c750",
  "photo-1600566753086-00f18fb6b3ea",
  "photo-1600210492486-724fe5c67fb0",
  "photo-1600585154526-990dced4db0d",
  "photo-1600573472592-401b489a3cdc",
  "photo-1600585154526-990dced4db0d",
  "photo-1613490493576-7fde63acd811",
  "photo-1545324418-cc1a3fa10c00",
  "photo-1486406146926-c627a92ad1ab",
  "photo-1560448204-e02f11c3d0e2",
  "photo-1502672260266-1c1ef2d93688",
  "photo-1493809842364-78817add7ffb",
  "photo-1560185007-cde436f6a4d0",
  "photo-1570129477492-45c003edd2be",
  "photo-1580587771525-78b9dba3b914",
  "photo-1613977257363-707ba9348227",
  "photo-1600607687939-ce8a6c25118c",
  "photo-1600566753190-17f0baa2a6c3",
  "photo-1600210492493-0946911123ea",
  "photo-1502005229762-cf1b2da7c5d6",
  "photo-1564013799919-ab600027ffc6",
  "photo-1572120360610-d971b9d7767c",
  "photo-1600047509358-9dc75507daeb",
  "photo-1518780664697-55e3ad937233",
  "photo-1460317442991-0ec209397118",
  "photo-1523217582562-09d0def993a6",
  "photo-1560185127-6ed189bf02f4",
  "photo-1554995207-c18c203602cb",
  "photo-1600585152220-90363fe7e115",
  "photo-1600573472550-8090b5e0745e",
  "photo-1600121848594-d8644e57abab",
  "photo-1448630360428-65456885c650",
  "photo-1599423300746-b62533397364",
];

export const HERO_POSTER =
  "https://images.pexels.com/videos/8435626/pexels-photo-8435626.jpeg?auto=compress&cs=tinysrgb&w=2000";

export const HERO_VIDEO =
  "https://videos.pexels.com/video-files/8435626/8435626-hd_1280_720_30fps.mp4";

export const SHOWCASE_POSTER =
  "https://images.pexels.com/videos/18531289/pexels-photo-18531289.jpeg?auto=compress&cs=tinysrgb&w=1800";

export const SHOWCASE_VIDEO =
  "https://videos.pexels.com/video-files/18531289/18531289-hd_1280_720_60fps.mp4";

export function photoUrl(index: number, width = 1600): string {
  const id = PHOTOS[index % PHOTOS.length] ?? PHOTOS[0];
  return `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
}

export function hashString(value: string): number {
  let hash = 0;
  for (const char of value) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0;
  return hash;
}

export async function writePublicFile(relativePath: string, contents: string): Promise<string> {
  const full = path.join(process.cwd(), "public", relativePath);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, contents, "utf8");
  return `/${relativePath.replaceAll("\\", "/")}`;
}

export function monogramSvg(letters: string, background: string, foreground = "#F7F4EE"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256"><rect width="256" height="256" rx="48" fill="${background}"/><text x="128" y="158" text-anchor="middle" font-family="Georgia, serif" font-size="84" fill="${foreground}">${letters}</text></svg>`;
}

export function wordmarkSvg(label: string, background: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="160" viewBox="0 0 640 160"><rect width="640" height="160" rx="24" fill="${background}"/><text x="320" y="98" text-anchor="middle" font-family="Georgia, serif" font-size="48" fill="#F7F4EE">${escapeXml(label)}</text></svg>`;
}

export function floorPlanSvg(bhk: number, carpet: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#F7F4EE"/><rect x="48" y="48" width="704" height="504" fill="none" stroke="#0F2A2E" stroke-width="4"/><line x1="360" y1="48" x2="360" y2="360" stroke="#0F2A2E" stroke-width="3"/><line x1="48" y1="360" x2="752" y2="360" stroke="#0F2A2E" stroke-width="3"/><line x1="560" y1="360" x2="560" y2="552" stroke="#0F2A2E" stroke-width="3"/><text x="180" y="210" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#1E4A4F">Living</text><text x="560" y="200" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#1E4A4F">Bedrooms</text><text x="280" y="470" text-anchor="middle" font-family="Georgia, serif" font-size="28" fill="#1E4A4F">Kitchen</text><text x="400" y="40" font-family="Georgia, serif" font-size="22" fill="#B8945A">${bhk} BHK · ${carpet.toLocaleString("en-IN")} sq.ft. carpet</text></svg>`;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
