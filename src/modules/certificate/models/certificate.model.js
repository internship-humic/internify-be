const joi = require('joi');

const claimCertificateModel = joi.object().keys({
  id_project: joi.number().integer().required().messages({
    'number.base': 'Project ID harus berupa angka.',
    'number.integer': 'Project ID harus berupa bilangan bulat.',
    'any.required': 'Project ID wajib diisi.',
  }),
});

const generateCertificatesModel = joi.object().keys({
  id_project: joi.number().integer().required().messages({
    'number.base': 'Project ID harus berupa angka.',
    'number.integer': 'Project ID harus berupa bilangan bulat.',
    'any.required': 'Project ID wajib diisi.',
  }),
  id_users: joi.array().items(joi.number().integer()).min(1).required().messages({
    'array.base': 'Intern IDs harus berupa array.',
    'array.min': 'Pilih minimal satu intern.',
    'any.required': 'Intern IDs wajib diisi.',
  }),
});

module.exports = {
  claimCertificateModel,
  generateCertificatesModel,
};
