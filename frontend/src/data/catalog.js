export const categories = [
  "All products",
  "Groceries",
  "Home & Living",
  "Personal Care",
  "Electronics",
  "Fashion",
];
export const categoryTiles = [
  {
    name: "Groceries",
    subtitle: "Fresh picks & pantry",
    href: "/products?category=Groceries",
    image:
      "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Home & Living",
    subtitle: "Make space feel good",
    href: "/products?category=Home%20%26%20Living",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Personal Care",
    subtitle: "Little self-care rituals",
    href: "/products?category=Personal%20Care",
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Electronics",
    subtitle: "Clever everyday tech",
    href: "/products?category=Electronics",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=85",
  },
  {
    name: "Fashion",
    subtitle: "Your everyday uniform",
    href: "/products?category=Fashion",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=85",
  },
];
export const sampleProducts = [
  {
    _id: "p101",
    name: "Organic Everyday Oats",
    category: "Groceries",
    price: 189,
    compareAt: 229,
    rating: 4.8,
    reviews: 124,
    badge: "Bestseller",
    stock: 42,
    image:
      "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=85",
    description:
      "A wholesome breakfast staple, made with carefully selected whole grains.",
  },
  {
    _id: "p102",
    name: "Farm Fresh Fruit Box",
    category: "Groceries",
    price: 349,
    compareAt: 399,
    rating: 4.7,
    reviews: 86,
    badge: "Fresh today",
    stock: 25,
    image:
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=85",
    description:
      "A colourful selection of seasonal fruit for the whole family.",
  },
  {
    _id: "p103",
    name: "Ceramic Coffee Mug Set",
    category: "Home & Living",
    price: 599,
    compareAt: 749,
    rating: 4.9,
    reviews: 64,
    badge: "Staff pick",
    stock: 18,
    image:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=900&q=85",
    description:
      "Minimal ceramic mugs that make the everyday coffee ritual feel special.",
  },
  {
    _id: "p104",
    name: "Daily Hydration Bottle",
    category: "Home & Living",
    price: 449,
    compareAt: 549,
    rating: 4.6,
    reviews: 201,
    badge: "Popular",
    stock: 33,
    image:
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85",
    description:
      "A sturdy reusable bottle designed to travel with you through the day.",
  },
  {
    _id: "p105",
    name: "Gentle Care Face Wash",
    category: "Personal Care",
    price: 249,
    compareAt: 299,
    rating: 4.5,
    reviews: 91,
    badge: "Gentle care",
    stock: 50,
    image:
      "https://images.unsplash.com/photo-1556229010-6c3f2c9ca5f8?auto=format&fit=crop&w=900&q=85",
    description: "A simple daily cleanser for a fresh, comfortable skin feel.",
  },
  {
    _id: "p106",
    name: "Botanical Hand Wash",
    category: "Personal Care",
    price: 179,
    compareAt: 219,
    rating: 4.7,
    reviews: 58,
    badge: "Plant based",
    stock: 38,
    image:
      "https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85",
    description: "A refreshing hand wash with a clean botanical fragrance.",
  },
  {
    _id: "p107",
    name: "Wireless Earbuds",
    category: "Electronics",
    price: 1499,
    compareAt: 1999,
    rating: 4.6,
    reviews: 317,
    badge: "Top rated",
    stock: 12,
    image:
      "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85",
    description:
      "Compact wireless audio for commutes, calls and everyday listening.",
  },
  {
    _id: "p108",
    name: "Desk Lamp - Warm Glow",
    category: "Home & Living",
    price: 899,
    compareAt: 1099,
    rating: 4.8,
    reviews: 42,
    badge: "New arrival",
    stock: 16,
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
    description: "A softly lit desk lamp for focused work and cosy evenings.",
  },
  {
    _id: "p109",
    name: "Everyday Cotton Tote",
    category: "Fashion",
    price: 299,
    compareAt: 399,
    rating: 4.4,
    reviews: 78,
    badge: "Reusable",
    stock: 44,
    image:
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85",
    description: "A lightweight tote for errands, books and daily essentials.",
  },
  {
    _id: "p110",
    name: "Classic Cotton T-Shirt",
    category: "Fashion",
    price: 499,
    compareAt: 649,
    rating: 4.5,
    reviews: 112,
    badge: "Everyday basic",
    stock: 29,
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
    description: "A versatile cotton tee with an easy, comfortable fit.",
  },
  {
    _id: "p111",
    name: "Artisan Dark Chocolate",
    category: "Groceries",
    price: 199,
    compareAt: 249,
    rating: 4.9,
    reviews: 156,
    badge: "Treat yourself",
    stock: 27,
    image:
      "https://images.unsplash.com/photo-1548907040-4d42c5a4a9ab?auto=format&fit=crop&w=900&q=85",
    description: "Rich dark chocolate for a little moment of indulgence.",
  },
  {
    _id: "p112",
    name: "Everyday Storage Basket",
    category: "Home & Living",
    price: 399,
    compareAt: 499,
    rating: 4.6,
    reviews: 37,
    badge: "Organise better",
    stock: 21,
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=85",
    description:
      "A neat, natural-texture basket for shelves and everyday clutter.",
  },
];
