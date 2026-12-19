import { eq } from "drizzle-orm";
import {
  customerInquiries,
  editorialPages,
  studioLocations,
  type InsertCustomerInquiryRow,
  type InsertEditorialPageRow,
  type InsertStudioLocationRow,
} from "../drizzle/schema";
import { getDb } from "../server/db";
import type {
  MerchandisingConfig,
  StorefrontCollection,
  StorefrontProduct,
  WeeklyHoursMap,
} from "../shared/types";
import { MEDIA } from "../shared/media";

export { MEDIA };

export const DEFAULT_MERCHANDISING_CONFIG: MerchandisingConfig = {
  announcementEnabled: true,
  announcementText:
    "Same-day flagship studio pickup in Zurich & Copenhagen · Complimentary tracked delivery on qualifying orders",
  announcementHref: "/studios",
  heroHeadline: "Twelve permanent silhouettes. Two architectural studios.",
  heroSubtext:
    "Structured virgin wool garments and milled monochrome objects, available online or for same-day pickup in Zurich and Copenhagen.",
  featuredCollectionOrder: [
    "outerwear",
    "knitwear-shirting",
    "architectural-objects",
    "leather-utility",
  ],
};

export const FIXTURE_COLLECTIONS: StorefrontCollection[] = [
  {
    id: "gid://shopify/Collection/1001",
    handle: "outerwear",
    title: "Outerwear",
    subtitle: "Architectural coats & weatherproof shells",
    description:
      "Structured coats and technical shells engineered around crisp shoulder lines, dense European wool, and concealed storm hardware.",
    heroImageUrl: MEDIA.PROD_COAT_01,
    productCount: 4,
  },
  {
    id: "gid://shopify/Collection/1002",
    handle: "knitwear-shirting",
    title: "Knitwear & Shirting",
    subtitle: "Heavyweight merino, poplin & tailored drape",
    description:
      "Daily architectural foundations spun from extra-fine merino, high-density organic cotton poplin, and crisp worsted wool.",
    heroImageUrl: MEDIA.PROD_KNIT_05,
    productCount: 3,
  },
  {
    id: "gid://shopify/Collection/1003",
    handle: "architectural-objects",
    title: "Architectural Objects",
    subtitle: "Basalt stoneware, brushed aluminum & raw steel",
    description:
      "Functional studio and domestic instruments milled in small runs across Swiss and Danish workshops.",
    heroImageUrl: MEDIA.PROD_CARAFE_08,
    productCount: 3,
  },
  {
    id: "gid://shopify/Collection/1004",
    handle: "leather-utility",
    title: "Leather & Utility",
    subtitle: "Structured matte calfskin carry",
    description:
      "Vertical carry pieces constructed from vegetable-tanned full-grain calfskin with concealed brushed steel hardware.",
    heroImageUrl: MEDIA.PROD_TOTE_11,
    productCount: 2,
  },
];

/**
 * 12 monochrome pieces totaling exactly 28 variants across 4 collections.
 * Serves as the zero-secret Fixture Storefront Preview catalog when Shopify env keys are absent.
 */
