var cron = require('cron');
const meli = require('mercadolibre');
var fs = require('fs');
const helper = require('../helpers');
let magento = require('../lib/magento.js');
const xml2js = require('xml2js');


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


exports.sendOrderToMagento = async function(db){
    let marketplaces =  await  db.collection('plataform').find({ plataform: 'magento'}).toArrayAsync();
    marketplaces.forEach(main);

    async function main(marketplace){
        const orders = await db.collection('orders').find({ owner: marketplace.owner,  $or: [ {sync: 'error'}, {sync: 'ns'} ] }).sort({id:-1}).toArrayAsync();
        orders.map( order => {
            console.log(order);
            if(order.shippingMethod!=null)
                setInterval( sendMagento(order, marketplace),3000);

        });
    }

    async function sendMagento(order, marketplace){
        let  formatedOrder = helper.magento.formatOrder(order);
        console.log(JSON.stringify(formatedOrder));
        var xmlValues = new xml2js.Builder({rootname : 'objects'});
        let convertedObjects = xmlValues.buildObject(formatedOrder);
        console.log(convertedObjects);
       await magento(helper.magento.getConfig(marketplace)).xmlrpc.auto.integrator.order.create(
           'default',
           JSON.stringify(formatedOrder),
           function(err, result){
               if(err)
                   throw console.log('err',err);
               else{
                   return setSyncOrder(result, order);
               }
           }
       );
    }


    function setSyncOrder(stateSync, order){
        const orderId = order._id;
        const currentStateSync = stateSync > 0 ? 'error' : 'ok';
        const currentMessage = stateSync > 0 ? stateSync : 'sent';
        return db.collection('orders').update({ id: orderId },
            { sync: currentStateSync,  $push: { logs: { dateCreated: new Date(), from:'hobox', to:'magento', message: currentMessage } }   },
            { upsert: false },
            function(err, result){
                if(err)
                   fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error save order: '+  order.id+ '\n');
                else
                   return ;
            }
        );
    }

}

//get orders from mercado livre
exports.getOrderFromMlScheduled =  async function(db, mercadolivreCredentials){

    try{
        let marketplaces = await db.collection('plataform').find({ plataform: 'mercadolivre' }).toArrayAsync();
        if(marketplaces.length > 0)
            marketplaces.forEach(result=> main(result));
    }catch(err){
        throw err;
    }

    async function main(marketplace){
        let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, marketplace.settings.accessToken, marketplace.settings.refreshToken);
        let mappedOrderStatus = marketplace.mappedOrderStatus;
        let sellerId = marketplace.settings.seller;
        let ownerId = marketplace.owner;
        let _offset = 0;
        let total = 1;
        await requestOrders(_offset, total);

        async function requestOrders(_offset, total){
           meliObject.get(`orders/search/recent`,{seller : sellerId, offset:_offset, limit:50, sort :'date_desc'},
                async function(err, mlResult){
                    if(err)
                        console.log(err);
                    else{
                        total = total < mlResult.paging.total ? mlResult.paging.total : total;
                        mlResult.results.forEach((order)=>mapOrder(order));
                        while(_offset < total && _offset < 1000){
                            _offset = _offset + 50;
                            console.log(_offset);
                            setInterval(requestOrders(_offset, total),2000);
                        }
                    }
                }
            );
        }

        async function saveOrder(order){
           const ownerId = order.owner;
            await db.collection('orders').update(
                    { id: order.id, owner: ownerId },
                    order,
                    { upsert: true },
                    function(err, result){
                        if(err)
                            console.log(err);
                    }
            );
        }

        async function mapOrder(order){
            let customer = helper.mapping.getMercadoLivreCustomer(order.buyer);
            let statusMapped = null;
            let current = {
                owner: ownerId,
                id: order.id,
                plataform: 'mercadolivre',
                dateCreated: new Date(order.date_created),
                dateUpdated: new Date(order.date_last_updated),
                dateClosed: new Date(order.date_closed),
                shippingMethod: 'A combinar',
                shippingCost: 0,
                tracking_number: '',
                buyer: customer,
                orderItems: order.order_items,
                total: order.total_amount
            };

            if(order.shipping.id){
               meliObject.get(`/shipments/${order.shipping.id}`,{},function(err, shipping){

                    if(shipping){
                        statusMapped = helper.mapping.getMercadoLivreStatus(mappedOrderStatus,order.status,order.shipping.status);
                        statusMapped = helper.mapping.hoboxStatus.filter((val)=>{ if(val.value == statusMapped) return val; })[0];
                        let currentAddress = helper.mapping.getMercadoLivreShippingAddress(shipping.receiver_address);
                        current.shippingAddress = currentAddress;
                        current.billingAddress = currentAddress;
                        current.status = statusMapped;
                        current.shippingMethod =  `${order.shipping.shipping_mode ? order.shipping.shipping_mode : ''} - ${order.shipping.shipping_option? order.shipping.shipping_option.name:''}`;
                        current.shippingCost = order.shipping.shipping_option? order.shipping.shipping_option.cost:'';
                        current.tracking_number = shipping.tracking_number;
                        saveOrder(current);
                    }
               });
            }else{
                statusMapped = helper.mapping.getMercadoLivreStatus(mappedOrderStatus,order.status);
                statusMapped = helper.mapping.hoboxStatus.filter((val)=>{ if(val.value == statusMapped) return val; })[0];
                saveOrder(current);
            }
        }
    }

};



