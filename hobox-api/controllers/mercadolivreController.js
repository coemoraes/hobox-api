const meli = require('mercadolibre');
var fs = require('fs');


var getOrdersML = function(req, res, _offset=0){
    let db = req.db;
    const sellerId = req.seller;
    const ownerId = req.decoded._id;    
    req.meliObject.get('orders/search/',{seller : sellerId, offset:_offset, limit:50, sort :'date_desc' },
        function(err, result){
            if(err)
                res.json(err);
            else{
                if(req.total<result.paging.total || !req.total)   
                    req.total = result.paging.total;
                let orders = [];
                result.results.map(order=>{ 
                    orders.push({
                        owner: ownerId,
                        id: order.id,
                        status: order.status,
                        dateCreated: order.date_created,
                        shippingMethod: order.shipping.shipping_mode,
                        shippingAddress: order.shipping.receiver_address,
                        buyer: order.buyer,
                        orderItems: order.order_items,
                        totalAmount: order.total_amount
                    })
                });
            saveOrderMapped(req,orders);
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

let saveOrderMapped = function(req, orders){
    let db = req.db;
    const ownerId = req.decoded._id;    
    return orders.forEach(order=>{
        db.collection('ordersMercadoLivre').save(order ,
            function(err, result){
                if(err)
                    console.log(err);
                else
                    return;
            }
        );
    });
};

//list orders
exports.listOrders = function(req, res){
    let db = req.db;
    let ownerId = req.decoded._id;
    const page = parseInt(req.params.page) * 100 - 100;
    console.log(page);
    const limit =  100;
    db.collection('ordersMercadoLivre').find({ owner: ownerId, id:1554056149}).count(function(err, count){
        console.log(count,'a');
    });
    db.collection('ordersMercadoLivre').find({ owner: ownerId }).count(function(err, count){
        db.collection('ordersMercadoLivre').find({ owner: ownerId }).sort({id:-1}).limit(limit).skip(page).toArray(
            function(err, orders){
                if(err)
                res.json(err);
                else{
                    console.log(count,'count');
                    let tpages = Math.ceil(count/limit);
                    res.json({orders: orders, total: count, pages: tpages});
                }
            }
        );
    });
};

//get a specific order
exports.getOrder = function(req, res){
    var ObjectID = require('mongodb').ObjectID;
    let db = req.db;
    let ownerId = req.decoded._id;
    db.collection('ordersMercadoLivre').findOne({_id: new ObjectID(req.params.id)},function(err, order){
        if(err)
           res.json(err);
        else{    
           res.json(order);
        }
    });   
};

//get orders from mercado livre
exports.getOrders = function(req, res){
    let db = req.db;
    let mercadolivreCredentials = req.mercadolivreCredentials;
    const _emailCurrent = req.decoded.email;
    db.collection('ordersMercadoLivre').drop();
    db.collection('plataform').findOne({plataform: 'mercadolivre', owner: _emailCurrent},  function(err, plataform) {
        if (err) {
            res.status(400).send(err);
        }else {
            req.meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
            req.seller = plataform.settings.seller;
            getOrdersML(req,res);
            res.json('processando...');            
        }
    });
};