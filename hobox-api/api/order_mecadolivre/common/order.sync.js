const mercadolivre = require('../../../service/mercadolivre');
const syncLog = require('../../../service/syncLog');
const parser = require('../parser');
const data = require('../../../data');
const db = require('../../../service/db');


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
        console.log('cliente',ownerId,sellerId);
        if(ownerId){
            let _offset = 0;
            let total = 1;
            mappedOrderStatus = marketplace.mappedOrderStatus;
            await requestOrders(_offset, total);
        }
    }

    async function requestOrders(_offset, total){
        console.log('request Order Markt',ownerId, sellerId);

        meliObject.get(`orders/search/recent`,{seller : sellerId, offset:_offset, limit:50, sort :'date_desc'},
            async function(err, mlResult){
                if(err)
                    return cb('error dentro cb '+err,null);
                else{
                    console.log('result else',ownerId,sellerId);
                    if(mlResult.error){
                        return cb('error dentro cb '+mlResult.error,null);
                        console.log('result',ownerId,sellerId,mlResult);
                    }
                    else{
                        if(_offset == 0)
                            cb(null,'success');
                        console.log('works');
                        total = total < mlResult.paging.total ? mlResult.paging.total : total;
                        mlResult.results.forEach((order)=>mapOrder(order));
                        while(_offset < total && _offset < 1000){
                            _offset = _offset + 50;
                            console.log(_offset);
                            console.log('orders');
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
