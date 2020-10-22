const Api = require("../../service/api");

module.exports = async function (req, res) {
  return Api.test();
};
