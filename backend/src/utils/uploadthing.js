import { createUploadthing } from "uploadthing/express";
import { UploadThingError } from "uploadthing/server";
import jwt from "jsonwebtoken";

import { prisma } from "../config/database.js";
import {
  ONBOARDING_DOCUMENT_MAX_SIZE,
  isDocumentUploadable,
  isPhotoDocument,
  validateDocumentFile
} from "../services/onboardingService.js";

const f = createUploadthing();

export const uploadRouter = {
  resumeUploader: f({
    pdf: {
      maxFileSize: "4MB",
      maxFileCount: 1
    }
  })
    .middleware(async ({ req }) => {
      const authHeader = req.headers.authorization;

      if (!authHeader?.startsWith("Bearer ")) {
        throw new UploadThingError("Authentication required.");
      }

      try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "CANDIDATE") {
          throw new UploadThingError(
            "Only candidates can upload resumes."
          );
        }

        return {
          userId: decoded.id
        };
      } catch {
        throw new UploadThingError(
          "Invalid or expired authentication token."
        );
      }
    })
    .onUploadComplete(async ({ metadata, file }) => {
      console.log("Resume uploaded by:", metadata.userId);

      return {
        uploadedBy: metadata.userId,
        resumeUrl: file.ufsUrl
      };
    }),

  onboardingDocumentUploader: f({
    pdf: {
      maxFileSize: "4MB",
      maxFileCount: 1,
      contentDisposition: "inline"
    },
    image: {
      maxFileSize: "4MB",
      maxFileCount: 1,
      contentDisposition: "inline"
    }
  })
    .middleware(async ({ req, files }) => {
      const authHeader = req.headers.authorization;

      if (!authHeader?.startsWith("Bearer ")) {
        throw new UploadThingError("Authentication required.");
      }

      const documentId = req.headers["x-onboarding-document-id"];

      if (!documentId || typeof documentId !== "string") {
        throw new UploadThingError("Onboarding document is required.");
      }

      try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (decoded.role !== "CANDIDATE") {
          throw new UploadThingError(
            "Only candidates can upload onboarding documents."
          );
        }

        const document = await prisma.onboardingDocument.findUnique({
          where: { id: documentId },
          include: { onboarding: { include: { employee: true } } }
        });

        if (
          !document ||
          document.onboarding.employee.userId !== decoded.id ||
          !isDocumentUploadable(document)
        ) {
          throw new UploadThingError("Document is not available for upload.");
        }

        const file = files?.[0];

        if (!file) {
          throw new UploadThingError("No file was selected for upload.");
        }

        try {
          validateDocumentFile({
            name: document.name,
            fileName: file.name,
            mimeType: file.type,
            size: file.size
          });
        } catch (error) {
          throw new UploadThingError(error.message);
        }

        if (file.size > ONBOARDING_DOCUMENT_MAX_SIZE) {
          throw new UploadThingError("Document files must be 4MB or smaller.");
        }

        return {
          userId: decoded.id,
          documentId: document.id,
          documentName: document.name,
          photo: isPhotoDocument(document.name)
        };
      } catch (error) {
        if (error instanceof UploadThingError) throw error;

        throw new UploadThingError(
          "Invalid or expired authentication token."
        );
      }
    })
    .onUploadComplete(async ({ metadata, file }) => ({
      uploadedBy: metadata.userId,
      documentId: metadata.documentId,
      fileKey: file.key,
      fileName: file.name,
      fileUrl: file.ufsUrl || file.url,
      mimeType: file.type,
      size: file.size
    }))
};