export const FIXTURE_PRODUCTS: StorefrontProduct[] = [
  {
    id: "gid://shopify/Product/2001",
    handle: "monolith-wool-overcoat",
    title: "Monolith Double-Breasted Overcoat",
    subtitle: "620gsm Biella virgin wool · Full canvas shoulder",
    collectionHandle: "outerwear",
    collectionTitle: "Outerwear",
    category: "Coat",
    material: "100% Virgin Wool",
    origin: "Milled in Biella, assembled in Zurich",
    description:
      "An architectural full-length overcoat cut with a crisp, straight torso and sharp peak lapels. Constructed with a half-floating horsehair canvas chest piece and cupro twill lining for clean vertical drape.",
    specs: [
      { label: "Weight", value: "620 gsm", note: "Dense double-faced melton wool" },
      { label: "Closure", value: "6-Button", note: "Matte corozo nut buttons" },
      { label: "Lining", value: "100% Cupro", note: "Breathable antistatic twill" },
      { label: "Silhouette", value: "Columnar", note: "Relaxed over knitwear layers" },
    ],
    careNotes: [
      "Brush vertically with a soft garment brush after wear.",
      "Specialist dry clean only; steam from reverse side.",
    ],
    imageUrl: MEDIA.PROD_COAT_01,
    imageAlt: "Monolith Double-Breasted Overcoat in obsidian black wool",
    secondaryImageUrl: MEDIA.LOOKBOOK_01,
    priceCents: 98_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3001",
        sku: "NC-OW-01-S",
        title: "S / Obsidian",
        size: "S",
        finish: "Obsidian",
        priceCents: 98_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 4,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3002",
        sku: "NC-OW-01-M",
        title: "M / Obsidian",
        size: "M",
        finish: "Obsidian",
        priceCents: 98_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 6,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3003",
        sku: "NC-OW-01-L",
        title: "L / Obsidian",
        size: "L",
        finish: "Obsidian",
        priceCents: 98_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 2,
        pickupStudios: ["zurich-talstrasse"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2002",
    handle: "cropped-storm-shell",
    title: "Cropped Technical Storm Shell",
    subtitle: "3-layer matte membrane · Concealed snap placket",
    collectionHandle: "outerwear",
    collectionTitle: "Outerwear",
    category: "Jacket",
    material: "3L Technical Nylon",
    origin: "Woven in St. Gallen, cut in Porto",
    description:
      "Boxy cropped weatherproof jacket featuring taped interior seams, a tall architectural stand collar, and magnetic storm closures engineered for wet northern commutes.",
    specs: [
      { label: "Hydrostatic", value: "20,000 mm", note: "Fully seam-sealed weather barrier" },
      { label: "Placket", value: "Concealed", note: "Matte black Cobrax snaps" },
      { label: "Fit", value: "Boxy Crop", note: "Hits cleanly at high hip" },
      { label: "Pockets", value: "4 Utility", note: "Two welt + two internal zip" },
    ],
    careNotes: [
      "Cold gentle machine wash with technical wash detergent.",
      "Do not bleach or iron taped seams.",
    ],
    imageUrl: MEDIA.PROD_JACKET_02,
    imageAlt: "Cropped Technical Storm Shell in matte charcoal",
    priceCents: 64_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3004",
        sku: "NC-OW-02-S",
        title: "S / Matte Charcoal",
        size: "S",
        finish: "Matte Charcoal",
        priceCents: 64_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 5,
        pickupStudios: ["copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3005",
        sku: "NC-OW-02-M",
        title: "M / Matte Charcoal",
        size: "M",
        finish: "Matte Charcoal",
        priceCents: 64_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 7,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3006",
        sku: "NC-OW-02-L",
        title: "L / Matte Charcoal",
        size: "L",
        finish: "Matte Charcoal",
        priceCents: 64_000,
        currencyCode: "EUR",
        availableForSale: false,
        quantityAvailable: 0,
        pickupStudios: [],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2003",
    handle: "gabardine-architect-trench",
    title: "Gabardine Architect Trench",
    subtitle: "Water-repellent organic cotton · Unbelted straight cut",
    collectionHandle: "outerwear",
    collectionTitle: "Outerwear",
    category: "Coat",
    material: "100% Organic Cotton Gabardine",
    origin: "Woven in Bergamo, finished in Zurich",
    description:
      "A pared-back reinterpretation of the rain trench with all decorative epaulettes removed. Features a clean architectural storm yoke, raglan sleeve mobility, and deep buttoned welt pockets.",
    specs: [
      { label: "Weave", value: "340 gsm", note: "High-twist water-repellent twill" },
      { label: "Sleeve", value: "Two-Piece", note: "Clean raglan shoulder slope" },
      { label: "Vent", value: "Deep Rear", note: "Concealed single-button gusset" },
      { label: "Tone", value: "Mineral Slate", note: "Piece-dyed monochrome gray" },
    ],
    careNotes: [
      "Dry clean only to preserve PFC-free water-repellent finish.",
      "Re-proof periodically with gentle warm press.",
    ],
    imageUrl: MEDIA.PROD_TRENCH_03,
    imageAlt: "Gabardine Architect Trench in slate gray",
    priceCents: 82_000,
    currencyCode: "EUR",
    featured: false,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3007",
        sku: "NC-OW-03-S",
        title: "S / Slate",
        size: "S",
        finish: "Slate",
        priceCents: 82_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 3,
        pickupStudios: ["zurich-talstrasse"],
      },
      {
        id: "gid://shopify/ProductVariant/3008",
        sku: "NC-OW-03-M",
        title: "M / Slate",
        size: "M",
        finish: "Slate",
        priceCents: 82_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 4,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3009",
        sku: "NC-OW-03-L",
        title: "L / Slate",
        size: "L",
        finish: "Slate",
        priceCents: 82_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 2,
        pickupStudios: ["copenhagen-bredgade"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2004",
    handle: "collarless-tailored-blazer",
    title: "Collarless Tailored Wool Blazer",
    subtitle: "Super 120s worsted wool · Single hidden closure",
    collectionHandle: "outerwear",
    collectionTitle: "Outerwear",
    category: "Blazer",
    material: "100% Worsted Virgin Wool",
    origin: "Tailored in Northern Italy",
    description:
      "Minimalist collarless jacket eliminating traditional lapel breaks for an unbroken monochrome front plane. Engineered with squared shoulder pads and two architectural jetted pockets.",
    specs: [
      { label: "Cloth", value: "290 gsm", note: "Four-season dry-hand worsted wool" },
      { label: "Front", value: "Zero-Lapel", note: "Single hidden horn closure" },
      { label: "Construction", value: "Half-Lined", note: "Unrestricted shoulder movement" },
      { label: "Pairing", value: "Modular", note: "Matches Double-Pleat Trouser" },
    ],
    careNotes: [
      "Air on a wide sculpted cedar hanger between wears.",
      "Dry clean only.",
    ],
    imageUrl: MEDIA.PROD_BLAZER_04,
    imageAlt: "Collarless Tailored Wool Blazer in obsidian black",
    priceCents: 58_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3010",
        sku: "NC-OW-04-S",
        title: "S / Obsidian",
        size: "S",
        finish: "Obsidian",
        priceCents: 58_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 5,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3011",
        sku: "NC-OW-04-M",
        title: "M / Obsidian",
        size: "M",
        finish: "Obsidian",
        priceCents: 58_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 6,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3012",
        sku: "NC-OW-04-L",
        title: "L / Obsidian",
        size: "L",
        finish: "Obsidian",
        priceCents: 58_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 3,
        pickupStudios: ["zurich-talstrasse"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2005",
    handle: "ribbed-merino-mock-neck",
    title: "Heavyweight Ribbed Merino Knit",
    subtitle: "5-gauge extra-fine merino · Sculptural mock collar",
    collectionHandle: "knitwear-shirting",
    collectionTitle: "Knitwear & Shirting",
    category: "Knitwear",
    material: "100% RWS Extra-Fine Merino",
    origin: "Knitted in Veneto, Italy",
    description:
      "Full-cardigan rib sweater knitted on 5-gauge flatbed frames for architectural volume without excessive weight. Finished with linked saddle shoulders and dense tubular cuffs.",
    specs: [
      { label: "Gauge", value: "5-Gauge", note: "Dense architectural vertical rib" },
      { label: "Yarn", value: "19.5 Micron", note: "RWS-certified extra-fine merino" },
      { label: "Collar", value: "4.5 cm", note: "Self-standing ribbed mock neck" },
      { label: "Weight", value: "740 g", note: "Substantial cold-weather drape" },
    ],
    careNotes: [
      "Hand wash cold with wool detergent and dry flat.",
      "Store folded rather than hung.",
    ],
    imageUrl: MEDIA.PROD_KNIT_05,
    imageAlt: "Heavyweight Ribbed Merino Knit in deep charcoal",
    secondaryImageUrl: MEDIA.LOOKBOOK_02,
    priceCents: 36_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3013",
        sku: "NC-KS-05-S",
        title: "S / Charcoal",
        size: "S",
        finish: "Charcoal",
        priceCents: 36_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 8,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3014",
        sku: "NC-KS-05-M",
        title: "M / Charcoal",
        size: "M",
        finish: "Charcoal",
        priceCents: 36_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 5,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3015",
        sku: "NC-KS-05-L",
        title: "L / Charcoal",
        size: "L",
        finish: "Charcoal",
        priceCents: 36_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 4,
        pickupStudios: ["copenhagen-bredgade"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2006",
    handle: "optic-poplin-overshirt",
    title: "Optic Poplin Architectural Shirt",
    subtitle: "High-density organic cotton · Concealed front placket",
    collectionHandle: "knitwear-shirting",
    collectionTitle: "Knitwear & Shirting",
    category: "Shirting",
    material: "100% Organic Cotton Poplin",
    origin: "Woven in Switzerland, sewn in Porto",
    description:
      "Crisp optic-white shirting cut with squared hem splits and an unbroken hidden placket. High-twist 120/2 yarn holds a clean architectural form throughout the day.",
    specs: [
      { label: "Yarn", value: "120/2 Ply", note: "Crisp papery handfeel" },
      { label: "Buttons", value: "Mother of Pearl", note: "Concealed fly-front placket" },
      { label: "Stitching", value: "8 st/cm", note: "Single-needle French seams" },
      { label: "Cut", value: "Relaxed Box", note: "Wears solo or as overshirt" },
    ],
    careNotes: [
      "Machine wash at 30°C with mild liquid detergent.",
      "Line dry and press while lightly damp.",
    ],
    imageUrl: MEDIA.PROD_SHIRT_06,
    imageAlt: "Optic Poplin Architectural Shirt in pure white",
    priceCents: 26_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3016",
        sku: "NC-KS-06-S",
        title: "S / Optic White",
        size: "S",
        finish: "Optic White",
        priceCents: 26_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 9,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3017",
        sku: "NC-KS-06-M",
        title: "M / Optic White",
        size: "M",
        finish: "Optic White",
        priceCents: 26_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 11,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3018",
        sku: "NC-KS-06-L",
        title: "L / Optic White",
        size: "L",
        finish: "Optic White",
        priceCents: 26_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 4,
        pickupStudios: ["zurich-talstrasse"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2007",
    handle: "double-pleat-wool-trouser",
    title: "Double-Pleat Wool Gabardine Trouser",
    subtitle: "Wide architectural leg · Pressed vertical crease",
    collectionHandle: "knitwear-shirting",
    collectionTitle: "Knitwear & Shirting",
    category: "Trousers",
    material: "100% Virgin Wool Gabardine",
    origin: "Tailored in Northern Italy",
    description:
      "Fluid wide-leg trousers tailored with twin forward pleats, extended tab waist closure, and crisp permanent-press geometry calibrated to pair with the Collarless Blazer.",
    specs: [
      { label: "Cloth", value: "290 gsm", note: "Matching worsted wool gabardine" },
      { label: "Rise", value: "Mid-High", note: "Clean elongated vertical line" },
      { label: "Waist", value: "Tab + Hook", note: "Hidden interior curtain waistband" },
      { label: "Hem", value: "25 cm", note: "Unfinished reserve for studio hemming" },
    ],
    careNotes: [
      "Complimentary hemming offered at Zurich & Copenhagen studios.",
      "Dry clean only; hang inverted by hem.",
    ],
    imageUrl: MEDIA.PROD_TROUSER_07,
    imageAlt: "Double-Pleat Wool Gabardine Trouser in obsidian black",
    secondaryImageUrl: MEDIA.LOOKBOOK_03,
    priceCents: 38_000,
    currencyCode: "EUR",
    featured: false,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3019",
        sku: "NC-KS-07-46",
        title: "46 / Obsidian",
        size: "46",
        finish: "Obsidian",
        priceCents: 38_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 4,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3020",
        sku: "NC-KS-07-48",
        title: "48 / Obsidian",
        size: "48",
        finish: "Obsidian",
        priceCents: 38_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 6,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3021",
        sku: "NC-KS-07-50",
        title: "50 / Obsidian",
        size: "50",
        finish: "Obsidian",
        priceCents: 38_000,
        currencyCode: "EUR",
        availableForSale: false,
        quantityAvailable: 0,
        pickupStudios: [],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2008",
    handle: "stoneware-carafe-01",
    title: "Basalt Stoneware Carafe 01",
    subtitle: "850 ml wheel-thrown · Raw matte exterior, glazed interior",
    collectionHandle: "architectural-objects",
    collectionTitle: "Architectural Objects",
    category: "Vessel",
    material: "Black Basalt Stoneware",
    origin: "Thrown in Bornholm, Denmark",
    description:
      "Cylindrical architectural water carafe thrown from iron-rich black clay and fired at 1260°C. The exterior remains tactile unglazed matte basalt while the interior receives a satin food-safe glaze.",
    specs: [
      { label: "Capacity", value: "850 ml", note: "Balanced table pour volume" },
      { label: "Dimensions", value: "Ø 88 × 245 mm", note: "Hand-trimmed precision cylinder" },
      { label: "Firing", value: "1,260 °C", note: "High-fired vitrified stoneware" },
      { label: "Edition", value: "Numbered", note: "Stamped studio base mark" },
    ],
    careNotes: [
      "Dishwasher safe on gentle cycle; hand rinse recommended.",
      "Mineral patina softens naturally with daily handling.",
    ],
    imageUrl: MEDIA.PROD_CARAFE_08,
    imageAlt: "Basalt Stoneware Carafe 01 in matte black ceramic",
    secondaryImageUrl: MEDIA.LOOKBOOK_02,
    priceCents: 14_500,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3022",
        sku: "NC-AO-08-850",
        title: "850 ml / Matte Basalt",
        size: "850 ml",
        finish: "Matte Basalt",
        priceCents: 14_500,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 12,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2009",
    handle: "cantilever-aluminum-lamp",
    title: "Cantilever Anodized Desk Lamp",
    subtitle: "Bead-blasted aluminum · Warm 2700K linear LED",
    collectionHandle: "architectural-objects",
    collectionTitle: "Architectural Objects",
    category: "Lighting",
    material: "CNC Anodized Aluminum",
    origin: "Machined in Aarau, Switzerland",
    description:
      "Monolithic table instrument milled from solid 6061 aluminum bar stock. A cantilevered linear diffuser casts glare-free architectural illumination controlled via a flush rotary dimmer on the base.",
    specs: [
      { label: "Color Temp", value: "2700 K", note: "CRI 97+ glare-free linear LED" },
      { label: "Dimming", value: "Stepless", note: "Machined tactile rotary dial" },
      { label: "Cord", value: "2.0 m", note: "Braided matte black textile cable" },
      { label: "Mass", value: "2.4 kg", note: "Weighted monolithic base" },
    ],
    careNotes: [
      "Wipe with a dry microfiber cloth; avoid abrasive polishes.",
      "5-year studio serviceable LED driver warranty.",
    ],
    imageUrl: MEDIA.PROD_LAMP_09,
    imageAlt: "Cantilever Anodized Desk Lamp in brushed silver aluminum",
    priceCents: 54_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3023",
        sku: "NC-AO-09-EU",
        title: "Type C (EU) / Brushed Aluminum",
        size: "Type C (EU)",
        finish: "Brushed Aluminum",
        priceCents: 54_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 5,
        pickupStudios: ["copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3024",
        sku: "NC-AO-09-CH",
        title: "Type J (CH) / Brushed Aluminum",
        size: "Type J (CH)",
        finish: "Brushed Aluminum",
        priceCents: 54_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 6,
        pickupStudios: ["zurich-talstrasse"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2010",
    handle: "milled-steel-desk-tray",
    title: "Milled Stainless Architectural Tray",
    subtitle: "316L brushed steel · 45° chamfered perimeter",
    collectionHandle: "architectural-objects",
    collectionTitle: "Architectural Objects",
    category: "Object",
    material: "316L Brushed Stainless Steel",
    origin: "Milled in Winterthur, Switzerland",
    description:
      "Precision CNC-milled catchall tray cut from a single plate of marine-grade stainless steel. Finished with directional satin brushing and micro-cork underside pads to protect stone or timber surfaces.",
    specs: [
      { label: "Alloy", value: "316L Steel", note: "Corrosion-resistant solid plate" },
      { label: "Wall", value: "4.0 mm", note: "Crisp 45-degree chamfered bevel" },
      { label: "Base", value: "Micro-Cork", note: "Recessed non-slip acoustic pads" },
      { label: "Finish", value: "Raw Satin", note: "Hand-brushed linear grain" },
    ],
    careNotes: [
      "Clean with warm water and dry immediately along the brush grain.",
    ],
    imageUrl: MEDIA.PROD_TRAY_10,
    imageAlt: "Milled Stainless Architectural Tray in brushed steel",
    priceCents: 18_000,
    currencyCode: "EUR",
    featured: false,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3025",
        sku: "NC-AO-10-STD",
        title: "240 × 140 mm / Raw Steel",
        size: "240 × 140 mm",
        finish: "Raw Steel",
        priceCents: 18_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 14,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
      {
        id: "gid://shopify/ProductVariant/3026",
        sku: "NC-AO-10-LRG",
        title: "320 × 180 mm / Raw Steel",
        size: "320 × 180 mm",
        finish: "Raw Steel",
        priceCents: 23_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 7,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2011",
    handle: "vertical-calfskin-tote",
    title: "Vertical Architectural Leather Tote",
    subtitle: "Full-grain matte calfskin · Fits 16-inch laptop",
    collectionHandle: "leather-utility",
    collectionTitle: "Leather & Utility",
    category: "Bag",
    material: "Vegetable-Tanned Calfskin",
    origin: "Crafted in Ubrique, Spain",
    description:
      "Self-standing vertical tote constructed with reinforced gussets, hand-painted raw edges, and tubular leather handles. Designed with a padded suede laptop divider and magnetic throat closure.",
    specs: [
      { label: "Dimensions", value: "360 × 410 × 115 mm", note: "Fits 16-inch laptop + folio" },
      { label: "Leather", value: "2.2 mm", note: "Matte drum-dyed European calfskin" },
      { label: "Interior", value: "Bonded Suede", note: "Padded sleeve + zip pocket" },
      { label: "Hardware", value: "Concealed", note: "Zero exterior logos or rivets" },
    ],
    careNotes: [
      "Condition twice yearly with neutral beeswax balm.",
      "Store upright with acid-free tissue insert.",
    ],
    imageUrl: MEDIA.PROD_TOTE_11,
    imageAlt: "Vertical Architectural Leather Tote in matte black calfskin",
    secondaryImageUrl: MEDIA.LOOKBOOK_03,
    priceCents: 68_000,
    currencyCode: "EUR",
    featured: true,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3027",
        sku: "NC-LU-11-OS",
        title: "One Size / Matte Obsidian",
        size: "One Size",
        finish: "Matte Obsidian",
        priceCents: 68_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 5,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
    ],
  },
  {
    id: "gid://shopify/Product/2012",
    handle: "architectural-folio-pouch",
    title: "Structured A4 Leather Folio",
    subtitle: "Full-grain matte calfskin · Concealed Excella zip",
    collectionHandle: "leather-utility",
    collectionTitle: "Leather & Utility",
    category: "Small Leather",
    material: "Vegetable-Tanned Calfskin",
    origin: "Crafted in Ubrique, Spain",
    description:
      "Flat architectural document and tablet case engineered with razor-sharp corner turning and a recessed brushed stainless zipper. Holds A4 drawings, notebooks, or a 14-inch device.",
    specs: [
      { label: "Dimensions", value: "345 × 250 × 20 mm", note: "Fits A4 portfolio or 14-inch laptop" },
      { label: "Zipper", value: "YKK Excella", note: "Brushed nickel teeth, silent pull" },
      { label: "Lining", value: "Cotton Twill", note: "Two interior card/pen slots" },
      { label: "Edge", value: "Hand-Waxed", note: "Three-coat matte edge finish" },
    ],
    careNotes: [
      "Wipe clean with a slightly damp soft cloth.",
      "Avoid prolonged direct heat exposure.",
    ],
    imageUrl: MEDIA.PROD_POUCH_12,
    imageAlt: "Structured A4 Leather Folio in matte black calfskin",
    priceCents: 29_000,
    currencyCode: "EUR",
    featured: false,
    variants: [
      {
        id: "gid://shopify/ProductVariant/3028",
        sku: "NC-LU-12-A4",
        title: "A4 / Matte Obsidian",
        size: "A4",
        finish: "Matte Obsidian",
        priceCents: 29_000,
        currencyCode: "EUR",
        availableForSale: true,
        quantityAvailable: 9,
        pickupStudios: ["zurich-talstrasse", "copenhagen-bredgade"],
      },
    ],
  },
];

const ZURICH_HOURS: WeeklyHoursMap = {
  mon: { open: "10:00", close: "19:00", closed: false },
  tue: { open: "10:00", close: "19:00", closed: false },
  wed: { open: "10:00", close: "19:00", closed: false },
  thu: { open: "10:00", close: "20:00", closed: false },
  fri: { open: "10:00", close: "19:00", closed: false },
  sat: { open: "10:00", close: "17:00", closed: false },
  sun: { open: "11:00", close: "16:00", closed: true },
};

const COPENHAGEN_HOURS: WeeklyHoursMap = {
  mon: { open: "10:00", close: "18:00", closed: false },
  tue: { open: "10:00", close: "18:00", closed: false },
  wed: { open: "10:00", close: "18:00", closed: false },
  thu: { open: "10:00", close: "19:00", closed: false },
  fri: { open: "10:00", close: "18:00", closed: false },
  sat: { open: "10:00", close: "16:00", closed: false },
  sun: { open: "11:00", close: "15:00", closed: true },
};

export const SEED_STUDIOS: InsertStudioLocationRow[] = [
  {
    slug: "zurich-talstrasse",
    code: "ZRH-01",
    name: "Zurich Flagship Studio",
    city: "Zurich",
    country: "Switzerland",
    addressLine: "Talstrasse 84",
    postalCode: "8001 Zurich",
    timezone: "Europe/Zurich",
    phone: "+41 44 580 01 90",
    email: "zurich@norico-studio.example",
    pickupLeadTime: "Ready within 2 hours",
    servicesJson: JSON.stringify([
      "Same-day Shopify order pickup",
      "Complimentary trouser hemming",
      "Private wardrobe fittings",
      "Object archive viewing",
    ]),
    weeklyHoursJson: JSON.stringify(ZURICH_HOURS),
    statusOverride: "auto",
    overrideNote: null,
    imageUrl: MEDIA.STUDIO_ZURICH,
    sortOrder: 0,
  },
  {
    slug: "copenhagen-bredgade",
    code: "CPH-01",
    name: "Copenhagen Concept Studio",
    city: "Copenhagen",
    country: "Denmark",
    addressLine: "Bredgade 42",
    postalCode: "1260 Copenhagen",
    timezone: "Europe/Copenhagen",
    phone: "+45 33 14 02 80",
    email: "copenhagen@norico-studio.example",
    pickupLeadTime: "Ready within 3 hours",
    servicesJson: JSON.stringify([
      "Same-day Shopify order pickup",
      "Knitwear repair & steaming",
      "Architectural object consultations",
      "Press archive loans",
    ]),
    weeklyHoursJson: JSON.stringify(COPENHAGEN_HOURS),
    statusOverride: "auto",
    overrideNote: null,
    imageUrl: MEDIA.STUDIO_COPENHAGEN,
    sortOrder: 1,
  },
];

export const SEED_EDITORIALS: InsertEditorialPageRow[] = [
  {
    slug: "site-merchandising",
    kind: "merchandising_config",
    title: "Site Merchandising Configuration",
    subtitle: "Announcement bar, hero framing, and featured collection sequence",
    season: null,
    excerpt: null,
    bodyMarkdown: "Managed storefront merchandising configuration.",
    heroImageUrl: MEDIA.HERO_GALLERY,
    featuredProductHandlesJson: JSON.stringify([]),
    configJson: JSON.stringify(DEFAULT_MERCHANDISING_CONFIG),
    published: true,
    sortOrder: 0,
  },
  {
    slug: "monolith-proportions-aw04",
    kind: "lookbook",
    title: "Monolith Proportions",
    subtitle: "Study 01 — Outerwear geometry against raw Zurich concrete",
    season: "Autumn / Winter 04",
    excerpt:
      "Exploring columnar wool outerwear and crisp poplin layers photographed in natural alpine side light inside our Talstrasse archive.",
    bodyMarkdown: `Shot on medium-format monochrome stock inside the concrete courtyard adjoining Talstrasse 84, **Monolith Proportions** isolates silhouette and fabric density from seasonal distraction.

Each outer layer is cut with an intentional 4 cm ease across the shoulder line so heavyweight 5-gauge merino and optic cotton poplin sit cleanly underneath without pulling at the lapel break.

### Construction Notes

The **Monolith Double-Breasted Overcoat** anchors the sequence in 620 gsm Biella melton wool, balanced by the **Optic Poplin Architectural Shirt** and **Collarless Tailored Wool Blazer** for modular indoor-to-street dressing.`,
    heroImageUrl: MEDIA.LOOKBOOK_01,
    featuredProductHandlesJson: JSON.stringify([
      "monolith-wool-overcoat",
      "optic-poplin-overshirt",
      "collarless-tailored-blazer",
    ]),
    configJson: null,
    published: true,
    sortOrder: 1,
  },
  {
    slug: "mineral-and-aluminum-study",
    kind: "lookbook",
    title: "Mineral & Aluminum",
    subtitle: "Study 02 — Domestic instruments in basalt stoneware and 6061 alloy",
    season: "Object Study 02",
    excerpt:
      "How wheel-thrown Danish basalt clay and Swiss CNC-milled metals share a restrained tactile grammar across desk and table surfaces.",
    bodyMarkdown: `Our object program applies the same structural discipline we bring to tailoring: honest material thickness, zero decorative coatings, and proportions engineered to age without fatigue.

In **Mineral & Aluminum**, iron-rich stoneware from Bornholm meets bead-blasted aluminum machined in Aarau and 316L stainless steel milled in Winterthur.

### Studio Placement

Every object is stocked for immediate inspection and pickup across both Zurich and Copenhagen studios, allowing clients to evaluate weight, glare control, and surface grain in person.`,
    heroImageUrl: MEDIA.LOOKBOOK_02,
    featuredProductHandlesJson: JSON.stringify([
      "stoneware-carafe-01",
      "cantilever-aluminum-lamp",
      "milled-steel-desk-tray",
      "ribbed-merino-mock-neck",
    ]),
    configJson: null,
    published: true,
    sortOrder: 2,
  },
  {
    slug: "transit-architecture-cph",
    kind: "lookbook",
    title: "Transit Architecture",
    subtitle: "Study 03 — Weatherproof tailoring and matte calfskin carry in Copenhagen",
    season: "Permanent Collection",
    excerpt:
      "Functional daily uniform pairing 20,000 mm technical storm nylon, worsted wool drape, and self-standing calfskin carry.",
    bodyMarkdown: `Designed around bicycle and rail commutes between Bredgade and Nordhavn, **Transit Architecture** bridges formal tailoring and storm-grade outer shells.

The **Vertical Architectural Leather Tote** stands independently beside a desk or train seat, while the **Double-Pleat Wool Gabardine Trouser** maintains a razor-sharp crease through damp coastal mornings.`,
    heroImageUrl: MEDIA.LOOKBOOK_03,
    featuredProductHandlesJson: JSON.stringify([
      "double-pleat-wool-trouser",
      "vertical-calfskin-tote",
      "cropped-storm-shell",
      "architectural-folio-pouch",
    ]),
    configJson: null,
    published: true,
    sortOrder: 3,
  },
];

export const SEED_INQUIRIES: InsertCustomerInquiryRow[] = [
  {
    referenceCode: "INQ-2026-0101",
    name: "Clara Lindholm",
    email: "clara.lindholm@nordic-arch.example",
    topic: "private_appointment",
    studioSlug: "copenhagen-bredgade",
    productHandle: "monolith-wool-overcoat",
    preferredDate: "2026-12-22",
    message:
      "Requesting a 45-minute fitting in Copenhagen to compare sizes S and M in the Monolith Overcoat over the Heavyweight Merino Knit.",
    status: "scheduled",
    internalNotes: "Confirmed for Tuesday 14:00 CET; sizes S & M set aside.",
  },
  {
    referenceCode: "INQ-2026-0102",
    name: "Lukas Steiner",
    email: "l.steiner@helvetia-design.example",
    topic: "sizing",
    studioSlug: "zurich-talstrasse",
    productHandle: "double-pleat-wool-trouser",
    preferredDate: null,
    message:
      "Could you share the exact inseam and thigh width for size 48, and confirm whether same-day studio hemming is available at Talstrasse?",
    status: "new",
    internalNotes: null,
  },
  {
    referenceCode: "INQ-2026-0103",
    name: "Maja Vestergaard",
    email: "maja@monokrom-journal.example",
    topic: "press",
    studioSlug: "copenhagen-bredgade",
    productHandle: "cantilever-aluminum-lamp",
    preferredDate: "2026-12-28",
    message:
      "Editorial loan inquiry for our January architectural lighting feature. Interested in shooting the Cantilever Desk Lamp and Basalt Carafe.",
    status: "new",
    internalNotes: null,
  },
  {
    referenceCode: "INQ-2026-0104",
    name: "Tobias Keller",
    email: "tobias.keller@atelier-limmat.example",
    topic: "pickup_support",
    studioSlug: "zurich-talstrasse",
    productHandle: "vertical-calfskin-tote",
    preferredDate: "2026-12-20",
    message:
      "Planning to collect the Vertical Leather Tote on Saturday morning in Zurich. Confirming whether the A4 Folio fits comfortably in the interior sleeve.",
    status: "resolved",
    internalNotes: "Confirmed fit; client collecting Saturday 11:00.",
  },
];

let _seedPromise: Promise<void> | null = null;

/**
 * Idempotent database seed for non-commerce tables (studios, editorials, sample inquiries).
 * Safe to invoke multiple times across server boots without duplicating rows.
 */
export async function ensureDemoSeed(): Promise<void> {
  if (_seedPromise) return _seedPromise;
  _seedPromise = (async () => {
    const db = await getDb();
    if (!db) return;

    // 1. Seed studios idempotently by slug
    for (const studio of SEED_STUDIOS) {
      const existing = await db
        .select({ id: studioLocations.id })
        .from(studioLocations)
        .where(eq(studioLocations.slug, studio.slug))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(studioLocations).values(studio);
      }
    }

    // 2. Seed editorial pages & merchandising config idempotently by slug
    for (const page of SEED_EDITORIALS) {
      const existing = await db
        .select({ id: editorialPages.id })
        .from(editorialPages)
        .where(eq(editorialPages.slug, page.slug))
        .limit(1);
      if (existing.length === 0) {
        await db.insert(editorialPages).values(page);
      }
    }

    // 3. Seed sample inquiries only if customer_inquiries table is completely empty
    const existingInquiries = await db
      .select({ id: customerInquiries.id })
      .from(customerInquiries)
      .limit(1);
    if (existingInquiries.length === 0) {
      for (const inquiry of SEED_INQUIRIES) {
        await db
          .insert(customerInquiries)
          .values(inquiry)
          .onDuplicateKeyUpdate({ set: { referenceCode: inquiry.referenceCode } });
      }
    }
  })().catch(err => {
    _seedPromise = null;
    console.warn("[Seed] Deferred seed warning:", err);
  });

  return _seedPromise;
}
