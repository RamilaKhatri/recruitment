BEGIN;
CREATE TYPE "OfferStatus_new" AS ENUM ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');
ALTER TABLE "public"."Offer" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Offer" ALTER COLUMN "status" TYPE "OfferStatus_new" USING ("status"::text::"OfferStatus_new");
ALTER TABLE "OfferStatusEvent" ALTER COLUMN "fromStatus" TYPE "OfferStatus_new" USING ("fromStatus"::text::"OfferStatus_new");
ALTER TABLE "OfferStatusEvent" ALTER COLUMN "toStatus" TYPE "OfferStatus_new" USING ("toStatus"::text::"OfferStatus_new");
ALTER TYPE "OfferStatus" RENAME TO "OfferStatus_old";
ALTER TYPE "OfferStatus_new" RENAME TO "OfferStatus";
DROP TYPE "public"."OfferStatus_old";
ALTER TABLE "Offer" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
COMMIT;

DROP INDEX "Offer_applicationId_idx";

ALTER TABLE "Offer" DROP COLUMN "offeredSalary",
ADD COLUMN     "benefits" TEXT,
ADD COLUMN     "candidateResponse" TEXT,
ADD COLUMN     "currency" TEXT NOT NULL DEFAULT 'NPR',
ADD COLUMN     "jobTitle" TEXT NOT NULL,
ADD COLUMN     "salary" DECIMAL(12,2) NOT NULL;

CREATE INDEX "Offer_applicationId_status_idx" ON "Offer"("applicationId", "status");
