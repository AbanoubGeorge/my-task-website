-- DropIndex
DROP INDEX "DailyOverview_date_key";

-- CreateIndex
CREATE UNIQUE INDEX "DailyOverview_userId_date_key" ON "DailyOverview"("userId", "date");