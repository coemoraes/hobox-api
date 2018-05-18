const mercadolivreConfig = require('../../config/mercadolivre.json');

const mercadolivreCredentials = process.env && process.env.NODE_ENV=='production' ?(
      mercadolivreConfig.production
) : (
      mercadolivreConfig.development
);

module.exports.credentials = mercadolivreCredentials;

