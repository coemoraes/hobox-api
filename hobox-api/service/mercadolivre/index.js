const meli = require('mercadolibre');
let Promise = require("bluebird");
const mercadolivreConfig = require('../../config/mercadolivre.json');

const mercadolivreCredentials = process.env && process.env.NODE_ENV=='production' ?(
      mercadolivreConfig.production
) : (
      mercadolivreConfig.development
);

async function getMeli(accessToken=null,refreshToken=null){
      let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret,accessToken,refreshToken);
      Promise.promisifyAll(meliObject);
      return meliObject;
  }
module.exports.credentials = mercadolivreCredentials;
module.exports.meli = getMeli;
