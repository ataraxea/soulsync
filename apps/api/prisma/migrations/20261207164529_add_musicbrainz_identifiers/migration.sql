/*
  Warnings:

  - A unique constraint covering the columns `[musicbrainzId]` on the table `Artist` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[musicbrainzId]` on the table `Track` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Artist" ADD COLUMN     "musicbrainzId" TEXT;

-- AlterTable
ALTER TABLE "Track" ADD COLUMN     "musicbrainzId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Artist_musicbrainzId_key" ON "Artist"("musicbrainzId");

-- CreateIndex
CREATE UNIQUE INDEX "Track_musicbrainzId_key" ON "Track"("musicbrainzId");
