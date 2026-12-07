/*
  Warnings:

  - You are about to drop the column `musicbrainzId` on the `Artist` table. All the data in the column will be lost.
  - You are about to drop the column `musicbrainzId` on the `Track` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "Artist_musicbrainzId_key";

-- DropIndex
DROP INDEX "Track_musicbrainzId_key";

-- AlterTable
ALTER TABLE "Artist" DROP COLUMN "musicbrainzId";

-- AlterTable
ALTER TABLE "Track" DROP COLUMN "musicbrainzId";
