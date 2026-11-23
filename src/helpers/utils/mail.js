require('dotenv').config();
const {Resend} = require('resend');

if (!process.env.RESEND_API_KEY) {
  console.log('Error setup email: RESEND_API_KEY belum diatur di .env');
} else {
  console.log('Server siap mengirim email (Resend)');
}

const resend = new Resend(process.env.RESEND_API_KEY);

module.exports = resend;
