var fs = require('fs');
const parser = require('../parser');
var Promise = require("bluebird");
let magento = require('../../../lib/magento');

Promise.promisifyAll(magento);
Object.keys(magento).forEach(function(key) {
    var value = magento[key];
    if (typeof value === "function") {
      Promise.promisifyAll(value);
      Promise.promisifyAll(value.prototype);
    }
});

module.exports = async function(db){

  let marketplaces =  await  db.collection('plataform').find({ plataform: 'magento'}).toArrayAsync();
  marketplaces.forEach(main);

  async function main(platform){
    if(isAllowedReceiveStockFromMagento(platform)){
        let ownerId =  platform.owner;
        let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
        let productsIds = products.map(product =>  { return product.id; });
        magento(parser.magento.getConfig(platform)).xmlrpc.auto.catalog.product.stock.list(
            productsIds,
            function(err, result){
                if(!err && result)
                    updateStock(result, ownerId);
            }
        );
    }
  }

  function isAllowedReceiveStockFromMagento(platform){
    return platform.syncConfig && platform.syncConfig.stock.receive.value;
  }

  function updateStock(result, ownerId){
      result.map(product => {
          db.collection('product').update(
              { id: product.id, owner: ownerId },
              {$set : { qty: product.qty }},
              {upsert:false},
              function(err, result){
                  if(err)
                      fs.createWriteStream('./logs/magento.log', {flags: 'a'}).
                      write(new Date() +' error on update stock of the product: '+  productId+ '\n');
                  else{
                      return;
                  }
              }
          );
      });
  }

}
