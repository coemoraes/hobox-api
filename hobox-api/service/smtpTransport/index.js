const hbs = require('nodemailer-express-handlebars'),
email = process.env.MAILER_EMAIL_ID || 'rogeres19@gmail.com',
pass = process.env.MAILER_PASSWORD || 'eushow19',
nodemailer = require('nodemailer')
path = require('path');

const smtpTransport = nodemailer.createTransport({
service: process.env.MAILER_SERVICE_PROVIDER || 'Gmail',
auth: {
  user: email,
  pass: pass
}
});


var handlebarsOptions = {
viewEngine: 'handlebars',
viewPath: path.resolve('./api/templates/'),
extName: '.html'
};

smtpTransport.use('compile', hbs(handlebarsOptions));

module.exports = smtpTransport;