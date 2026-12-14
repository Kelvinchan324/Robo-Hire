import { FAQS, ROBOTS, SITE_CONFIG } from "@/config/site";

export function StructuredData() {
  const baseUrl = SITE_CONFIG.domain.replace(/\/$/, "");

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: SITE_CONFIG.brandFullName,
        alternateName: ["AIRB", "Airb.HK", "Robo-Hire", SITE_CONFIG.brandNameZh],
        url: baseUrl,
        logo: `${baseUrl}/images/airb-logo-light.svg`,
        email: SITE_CONFIG.email,
        telephone: SITE_CONFIG.whatsappDisplay,
        description:
          "AIRB — Applied Intelligent Robotics Base (Airb.HK) provides turnkey robot rental in Hong Kong featuring Unitree Go2 Pro, Microduck Replica, Aloha Mini, SO-101 Robot Arm, and Pupper V3 (in development).",
        areaServed: {
          "@type": "Place",
          name: "Hong Kong",
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: SITE_CONFIG.whatsappDisplay,
          email: SITE_CONFIG.email,
          availableLanguage: ["English", "Chinese"],
        },
      },
      {
        "@type": "LocalBusiness",
        "@id": `${baseUrl}/#localbusiness`,
        name: SITE_CONFIG.brandFullName,
        image: `${baseUrl}/images/airb-logo-light.svg`,
        url: baseUrl,
        telephone: SITE_CONFIG.whatsappDisplay,
        email: SITE_CONFIG.email,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Hong Kong",
          addressRegion: "HK",
          addressCountry: "HK",
        },
        areaServed: ["Hong Kong Island", "Kowloon", "New Territories"],
      },
      {
        "@type": "Service",
        "@id": `${baseUrl}/#service`,
        name: "Robot Rental for Hong Kong by AIRB — Applied Intelligent Robotics Base",
        provider: { "@id": `${baseUrl}/#organization` },
        serviceType: "Robotics Equipment Rental & On-Site Demonstration",
        areaServed: { "@type": "Place", name: "Hong Kong" },
        audience: {
          "@type": "Audience",
          audienceType:
            "Schools, Exhibitions, Commercial Properties, Retail Brands, Corporate Events, Private Parties",
        },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "AIRB Robot Fleet Catalog",
          itemListElement: ROBOTS.map((robot, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Product",
              name: robot.name,
              alternateName: robot.zhName,
              description: robot.description.en,
              image: `${baseUrl}${robot.image}`,
              category: robot.category.en,
              brand: {
                "@type": "Brand",
                name:
                  robot.id === "unitree-go2-pro"
                    ? "Unitree"
                    : robot.id === "pupper-v3"
                      ? "Hands-On Robotics"
                      : SITE_CONFIG.brandName,
              },
              offers:
                robot.status === "developing"
                  ? {
                      "@type": "Offer",
                      priceCurrency: "HKD",
                      availability: "https://schema.org/PreOrder",
                      url: `${baseUrl}/#fleet`,
                    }
                  : {
                      "@type": "AggregateOffer",
                      priceCurrency: "HKD",
                      lowPrice: robot.ratesHkd["half-day"],
                      highPrice: robot.ratesHkd["full-day"],
                      availability: "https://schema.org/InStock",
                      url: `${baseUrl}/#fleet`,
                    },
            },
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${baseUrl}/#faq`,
        mainEntity: FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question.en,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer.en,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }}
    />
  );
}
