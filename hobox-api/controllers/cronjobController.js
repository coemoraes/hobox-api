var cron = require('cron');
const meli = require('mercadolibre');
var fs = require('fs');
const helper = require('../helpers');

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
};


let updateAccessToken = function(db, plataformId, refreshToken, accessToken){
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