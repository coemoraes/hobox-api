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
        ownerId = marketplace.owner;
        sellerId = marketplace.settings.seller;
        try{
            meliObject = await mercadolivre.meli(marketplace.settings.accessToken, marketplace.settings.refreshToken);
            if(ownerId){
                const _offset = 0;
                const total = 1;
                mappedOrderStatus = marketplace.mappedOrderStatus;
                await requestOrders(_offset, total);
            }
        }catch(err){
            logger.error({message: err, meta:{resource:'order', origin:'mercadolivre', destiny:'hobox',seller: sellerId, owner: ownerId, action: 'start sync orders from meli' } });
            syncLog.log({origin: 'meli',destiny:'hobox', resource:'order', status:'fail', owner: ownerId, message:'failed to get orders'})

        }
    }

    async function requestOrders(_offset, total){
        meliObject.get(`orders/search/recent`,{seller : sellerId, offset:_offset, limit:50, sort :'date_desc'},
            async function(err, mlResult){
                if(err){
                    logger.error({message: err, meta:{resource:'order', origin:'mercadolivre', destiny:'hobox',seller :sellerId, owner: ownerId, action:'meli.get.orders' } });
                    return cb('error dentro cb '+err,null);
                }
                else{
                    if(mlResult.error){
                        logger.warn({message: mlResult.error, meta:{resource:'order', origin:'mercadolivre', destiny:'hobox',seller: sellerId, owner: ownerId, action:'meli.get.orders' } });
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
            { $set: order },
            { upsert: true },
            (err, res) => handleResponse(err, res)
        );

        function handleResponse(err, res){
            if(err)
              logger.error({message: err,  meta:{resource:'order', origin:'meli', action:'save order on db', id: order.id, destiny:'hobox', owner: ownerId} });
            else{
                if(res.result.nModified > 0){
                  logger.info({message:'updated', meta:{resource:'order', origin:'meli', action:'updated', id: order.id, destiny:'hobox', owner: ownerId} } );
                  syncLog.log({origin: 'meli',destiny:'hobox',id: order.id, resource:'order', status:'success', owner: ownerId, message:'updated'})
                }else if(res.result.upserted){
                  logger.info({message:'created', meta:{resource:'order', origin:'meli', id: order.id, action:'created', destiny:'hobox', owner: ownerId} } );
                  syncLog.log({origin: 'meli',destiny:'hobox',id: order.id, resource:'order', status:'success', owner: ownerId, message:'created'})
                }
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
                logger.warn({message: err, meta:{resource:'order', origin:'mercadolivre', id: order.id, action:'getShipping', destiny:'hobox', owner: ownerId} });
            }
        }
       let current = parser.getOrderMapped(order,mappedOrderStatus,shipping);
       saveOrder(current);

    }

}
