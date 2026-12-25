import { PrismaClient, type MediaCategory, type MediaType } from "@prisma/client";
import { descriptionParagraphs, extraFaqs, localityHighlights, possessionLabelFor, taglineFor } from "../lib/project-copy";
import { HERO_VIDEO, hashString, photoUrl } from "./seed-data/media";
import { LOCALITIES } from "./seed-data/world";
import { PROJECTS } from "./seed-data/projects";

const prisma = new PrismaClient();

async function main() {
  const developers = await prisma.developer.findMany({ include: { projects: { include: { territory: true } } } });
  for (const developer of developers) {
    const cities = [...new Set(developer.projects.map((project) => project.territory.city))];
    const ongoing = developer.projects.filter((project) => project.status !== "READY_TO_MOVE").length;
    await prisma.developer.update({
      where: { id: developer.id },
      data: { ongoingProjects: ongoing, citiesPresent: cities },
    });
  }

  const territories = await prisma.territory.findMany({ where: { locality: { not: "" } } });
  for (const territory of territories) {
    const seed = LOCALITIES.find((item) => item.slug === territory.slug);
    await prisma.territory.update({
      where: { id: territory.id },
      data: {
        highlights: localityHighlights(
          territory.locality,
          territory.city,
          seed?.landmarks.find((place) => place.category === "METRO")?.name ?? `${territory.locality} Metro`,
          seed?.landmarks.find((place) => place.category === "HOSPITAL")?.name ?? `${territory.locality} hospital`,
          seed?.landmarks.find((place) => place.category === "SCHOOL")?.name ?? `${territory.locality} school`,
          seed?.landmarks.find((place) => place.category === "MALL")?.name ?? `${territory.locality} market`,
        ),
      },
    });
  }

  const projects = await prisma.project.findMany({
    include: {
      developer: true,
      territory: true,
      media: { orderBy: { order: "asc" } },
      nearbyPlaces: true,
      faqs: true,
      giftBundles: true,
    },
  });

  const products = await prisma.giftProduct.findMany({ orderBy: { createdAt: "asc" } });

  for (const project of projects) {
    const seed = PROJECTS.find((item) => item.name === project.name);
    const notes = seed?.notes ?? [];
    const possessionLabel = possessionLabelFor(project.status, project.possessionDate);
    await prisma.project.update({
      where: { id: project.id },
      data: {
        tagline: taglineFor(project.name, project.territory.locality, notes, project.signatureFeature),
        type: "Residential apartments",
        possessionLabel,
        lastUpdatedAt: new Date("2026-12-12T10:00:00.000Z"),
        description: descriptionParagraphs({
          name: project.name,
          developer: project.developer.name,
          locality: project.territory.locality,
          city: project.territory.city,
          status: project.status,
          possessionLabel,
          notes,
          towers: project.towers,
          totalUnits: project.totalUnits,
        }),
      },
    });

    const photoStart = hashString(project.slug) % 20;
    const photos = project.media.filter((item) => item.type === "PHOTO");
    for (const [index, photo] of photos.entries()) {
      const category: MediaCategory = index < 4 ? "EXTERIOR" : index < 10 ? "INTERIOR" : "AMENITY";
      await prisma.media.update({
        where: { id: photo.id },
        data: {
          category,
          caption:
            index === 0
              ? `${project.name} exterior`
              : index < 4
                ? `${project.name} exterior ${index + 1}`
                : index < 10
                  ? `${project.name} interior ${index - 3}`
                  : `${project.name} amenity ${index - 9}`,
        },
      });
    }
    for (let photo = photos.length; photo < 14; photo += 1) {
      const category: MediaCategory = photo < 4 ? "EXTERIOR" : photo < 10 ? "INTERIOR" : "AMENITY";
      await prisma.media.create({
        data: {
          projectId: project.id,
          type: "PHOTO",
          category,
          url: photoUrl(photoStart + photo),
          caption: photo < 10 ? `${project.name} interior ${photo - 3}` : `${project.name} amenity ${photo - 9}`,
          order: photo,
          isSample: true,
        },
      });
    }

    const videos = project.media.filter((item) => item.type === "VIDEO");
    for (const video of videos) {
      await prisma.media.update({ where: { id: video.id }, data: { category: "VIDEO" } });
    }
    if (videos.length === 0) {
      await prisma.media.create({
        data: {
          projectId: project.id,
          type: "VIDEO",
          category: "VIDEO",
          url: HERO_VIDEO,
          caption: `${project.name} walkthrough`,
          order: 14,
          isSample: true,
        },
      });
    }

    if (!project.media.some((item) => item.type === "TOUR_360")) {
      await prisma.media.create({
        data: {
          projectId: project.id,
          type: "TOUR_360",
          category: "TOUR_360",
          url: photoUrl(photoStart + 2),
          caption: `${project.name} 360° lobby`,
          order: 15,
          isSample: true,
        },
      });
    }

    const progress = project.media.filter((item) => item.type === "PROGRESS");
    for (const item of progress) {
      await prisma.media.update({ where: { id: item.id }, data: { category: "PROGRESS" } });
    }
    for (let shot = progress.length; shot < 3; shot += 1) {
      await prisma.media.create({
        data: {
          projectId: project.id,
          type: "PROGRESS" as MediaType,
          category: "PROGRESS",
          url: photoUrl(photoStart + 10 + shot),
          caption: project.status === "READY_TO_MOVE" ? `Handover photo ${shot + 1}` : `Site progress ${shot + 1}`,
          order: 16 + shot,
          takenAt: new Date(Date.now() - (6 - shot * 2) * 30 * 86_400_000),
          isSample: true,
        },
      });
    }

    const locality = LOCALITIES.find((item) => item.slug === project.territory.slug);
    if (locality) {
      for (const [placeIndex, place] of locality.landmarks.entries()) {
        const exists = project.nearbyPlaces.some((row) => row.name === place.name && row.category === place.category);
        if (exists) continue;
        await prisma.nearbyPlace.create({
          data: {
            projectId: project.id,
            category: place.category,
            name: place.name,
            distanceKm: place.distanceKm,
            travelMinutes: place.travelMinutes,
            lat: project.territory.slug ? locality.lat + Math.cos(placeIndex) * place.distanceKm * 0.008 : project.lat,
            lng: locality.lng + Math.sin(placeIndex) * place.distanceKm * 0.008,
            isSample: true,
          },
        });
      }
    }

    const existingQuestions = new Set(project.faqs.map((faq) => faq.question));
    for (const faq of extraFaqs(project.name, project.territory.locality)) {
      if (existingQuestions.has(faq.question)) continue;
      await prisma.faq.create({
        data: { projectId: project.id, question: faq.question, answer: faq.answer, order: faq.order, isSample: true },
      });
    }
  }

  const indusline = projects.find((item) => item.slug === "indusline-ip-extension");
  if (indusline && indusline.giftBundles.length === 0 && products.length > 0) {
    const picks = [3, 6, 8, 11, 19, 23, 24];
    const bundle = await prisma.giftBundle.create({
      data: {
        projectId: indusline.id,
        title: "Gifts up to ₹8 Lakh from ApnaGhar",
        eligibility: "On booking a 3 BHK before 31 Mar 2027",
        validTill: new Date("2027-03-31T00:00:00.000Z"),
        isSample: true,
      },
    });
    await prisma.giftBundleItem.createMany({
      data: picks.map((pick) => ({
        bundleId: bundle.id,
        productId: products[pick]?.id ?? products[0]!.id,
        qty: 1,
        isSample: true,
      })),
    });
  }

  console.log("Backfilled project detail fields");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
