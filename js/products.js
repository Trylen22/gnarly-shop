// Gnarly Shop catalog. Edit this file to change what's for sale.
//
// buy: paste a checkout link per item when the shop is connected
//      (Shopify "checkout link", Stripe Payment Link, etc.). Empty = shows a
//      "checkout not connected yet" note instead of leaving the site.
// images: first one is the card image, second shows on hover.
// tags: which collections the item appears in.

window.SHOP = {
  name: "Gnarly Shop",
  owner: "Riley",
  freeShipping: 150,
  cartCheckout: "", // one checkout link for the whole cart, if you have one
  searchHint: "Search cardigans, pleats, sets",
  tagline: "Small batches, lots of pink.",
  helper: "Trylen", // who Riley sends her design file to
};

window.PRODUCTS = [
  {
    slug: "baddie-ruffle-dress",
    name: "Baddie Ruffle Dress",
    price: 72,
    images: ["mvJ2xG6u-rY", "YLJxTG_dF3I"],
    tags: ["new", "best", "dresses"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A sheer white midi with a pink graphic print, puff sleeves and a ruffled hem. Wear it with chunky sneakers and something to swing.",
    fabric: "Polyester mesh, cotton lining",
    details: ["Puff sleeves", "Ruffle hem", "Lined bodice"],
    buy: "",
  },
  {
    slug: "encore-ruffle-corset-set",
    name: "Encore Ruffle Corset Set",
    price: 96,
    images: ["nO_9U2jTxgQ", "hRWt3Bw4a3U"],
    tags: ["new", "best", "sets", "stage"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A cherry red strapless corset top with cascading ruffles and a matching mini. The outfit for the encore.",
    fabric: "Satin, chiffon ruffles",
    details: ["Two-piece set", "Lace-up front", "Built-in shorts"],
    buy: "",
  },
  {
    slug: "layered-vest-shirt-dress",
    name: "Layered Vest Shirt Dress",
    price: 74,
    images: ["y_UeciTWris", "qgH8UodL9fY"],
    tags: ["new", "best", "dresses"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A grey shirt dress with a cropped black vest and belt sewn in, so the layered look takes one piece instead of three.",
    fabric: "Cotton poplin, twill vest",
    details: ["Attached vest", "Removable belt", "Button cuffs"],
    buy: "",
  },
  {
    slug: "candy-track-set",
    name: "Candy Track Set",
    price: 84,
    images: ["DDp1KqQbBj0"],
    tags: ["new", "sets", "stage"],
    sizes: ["S", "M", "L"],
    blurb:
      "A bubblegum pink jacket with wide matching trousers, or the sky blue check version. Comes in both colors, and you'll want both.",
    fabric: "Nylon shell, mesh lining",
    details: ["Two-piece set", "Pink or blue", "Elastic waist"],
    buy: "",
  },
  {
    slug: "beret-day-shirt-dress",
    name: "Beret Day Shirt Dress",
    price: 66,
    images: ["gs9-90ctchU", "ivnS7HAg77Q"],
    tags: ["best", "dresses"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A long blue stripe shirt dress with white contrast cuffs and a split hem. Add the beret and you're basically in a drama.",
    fabric: "Cotton blend",
    details: ["Contrast cuffs", "Side slits", "Midi length"],
    buy: "",
  },
  {
    slug: "dance-practice-crop",
    name: "Dance Practice Crop",
    price: 32,
    images: ["RTKQnAeWO_s"],
    tags: ["new", "tops", "stage"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A ribbed white halter crop that stays put through a full run-through. Pairs with the cargo you already own.",
    fabric: "Cotton rib, stretch",
    details: ["Halter neck", "Cropped", "Double layer front"],
    buy: "",
  },
  {
    slug: "campus-plaid-set",
    name: "Campus Plaid Set",
    price: 58,
    images: ["6x6YOzVBmQE"],
    tags: ["sets", "tops"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A soft charcoal baby tee with a pleated plaid mini. The uniform, but off duty.",
    fabric: "Cotton jersey, poly plaid",
    details: ["Two-piece set", "Pleated skirt", "Fitted tee"],
    buy: "",
  },
  {
    slug: "ribbon-ruffle-blouse",
    name: "Ribbon Ruffle Blouse",
    price: 46,
    images: ["ZMwmDwlwvik"],
    tags: ["tops"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "Ivory blouse with a ruffled yoke and full gathered sleeves. Tuck it into a black mini.",
    fabric: "Chiffon",
    details: ["Ruffle yoke", "Balloon sleeves", "Back buttons"],
    buy: "",
  },
  {
    slug: "cherry-blossom-hoodie",
    name: "Cherry Blossom Hoodie",
    price: 54,
    images: ["cJewyfbYNEw"],
    tags: ["best", "tops"],
    sizes: ["S", "M", "L", "XL"],
    blurb:
      "A boxy blush pink hoodie, heavy and soft. The airport outfit, done.",
    fabric: "Cotton fleece",
    details: ["Boxy fit", "Kangaroo pocket", "Ribbed cuffs"],
    buy: "",
  },
  {
    slug: "stage-crop-turtleneck",
    name: "Stage Crop Turtleneck",
    price: 38,
    images: ["rcshazXaJCM"],
    tags: ["tops", "stage"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A black mock-neck crop with long sleeves. Goes with high-waist jeans and a mini crossbody.",
    fabric: "Modal stretch",
    details: ["Mock neck", "Cropped", "Long sleeves"],
    buy: "",
  },
  {
    slug: "wrap-mini-skirt",
    name: "Wrap Mini Skirt",
    price: 42,
    images: ["lOuS_kzJrW4"],
    tags: ["bottoms"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A white wrap mini with a buttoned front and asymmetric hem.",
    fabric: "Cotton twill",
    details: ["Wrap front", "Button detail", "Asymmetric hem"],
    buy: "",
  },
  {
    slug: "ivory-pinafore-dress",
    name: "Ivory Pinafore Dress",
    price: 58,
    images: ["wJp5lfNU9G4"],
    tags: ["dresses"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "An ivory button-front pinafore worn over a white tee. Very weekend in Seongsu.",
    fabric: "Cotton canvas",
    details: ["Button front", "Patch pockets", "Midi length"],
    buy: "",
  },
  {
    slug: "seoul-check-shirt-dress",
    name: "Seoul Check Shirt Dress",
    price: 68,
    images: ["2A4CxA33aA8"],
    tags: ["dresses"],
    sizes: ["S", "M", "L"],
    blurb:
      "A plum and red print shirt dress with long sleeves and a tie waist. Looks good against concrete.",
    fabric: "Viscose",
    details: ["Tie waist", "Long sleeves", "Knee length"],
    buy: "",
  },
  {
    slug: "soft-grey-knit-dress",
    name: "Soft Grey Knit Dress",
    price: 62,
    images: ["JXwd5kOSVGw"],
    tags: ["dresses"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "A fitted grey knit dress with a twist at the waist. Warm without the bulk.",
    fabric: "Viscose knit",
    details: ["Twist waist", "Long sleeves", "Mini length"],
    buy: "",
  },
  {
    slug: "olive-cropped-cardigan",
    name: "Olive Cropped Cardigan",
    price: 52,
    images: ["xhlCqsIpNn0"],
    tags: ["tops", "outerwear"],
    sizes: ["XS", "S", "M", "L"],
    blurb:
      "An olive cropped cardigan for over a slip, a tee or a denim skirt.",
    fabric: "Cotton knit",
    details: ["Cropped", "Button front", "Ribbed trim"],
    buy: "",
  },
  {
    slug: "rain-check-trench",
    name: "Rain Check Trench",
    price: 118,
    images: ["iQKRozVKpNw"],
    tags: ["outerwear"],
    sizes: ["S", "M", "L"],
    blurb:
      "A black belted trench in a water-resistant weave. Umbrella sold separately, sadly.",
    fabric: "Poly twill, water resistant",
    details: ["Belted", "Storm flap", "Fully lined"],
    buy: "",
  },
];

// Collections shown in the nav and on collection pages.
window.COLLECTIONS = [
  { key: "all", label: "Shop all" },
  { key: "new", label: "New arrivals" },
  { key: "best", label: "Best sellers" },
  { key: "dresses", label: "Dresses" },
  { key: "tops", label: "Tops" },
  { key: "sets", label: "Sets" },
  { key: "stage", label: "Stage fits" },
  { key: "bottoms", label: "Bottoms" },
  { key: "outerwear", label: "Outerwear" },
];
