/**
 * OpenAPI 3.0 Specification for MarketHub E-Commerce REST API
 */
export const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "MarketHub REST API",
    version: "2.0.0",
    description:
      "Enterprise e-commerce backend API for MarketHub, featuring authentication, products, multi-carrier logistics, PhonePe & Razorpay checkouts, coupon discounts, customer reviews, persistent cart/wishlist, and admin analytics.",
    contact: {
      name: "MarketHub Engineering Team",
      email: "support@markethub.local",
    },
  },
  servers: [
    {
      url: "http://localhost:5000",
      description: "Local Development Server",
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Enter your JWT token obtained from /api/auth/login or /api/auth/register",
      },
    },
    schemas: {
      Product: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          category: { type: "string" },
          price: { type: "number" },
          compareAt: { type: "number" },
          rating: { type: "number" },
          reviews: { type: "number" },
          stock: { type: "number" },
          image: { type: "string" },
          description: { type: "string" },
          active: { type: "boolean" },
        },
      },
      Order: {
        type: "object",
        properties: {
          _id: { type: "string" },
          name: { type: "string" },
          email: { type: "string" },
          phone: { type: "string" },
          total: { type: "number" },
          paymentMethod: { type: "string", enum: ["COD", "PHONEPE", "GOOGLE_PAY"] },
          paymentStatus: { type: "string", enum: ["Pending", "Paid", "Failed", "Refunded"] },
          status: { type: "string" },
          carrier: { type: "string" },
          trackingNumber: { type: "string" },
        },
      },
    },
  },
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "API Health & Metrics Telemetry",
        responses: {
          200: { description: "Returns server uptime, memory usage, DB status, and cache stats" },
        },
      },
    },
    "/api/auth/register": {
      post: {
        tags: ["Authentication"],
        summary: "Register new customer account",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "John Doe" },
                  email: { type: "string", example: "john@example.com" },
                  password: { type: "string", example: "Password123!" },
                },
              },
            },
          },
        },
        responses: { 201: { description: "User registered and JWT token returned" } },
      },
    },
    "/api/auth/login": {
      post: {
        tags: ["Authentication"],
        summary: "Login with email & password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string" },
                  password: { type: "string" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Returns token and user profile" } },
      },
    },
    "/api/auth/forgot-password": {
      post: {
        tags: ["Authentication"],
        summary: "Request a password reset link via email",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: { email: { type: "string" } },
              },
            },
          },
        },
        responses: { 200: { description: "Reset link issued" } },
      },
    },
    "/api/products": {
      get: {
        tags: ["Products"],
        summary: "List catalog products with pagination & search",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "sort", in: "query", schema: { type: "string", enum: ["price-low", "price-high", "rating"] } },
        ],
        responses: { 200: { description: "List of products and pagination metadata" } },
      },
      post: {
        tags: ["Products"],
        summary: "Create product (Admin only)",
        security: [{ BearerAuth: [] }],
        responses: { 201: { description: "Product created" } },
      },
    },
    "/api/products/{id}/reviews": {
      get: {
        tags: ["Reviews"],
        summary: "Fetch customer reviews for a product",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "List of reviews" } },
      },
      post: {
        tags: ["Reviews"],
        summary: "Submit a review (1-5 stars) for a product",
        security: [{ BearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["rating", "comment"],
                properties: {
                  rating: { type: "number", minimum: 1, maximum: 5 },
                  comment: { type: "string" },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Review submitted and average product rating updated" } },
      },
    },
    "/api/cart": {
      get: {
        tags: ["Cart"],
        summary: "Get current user's persistent shopping cart",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Active cart items and subtotal" } },
      },
      delete: {
        tags: ["Cart"],
        summary: "Clear all items from cart",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Cart cleared" } },
      },
    },
    "/api/cart/items": {
      post: {
        tags: ["Cart"],
        summary: "Add product to persistent cart",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId"],
                properties: {
                  productId: { type: "string" },
                  quantity: { type: "integer", default: 1 },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Cart updated" } },
      },
    },
    "/api/wishlist": {
      get: {
        tags: ["Wishlist"],
        summary: "Get user's wishlist",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Array of saved products" } },
      },
    },
    "/api/wishlist/toggle": {
      post: {
        tags: ["Wishlist"],
        summary: "Toggle a product into or out of wishlist",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId"],
                properties: { productId: { type: "string" } },
              },
            },
          },
        },
        responses: { 200: { description: "Wishlist state toggled" } },
      },
    },
    "/api/coupons/apply": {
      post: {
        tags: ["Coupons"],
        summary: "Validate coupon code for cart discount preview",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["code", "subtotal"],
                properties: {
                  code: { type: "string" },
                  subtotal: { type: "number" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Calculated discount and coupon validity" } },
      },
    },
    "/api/orders": {
      post: {
        tags: ["Orders"],
        summary: "Place new order (COD, PhonePe, or Google Pay)",
        responses: { 201: { description: "Order created with atomic inventory reservation" } },
      },
      get: {
        tags: ["Orders"],
        summary: "List all orders (Admin only)",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Paginated list of orders" } },
      },
    },
    "/api/orders/{id}/cancel": {
      post: {
        tags: ["Orders"],
        summary: "Cancel order (Customer or Admin) and restore inventory",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "Order cancelled and stock restored" } },
      },
    },
    "/api/orders/{id}/refund": {
      post: {
        tags: ["Orders"],
        summary: "Refund order (Admin only) and restore inventory",
        security: [{ BearerAuth: [] }],
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "Order marked Refunded and stock restored" } },
      },
    },
    "/api/admin/analytics/revenue": {
      get: {
        tags: ["Admin Analytics"],
        summary: "Get sales revenue trend and order analytics",
        security: [{ BearerAuth: [] }],
        parameters: [{ name: "period", in: "query", schema: { type: "string", enum: ["7d", "30d", "1y"] } }],
        responses: { 200: { description: "Revenue aggregation data" } },
      },
    },
    "/api/admin/analytics/orders/export.csv": {
      get: {
        tags: ["Admin Analytics"],
        summary: "Export complete orders database as a downloadable CSV spreadsheet",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "CSV file download" } },
      },
    },
    "/api/admin/upload": {
      post: {
        tags: ["Admin Media"],
        summary: "Upload product image (Admin only)",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                properties: {
                  image: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Image uploaded and URL returned" } },
      },
    },
    "/api/shipping/check-pincode/{pincode}": {
      get: {
        tags: ["Shipping & Logistics"],
        summary: "Check postal code delivery serviceability, COD eligibility, and ETA",
        parameters: [{ name: "pincode", in: "path", required: true, schema: { type: "string", example: "400001" } }],
        responses: { 200: { description: "Delivery window and serviceability details" } },
      },
    },
    "/api/shipping/calculate-tax": {
      post: {
        tags: ["Shipping & Logistics"],
        summary: "Calculate Indian GST tax breakdown (CGST + SGST or IGST)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["items"],
                properties: {
                  customerState: { type: "string", example: "MH" },
                  delivery: { type: "number", example: 49 },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        category: { type: "string" },
                        price: { type: "number" },
                        quantity: { type: "integer" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Itemized GST calculation" } },
      },
    },
    "/api/wallet": {
      get: {
        tags: ["Customer Loyalty"],
        summary: "Get current user's loyalty rewards balance and transaction history",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Loyalty points balance and cash conversion" } },
      },
    },
    "/api/wallet/redeem": {
      post: {
        tags: ["Customer Loyalty"],
        summary: "Redeem loyalty points for discount credit at checkout",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["points", "orderSubtotal"],
                properties: {
                  points: { type: "integer", example: 50 },
                  orderSubtotal: { type: "number", example: 999 },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Calculated point discount credit" } },
      },
    },
    "/api/currency/rates": {
      get: {
        tags: ["Multi-Currency"],
        summary: "List active foreign exchange rates (Base: INR)",
        responses: { 200: { description: "Available currencies and FX conversion rates" } },
      },
    },
    "/api/currency/convert": {
      post: {
        tags: ["Multi-Currency"],
        summary: "Convert price amount or cart line items to target currency (USD, EUR, GBP, AED, etc.)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  amount: { type: "number", example: 1000 },
                  currency: { type: "string", example: "USD" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Converted amount and formatted localized string" } },
      },
    },
    "/api/warehouses": {
      get: {
        tags: ["Logistics & Warehousing"],
        summary: "List national fulfillment centers and logistics hubs",
        responses: { 200: { description: "Array of fulfillment hubs" } },
      },
    },
    "/api/warehouses/route": {
      post: {
        tags: ["Logistics & Warehousing"],
        summary: "Determine optimal dispatch warehouse for customer postal code / state",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  state: { type: "string", example: "MH" },
                  pincode: { type: "string", example: "400001" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Allocated dispatch hub" } },
      },
    },
    "/api/orders/{id}/invoice.pdf": {
      get: {
        tags: ["Orders"],
        summary: "Download itemized PDF Tax Invoice",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { 200: { description: "PDF Tax Invoice document stream", content: { "application/pdf": {} } } },
      },
    },
    "/api/returns/request": {
      post: {
        tags: ["Reverse Logistics & Returns"],
        summary: "Submit a customer return or exchange request",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["orderId", "items"],
                properties: {
                  orderId: { type: "string" },
                  type: { type: "string", enum: ["RETURN", "EXCHANGE"], example: "RETURN" },
                  items: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        productId: { type: "string" },
                        quantity: { type: "integer", example: 1 },
                        reason: { type: "string", example: "DEFECTIVE_OR_DAMAGED" },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Return request submitted" } },
      },
    },
    "/api/returns/my-returns": {
      get: {
        tags: ["Reverse Logistics & Returns"],
        summary: "List user's return and exchange requests",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "User's return requests" } },
      },
    },
    "/api/admin/products/import-csv": {
      post: {
        tags: ["Admin Catalog Operations"],
        summary: "Bulk import products from CSV data with row-by-row error diagnostics",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["csvData"],
                properties: {
                  csvData: { type: "string", example: "name,category,price,stock,sku\nOats,Groceries,250,50,SKU-OATS-1" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Bulk import status and row report" } },
      },
    },
    "/api/admin/products/export-csv": {
      get: {
        tags: ["Admin Catalog Operations"],
        summary: "Export entire active product catalog as a CSV document",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "CSV stream" } },
      },
    },
    "/api/admin/products/bulk-update": {
      patch: {
        tags: ["Admin Catalog Operations"],
        summary: "Apply bulk price multiplier or stock increments across product categories",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  category: { type: "string", example: "Electronics" },
                  priceMultiplier: { type: "number", example: 0.9 },
                  stockIncrement: { type: "integer", example: 25 },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Bulk modification count" } },
      },
    },
    "/api/subscriptions": {
      post: {
        tags: ["Subscriptions & Recurring Orders"],
        summary: "Create a recurring automated replenishment subscription",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["productId"],
                properties: {
                  productId: { type: "string" },
                  frequency: { type: "string", enum: ["DAILY", "WEEKLY", "BIWEEKLY", "MONTHLY"], example: "MONTHLY" },
                  quantity: { type: "integer", example: 1 },
                },
              },
            },
          },
        },
        responses: { 201: { description: "Subscription created" } },
      },
    },
    "/api/subscriptions/my-subscriptions": {
      get: {
        tags: ["Subscriptions & Recurring Orders"],
        summary: "List current user's recurring subscriptions",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Array of subscriptions" } },
      },
    },
    "/api/admin/staff": {
      get: {
        tags: ["Role-Based Access Control (RBAC)"],
        summary: "List internal staff members and assigned roles",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Staff members" } },
      },
    },
    "/api/admin/audit-logs": {
      get: {
        tags: ["Role-Based Access Control (RBAC)"],
        summary: "Inspect immutable admin audit trail",
        security: [{ BearerAuth: [] }],
        responses: { 200: { description: "Ledger entries" } },
      },
    },
  },
};

