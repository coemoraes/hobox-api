var cron = require('cron');
const meli = require('mercadolibre');
var fs = require('fs');
const helper = require('../helpers');
let magento = require('../lib/magento.js');


exports.mercadolivreRefreshToken =  function(db, mercadolivreCredentials){

  return new cron.CronJob({
      cronTime: '0 */2 * * *',
      start: true,
      onTick: function() {
        db.collection('plataform').find({plataform: 'mercadolivre'}).toArray(
          function(err, plataforms) {
            if (err) {
                console.log(err);
            }else {
                plataforms.map(
                  function(plataform){
                    var meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
                    meliObject.refreshAccessToken(
                      function(err, result){
                        if(!err && result.refresh_token){
                          fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() + ' - ' + 'RefreshToken'+' - ' + plataform.settings.nickname + ' - '+ result.user_id + '\n');
                          updateAccessToken(db, plataform._id, result.refresh_token,result.access_token);
                        }
                        else
                          fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() + ' - ' + 'RefreshToken'+' - ' + plataform.settings.nickname + ' - '+ err.message + '\n');
                      });
                    }
                );
            }
          }
        );
      }
    });

    function updateAccessToken(db, plataformId, refreshToken, accessToken){
        console.log(plataformId,refreshToken, accessToken );
        db.collection('plataform').update(
          {_id: plataformId},
          {
            $set: {
              "settings.refreshToken": refreshToken,
              "settings.accessToken": accessToken
            }
          },
          function(err, result){
              if(err)
                  return fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error'+ '\n');
              else{
                  return  fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' saved'+ '\n');
              }
          }
        );
    };

};

