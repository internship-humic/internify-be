const prisma = require('../../../helpers/db/db_connection');
const { Prisma } = require('../../../generated/prisma')

class LamaranMagangRepository {
  async create(lamaranData) {
    return prisma.lamaranMagang.create({
      data: {
        ...lamaranData,
        created_at: new Date(),
        update_at: new Date(),
      },
    });
  }

  async findAll({ offset, limit, status, posisi, universitas, id_lowongan }) {
    const where = {};

    if (status) {
      where.status = status;
    }
    if (posisi) {
      where.lowongan_magang = { posisi: posisi };
    }
    if (universitas) {
      where.mahasiswa = { universitas: universitas };
    }
    if (id_lowongan) {
      where.id_lowongan_magang = id_lowongan;
    }

    const lamaranList = await prisma.lamaranMagang.findMany({
      skip: offset,
      take: limit,
      where,
      include: {
        mahasiswa: {
          select: { nama_depan: true, nama_belakang: true },
        },
        lowongan_magang: {
          select: {
            posisi: true,
            kelompok_peminatan: true,
            batch: {
              select: {
                id: true,
                batch_number: true,
                is_active: true,
              },
            },
          },
        },
      },
    });

    return lamaranList;
  }

  async countAllLamaran({ status, posisi, universitas }) {

    const where = {};

    if (status) {
      where.status = status;
    }
    if (posisi) {
      where.lowongan_magang = { posisi: posisi };
    }
    if (universitas) {
      where.mahasiswa = { universitas: universitas };
    }

    return prisma.lamaranMagang.count(
      { where }
    );
  }

  async findById(id_lamaran_magang) {
    return prisma.lamaranMagang.findUnique({
      where: { id: parseInt(id_lamaran_magang) },
      include: {
        mahasiswa: {
          select: {
            nama_depan: true,
            nama_belakang: true,
            email: true,
            kontak: true,
            jurusan: true,
            cv_path: true,
            portofolio_path: true,
            motivasi: true,
            relevant_skills: true,
            universitas: true,
            negara: true,
          },
        },
        lowongan_magang: {
          select: {
            posisi: true,
            batch: {
              select: {
                id: true,
                batch_number: true,
                is_active: true,
              },
            },
          },
        },
      },
    });
  }

  async findByMahasiswaAndLowongan(id_mahasiswa, id_lowongan_magang) {
    return prisma.lamaranMagang.findFirst({
      where: {
        id_mahasiswa: parseInt(id_mahasiswa),
        id_lowongan_magang: id_lowongan_magang,
      },
    });
  }

  async findAnyLamaranByMahasiswa(id_mahasiswa) {
    return prisma.lamaranMagang.findFirst({
      where: {
        id_mahasiswa: parseInt(id_mahasiswa),
      },
      include: {
        lowongan_magang: {
          select: {
            posisi: true,
          },
        },
      },
    });
  }

  async findDetailById(idLamaran) {
    return prisma.lamaranMagang.findUnique({
      where: { id: parseInt(idLamaran) },
      include: {
        mahasiswa: true,
        lowongan_magang: {
          include: {
            batch: {
              select: {
                id: true,
                batch_number: true,
                is_active: true,
              },
            },
          },
        },
      },
    });
  }

  async updateStatus(id_lamaran_magang, status) {
    return prisma.lamaranMagang.update({
      where: { id: parseInt(id_lamaran_magang) },
      data: {
        status,
        update_at: new Date(),
      },
    });
  }

  async deleteById(id) {
    return prisma.lamaranMagang.delete({
      where: { id: parseInt(id) },
    });
  }

  async findAllMahasiswaForCleanup() {
    return prisma.mahasiswa.findMany({
      select: {
        id: true,
        cv_path: true,
        portofolio_path: true,
      },
    });
  }

  async deleteAllLamaranMagang() {
    return prisma.$transaction(async (tx) => {
      const internUsers = await tx.user.findMany({
        where: {
          role: "intern",
          id_lamaran_magang: {
            not: null,
          },
        },
        select: {
          id: true,
          intern_position: true,
          intern_interest_group: true,
          lamaran_magang: {
            select: {
              lowongan_magang: {
                select: {
                  posisi: true,
                  kelompok_peminatan: true,
                },
              },
            },
          },
        },
      });

      for (const user of internUsers) {
        const lowongan = user.lamaran_magang?.lowongan_magang;

        await tx.user.update({
          where: {
            id: user.id,
          },
          data: {
            intern_position: user.intern_position || lowongan?.posisi || null,
            intern_interest_group:
              user.intern_interest_group || lowongan?.kelompok_peminatan || null,
          },
        });
      }

      const detachedUsers = await tx.user.updateMany({
        where: {
          OR: [
            {
              id_mahasiswa: {
                not: null,
              },
            },
            {
              id_lamaran_magang: {
                not: null,
              },
            },
          ],
        },
        data: {
          id_mahasiswa: null,
          id_lamaran_magang: null,
        },
      });

      const deletedLamaranMagang = await tx.lamaranMagang.deleteMany({});
      const deletedMahasiswa = await tx.mahasiswa.deleteMany({});

      const latestBatch = await tx.batch.findFirst({
        orderBy: {
          batch_number: "desc",
        },
      });

      const previousActiveBatch = await tx.batch.findFirst({
        where: {
          is_active: true,
        },
        orderBy: {
          batch_number: "desc",
        },
      });

      if (previousActiveBatch) {
        await tx.batch.update({
          where: {
            id: previousActiveBatch.id,
          },
          data: {
            is_active: false,
          },
        });
      }

      const newBatch = await tx.batch.create({
        data: {
          batch_number: latestBatch ? latestBatch.batch_number + 1 : 1,
          is_active: true,
        },
      });

      return {
        detached_users: detachedUsers.count,
        deleted_lamaran_magang: deletedLamaranMagang.count,
        deleted_mahasiswa: deletedMahasiswa.count,
        previous_active_batch: previousActiveBatch
          ? {
              id: previousActiveBatch.id,
              batch_number: previousActiveBatch.batch_number,
              is_active: false,
            }
          : null,
        new_active_batch: {
          id: newBatch.id,
          batch_number: newBatch.batch_number,
          is_active: newBatch.is_active,
        },
      };
    });
  }

