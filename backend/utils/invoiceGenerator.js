const PDFDocument = require("pdfkit");
const { toRupees } = require("./billingUtils");

const generateInvoice = (bill, restaurant, items, res) => {
  const doc = new PDFDocument({
    size: "A4",
    margin: 40,
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="bill-${bill.id}.pdf"`
  );

  doc.pipe(res);

  doc.fontSize(24).text(restaurant.name, { align: "center" });
  doc.fontSize(12).text("Dining Bill", { align: "center" });

  doc.moveDown();

  doc.text(`Bill Number: ${bill.billNumber}`);
  doc.text(
    `Date: ${new Date(bill.generatedAt).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
    })}`
  );
  doc.text(`Table: ${bill.table?.tableNumber || bill.tableId}`);

  doc.moveDown();

  doc.fontSize(14).text("Order Items");
  doc.moveDown(0.5);

  items.forEach((item) => {
    doc.fontSize(11).text(`${item.name} x ${item.quantity}`);
    doc.text(`INR ${toRupees(item.lineTotalPaise)}`, { align: "right" });
    doc.moveDown(0.4);
  });

  doc.moveDown();

  doc.fontSize(11).text(`Subtotal: INR ${toRupees(bill.subtotal)}`);
  doc.text(`Tax: INR ${toRupees(bill.tax)}`);
  doc.text(`Discount: INR ${toRupees(bill.discount)}`);

  doc.moveDown();

  doc.fontSize(16).text(`Grand Total: INR ${toRupees(bill.grandTotal)}`);
  doc.fontSize(11).text(`Paid: INR ${toRupees(bill.paidAmount)}`);
  doc.text(`Remaining: INR ${toRupees(bill.remainingAmount)}`);
  doc.text(`Payment Status: ${bill.status}`);

  doc.moveDown(2);
  doc.text("Thank you for dining with us!", { align: "center" });

  doc.end();
};

module.exports = generateInvoice;
