
import { createUploadthing } from "uploadthing/express";
import { UploadThingError } from "uploadthing/server";
import jwt from "jsonwebtoken";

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

        const decoded = jwt.verify(
          token,
          process.env.JWT_SECRET
        );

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
    })
};
