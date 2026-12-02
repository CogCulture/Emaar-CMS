import { notFound } from "next/navigation";
import { getPropertyBySlug } from "@/services/propertyService";

import PropertyHero from "@/components/property/PropertyHero";
import PropertyOverview from "@/components/property/PropertyOverview";
import PropertyHighlights from "@/components/property/PropertyHighlights";
import PropertyGallery from "@/components/property/PropertyGallery";
import PropertyAmenities from "@/components/property/PropertyAmenities";
// import PropertyLocation from "@/components/property/PropertyLocation";
import PropertyConnectivity from "@/components/property/PropertyConnectivity";
import SectionEyebrow from "@/components/property/SectionEyebrow";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);

  if (!property) return {};

  const { title, description, image } = property.seo ?? {};

  return {
    title: title ?? property.name,
    description,
    alternates: { canonical: `/properties/${slug}` },
    openGraph: {
      title: title ?? property.name,
      description,
      images: image ? [image] : [],
    },
  };
}

export default async function PropertyPage({ params }) {
  const { slug } = await params;
  const property = await getPropertyBySlug(slug);

  if (!property) notFound();

  const { location } = property;
  const mapEmbedUrl = location?.embedUrl?.trim();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: property.name,
    description: property.seo?.description,
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: property.breadcrumb.homeLabel,
          item: "/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: property.name,
        },
      ],
    },
  };

  return (
    <main
      id="main-content"
      data-testid="property-detail-page"
      className="w-full pt-[var(--hdr-h)]"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <PropertyHero
        name={property.name}
        breadcrumb={property.breadcrumb}
        hero={property.hero}
      />

      {property.overview && <PropertyOverview data={property.overview} />}

      {property.highlights?.items?.length > 0 && (
        <PropertyHighlights data={property.highlights} />
      )}

      {property.gallery?.tabs?.length > 0 && (
        <PropertyGallery data={property.gallery} />
      )}

      {property.amenities?.items?.length > 0 && (
        <PropertyAmenities data={property.amenities} />
      )}

      {/* Previous interactive map, saved for future use.
      {property.location?.origin && (
        <PropertyLocation data={property.location} />
      )}
      */}

      {mapEmbedUrl && (
        <section
          id="location"
          aria-label={`${property.name} location`}
          data-testid="property-location"
          className="scroll-mt-[var(--hdr-h)] bg-[#F6F2EA] px-[clamp(20px,4vw,64px)] py-10 md:py-16"
        >
          <SectionEyebrow>{location.eyebrow || "Location"}</SectionEyebrow>

          <iframe
            src={mapEmbedUrl}
            title={`${property.name} on Google Maps`}
            width="600"
            height="450"
            allowFullScreen
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="mt-6 block h-[320px] w-full border-0 md:h-[450px]"
          />
        </section>
      )}

      {property.connectivity && (
        <PropertyConnectivity data={property.connectivity} />
      )}
    </main>
  );
}