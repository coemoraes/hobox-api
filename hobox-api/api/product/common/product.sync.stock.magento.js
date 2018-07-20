//const parser = require('../parser');
const magento = require('../../../service/magento');
//const helper = require('../helper');
const db = require('../../../service/db');
//const logger = require('../../../service/winston');

module.exports = async function(platform, cb){

  if(isAllowedReceiveStockFromMagento(platform)){
      const ownerId =  platform.owner;
      let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
      let productsIds = products.map(product =>  { return product.id; });
      magento(platform).xmlrpc.auto.catalog.product.stock.list(
          productsIds,
          function(err, result){
              if(!err && result)
                  updateStock(result, ownerId);
          }
      );
  }


  function isAllowedReceiveStockFromMagento(platform){
    return platform.syncConfig && platform.syncConfig.stock.receive.value;
  }

  function updateStock(result, ownerId){
      result.map(product => {
          db.collection('product').update(
              { id: product.id, owner: ownerId },
              {$set : { qty: product.qty }},
              {upsert: false},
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
