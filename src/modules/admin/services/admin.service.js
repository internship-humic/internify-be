const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const adminRepository = require('../repositories/admin.repository');
const { data, error } = require('../../../helpers/utils/wrapper');
const { BadRequestError, NotFoundError, ConflictError } = require('../../../helpers/error');

class AdminService {
  async createAdmin(adminData) {
    try {
      const { nama_depan, nama_belakang, email, password, role } = adminData;

      const existingAdmin = await adminRepository.findByEmail(email);

      if (existingAdmin) {
        return error(new BadRequestError('Email sudah terdaftar'));
      }

      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);

      const newAdminData = {
        nama_depan,
        nama_belakang,
        email,
        password: hashedPassword,
        role,
        signature: `${nama_depan}-${Date.now()}`,
      };

      await adminRepository.create(newAdminData);
      return data();
    } catch (err) {
      return error(err);
    }
  }

  async getAllAdmins() {
    try {
      const admins = await adminRepository.findAll();
      if (!admins || admins.length === 0) {
        return error(new NotFoundError('Tidak ada admin ditemukan'));
      }
      return data(admins);
    } catch (err) {
      return error(err);
    }
  }

  async getAdminById(id) {
    try {
      const admin = await adminRepository.findById(id);
      if (!admin) {
        return error(new NotFoundError('Admin tidak ditemukan'));
      }
      return data(admin);
    } catch (err) {
      return error(err);
    }
  }

  async getAdminByEmail(email) {
    try {
      const admin = await adminRepository.findByEmail(email);
      return data(admin);
    } catch (err) {
      return error(err);
    }
  }

  async verifyPassword(plainPassword, hashedPassword) {
    try {
      const isValid = await bcrypt.compare(plainPassword, hashedPassword);
      return data(isValid);
    } catch (err) {
      return error(err);
    }
  }

  async updateAdmin(id, adminData) {
    try {
      const adminResult = await this.getAdminById(id);
      if (adminResult.err) {
        return adminResult;
      }

      if (adminData.email) {
        const existingAdmin = await adminRepository.findByEmail(adminData.email);
        if (existingAdmin && existingAdmin.id !== id) {
          return error(new BadRequestError('Email sudah terdaftar'));
        }
      }

      await adminRepository.updateById(id, adminData);
      return data();
    } catch (err) {
      return error(err);
    }
  }

  async deleteAdmin(id) {
    try {
      const adminResult = await this.getAdminById(id);
      if (adminResult.err) {
        return adminResult;
      }

      await adminRepository.deleteById(id);
      return data();
    } catch (err) {
      return error(err);
    }
  }

  async createMentor(mentorData, file = null) {
    try {
      const existingAdmin = await adminRepository.findByEmail(mentorData.email);

      if (existingAdmin) {
        return error(new ConflictError('Email sudah terdaftar'));
      }

      const hashedPassword = await bcrypt.hash(mentorData.password, 10);
      const profilePicturePath = this.buildMentorProfilePicturePath(file);

      const newMentorData = {
        nama_depan: mentorData.nama_depan,
        nama_belakang: mentorData.nama_belakang,
        email: mentorData.email,
        password: hashedPassword,
        role: 'mentor',
        signature: mentorData.signature || `Mentor-${Date.now()}`,
        profile_picture: profilePicturePath,
        professional_bio: mentorData.professional_bio || null,
      };

      const mentor = await adminRepository.createMentor(newMentorData);

      return data(this.mapMentor(mentor));
    } catch (err) {
      return error(err);
    }
  }

  async getMentors() {
    try {
      const mentors = await adminRepository.findMentors();

      return data(mentors.map((mentor) => this.mapMentor(mentor)));
    } catch (err) {
      return error(err);
    }
  }

  async getMentorById(id) {
    try {
      const mentor = await adminRepository.findMentorById(id);

      if (!mentor) {
        return error(new NotFoundError('Mentor tidak ditemukan'));
      }

      return data(this.mapMentor(mentor));
    } catch (err) {
      return error(err);
    }
  }

  async updateMentor(id, mentorData, file = null) {
    try {
      const mentor = await adminRepository.findMentorById(id);

      if (!mentor) {
        return error(new NotFoundError('Mentor tidak ditemukan'));
      }

      if ((!mentorData || Object.keys(mentorData).length === 0) && !file) {
        return error(new BadRequestError('Minimal satu field atau foto profil harus dikirim untuk update mentor'));
      }

      const updateData = { ...mentorData };

      if (updateData.email && updateData.email !== mentor.email) {
        const existingAdmin = await adminRepository.findByEmail(updateData.email);

        if (existingAdmin && existingAdmin.id !== parseInt(id)) {
          return error(new ConflictError('Email sudah terdaftar'));
        }
      }

      if (updateData.password) {
        updateData.password = await bcrypt.hash(updateData.password, 10);
      }

      if (file) {
        updateData.profile_picture = this.buildMentorProfilePicturePath(file);
      }

      delete updateData.role;

      const updatedMentor = await adminRepository.updateMentorById(id, updateData);

      if (file) {
        this.deleteLocalMentorProfilePicture(mentor.profile_picture);
      }

      return data(this.mapMentor(updatedMentor));
    } catch (err) {
      return error(err);
    }
  }

  async deleteMentor(id) {
    try {
      const mentor = await adminRepository.findMentorById(id);

      if (!mentor) {
        return error(new NotFoundError('Mentor tidak ditemukan'));
      }

      const projectCount = await adminRepository.countProjectsByAdminId(id);

      if (projectCount > 0) {
        return error(
          new ConflictError('Mentor tidak dapat dihapus karena masih memiliki project')
        );
      }

      await adminRepository.deleteMentorById(id);

      this.deleteLocalMentorProfilePicture(mentor.profile_picture);

      return data(null);
    } catch (err) {
      return error(err);
    }
  }

  mapMentor(mentor) {
    if (!mentor) return null;

    return {
      id: mentor.id,
      nama_depan: mentor.nama_depan,
      nama_belakang: mentor.nama_belakang,
      full_name: `${mentor.nama_depan}${mentor.nama_belakang ? ` ${mentor.nama_belakang}` : ''}`,
      email: mentor.email,
      role: mentor.role,
      signature: mentor.signature || null,
      profile_picture: mentor.profile_picture || null,
      professional_bio: mentor.professional_bio || null,
      created_at: mentor.created_at,
      updated_at: mentor.updated_at,
    };
  }

  buildMentorProfilePicturePath(file) {
    if (!file) return null;

    return `/uploads/mentor-profiles/${file.filename}`;
  }

  deleteLocalMentorProfilePicture(filePath) {
    if (!filePath || typeof filePath !== 'string') {
      return;
    }

    if (!filePath.startsWith('/uploads/mentor-profiles/')) {
      return;
    }

    const filename = path.basename(filePath);
    const absolutePath = path.join(
      process.cwd(),
      'src',
      'uploads',
      'mentor-profiles',
      filename
    );

    if (fs.existsSync(absolutePath)) {
      fs.unlinkSync(absolutePath);
    }
  }
}

module.exports = new AdminService();
