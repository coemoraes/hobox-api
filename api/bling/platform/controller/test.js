const Api = require('../../service/api');

module.exports = async (req, res) => {

  const db = req.db;
  const ownerId = req.decoded._id;
  let platform = await db.collection('plataform').findOneAsync({plataform:'bling', owner: ownerId});
  return Api.test(platform.settings.apikey);
  
};