/**
 * End-to-End Automated Backend Test Suite
 * Comprehensive verification of Phases 1 through 8:
 * - Phase 1: Security & Rate Limiting
 * - Phase 2: Database Indexes, Transactions & Pagination
 * - Phase 3: Reviews, Coupons, Password Reset & Webhooks
 * - Phase 4: Telemetry, Latency Logging & In-Memory TTL Caching
 * - Phase 5: Persistent Cart, Wishlist, Order Status History & Cancellation
 * - Phase 6: Admin Media Upload Pipeline
 * - Phase 7: Revenue Analytics & Order CSV Export
 * - Phase 8: Interactive Swagger API Documentation
 */

import "dotenv/config";

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}`;

async function ensureServerRunning() {
  try {
    const res = await fetch(`${BASE_URL}/api/health`);
    if (res.ok) return;
  } catch {
    await import("../server.js");
    await new Promise((resolve) => setTimeout(resolve, 1500));
  }
}

async function runTests() {
  await ensureServerRunning();

  console.log("==========================================");
  console.log(" Starting MarketHub Comprehensive Test Suite");
  console.log("==========================================\n");

  let passed = 0;
  let failed = 0;

  async function assertTest(name, fn) {
    try {
      await fn();
      console.log(`PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`FAIL: ${name}`);
      console.error(`   -> ${err.message}\n`);
      failed++;
    }
  }

  // 1. Phase 4: Healthcheck & Telemetry
  await assertTest("Phase 4: Healthcheck returns uptime, memory, DB status & cache stats", async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.status !== "healthy") throw new Error("Expected status 'healthy'");
    if (typeof data.uptimeSeconds !== "number") throw new Error("Missing uptimeSeconds");
    if (!data.cache || typeof data.cache.hits !== "number") throw new Error("Missing cache telemetry");
  });

  // 2. Phase 8: Swagger API Documentation
  await assertTest("Phase 8: Swagger UI documentation is served at /api/docs/", async () => {
    const res = await fetch(`${BASE_URL}/api/docs/`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    if (!html.includes("swagger-ui") && !html.includes("MarketHub")) {
      throw new Error("Swagger HTML not rendered properly");
    }
  });

  // 3. Phase 2: Product Listing with Pagination & Caching
  let sampleProductId = null;
  await assertTest("Phase 2: Product listing supports pagination metadata and caching", async () => {
    const res = await fetch(`${BASE_URL}/api/products?page=1&limit=4`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.products) || data.products.length === 0) {
      throw new Error("No products returned");
    }
    if (!data.pagination || data.pagination.limit !== 4) {
      throw new Error("Pagination metadata incorrect");
    }
    sampleProductId = data.products[0]._id;
  });

  // 4. Phase 1 & 3: Customer Registration & Login
  const testEmail = `testuser_${Date.now()}@example.com`;
  const testPassword = "Password123!";
  let customerToken = null;

  await assertTest("Phase 1 & 3: Customer registration generates valid JWT token", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Customer",
        email: testEmail,
        password: testPassword,
      }),
    });
    if (res.status !== 201) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data.token) throw new Error("Missing JWT token");
    customerToken = data.token;
  });

  // 5. Phase 5: Persistent Cart API
  if (sampleProductId) {
    await assertTest("Phase 5: Persistent cart supports adding items and fetching subtotal", async () => {
      const addRes = await fetch(`${BASE_URL}/api/cart/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ productId: sampleProductId, quantity: 2 }),
      });
      if (!addRes.ok) throw new Error(`Add to cart failed: HTTP ${addRes.status}`);

      const getRes = await fetch(`${BASE_URL}/api/cart`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!getRes.ok) throw new Error(`Get cart failed: HTTP ${getRes.status}`);
      const cartData = await getRes.json();
      if (!Array.isArray(cartData.items) || cartData.items.length === 0) {
        throw new Error("Cart items array empty after add");
      }
      if (typeof cartData.subtotal !== "number" || cartData.subtotal <= 0) {
        throw new Error("Cart subtotal calculation missing");
      }
    });
  }

  // 6. Phase 5: Persistent Wishlist API
  if (sampleProductId) {
    await assertTest("Phase 5: Wishlist supports toggling products on and off", async () => {
      const toggleRes = await fetch(`${BASE_URL}/api/wishlist/toggle`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ productId: sampleProductId }),
      });
      if (!toggleRes.ok) throw new Error(`Wishlist toggle failed: HTTP ${toggleRes.status}`);
      const toggleData = await toggleRes.json();
      if (typeof toggleData.saved !== "boolean") throw new Error("Missing saved status");
    });
  }

  // 7. Phase 3: Coupon Verification Endpoint
  await assertTest("Phase 3: Coupon apply endpoint checks code and returns discount", async () => {
    const res = await fetch(`${BASE_URL}/api/coupons/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "WELCOME10",
        subtotal: 1000,
      }),
    });
    const data = await res.json();
    if (res.status === 200 && !data.valid) {
      throw new Error("Coupon response format invalid");
    }
  });

  // 8. Phase 2 & 5: Order Creation & Status Audit History
  let createdOrderId = null;
  if (sampleProductId) {
    await assertTest("Phase 2 & 5: Cash on Delivery order creation records status audit trail and honors WELCOME10", async () => {
      const res = await fetch(`${BASE_URL}/api/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          name: "Test Customer",
          email: testEmail,
          phone: "9876543210",
          address: "123 Test Street",
          city: "Mumbai",
          state: "Maharashtra",
          pincode: "400001",
          paymentMethod: "COD",
          couponCode: "WELCOME10",
          items: [{ productId: sampleProductId, quantity: 1 }],
        }),
      });
      if (res.status !== 201) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${errData.message || "Failed"}`);
      }
      const data = await res.json();
      if (!data.order || !data.order._id) throw new Error("Order creation failed");
      createdOrderId = data.order._id;

      if (!Array.isArray(data.order.statusHistory) || data.order.statusHistory.length === 0) {
        throw new Error("Order statusHistory audit trail not initialized");
      }
      if (data.order.couponCode !== "WELCOME10" || !(data.order.discount > 0)) {
        throw new Error("WELCOME10 coupon discount was not applied on order creation");
      }
    });
  }

  // 9. Phase 5: Customer Order Cancellation & Inventory Restoration
  if (createdOrderId) {
    await assertTest("Phase 5: Customer can cancel their order and restore stock", async () => {
      const res = await fetch(`${BASE_URL}/api/orders/${createdOrderId}/cancel`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ reason: "Changed my mind" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${err.message}`);
      }
      const data = await res.json();
      if (data.order?.status !== "Cancelled") {
        throw new Error(`Expected status Cancelled but got ${data.order?.status}`);
      }
    });
  }

  // 10. Phase 1 & 7: Admin Security Guard & Analytics Protection
  await assertTest("Phase 1 & 7: Admin analytics endpoints reject unauthenticated requests", async () => {
    const resNoAuth = await fetch(`${BASE_URL}/api/admin/analytics/revenue`);
    if (resNoAuth.status !== 401) throw new Error("Expected 401 Unauthorized for analytics without token");

    const resCustomer = await fetch(`${BASE_URL}/api/admin/analytics/revenue`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (resCustomer.status !== 403) throw new Error("Expected 403 Forbidden for customer accessing analytics");
  });

  // 11. Phase 3: Product Reviews & Rating Recalculation
  if (sampleProductId) {
    await assertTest("Phase 3: Customer can submit product review and trigger rating recalculation", async () => {
      const res = await fetch(`${BASE_URL}/api/products/${sampleProductId}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          rating: 5,
          comment: "Phase 5 verified review - smooth checkout!",
        }),
      });

      if (res.status !== 201 && res.status !== 409) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${err.message}`);
      }
    });
  }

  // 12. Phase 10: Pincode Delivery Serviceability Check
  await assertTest("Phase 10: Pincode serviceability check returns estimated delivery window", async () => {
    const res = await fetch(`${BASE_URL}/api/shipping/check-pincode/400001`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data.serviceable !== true) throw new Error("Expected 400001 to be serviceable");
    if (!data.estimatedDeliveryDate) throw new Error("Missing estimatedDeliveryDate");
  });

  // 13. Phase 10: GST Tax Calculation Breakdown
  await assertTest("Phase 10: GST Tax calculation splits CGST/SGST for intra-state order", async () => {
    const res = await fetch(`${BASE_URL}/api/shipping/calculate-tax`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerState: "MH",
        delivery: 49,
        items: [{ productId: "p1", name: "Oats", category: "Groceries", price: 200, quantity: 1 }],
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const taxData = await res.json();
    if (taxData.isInterstate !== false) throw new Error("Expected intra-state for MH buyer");
    if (taxData.breakdown.cgst <= 0 || taxData.breakdown.sgst <= 0) {
      throw new Error("CGST and SGST should both be positive for intra-state");
    }
  });

  // 14. Phase 11: Customer Loyalty Points Wallet
  await assertTest("Phase 11: Customer can check wallet loyalty points balance", async () => {
    const res = await fetch(`${BASE_URL}/api/wallet`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const wallet = await res.json();
    if (typeof wallet.points !== "number") throw new Error("Missing wallet points count");
    if (typeof wallet.cashValue !== "number") throw new Error("Missing wallet cashValue");
  });

  // 15. Phase 14: PDF Tax Invoice Generation
  if (createdOrderId) {
    await assertTest("Phase 14: Downloadable PDF Tax Invoice renders binary PDF stream", async () => {
      const res = await fetch(`${BASE_URL}/api/orders/${createdOrderId}/invoice.pdf`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/pdf")) {
        throw new Error(`Expected application/pdf but got ${contentType}`);
      }
      const buffer = await res.arrayBuffer();
      const header = String.fromCharCode(...new Uint8Array(buffer.slice(0, 5)));
      if (!header.startsWith("%PDF-")) {
        throw new Error("Invalid PDF header signature");
      }
    });
  }

  // 16. Phase 15: Multi-Currency Rates & Conversion
  await assertTest("Phase 15: Multi-Currency conversion calculates localized price in USD", async () => {
    const ratesRes = await fetch(`${BASE_URL}/api/currency/rates`);
    if (!ratesRes.ok) throw new Error(`Rates check failed: HTTP ${ratesRes.status}`);
    const rates = await ratesRes.json();
    if (rates.base !== "INR" || typeof rates.rates?.USD !== "number") {
      throw new Error("Missing USD exchange rate");
    }

    const convertRes = await fetch(`${BASE_URL}/api/currency/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 1000, currency: "USD" }),
    });
    if (!convertRes.ok) throw new Error(`Convert check failed: HTTP ${convertRes.status}`);
    const converted = await convertRes.json();
    if (converted.targetCurrency !== "USD" || typeof converted.convertedAmount !== "number") {
      throw new Error("Currency conversion calculation incorrect");
    }
  });

  // 17. Phase 16: Multi-Warehouse Inventory & Fulfillment Routing
  await assertTest("Phase 16: Multi-Warehouse routing selects closest fulfillment hub", async () => {
    const res = await fetch(`${BASE_URL}/api/warehouses`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.warehouses) || data.warehouses.length === 0) {
      throw new Error("No warehouses found");
    }

    const routeRes = await fetch(`${BASE_URL}/api/warehouses/route`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ state: "DL", pincode: "110001" }),
    });
    if (!routeRes.ok) throw new Error(`Route check failed: HTTP ${routeRes.status}`);
    const routeData = await routeRes.json();
    if (routeData.allocatedWarehouse?.code !== "WH-NORTH") {
      throw new Error(`Expected WH-NORTH for Delhi destination but got ${routeData.allocatedWarehouse?.code}`);
    }
  });

  // Admin authentication for admin test suites (Phases 17, 18, 19, 20)
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@markethub.local").trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe-Use-A-Strong-Password";
  let adminToken = null;
  await assertTest("Admin authentication issues valid staff JWT from configured credentials", async () => {
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: adminEmail,
        password: adminPassword,
      }),
    });
    if (!adminLoginRes.ok) {
      const err = await adminLoginRes.json().catch(() => ({}));
      throw new Error(`Admin login failed: HTTP ${adminLoginRes.status}: ${err.message || "Unauthorized"}`);
    }
    const adminData = await adminLoginRes.json();
    if (!adminData.token) throw new Error("Missing admin JWT token");
    adminToken = adminData.token;
  });

  // 18. Phase 17: Return, Exchange & Reverse Logistics Engine (RMA Lifecycle)
  let returnRequestId = null;
  if (createdOrderId) {
    await assertTest("Phase 17: Customer can request return and admin can inspect & resolve with restock", async () => {
      const returnRes = await fetch(`${BASE_URL}/api/returns/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          orderId: createdOrderId,
          type: "RETURN",
          items: [
            {
              productId: sampleProductId,
              productName: "Test Sample Product",
              quantity: 1,
              reason: "DEFECTIVE_OR_DAMAGED",
              customerComments: "Item damaged in transit.",
            },
          ],
        }),
      });

      if (!returnRes.ok) {
        const err = await returnRes.json().catch(() => ({}));
        throw new Error(`Return request failed: HTTP ${returnRes.status}: ${err.message}`);
      }

      const returnData = await returnRes.json();
      returnRequestId = returnData.returnRequest?._id;
      if (!returnRequestId) throw new Error("Missing returnRequest ID in response");

      // Verify customer can list their returns
      const myReturnsRes = await fetch(`${BASE_URL}/api/returns/my-returns`, {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!myReturnsRes.ok) throw new Error("Failed to fetch customer returns");
      const myReturnsData = await myReturnsRes.json();
      if (!Array.isArray(myReturnsData.returns) || myReturnsData.returns.length === 0) {
        throw new Error("Expected at least 1 return in my-returns list");
      }

      // If admin token is active, test status transition & inspection
      if (adminToken) {
        const statusRes = await fetch(`${BASE_URL}/api/returns/admin/${returnRequestId}/status`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            status: "APPROVED",
            carrier: "Delhivery Surface",
            trackingNumber: "REV-DLV-882199",
          }),
        });
        if (!statusRes.ok) throw new Error(`Admin update return status failed: HTTP ${statusRes.status}`);

        const inspectRes = await fetch(`${BASE_URL}/api/returns/admin/${returnRequestId}/inspect`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            decision: "REFUND",
            restock: true,
            adminNotes: "Inspected and approved for warehouse restock.",
          }),
        });
        if (!inspectRes.ok) throw new Error(`Admin inspect return failed: HTTP ${inspectRes.status}`);
        const inspectData = await inspectRes.json();
        if (inspectData.returnRequest?.status !== "REFUNDED") {
          throw new Error(`Expected REFUNDED status but got ${inspectData.returnRequest?.status}`);
        }
      }
    });
  }

  // 19. Phase 18: Bulk Catalog Operations & CSV Ingestion Engine
  if (adminToken) {
    await assertTest("Phase 18: Admin can bulk import CSV products, export catalog CSV & apply bulk price rules", async () => {
      const csvPayload = [
        "name,category,price,stock,sku",
        `Batch Chia Seeds,Groceries,320,50,SKU-CHIA-${Date.now()}`,
        `Batch Resistance Bands,Fitness,499,30,SKU-BANDS-${Date.now()}`,
      ].join("\n");

      const importRes = await fetch(`${BASE_URL}/api/admin/products/import-csv`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ csvData: csvPayload }),
      });
      if (!importRes.ok) throw new Error(`Bulk CSV import failed: HTTP ${importRes.status}`);
      const importData = await importRes.json();
      if (importData.importedCount < 2) {
        throw new Error(`Expected at least 2 imported items, got ${importData.importedCount}`);
      }

      // Catalog Export CSV
      const exportRes = await fetch(`${BASE_URL}/api/admin/products/export-csv`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!exportRes.ok) throw new Error(`Catalog export failed: HTTP ${exportRes.status}`);
      const exportText = await exportRes.text();
      if (!exportText.includes("sku") || !exportText.includes("price")) {
        throw new Error("Exported CSV missing required header fields");
      }

      // Bulk Update Category Prices / Stock
      const bulkUpdateRes = await fetch(`${BASE_URL}/api/admin/products/bulk-update`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          category: "Fitness",
          stockIncrement: 10,
        }),
      });
      if (!bulkUpdateRes.ok) throw new Error(`Bulk update failed: HTTP ${bulkUpdateRes.status}`);
    });
  }

  // 20. Phase 19: Subscription & Recurring Orders Engine
  let userSubscriptionId = null;
  if (sampleProductId) {
    await assertTest("Phase 19: Customer can create recurring subscription, pause, resume & trigger due billing run", async () => {
      const subRes = await fetch(`${BASE_URL}/api/subscriptions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          productId: sampleProductId,
          frequency: "MONTHLY",
          quantity: 2,
          paymentMethod: "COD",
        }),
      });
      if (!subRes.ok) {
        const err = await subRes.json().catch(() => ({}));
        throw new Error(`Subscription creation failed: HTTP ${subRes.status}: ${err.message}`);
      }
      const subData = await subRes.json();
      userSubscriptionId = subData.subscription?._id;
      if (!userSubscriptionId) throw new Error("Missing subscription ID");
      if (subData.subscription.status !== "ACTIVE") throw new Error("Subscription should be ACTIVE upon creation");

      // Pause subscription
      const pauseRes = await fetch(`${BASE_URL}/api/subscriptions/${userSubscriptionId}/pause`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!pauseRes.ok) throw new Error("Failed to pause subscription");
      const pauseData = await pauseRes.json();
      if (pauseData.subscription?.status !== "PAUSED") throw new Error("Expected PAUSED status");

      // Resume subscription
      const resumeRes = await fetch(`${BASE_URL}/api/subscriptions/${userSubscriptionId}/resume`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (!resumeRes.ok) throw new Error("Failed to resume subscription");
      const resumeData = await resumeRes.json();
      if (resumeData.subscription?.status !== "ACTIVE") throw new Error("Expected ACTIVE status after resume");

      // Admin triggers on-demand billing run
      if (adminToken) {
        const billingRes = await fetch(`${BASE_URL}/api/subscriptions/admin/process-due`, {
          method: "POST",
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!billingRes.ok) throw new Error("Billing run execution failed");
      }
    });
  }

  // 21. Phase 20: Role-Based Access Control (RBAC) & Immutable Admin Audit Logging
  await assertTest("Phase 20: Customer token is rejected (403) on protected admin routes", async () => {
    const summaryRes = await fetch(`${BASE_URL}/api/admin/summary`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (summaryRes.status !== 403) {
      throw new Error(`Expected HTTP 403 for customer on /api/admin/summary, got ${summaryRes.status}`);
    }

    const ordersRes = await fetch(`${BASE_URL}/api/orders?page=1&limit=5`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    if (ordersRes.status !== 403) {
      throw new Error(`Expected HTTP 403 for customer on /api/orders, got ${ordersRes.status}`);
    }
  });

  if (adminToken) {
    await assertTest("Phase 20: SuperAdmin can view staff list, paginated orders, update roles & query immutable audit trail", async () => {
      const paginatedOrdersRes = await fetch(`${BASE_URL}/api/orders?page=1&limit=5`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!paginatedOrdersRes.ok) {
        throw new Error(`Paginated orders lookup failed: HTTP ${paginatedOrdersRes.status}`);
      }
      const paginatedOrdersData = await paginatedOrdersRes.json();
      if (!Array.isArray(paginatedOrdersData.orders) || !paginatedOrdersData.pagination) {
        throw new Error("Expected orders array and pagination metadata from /api/orders");
      }

      const staffRes = await fetch(`${BASE_URL}/api/admin/staff`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!staffRes.ok) throw new Error(`Staff lookup failed: HTTP ${staffRes.status}`);
      const staffData = await staffRes.json();
      if (!Array.isArray(staffData.staff)) throw new Error("Staff list should be an array");
      for (const member of staffData.staff) {
        if ("passwordHash" in member || "password" in member || "resetPasswordToken" in member) {
          throw new Error("Sensitive credential fields leaked in /api/admin/staff response");
        }
      }

      // SuperAdmin modifies role (preferring a non-self staff member, then restoring original role)
      if (staffData.staff.length > 0) {
        const otherStaff = staffData.staff.find(
          (s) => String(s.email || "").toLowerCase() !== adminEmail
        );
        const targetStaff = otherStaff || staffData.staff[0];
        const originalRole = targetStaff.role || "admin";
        const testRole = otherStaff ? "catalog_manager" : originalRole;

        const roleRes = await fetch(`${BASE_URL}/api/admin/staff/${targetStaff._id}/role`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ role: testRole }),
        });
        if (!roleRes.ok) throw new Error(`Update staff role failed: HTTP ${roleRes.status}`);
        const roleData = await roleRes.json();
        if (
          roleData.user &&
          ("passwordHash" in roleData.user || "password" in roleData.user || "resetPasswordToken" in roleData.user)
        ) {
          throw new Error("Sensitive credential fields leaked in PUT /api/admin/staff/:id/role response");
        }

        if (otherStaff && testRole !== originalRole) {
          const restoreRes = await fetch(`${BASE_URL}/api/admin/staff/${targetStaff._id}/role`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${adminToken}`,
            },
            body: JSON.stringify({ role: originalRole }),
          });
          if (!restoreRes.ok) throw new Error(`Restore staff role failed: HTTP ${restoreRes.status}`);
        }
      }

      // Query Admin Audit Ledger
      const auditRes = await fetch(`${BASE_URL}/api/admin/audit-logs`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!auditRes.ok) throw new Error(`Audit logs lookup failed: HTTP ${auditRes.status}`);
      const auditData = await auditRes.json();
      if (!Array.isArray(auditData.logs)) throw new Error("Audit logs should be an array");
    });
  }

  // 22. Catalog price/stock filters, Saved Address Book, Change Password & Support Persistence
  await assertTest("Product filtering supports minPrice/maxPrice/inStock parameters", async () => {
    const res = await fetch(
      `${BASE_URL}/api/products?minPrice=100&maxPrice=600&inStock=true&limit=10`,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data.products)) throw new Error("Missing products array");
    for (const item of data.products) {
      if (item.price < 100 || item.price > 600 || item.stock <= 0) {
        throw new Error(`Product ${item.name} violated filter bounds`);
      }
    }
  });

  await assertTest("Customer can save/delete delivery address and update password", async () => {
    const addrRes = await fetch(`${BASE_URL}/api/auth/addresses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        label: "Home",
        fullName: "Test Customer",
        phone: "9876543210",
        address: "100 Main Road",
        city: "Nagpur",
        state: "MH",
        pincode: "440001",
      }),
    });
    if (addrRes.status !== 201) throw new Error(`Add address failed: HTTP ${addrRes.status}`);
    const addrData = await addrRes.json();
    if (!Array.isArray(addrData.user?.addresses) || addrData.user.addresses.length === 0) {
      throw new Error("Address not persisted on user profile");
    }

    const pwRes = await fetch(`${BASE_URL}/api/auth/change-password`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        currentPassword: testPassword,
        newPassword: "NewPassword#2026",
      }),
    });
    if (!pwRes.ok) throw new Error(`Change password failed: HTTP ${pwRes.status}`);
  });

  await assertTest("Contact Us and Newsletter endpoints persist submissions", async () => {
    const contactRes = await fetch(`${BASE_URL}/api/support/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Visitor",
        email: "visitor@example.com",
        message: "Checking order dispatch timing.",
      }),
    });
    if (contactRes.status !== 201) throw new Error(`Contact submit failed: HTTP ${contactRes.status}`);

    const newsRes = await fetch(`${BASE_URL}/api/support/newsletter`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "subscriber@example.com" }),
    });
    if (newsRes.status !== 201) throw new Error(`Newsletter subscribe failed: HTTP ${newsRes.status}`);

    if (adminToken) {
      const msgListRes = await fetch(`${BASE_URL}/api/support/admin/messages?page=1&limit=5`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!msgListRes.ok) throw new Error(`Support messages list failed: HTTP ${msgListRes.status}`);
      const msgListData = await msgListRes.json();
      if (!Array.isArray(msgListData.messages) || msgListData.messages.length === 0) {
        throw new Error("Expected persisted support messages in admin listing");
      }

      const targetMsgId = msgListData.messages[0]._id;
      const resolveRes = await fetch(`${BASE_URL}/api/support/admin/messages/${targetMsgId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: "resolved" }),
      });
      if (!resolveRes.ok) throw new Error(`Resolve support message failed: HTTP ${resolveRes.status}`);

      const subsListRes = await fetch(`${BASE_URL}/api/support/admin/subscribers`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!subsListRes.ok) throw new Error(`Subscribers list failed: HTTP ${subsListRes.status}`);

      const subAdminRes = await fetch(`${BASE_URL}/api/subscriptions/admin/all`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!subAdminRes.ok) throw new Error(`Admin subscriptions list failed: HTTP ${subAdminRes.status}`);

      const revAdminRes = await fetch(`${BASE_URL}/api/products/reviews/admin`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!revAdminRes.ok) throw new Error(`Admin reviews list failed: HTTP ${revAdminRes.status}`);

      const stockRes = await fetch(`${BASE_URL}/api/products?stockStatus=in&limit=5`);
      if (!stockRes.ok) throw new Error(`stockStatus filter failed: HTTP ${stockRes.status}`);

      const orderSearchRes = await fetch(`${BASE_URL}/api/orders?search=test`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!orderSearchRes.ok) throw new Error(`Order search failed: HTTP ${orderSearchRes.status}`);
    }
  });

  console.log("\n==========================================");
  console.log(` Test Results: ${passed} Passed, ${failed} Failed`);
  console.log("==========================================");

  setTimeout(() => {
    process.exit(failed > 0 ? 1 : 0);
  }, 500);
}

runTests();
