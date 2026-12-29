import { seedProducts } from "./seedProducts.js";

export const memoryProducts = seedProducts.map((product, index) => ({
  ...product,
  _id: `p${101 + index}`,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}));

export const memoryUsers = [
  {
    _id: "user_admin_001",
    name: "MarketHub Admin",
    email: "admin@markethub.local",
    passwordHash: "$2a$12$e8y2WbHfZ1G2zF6s6h31te14Vf34X5.eH.5lMkWbYw6X9xI6n/J6u",
    role: "admin",
    phone: "9876543210",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

export const memoryOrders = [];

export const memorySupportMessages = [];

export const memoryNewsletterSubscribers = [];

export const isDatabaseReady = () => false;
