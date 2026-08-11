-- AlterTable
ALTER TABLE "Poll" ADD COLUMN     "audience" JSONB,
ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "shareCode" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'approved';

-- CreateIndex
CREATE UNIQUE INDEX "Poll_shareCode_key" ON "Poll"("shareCode");

-- AddForeignKey
ALTER TABLE "Poll" ADD CONSTRAINT "Poll_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

