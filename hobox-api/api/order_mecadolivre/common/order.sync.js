const mercadolivre = require('../../../service/mercadolivre');
const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const db = require('../../../service/db');
const logger = require('../../../service/winston');


//get orders from mercado livre
module.exports =  async (marketplace,cb) => {
    let meliObject;
    let sellerId;
    let ownerId;
    let mappedOrderStatus;

    main(marketplace);

    async function main(marketplace){
        meliObject = await mercadolivre.meli(marketplace.settings.accessToken, marketplace.settings.refreshToken);
        ownerId = marketplace.owner;
        sellerId = marketplace.settings.seller;
        if(ownerId){
            let _offset = 0;
            let total = 1;
            mappedOrderStatus = marketplace.mappedOrderStatus;
            await requestOrders(_offset, total);
        }
    }

    async function requestOrders(_offset, total){
        meliObject.get(`orders/search/recent`,{seller : sellerId, offset:_offset, limit:50, sort :'date_desc'},
            async function(err, mlResult){
                if(err){
                    logger.error({message: err, meta:{resource:'order', from:'mercadolivre', platform:'hobox',seller :sellerId, owner: ownerId } });
                    return cb('error dentro cb '+err,null);
                }
                else{
                    if(mlResult.error){
                        logger.error({message: mlResult.error, meta:{resource:'order', from:'mercadolivre', platform:'hobox',seller: sellerId, owner: ownerId } });
                        return cb('error dentro cb '+mlResult.error,null);
                    }
                    else{
                        if(_offset == 0)
                            cb(null,'success');
                        total = total < mlResult.paging.total ? mlResult.paging.total : total;
                        mlResult.results.forEach((order) => mapOrder(order) );
                        while(_offset < total && _offset < 1000){
                            _offset = _offset + 50;
                            setInterval(requestOrders(_offset, total),2000);
                        }
                    }
                }
        });
    }

    async function saveOrder(order){
        const ownerId = order.owner;
        db.collection('orders').update(
                { id: order.id, owner: ownerId },
                { $set: order},
                { upsert: true },
               (err, res)=>handleResponse(err, res)
        );

        function handleResponse(err, result){
            if(err)
              logger.error({message: err});
            else{
                if(result.nModifield > 0)
                  logger.info({message:'updated', meta:{resource:'order', from:'mercadolivre', action:'updated', id: order.id, platform:'hobox', owner: ownerId} } );
                else if(result.nUpsert > 0)
                  logger.info({message:'created', meta:{resource:'order', from:'mercadolivre', id: order.id, action:'created', platform:'hobox', owner: ownerId} } );
            }
        }

    }

    async function mapOrder(order){
        let shipping = undefined;
        order.owner = ownerId;
        if(order.shipping.id){
            try{
              shipping = await meliObject.getAsync(`/shipments/${order.shipping.id}`,{});
            }catch(err){
              console.log(err);
            }
        }
       let current = parser.getOrderMapped(order,mappedOrderStatus,shipping);
       saveOrder(current);

    }

}
