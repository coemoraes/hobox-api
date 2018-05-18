
const meli = require('mercadolibre');
const fs = require('fs');
const parser = require('../parser');
const data = require('../../../data')

module.exports = function(req, res){
  let db = req.db;
  let mercadolivreCredentials = req.mercadolivreCredentials;
  const ownerId = req.decoded._id;
  db.collection('plataform').findOne(
      { plataform: 'mercadolivre', owner: ownerId },
      function(err, plataform) {
          if (err) {
              res.status(400).send(err);
          }else {
              if(plataform){
                  req.meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
                  req.seller = plataform.settings.seller;
                  req.mappedOrderStatus = plataform.mappedOrderStatus;
                  getOrdersML(req,res);
                  res.json('processando...');
              }else{
                  return res.status(400).send({message: 'There is not mercado livre platform registred '})
              }
          }
      }
  );
};

let getOrdersML = function(req, res, _offset=0){
  let db = req.db;
  const sellerId = req.seller;
  const ownerId = req.decoded._id;
  const currentPlataform = 'mercadolivre';

  req.meliObject.get('orders/search/recent',{seller : sellerId, offset:_offset, limit:50, sort :'date_desc' },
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
                      let customer = parser.getMercadoLivreCustomer(order.buyer);
                      if(order.shipping.id){
                          req.meliObject.get(`/shipments/${order.shipping.id}`,{},
                              function(err, ship){
                                  if(err)
                                      fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error get shipping from api ml'+ '\n');
                                  else{
                                      let statusMapped = null;
                                      statusMapped = parser.getMercadoLivreStatus(req.mappedOrderStatus,order.status,order.shipping.status);
                                      statusMapped = data.hoboxStatus.filter(function(val){
                                          if(val.value == statusMapped)
                                                  return val;
                                      })[0];

                                      let currentAddress = parser.getMercadoLivreShippingAddress(ship.receiver_address, customer);

                                      let current = {
                                              owner: ownerId,
                                              id: order.id,
                                              plataform: currentPlataform,
                                              status: statusMapped,
                                              dateCreated: new Date(order.date_created),
                                              dateUpdated: new Date(order.date_last_updated),
                                              dateClosed: new Date(order.date_closed),
                                              shippingMethod: `${ship.mode ? ship.mode : ''} - ${ship.shipping_option? ship.shipping_option.name:''}`,
                                              shippingCost: ship.shipping_option? ship.shipping_option.cost:'',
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
                          statusMapped = parser.getMercadoLivreStatus(req.mappedOrderStatus,order.status,'');
                          statusMapped = data.hoboxStatus.filter(function(val){
                              if(val.value == statusMapped)
                                  return val;
                          })[0];
                          let currentAddress = parser.getMercadoLivreShippingAddress(null, customer);

                          let current = {
                              owner: ownerId,
                              plataform: currentPlataform,
                              id: order.id,
                              status: statusMapped,
                              dateCreated: new Date(order.date_created),
                              dateUpdated: new Date(order.date_last_updated),
                              dateClosed: new Date(order.date_closed),
                              shippingMethod: 'A combinar',
                              shippingCost: 0,
                              tracking_number: '',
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
              if(_offset<req.total){
                  _offset=_offset+50;
                  return getOrdersML(req,res,_offset);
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
  const ownerId = req.decoded._id;
  return db.collection('orders').update(
          { id: order.id, owner: ownerId },
          {$set: order},
          { upsert: true },
          function(err, result){
              if(err)
                  fs.createWriteStream('./logs/ml.log', {flags: 'a'}).write(new Date() +' error save order: '+  order.id+ '\n');
              else
                  return;
          }
  );
};

