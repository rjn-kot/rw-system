/*
  Warnings:

  - You are about to drop the column `place` on the `StudentResult` table. All the data in the column will be lost.
  - You are about to drop the column `ratingPoints` on the `StudentResult` table. All the data in the column will be lost.
  - You are about to drop the column `place` on the `TeamResult` table. All the data in the column will be lost.
  - You are about to drop the column `ratingPoints` on the `TeamResult` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "StudentResult" DROP COLUMN "place",
DROP COLUMN "ratingPoints";

-- AlterTable
ALTER TABLE "TeamResult" DROP COLUMN "place",
DROP COLUMN "ratingPoints";
