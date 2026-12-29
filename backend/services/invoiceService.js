import PDFDocument from "pdfkit";

/**
 * Generates an itemized, GST-compliant PDF Tax Invoice
 * Streams directly to the HTTP response stream.
 */
export function generateInvoicePdf(order, res) {
  const doc = new PDFDocument({ margin: 50, size: "A4" });

  // Stream PDF to HTTP response
  doc.pipe(res);

  const invoiceNumber = `INV-${new Date(order.createdAt || Date.now()).getFullYear()}-${String(order._id).slice(-6).toUpperCase()}`;
  const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  // 1. Header & Store Info
  doc
    .fontSize(20)
    .font("Helvetica-Bold")
    .text("TAX INVOICE", 50, 50, { align: "right" });

  doc
    .fontSize(16)
    .font("Helvetica-Bold")
    .text("MarketHub Store", 50, 50)
    .fontSize(9)
    .font("Helvetica")
    .text("100 Commerce Boulevard, Mumbai, MH - 400001", 50, 75)
    .text("GSTIN: 27AABCM1234F1Z8 | Email: support@markethub.local", 50, 88);

  doc.moveTo(50, 110).lineTo(545, 110).strokeColor("#e5e7eb").stroke();

  // 2. Invoice & Order Metadata
  doc
    .fontSize(10)
    .font("Helvetica-Bold")
    .text("Invoice Number:", 50, 125)
    .font("Helvetica")
    .text(invoiceNumber, 150, 125)
    .font("Helvetica-Bold")
    .text("Invoice Date:", 50, 140)
    .font("Helvetica")
    .text(orderDate, 150, 140)
    .font("Helvetica-Bold")
    .text("MarketHub Order:", 50, 155)
    .font("Helvetica")
    .text(String(order._id), 150, 155);

  doc
    .font("Helvetica-Bold")
    .text("Payment Method:", 330, 125)
    .font("Helvetica")
    .text(order.paymentMethod || "COD", 440, 125)
    .font("Helvetica-Bold")
    .text("Payment Status:", 330, 140)
    .font("Helvetica")
    .text(order.paymentStatus || "Pending", 440, 140)
    .font("Helvetica-Bold")
    .text("Order Status:", 330, 155)
    .font("Helvetica")
    .text(order.status || "Received", 440, 155);

  doc.moveTo(50, 175).lineTo(545, 175).strokeColor("#e5e7eb").stroke();

  // 3. Customer Billing & Delivery Info
  doc
    .fontSize(11)
    .font("Helvetica-Bold")
    .text("Billed & Delivered To:", 50, 190)
    .font("Helvetica")
    .fontSize(9)
    .text(order.name, 50, 207)
    .text(order.address, 50, 220)
    .text(`${order.city}, ${order.state} - ${order.pincode}`, 50, 233)
    .text(`Phone: ${order.phone} | Email: ${order.email}`, 50, 246);

  // 4. Line Items Table Header
  const tableTop = 275;
  doc
    .rect(50, tableTop, 495, 22)
    .fillColor("#f3f4f6")
    .fill();

  doc
    .fillColor("#111827")
    .fontSize(9)
    .font("Helvetica-Bold")
    .text("#", 55, tableTop + 6)
    .text("Item Description", 80, tableTop + 6)
    .text("Qty", 340, tableTop + 6, { width: 40, align: "center" })
    .text("Unit Price", 390, tableTop + 6, { width: 70, align: "right" })
    .text("Amount", 470, tableTop + 6, { width: 70, align: "right" });

  let rowTop = tableTop + 25;
  const items = Array.isArray(order.items) ? order.items : [];

  items.forEach((item, index) => {
    const lineTotal = Number(item.price) * Number(item.quantity);

    doc
      .fontSize(9)
      .font("Helvetica")
      .text(String(index + 1), 55, rowTop)
      .text(item.name, 80, rowTop, { width: 250 })
      .text(String(item.quantity), 340, rowTop, { width: 40, align: "center" })
      .text(`Rs ${Number(item.price).toFixed(2)}`, 390, rowTop, { width: 70, align: "right" })
      .text(`Rs ${lineTotal.toFixed(2)}`, 470, rowTop, { width: 70, align: "right" });

    rowTop += 20;
  });

  doc.moveTo(50, rowTop).lineTo(545, rowTop).strokeColor("#e5e7eb").stroke();
  rowTop += 10;

  // 5. Total Calculations & Tax Breakdown
  const rightColumn = 350;
  const valColumn = 470;

  doc
    .fontSize(9)
    .font("Helvetica")
    .text("Subtotal:", rightColumn, rowTop)
    .text(`Rs ${Number(order.subtotal || 0).toFixed(2)}`, valColumn, rowTop, { align: "right" });

  if (order.discount > 0) {
    rowTop += 15;
    doc
      .text(`Discount (${order.couponCode || "Coupon"}):`, rightColumn, rowTop)
      .text(`-Rs ${Number(order.discount).toFixed(2)}`, valColumn, rowTop, { align: "right" });
  }

  rowTop += 15;
  doc
    .text("Delivery Charges:", rightColumn, rowTop)
    .text(`Rs ${Number(order.delivery || 0).toFixed(2)}`, valColumn, rowTop, { align: "right" });

  rowTop += 18;
  doc
    .rect(rightColumn - 10, rowTop - 4, 205, 24)
    .fillColor("#f3f4f6")
    .fill();

  doc
    .fillColor("#111827")
    .fontSize(11)
    .font("Helvetica-Bold")
    .text("Grand Total:", rightColumn, rowTop + 2)
    .text(`Rs ${Number(order.total || 0).toFixed(2)}`, valColumn, rowTop + 2, { align: "right" });

  rowTop += 50;

  // 6. Signatory Footer
  doc
    .fontSize(8)
    .font("Helvetica")
    .text("Thank you for shopping with MarketHub!", 50, rowTop)
    .text("This is a computer-generated tax invoice and requires no physical signature.", 50, rowTop + 12);

  doc.end();
}

