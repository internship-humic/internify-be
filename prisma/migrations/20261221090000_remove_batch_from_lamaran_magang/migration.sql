/*
  Warnings:

  - You are about to drop the column `batch` on the `lamaran_magang` table. All the data in the column will be lost.
    Batch lamaran tetap bisa diketahui lewat `lowongan_magang`.`id_batch`.

*/
-- DropForeignKey
ALTER TABLE `lamaran_magang` DROP FOREIGN KEY `lamaran_magang_batch_foreign`;

-- DropIndex
DROP INDEX `lamaran_magang_batch_idx` ON `lamaran_magang`;

-- AlterTable
ALTER TABLE `lamaran_magang` DROP COLUMN `batch`;
