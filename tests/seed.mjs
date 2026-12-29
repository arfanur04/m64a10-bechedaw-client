/**
 * Responsive-test seed: fake accounts + long-string fixtures in a LOCAL MongoDB.
 *
 * Safety: refuses to run unless TEST_MONGODB_URI points at localhost
 * (127.0.0.1 / localhost / ::1). Never point this at Atlas or any shared DB.
 * Creates the four fake users through Better Auth sign-up (client must be
 * running at TEST_APP_URL), then enriches their docs and inserts domain
 * fixtures with the mongodb driver. All data is fake and disposable.
 *
 * Usage (see tests/README.md):
 *   set TEST_MONGODB_URI=mongodb://127.0.0.1:27017/bechedaw-test (PowerShell: $env:TEST_MONGODB_URI=...)
 *   node tests/seed.mjs
 */
import { MongoClient, ObjectId } from "mongodb";
import { writeFileSync } from "node:fs";
import accounts from "./accounts.json" with { type: "json" };

const APP_URL = (process.env.TEST_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
const DB_NAME = process.env.TEST_MONGODB_DB ?? "bechedaw-test";
const uri = process.env.TEST_MONGODB_URI ?? "";

function assertLocalhost(u) {
  let host;
  try {
    host = new URL(u).hostname;
  } catch {
    throw new Error("TEST_MONGODB_URI is not a valid URL — refusing to continue");
  }
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    throw new Error(`Refusing to seed non-local MongoDB host "${host}". Use an in-memory/local instance only.`);
  }
  return host;
}

const host = assertLocalhost(uri);
console.log(`TEST_MONGODB_URI host: ${host} (db ${DB_NAME})`);

