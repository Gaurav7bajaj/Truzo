import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetailView } from "@/components/project/detail";
import { buyerIdFromSession } from "@/lib/buyer-session";
import { prisma } from "@/lib/db";
import { loadProjectDetail } from "@/lib/project-detail";
import { requestNow } from "@/lib/request-now";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await loadProjectDetail(slug);
  if (!project) return { title: "Project" };
  const title = `${project.name} in ${project.locality}, ${project.city} — Price, Floor Plans, RERA | ApnaGhar`;
  const description = `${project.name} in ${project.locality}, ${project.city}. Price, floor plans, RERA details and a site visit with your ApnaGhar expert.`;
  const image = project.media.find((item) => item.type === "PHOTO")?.url;
  return {
    title: { absolute: title },
    description,
    openGraph: {
      title,
      description,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default async function ProjectPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<{ offer?: string | string[] }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const offerId = Array.isArray(query.offer) ? query.offer[0] : query.offer;
  const [project, buyerId, serverNow] = await Promise.all([loadProjectDetail(slug, offerId), buyerIdFromSession(), requestNow()]);
  if (!project) notFound();

  const saved = buyerId
    ? Boolean(await prisma.shortlist.findUnique({ where: { userId_projectId: { userId: buyerId, projectId: project.id } } }))
    : false;

  const cover = project.media.find((item) => item.type === "PHOTO")?.url;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "/" },
        { "@type": "ListItem", position: 2, name: project.city, item: `/homes?city=${encodeURIComponent(project.city)}` },
        { "@type": "ListItem", position: 3, name: project.locality, item: `/homes?locality=${encodeURIComponent(project.localitySlug)}` },
        { "@type": "ListItem", position: 4, name: project.name, item: `/projects/${project.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": ["Product", "Residence"],
      name: project.name,
      description: project.description,
      image: cover,
      brand: { "@type": "Brand", name: project.developer.name },
      offers: {
        "@type": "Offer",
        priceCurrency: "INR",
        price: project.priceMin,
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: project.faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ProjectDetailView project={project} saved={saved} signedIn={Boolean(buyerId)} serverNow={serverNow} />
    </>
  );
}