  async getStatistics({ query }) {
    let where = {};

    if (query && query.batch) {
      where.lowongan_magang = { id_batch: parseInt(query.batch) };
    }

    const [total, diterima, ditolak, diproses] = await Promise.all([
      prisma.lamaranMagang.count({ where }),
      prisma.lamaranMagang.count({ where: { ...where, status: 'diterima' } }),
      prisma.lamaranMagang.count({ where: { ...where, status: 'ditolak' } }),
      prisma.lamaranMagang.count({ where: { ...where, status: 'diproses' } }),
    ]);

    return { total, diterima, ditolak, diproses };
  }

  async getStatisticsByPosition({ query }) {
    let where = {};

    if (query && query.batch) {
      // groupBy dengan filter relasi error di MySQL (kolom id ambigu), jadi filter lewat id lowongan
      const lowonganList = await prisma.lowonganMagang.findMany({
        where: { id_batch: parseInt(query.batch) },
        select: { id: true },
      });
      where.id_lowongan_magang = { in: lowonganList.map((lowongan) => lowongan.id) };
    }

    const data = await prisma.lamaranMagang.groupBy({
      by: ['id_lowongan_magang'],
      where,
      _count: {
        id: true,
      },
    });

    const positions = await Promise.all(
      data.map(async (item) => {
        const lowongan = await prisma.lowonganMagang.findUnique({
          where: { id: item.id_lowongan_magang },
          select: { posisi: true },
        });

        const [total, diterima, ditolak, diproses] = await Promise.all([
          prisma.lamaranMagang.count({
            where: { id_lowongan_magang: item.id_lowongan_magang },
          }),
          prisma.lamaranMagang.count({
            where: { id_lowongan_magang: item.id_lowongan_magang, status: 'diterima' },
          }),
          prisma.lamaranMagang.count({
            where: { id_lowongan_magang: item.id_lowongan_magang, status: 'ditolak' },
          }),
          prisma.lamaranMagang.count({
            where: { id_lowongan_magang: item.id_lowongan_magang, status: 'diproses' },
          }),
        ]);

        return {
          posisi: lowongan?.posisi || 'Tidak Diketahui',
          total,
          diterima,
          ditolak,
          diproses,
        };
      })
    );

    return positions;
  }

  async getStatisticsByCountry({ query }) {

    // Note : Menggunakan Raw Query karena Prisma ngga dukung join yang kompleks (lebih mudah juga :b)
    const whereClause = query.batch
      ? Prisma.sql`WHERE lo.id_batch = ${parseInt(query.batch)}`
      : Prisma.sql``;

    const data = await prisma.$queryRaw`
      SELECT
        m.negara,
        COUNT(*) as total,
        SUM(lm.status = 'diterima') as diterima,
        SUM(lm.status = 'ditolak') as ditolak,
        SUM(lm.status = 'diproses') as diproses
    FROM lamaran_magang lm
    JOIN mahasiswa m ON lm.id_mahasiswa = m.id
    JOIN lowongan_magang lo ON lm.id_lowongan_magang = lo.id
    ${whereClause}
    GROUP BY m.negara
    ORDER BY total DESC
`;

    return data.map((item) => ({
      negara: item.negara,
      total: Number(item.total),
      diterima: Number(item.diterima),
      ditolak: Number(item.ditolak),
      diproses: Number(item.diproses),
    }));
  }

  async getStatisticsByUniversity({ query }) {
    const whereClause = query.batch
      ? Prisma.sql`WHERE lo.id_batch = ${parseInt(query.batch)}`
      : Prisma.sql``;

    const data = await prisma.$queryRaw`
      SELECT
        m.universitas,
        COUNT(*) as total,
        SUM(lm.status = 'diterima') as diterima,
        SUM(lm.status = 'ditolak') as ditolak,
        SUM(lm.status = 'diproses') as diproses
    FROM lamaran_magang lm
    JOIN mahasiswa m ON lm.id_mahasiswa = m.id
    JOIN lowongan_magang lo ON lm.id_lowongan_magang = lo.id
    ${whereClause}
    GROUP BY m.universitas
    ORDER BY total DESC
`;

    return data.map((item) => ({
      universitas: item.universitas,
      total: Number(item.total),
      diterima: Number(item.diterima),
      ditolak: Number(item.ditolak),
      diproses: Number(item.diproses),
    }));
  }
}

module.exports = new LamaranMagangRepository();
