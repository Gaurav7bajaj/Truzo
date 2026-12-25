import { prisma } from "@/lib/db";

export type LocalityExperts = {
  primaryExpertId: string | null;
  luxuryExpertId: string | null;
};

/** Luxury homes go to the luxury-certified expert when that locality has one. */
export function expertIdForLocality(experts: LocalityExperts, luxury: boolean): string | null {
  if (luxury && experts.luxuryExpertId) return experts.luxuryExpertId;
  return experts.primaryExpertId;
}

export async function expertForLocality(localitySlug: string, luxury = false) {
  const locality = await prisma.territory.findUnique({
    where: { slug: localitySlug },
    select: {
      locality: true,
      city: true,
      primaryBrokerId: true,
      luxuryBrokerId: true,
      primaryBroker: {
        select: {
          id: true,
          reraAgentNo: true,
          experienceYears: true,
          languages: true,
          rating: true,
          luxuryCertified: true,
          bio: true,
          photoUrl: true,
          user: { select: { name: true, phone: true, avatarUrl: true } },
        },
      },
      luxuryBroker: {
        select: {
          id: true,
          reraAgentNo: true,
          experienceYears: true,
          languages: true,
          rating: true,
          luxuryCertified: true,
          photoUrl: true,
          bio: true,
          user: { select: { name: true, phone: true, avatarUrl: true } },
        },
      },
    },
  });
  if (!locality) return null;

  const expertId = expertIdForLocality(
    { primaryExpertId: locality.primaryBrokerId, luxuryExpertId: locality.luxuryBrokerId },
    luxury,
  );
  const expert = expertId && expertId === locality.luxuryBrokerId ? locality.luxuryBroker : locality.primaryBroker;
  if (!expert) return null;

  return {
    id: expert.id,
    locality: locality.locality,
    city: locality.city,
    name: expert.user.name,
    phone: expert.user.phone,
    photoUrl: expert.photoUrl ?? expert.user.avatarUrl,
    reraAgentNo: expert.reraAgentNo,
    experienceYears: expert.experienceYears,
    languages: expert.languages,
    rating: expert.rating,
    luxuryCertified: expert.luxuryCertified,
    bio: expert.bio,
  };
}
