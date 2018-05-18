
const meli = require('mercadolibre');
let Promise = require("bluebird");
const syncLog = require('../../../service/syncLog');

async function getMeli(req){
  const db = req.db;
  let mercadolivreCredentials = req.mercadolivreCredentials;
  const ownerId = req.decoded._id;
  let platform = await db.collection('plataform').findOneAsync({plataform: 'mercadolivre', owner: ownerId},  function(err, platform) {return platform;});
  let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, platform.settings.accessToken,platform.settings.refreshToken);
  Promise.promisifyAll(meliObject);
  return {
    meliObject: meliObject,
    platform: platform
  }
}

//syncronize products from mercado livre
module.exports = async function(req, res){
  const db = req.db;
  let mercadolivreCredentials = req.mercadolivreCredentials;
  const ownerId = req.decoded._id;
  let Meli = await getMeli(req);
  let meliObject = Meli.meliObject;
  let platform = Meli.platform;

  let sellerId = platform.settings.seller;
  const pageSize = 100;
  let itemsTotal = 100;
  for(let i=0; i<itemsTotal; i=i+pageSize){
    let items = await meliObject.getAsync(`/users/${sellerId}/items/search`,{limit: pageSize, offset:i});
    //console.log(items);
    itemsTotal = items.paging.total;
    items.results.map(async item => await getDetailsAboutItem(item));
  }

  async function getDetailsAboutItem(item){
    let itemCurrent = await meliObject.getAsync(`/items/${item}`,{});
    saveItem(itemCurrent);
  }

  function saveItem(item){
    db.collection('product').update(
      { owner: ownerId, sku: item.seller_custom_field },
      { $set: {"marketplaces.mercadolivre": item}},
      { upsert: false },
      function(err, item) {
        if(err){
          fs.createWriteStream('./logs/mercadolivre.log', {flags: 'a'}).
          write(new Date() +' error on update product of mercadolivre.product: '+  item.id+ '\n');
        }
        else
          return;
      }
    );
  }

};