async function signUp({ email, name }) {
  for (let attempt = 1; attempt <= 8; attempt++) {
    const res = await fetch(`${APP_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: APP_URL },
      body: JSON.stringify({ email, password: accounts.password, name }),
    });
    const text = await res.text();
    if (res.ok) return "created";
    if (/already|exist|registered|duplicate/i.test(text)) return "exists";
    if (res.status === 429 && attempt < 8) {
      await new Promise((r) => setTimeout(r, 8000 * attempt)); // auth endpoint rate limit
      continue;
    }
    if (res.status >= 500 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1000 * attempt)); // cold-start/replica-primary races
      continue;
    }
    throw new Error(`sign-up failed for ${email}: HTTP ${res.status} ${text.slice(0, 200)}`);
  }
  throw new Error(`sign-up failed for ${email}: exhausted retries`);
}

const LONG = {
  buyerAddress:
    "House 42, Road 7, Block C, Section 10, Mirpur, Dhaka 1216, Bangladesh (very long address for responsive testing)",
  sellerBusinessName:
    "Dhaka Pre-Loved Electronics & Fashion Superstore Mega Outlet Emporium Bangladesh",
  sellerBusinessDescription:
    "Quality-checked pre-owned electronics, phones, laptops and fashion goods, tested by our in-house technicians with a 30-day replacement guarantee on every single item we sell.",
  pendingBusinessName:
    "Pending Seller Trading Company With An Extremely Long Business Name For Testing",
  longListingTitle:
    "Samsung Galaxy S21 FE 5G 256GB Phantom Violet Unlocked International Version With Box Papers And Warranty Card Included " +
    "X".repeat(40),
  longLocation: "House 42, Road 7, Block C, Mirpur 10, Dhaka, Bangladesh",
  longReviewComment:
    "The phone arrived exactly as described and the seller packed it very carefully with bubble wrap and the original charger. " +
    "Battery health was 91 percent, screen had no scratches, and everything works perfectly after two weeks of daily use. " +
    "Communication was fast and polite throughout the whole process, delivery only took two days inside Dhaka, " +
    "and I would happily buy from this seller again. TokenWithoutAnySpacesInIt" + "y".repeat(90) + "EndOfLongToken.",
  longRefundReason:
    "Buyer reports a cracked camera lens that was not visible in the listing photos and has uploaded clear close-up pictures showing the damage existed before delivery handover.",
  longNotification:
    "Your order status changed: the courier has picked up your parcel from the seller hub in Dhaka and it is now on the way to your address with an estimated delivery tomorrow between 10am and 2pm.",
  longTxnId: "txn_9f8e7d6c5b4a39281706f5e4d3c2b1a09f8e7d6c5b4a39281706f5e4d3c2b1a0",
  pendingBusinessDescription:
    "We sell refurbished phones and laptops sourced from corporate upgrade cycles, each device fully tested before listing.",
};

async function waitForUser(db, email) {
  for (let i = 0; i < 40; i++) {
    const u = await db.collection("users").findOne({ email });
    if (u) return u;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`user doc not found for ${email} after sign-up`);
}

async function main() {
  for (const role of ["admin", "buyer", "pendingSeller", "seller"]) {
    console.log(`sign-up ${role}: ${await signUp(accounts[role])}`);
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(DB_NAME);
  try {
    const admin = await waitForUser(db, accounts.admin.email);
    const buyer = await waitForUser(db, accounts.buyer.email);
    const pending = await waitForUser(db, accounts.pendingSeller.email);
    const seller = await waitForUser(db, accounts.seller.email);
    const adminId = String(admin._id);
    const buyerId = String(buyer._id);
    const pendingId = String(pending._id);
    const sellerId = String(seller._id);

    const now = new Date();
    const users = db.collection("users");
    await users.updateOne(
      { _id: admin._id },
      { $set: { role: "admin", sellerStatus: "none", phone: "01712000000", address: "Admin office, Dhaka", isBanned: false } },
    );
    await users.updateOne(
      { _id: buyer._id },
      {
        $set: {
          role: "user",
          sellerStatus: "none",
          phone: "01712111111",
          address: LONG.buyerAddress,
          isBanned: false,
          wishlist: [],
        },
      },
    );
    await users.updateOne(
      { _id: pending._id },
      { $set: { role: "user", sellerStatus: "pending", phone: "01712222222", address: "Uttara, Dhaka", isBanned: false } },
    );
    await users.updateOne(
      { _id: seller._id },
      {
        $set: {
          role: "seller",
          sellerStatus: "approved",
          businessName: LONG.sellerBusinessName,
          businessDescription: LONG.sellerBusinessDescription,
          phone: "01712333333",
          address: "Mirpur, Dhaka",
          isBanned: false,
          wishlist: [],
        },
      },
    );

    const categories = db.collection("categories");
    const catPhonesId = new ObjectId();
    const catFurnitureId = new ObjectId();
    await categories.updateOne(
      { name: "Phones" },
      { $setOnInsert: { _id: catPhonesId }, $set: { description: "Smartphones and feature phones", isActive: true, updatedAt: now } },
      { upsert: true },
    );
    await categories.updateOne(
      { name: "Furniture" },
      { $setOnInsert: { _id: catFurnitureId }, $set: { description: "Home and office furniture", isActive: true, updatedAt: now } },
      { upsert: true },
    );
    const phones = await categories.findOne({ name: "Phones" });
    const furniture = await categories.findOne({ name: "Furniture" });

    const IMG = {
      phone: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=800&q=80",
      chair: "https://images.unsplash.com/photo-1592078615290-033ee584e267?auto=format&fit=crop&w=800&q=80",
    };
    const listings = db.collection("listings");
    const seedListing = async (doc) => {
      const existing = await listings.findOne({ title: doc.title, sellerId });
      if (existing) return existing;
      const created = { ...doc, sellerId, isFeatured: doc.isFeatured ?? false, views: doc.views ?? 0, isDeleted: false, createdAt: now, updatedAt: now };
      const { insertedId } = await listings.insertOne(created);
      return { ...created, _id: insertedId };
    };
    const l1 = await seedListing({
      title: "iPhone 12 Pro — 128GB, Pacific Blue",
      description: "Battery health 89%, always used with case and glass. Box and cable included.",
      images: [IMG.phone],
      price: 58500,
      categoryId: phones._id,
      condition: "like-new",
      location: "Dhaka",
      status: "active",
      isFeatured: true,
      views: 320,
    });
    const l2 = await seedListing({
      title: LONG.longListingTitle,
      description: "Minor scratches on frame, screen perfect. 256GB storage, factory unlocked.",
      images: [IMG.phone],
      price: 34000,
      categoryId: phones._id,
      condition: "used",
      location: LONG.longLocation,
      status: "active",
      views: 210,
    });
    const l3 = await seedListing({
      title: "Google Pixel 6 — pending review demo",
      description: "This listing demonstrates the pending state before admin approval.",
      images: [IMG.phone],
      price: 32000,
      categoryId: phones._id,
      condition: "used",
      location: "Chattogram",
      status: "pending",
      views: 0,
    });
    const l4 = await seedListing({
      title: "Office Chair — Ergonomic Mesh",
      description: "Adjustable lumbar support, barely used.",
      images: [IMG.chair],
      price: 6500,
      categoryId: furniture._id,
      condition: "used",
      location: "Dhaka",
      status: "sold",
      views: 41,
    });
    const l5 = await seedListing({
      title: "MacBook Air M1 (2020)",
      description: "8GB RAM, 256GB SSD. Cycle count 112. Ideal for students.",
      images: [IMG.chair],
      price: 72000,
      categoryId: phones._id,
      condition: "used",
      location: "Sylhet",
      status: "active",
      isFeatured: true,
      views: 450,
    });

    // A listing sold by the admin account, bought by the seller account —
    // gives the seller-purchases pages a row (seller as buyer).
    const l6 = await (async () => {
      const existing = await listings.findOne({ title: "Admin Test Item — Desk Lamp", sellerId: adminId });
      if (existing) return existing;
      const doc = {
        title: "Admin Test Item — Desk Lamp",
        description: "Seeded so the seller-as-buyer purchase pages have an order.",
        images: [IMG.chair],
        price: 1800,
        categoryId: furniture._id,
        condition: "used",
        location: "Dhaka",
        sellerId: adminId,
        status: "active",
        isFeatured: false,
        views: 12,
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      };
      const { insertedId } = await listings.insertOne(doc);
      return { ...doc, _id: insertedId };
    })();

    const snapshot = (l) => ({
      title: l.title,
      price: l.price,
      image: l.images?.[0],
      condition: l.condition,
      location: l.location,
    });
    const shipping = (name) => ({
      name,
      phone: "01712111111",
      address: LONG.buyerAddress,
      city: "Dhaka",
      notes: "Please call before delivery",
    });
    const orders = db.collection("orders");
    const seedOrder = async (key, doc) => {
      const existing = await orders.findOne({ "listingSnapshot.title": doc.listingSnapshot.title, amount: doc.amount, status: doc.status, buyerId });
      if (existing) return existing;
      void key;
      const created = { ...doc, buyerId, sellerId, refundRequested: false, createdAt: now, updatedAt: now };
      const { insertedId } = await orders.insertOne(created);
      return { ...created, _id: insertedId };
    };
    const o1 = await seedOrder("o1", {
      listingId: l1._id,
      listingSnapshot: snapshot(l1),
      amount: l1.price,
      status: "delivered",
      paymentStatus: "paid",
      shippingAddress: shipping(accounts.buyer.name),
      statusHistory: [
        { status: "pending", changedAt: now },
        { status: "confirmed", changedAt: now },
        { status: "shipped", changedAt: now },
        { status: "delivered", changedAt: now },
      ],
    });
    const o2 = await seedOrder("o2", {
      listingId: l2._id,
      listingSnapshot: snapshot(l2),
      amount: l2.price,
      status: "shipped",
      paymentStatus: "paid",
      shippingAddress: shipping(accounts.buyer.name),
      refundRequested: true,
      refundReason: LONG.longRefundReason,
      statusHistory: [
        { status: "pending", changedAt: now },
        { status: "confirmed", changedAt: now },
        { status: "shipped", changedAt: now },
      ],
    });
    const o3 = await seedOrder("o3", {
      listingId: l5._id,
      listingSnapshot: snapshot(l5),
      amount: l5.price,
      status: "pending",
      paymentStatus: "unpaid",
      shippingAddress: shipping(accounts.buyer.name),
      statusHistory: [{ status: "pending", changedAt: now }],
    });
    const o4 = await seedOrder("o4", {
      listingId: l5._id,
      listingSnapshot: snapshot(l5),
      amount: l5.price,
      status: "delivered",
      paymentStatus: "paid",
      shippingAddress: shipping(accounts.buyer.name),
      statusHistory: [
        { status: "pending", changedAt: now },
        { status: "delivered", changedAt: now },
      ],
    });

    const o5 = await (async () => {
      const existing = await orders.findOne({ buyerId: sellerId, listingId: l6._id });
      if (existing) return existing;
      const doc = {
        buyerId: sellerId,
        sellerId: adminId,
        listingId: l6._id,
        listingSnapshot: snapshot(l6),
        amount: l6.price,
        status: "delivered",
        paymentStatus: "paid",
        shippingAddress: shipping(accounts.seller.name),
        refundRequested: false,
        statusHistory: [
          { status: "pending", changedAt: now },
          { status: "delivered", changedAt: now },
        ],
        createdAt: now,
        updatedAt: now,
      };
      const { insertedId } = await orders.insertOne(doc);
      return { ...doc, _id: insertedId };
    })();

    const payments = db.collection("payments");
    for (const [order, suffix] of [[o1, "a1"], [o2, "b2"], [o4, "c4"]]) {
      const stripeSessionId = `cs_test_fake${suffix}${"0".repeat(24)}`;
      await payments.updateOne(
        { orderId: order._id },
        {
          $setOnInsert: { createdAt: now },
          $set: {
            transactionId: `${LONG.longTxnId}${suffix}`,
            stripeSessionId,
            stripePaymentIntentId: `pi_fake_${suffix}`,
            amount: order.amount,
            method: "stripe",
            status: "paid",
            updatedAt: now,
          },
        },
        { upsert: true },
      );
    }

    const reviews = db.collection("reviews");
    if (!(await reviews.findOne({ orderId: o4._id }))) {
      await reviews.insertOne({
        orderId: o4._id,
        reviewerId: buyerId,
        sellerId,
        listingId: l5._id,
        rating: 5,
        comment: LONG.longReviewComment,
        createdAt: now,
        updatedAt: now,
      });
    }
    if (!(await reviews.findOne({ orderId: o1._id }))) {
      await reviews.insertOne({
        orderId: o1._id,
        reviewerId: buyerId,
        sellerId,
        listingId: l1._id,
        rating: 4,
        comment: "Great phone, exactly as described. Battery lasts a full day easily.",
        createdAt: now,
        updatedAt: now,
      });
    }

    const applications = db.collection("sellerApplications");
    await applications.updateOne(
      { userId: pendingId },
      {
        $setOnInsert: { createdAt: now },
        $set: {
          businessName: LONG.pendingBusinessName,
          businessDescription: LONG.pendingBusinessDescription,
          status: "pending",
          source: "apply",
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    await applications.updateOne(
      { userId: sellerId },
      {
        $setOnInsert: { createdAt: now },
        $set: {
          businessName: LONG.sellerBusinessName,
          businessDescription: LONG.sellerBusinessDescription,
          status: "approved",
          source: "apply",
          reviewedBy: adminId,
          reviewedAt: now,
          updatedAt: now,
        },
      },
      { upsert: true },
    );
    await applications.updateOne(
      { userId: buyerId },
      {
        $setOnInsert: { createdAt: now },
        $set: { businessName: "Rejected Test Trader", status: "rejected", source: "apply", reviewedBy: adminId, reviewedAt: now, updatedAt: now },
      },
      { upsert: true },
    );

    const notifications = db.collection("notifications");
    const seedNotification = async (userId, type, message) => {
      if (!(await notifications.findOne({ userId, message: message.slice(0, 80) }))) {
        await notifications.insertOne({ userId, type, message, isRead: false, createdAt: now, updatedAt: now });
      }
    };
    await seedNotification(buyerId, "order_status", LONG.longNotification);
    await seedNotification(buyerId, "system", "Welcome to Bechedaw test data.");
    await seedNotification(sellerId, "new_order", "You have a new order for iPhone 12 Pro — 128GB, Pacific Blue.");
    await seedNotification(adminId, "system", "A seller application is waiting for review.");

    await users.updateOne({ _id: buyer._id }, { $set: { wishlist: [l4._id, l1._id] } });
    await users.updateOne({ _id: seller._id }, { $set: { wishlist: [l2._id] } });

    const ids = {
      listingId: String(l1._id),
      longListingId: String(l2._id),
      pendingListingId: String(l3._id),
      soldListingId: String(l4._id),
      categoryId: String(phones._id),
      deliveredOrderId: String(o4._id),
      shippedOrderId: String(o2._id),
      pendingOrderId: String(o3._id),
      sellerPurchaseOrderId: String(o5._id),
    };
    writeFileSync(new URL("./.seed-ids.json", import.meta.url), JSON.stringify(ids, null, 2));
    console.log(`Seed complete (host ${host}): 4 users, 2 categories, 6 listings, 5 orders, 3 payments, 2 reviews, 3 applications, 4 notifications.`);
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
