const meli = require('mercadolibre');
const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const data = require('../../../data');


//get orders from mercado livre
module.exports =  async function(db, mercadolivreCredentials){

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
      if(ownerId)
        await requestOrders(_offset, total);

      async function requestOrders(_offset, total){
         meliObject.get(`orders/search/recent`,{seller : sellerId, offset:_offset, limit:50, sort :'date_desc'},
              async function(err, mlResult){
                  if(err)
                      console.log(err);
                  else{
                      if(mlResult.error)
                       console.log(mlResult);
                      else{
                            console.log('works');
                            total = total < mlResult.paging.total ? mlResult.paging.total : total;
                            mlResult.results.forEach((order)=>mapOrder(order));
                            while(_offset < total && _offset < 1000){
                                _offset = _offset + 50;
                                console.log(_offset);
                                setInterval(requestOrders(_offset, total),2000);
                            }
                        }
                   }
        });
      }

      async function saveOrder(order){
         const ownerId = order.owner;
          await db.collection('orders').update(
                  { id: order.id, owner: ownerId },
                  { $set: order},
                  { upsert: true },
                  function(err, result){
                      if(err)
                          console.log(err);
                  }
          );
      }

      async function mapOrder(order){
          let customer = parser.getMercadoLivreCustomer(order.buyer);
          let currentAddress = parser.getMercadoLivreShippingAddress(null, customer);
          let statusMapped = undefined;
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
              total: order.total_amount,
              shippingAddress : currentAddress,
              billingAddress : currentAddress
          };

          if(order.shipping.id){
             meliObject.get(`/shipments/${order.shipping.id}`,{},function(err, shipping){

                  if(shipping){
                      statusMapped = parser.getMercadoLivreStatus(mappedOrderStatus,order.status,order.shipping.status);
                      statusMapped = data.hoboxStatus.filter((val)=>{ if(val.value == statusMapped) return val; })[0];
                      let currentAddress = parser.getMercadoLivreShippingAddress(shipping.receiver_address, customer);
                      current.shippingAddress = currentAddress;
                      current.billingAddress = currentAddress;
                      current.status = statusMapped;
                      current.shippingMethod= `${shipping.mode ? shipping.mode : ''} - ${shipping.shipping_option? shipping.shipping_option.name:''}`,
                      current.shippingCost = shipping.shipping_option? shipping.shipping_option.cost:'';
                      current.tracking_number = shipping.tracking_number;
                      saveOrder(current);
                  }
             });
          }else{
              statusMapped = parser.getMercadoLivreStatus(mappedOrderStatus,order.status);
              statusMapped = data.hoboxStatus.filter((val)=>{ if(val.value == statusMapped) return val; })[0];
              current.status = statusMapped;
              saveOrder(current);
          }
      }
  }

};