//get and update stock from magento
//get data from marketplaces
//get products id from hobox
//get stock from magento
//save stock hobox
exports.syncStock = async function(db){

    let marketplaces =  await  db.collection('plataform').find({ plataform: 'magento'}).toArrayAsync();
    marketplaces.forEach(main);

    async function main(element){
        let ownerId =  element.owner;
        let products = await db.collection('product').find({ owner: ownerId }).toArrayAsync();
        let productsIds = products.map(product =>  { return product.id; });
        magento(helper.magento.getConfig(element)).xmlrpc.auto.catalog.product.stock.list(
            productsIds,
            function(err, result){
                if(!err && result)
                    updateStock(result, ownerId);
            }
        );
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

//sync products
exports.syncProductsMagento = async function(db){
    let marketplaces =  await  db.collection('plataform').find({ plataform: 'magento'}).toArrayAsync();
    marketplaces.forEach(main);
    async function main(element){
        let ownerId =  element.owner;
        magento(helper.magento.getConfig(element)).xmlrpc.auto.integrator.product.items('default', null, null,
            function(err, result){
                if(!err && result)
                    updateProducts(result, ownerId);
            }
        );
    }

    async function updateProducts(result, ownerId){
        const cat = await db.collection('category').findOneAsync({ owner: ownerId });
        const categories = cat.categories;
        console.log(categories);
        result.map(function(product){
            let categoriesCurrent = product.attributes.filter(obj=> helper.products.getValue('categories',obj)).map(obj => { return obj.value.replace(/\s/g,'').split(";"); } )[0]
            let filtered = [];
            if(categoriesCurrent){
              filtered = categories.filter(f => categoriesCurrent.includes(f.id));
            }
            const priceCurrent = parseFloat(product.attributes.filter(obj => helper.products.getValue('price',obj)).map(obj => { return obj.value } )[0]);

            product = {
              owner: ownerId,
              id: product.attributes.filter(obj => helper.products.getValue('product_id',obj))[0].value,
              sku: product.attributes.filter(obj => helper.products.getValue('sku',obj))[0].value,
              status: product.attributes.filter(obj => helper.products.getValue('status',obj))[0].value,
              name: product.attributes.filter(obj => helper.products.getValue('name',obj))[0].value,
              description: product.attributes.filter(obj => helper.products.getValue('description',obj))[0].value,
              weight: parseFloat(product.attributes.filter(obj => helper.products.getValue('weight',obj)).map(obj => { return obj.value } )[0]),
              images: product.image_urls,
              categories: filtered,
              attributes: product.attributes.filter(obj => helper.products.getAttributes(obj)),
              option_attributes: product.multiselect_attributes,
              price: !isNaN(priceCurrent) ? priceCurrent : 0
            };

            //save product
            db.collection('product').update(
                { id: product.id, owner: ownerId },
                { $set: product },
                { upsert: true },
                function(err, result){
                  if(err)
                      fs.createWriteStream('./logs/magento.log', {flags: 'a'}).
                      write(new Date() +' error on update/insert product from magento: '+  product.id+ '\n');
                  else{
                      return;
                  }
                }
            );
        });
    }
}


//get orders from mercado livre
exports.getOrderFromMlScheduled =  function(db, mercadolivreCredentials){
  var req= {};
  req.db = db;
  db.collection('plataform').find({ plataform: 'mercadolivre' }).toArray(
    function(err, result) {
        if (err) {
           console.log(err);
        }else {
          if(result.length > 0)
            result.map(
              function(result){
                req.ownerId = result.owner;
                req.meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, result.settings.accessToken, result.settings.refreshToken);
                req.seller = result.settings.seller;
                req.mappedOrderStatus = result.mappedOrderStatus;
                getOrdersML(req);
              }
            );
          else{
                console.log('There is not mercado livre platform registred')
            }
        }
    }
  );
};

let getOrdersML = function(req, _offset=0){
  let db = req.db;
  const sellerId = req.seller;
  const ownerId = req.ownerId;
  const currentPlataform = 'mercadolivre';

  req.meliObject.get('orders/search/',{seller : sellerId, offset:_offset, limit:50, sort :'date_desc' },
      function(err, result){
          if(err || result.status > 205){
              fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error get orders from api ml'+ '\n');
              if(result)
                  fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(result.message);
          }else{
              if(req.total < result.paging.total || !req.total)
                  req.total = result.paging.total;
              let orders = [];
              result.results.map(order=>
                  {
                      let customer = helper.mapping.getMercadoLivreCustomer(order.buyer);
                      if(order.shipping.id){
                          req.meliObject.get(`/shipments/${order.shipping.id}`,{},
                              function(err, ship){
                                  if(err)
                                      fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error get shipping from api ml'+ '\n');
                                  else{
                                      let statusMapped = null;
                                      statusMapped = helper.mapping.getMercadoLivreStatus(req.mappedOrderStatus,order.status,order.shipping.status);
                                      statusMapped = helper.mapping.hoboxStatus.filter(function(val){
                                          if(val.value == statusMapped)
                                                  return val;
                                      })[0];

                                      let currentAddress = helper.mapping.getMercadoLivreShippingAddress(ship.receiver_address);

                                      let current = {
                                              owner: ownerId,
                                              id: order.id,
                                              plataform: currentPlataform,
                                              status: statusMapped,
                                              dateCreated: new Date(order.date_created),
                                              shippingMethod: `${order.shipping.shipping_mode ? order.shipping.shipping_mode : ''} - ${order.shipping.shipping_option? order.shipping.shipping_option.name:''}`,
                                              shippingCost: order.shipping.shipping_option? order.shipping.shipping_option.cost:'',
                                              shippingAddress: currentAddress,
                                              billingAddress: currentAddress,
                                              tracking_number: ship.tracking_number,
                                              buyer: customer,
                                              orderItems: order.order_items,
                                              total: order.total_amount
                                      }
                                      saveOrder(req, current);
                                  }
                              }
                          );
                      }else{
                          let statusMapped = null;
                          statusMapped = helper.mapping.getMercadoLivreStatus(req.mappedOrderStatus,order.status,'');
                          statusMapped = helper.mapping.hoboxStatus.filter(function(val){
                              if(val.value == statusMapped)
                                  return val;
                          })[0];
                          let currentAddress = '';

                          let current = {
                              owner: ownerId,
                              plataform: currentPlataform,
                              id: order.id,
                              status: statusMapped,
                              dateCreated: new Date(order.date_created),
                              shippingMethod: order.shipping.shipping_mode,
                              shippingAddress: currentAddress,
                              billingAddress: currentAddress,
                              buyer: customer,
                              orderItems: order.order_items,
                              total: order.total_amount
                          }
                          saveOrder(req, current);
                      }
                  }
              );

              console.log(_offset,'oo',req.total);
              if(_offset<req.total && _offset<100){
                  _offset=_offset+50;
                  return getOrdersML(req,_offset);
              }
              else
                  return;
          }
      }
  );
};


let saveOrder = function(req, order){
  console.log(order.id);
  let db = req.db;
  const ownerId = req.ownerId;
  return db.collection('orders').update(
          { id: order.id, owner: ownerId },
          order,
          { upsert: true },
          function(err, result){
              if(err)
                  fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error save order: '+  order.id+ '\n');
              else
                  return;
          }
  );
};

