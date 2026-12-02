import { properties } from "@/data/properties";
import { getStrapiContent } from "@/services/strapiService";

function mergePropertyLocation(property, pageEntry, fallbackProperty) {
  if (!property) return null;

  const locComp = Array.isArray(pageEntry?.contentSections)
    ? pageEntry.contentSections.find((c) => c.__component === "sections.property-location")
    : null;

  const baseLocation = property.location || fallbackProperty?.location;
  if (!baseLocation && !locComp) return property;

  const compEmbedUrl = typeof locComp?.embed_url === "string" ? locComp.embed_url.trim() : "";
  const resolvedEmbedUrl =
    compEmbedUrl ||
    (property.location?.embedUrl !== undefined
      ? property.location.embedUrl
      : fallbackProperty?.location?.embedUrl);

  return {
    ...property,
    location: {
      ...(fallbackProperty?.location || {}),
      ...(property.location || {}),
      ...(locComp?.eyebrow ? { eyebrow: locComp.eyebrow } : {}),
      ...(resolvedEmbedUrl !== undefined ? { embedUrl: resolvedEmbedUrl } : {}),
    },
  };
}

export async function getPropertyBySlug(slug, { revalidate = 60 } = {}) {
  const fallbackProperty = properties.find((p) => p.slug === slug) ?? null;
  const strapiData = await getStrapiContent({ revalidate });
  const pageEntry = Array.isArray(strapiData?.pages)
    ? strapiData.pages.find((p) => p.slug === `properties/${slug}` || p.slug === slug)
    : null;

  if (Array.isArray(strapiData?.sections?.properties)) {
    const match = strapiData.sections.properties.find((p) => p.slug === slug);
    if (match) return mergePropertyLocation(match, pageEntry, fallbackProperty);
  }

  const base = process.env.API_URL;
  if (base) {
    try {
      const res = await fetch(`${base}/properties/${slug}`, { next: { revalidate } });
      if (res.ok) return mergePropertyLocation(await res.json(), pageEntry, fallbackProperty);
      if (res.status === 404) return null;
    } catch (err) {
      console.error(`getPropertyBySlug("${slug}") failed:`, err);
    }
  }
  return mergePropertyLocation(fallbackProperty, pageEntry, fallbackProperty);
}
