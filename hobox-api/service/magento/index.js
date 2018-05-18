var Promise = require("bluebird");
let magento = require('../../lib/magento');
Promise.promisifyAll(magento);
Object.keys(magento).forEach(function(key) {
    var value = magento[key];
    if (typeof value === "function") {
      Promise.promisifyAll(value);
      Promise.promisifyAll(value.prototype);
    }
  });

const getConfig = function(plataform){
  let config = {
      host:  plataform.settings.url,
      port: 443,
      xmlrpc_path: plataform.settings.url_api,
      login: plataform.settings.username,
      pass: plataform.settings.password
  }
  return config;
};

const magentoConfigured = function(marketplace){
  return magento(getConfig(marketplace))
};

module.exports = magentoConfigured;

