import express from "express";
import multer from "multer";
import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";

import {
  extractInvoice,
} from "../services/invoiceExtractor.js";

import {
  processInvoice,
} from "../services/invoiceProcessingService.js";

const router = express.Router();

// Configure file uploads
const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 1,
    fields: 1,
    fieldSize: 50000,
  },
});

const allowedTypes = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Shared invoice request handler
const handleInvoice = (shouldProcess) => {
  return async (req, res) => {
    let phase = "extraction";

    try {
      let file = req.file;

      const text =
        typeof req.body?.text === "string"
          ? req.body.text.trim()
          : "";

      // Validate input
      if (!file && !text) {
        return res.status(400).json({
          success: false,

          message:
            "Please upload an invoice or enter invoice text",
        });
      }

      if (file && text) {
        return res.status(400).json({
          success: false,

          message:
            "Provide either a file or invoice text",
        });
      }

      if (text.length > 50000) {
        return res.status(400).json({
          success: false,

          message: "Invoice text is too long",
        });
      }

      // Verify actual uploaded file type
      if (file) {
        let detectedType;

        try {
          detectedType = await fileTypeFromBuffer(
            file.buffer
          );

        } catch {
          detectedType = null;
        }

        if (
          !detectedType ||
          !allowedTypes.includes(detectedType.mime)
        ) {
          return res.status(400).json({
            success: false,

            message:
              "Only PDF, JPG, PNG and WEBP files are allowed",
          });
        }

        file = {
          ...file,
          mimetype: detectedType.mime,
        };
      }

      // Generate secure file hash
      const fileHash = createHash("sha256")
        .update(file ? file.buffer : text)
        .digest("hex");

      // Extract invoice information using Gemini
      const extractedData = await extractInvoice({
        file,
        text,
      });

      if (!extractedData.isInvoice) {
        return res.status(422).json({
          success: false,

          message:
            "The provided document does not appear to be an invoice",
        });
      }

      // Check extraction completeness
      const needsReview =
        !extractedData.invoiceNumber ||
        !extractedData.purchaseOrderId ||
        !extractedData.supplierName ||
        !Number.isFinite(extractedData.amount) ||
        extractedData.amount <= 0 ||
        extractedData.currency !== "INR" ||
        (
          !extractedData.upiId &&
          !(
            extractedData.bankAccount &&
            extractedData.ifscCode
          )
        ) ||
        extractedData.uncertainFields.length > 0;

      // Extraction-only request
      if (!shouldProcess) {

        return res.status(200).json({
          success: true,

          message: "Invoice extracted successfully",

          invoice: extractedData,

          fileHash,

          needsReview,
        });
      }

      // Autonomous processing request
      phase = "processing";

      const processingResult = await processInvoice(
        extractedData,
        fileHash
      );

      return res.status(201).json({
        success: true,

        message: "Invoice processed successfully",

        invoice: extractedData,

        fileHash,

        needsReview:
          needsReview ||
          processingResult.status === "HELD",

        invoiceId: processingResult.invoiceId,

        status: processingResult.status,

        validationResult:
          processingResult.validationResult,

        approvalId:
          processingResult.approvalId,

        payment:
          processingResult.payment,
      });

    } catch (error) {

      console.error(
        `Invoice ${phase} error:`,
        error.message
      );

      res.status(
        phase === "processing" ? 500 : 502
      ).json({
        success: false,

        message:
          phase === "processing"
            ? "Failed to process invoice"
            : "Failed to extract invoice information",
      });

    }
  };
};

// Extract invoice without payment processing
router.post(
  "/extract",
  upload.single("invoice"),
  handleInvoice(false)
);

// Extract and autonomously process invoice
router.post(
  "/process",
  upload.single("invoice"),
  handleInvoice(true)
);

// Handle file upload errors
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {

    return res.status(400).json({
      success: false,

      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File size must not exceed 10 MB"
          : "Invalid file upload",
    });

  }

  next(error);
});

export default router;