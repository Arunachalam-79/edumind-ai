const PDFDocument = require("pdfkit");
const { uploadBuffer } = require("../middleware/upload");

const INK = "#101c36";
const GOLD = "#d98f1e";
const SOFT = "#3c4a68";

/**
 * Generates a certificate PDF in memory and uploads it to cloud storage
 * (or the local fallback), returning the resulting URL.
 */
async function generateCertificatePDF({ studentName, title, subtitle, dateStr }) {
  const doc = new PDFDocument({ layout: "landscape", size: "A4", margin: 0 });
  const chunks = [];

  doc.on("data", (chunk) => chunks.push(chunk));
  const donePromise = new Promise((resolve) => doc.on("end", resolve));

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  // Border
  doc.rect(24, 24, pageWidth - 48, pageHeight - 48).lineWidth(2).stroke(INK);
  doc.rect(34, 34, pageWidth - 68, pageHeight - 68).lineWidth(0.75).stroke(GOLD);

  doc
    .fontSize(12)
    .fillColor(GOLD)
    .font("Helvetica-Bold")
    .text("EDUMIND AI", 0, 70, { align: "center", characterSpacing: 3 });

  doc
    .fontSize(30)
    .fillColor(INK)
    .font("Helvetica-Bold")
    .text("Certificate of Achievement", 0, 110, { align: "center" });

  doc
    .fontSize(12)
    .fillColor(SOFT)
    .font("Helvetica")
    .text("This certifies that", 0, 175, { align: "center" });

  doc
    .fontSize(26)
    .fillColor(INK)
    .font("Helvetica-Bold")
    .text(studentName, 0, 200, { align: "center" });

  doc
    .fontSize(13)
    .fillColor(SOFT)
    .font("Helvetica")
    .text(title, 0, 245, { align: "center" });

  if (subtitle) {
    doc.fontSize(11).fillColor(SOFT).text(subtitle, 0, 270, { align: "center" });
  }

  doc
    .fontSize(10)
    .fillColor(SOFT)
    .text(`Issued on ${dateStr}`, 0, pageHeight - 90, { align: "center" });

  doc.end();
  await donePromise;

  const buffer = Buffer.concat(chunks);
  const filename = `certificate-${Date.now()}.pdf`;
  return uploadBuffer(buffer, filename, "application/pdf", "certificates");
}

module.exports = { generateCertificatePDF };
