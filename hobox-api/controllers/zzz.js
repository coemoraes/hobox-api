const meli = require('mercadolibre');
var fs = require('fs');



var getOrdersML = function(req, res){
    let db = req.db;
    const sellerId = req.seller;
    db.collection('ordersMercadoLivre').drop();    
    req.meliObject.get('orders/search/',{seller : sellerId, offset:1 },
        function(err, result){
        if(err)
            res.json(err);
        else{
            
            req.total = result.paging.total/result.paging.limit;
            let i = 1;
            let j =0;
            result.results.map(order=>saveOrderMapped(req,order, j=j+1, i));
            //getOrdersMLPaged(req, i);return
        }
        }
    );
};

let saveOrderMapped = function(req, order, j, iLocal){
    let db = req.db;
    const ownerId = req.decoded._id;
    let total = req.total;
    console.log(j);
    console.log('seve',iLocal);
     db.collection('ordersMercadoLivre').save({
        owner: ownerId,
        id: order.id,
        status: order.status,
        dateCreated: order.date_created,
        shippingMethod: order.shipping.shipping_mode,
        shippingAddress: order.shipping.receiver_address,
        buyer: order.buyer,
        orderItems: order.order_items,
        totalAmount: order.total_amount           
    }, function(err, result){
        if(err)
            console.log(err);
       

        if(j==50){            
             return;
         }
         
    });
    if(iLocal==3)
        return 0;
    return getOrdersMLPaged(req, iLocal);
};

let getOrdersMLPaged = function(req, i){
    let db = req.db; 
    let total = req.total;
    const sellerId = req.seller;
    let iLocal = i + 1;
    console.log(iLocal,'aui');
    req.meliObject.get('orders/search/',{seller : sellerId, offset:iLocal },
        function(err, result){
            if(err)
            console.log(err);
            else{
                //console.log(result);
                let j = 0;
                //req.total = result.paging.total/result.paging.limit;
                result.results.map(order=>saveOrderMapped(req, order, j=j+1, iLocal));
                if(iLocal==3)
                    return;
                          
            }
        }
    );
    
    return;
};

//list orders
exports.listOrders = function(req, res){
    let db = req.db;
    let ownerId = req.decoded._id;
    const page = parseInt(req.params.page);
    const limit =  100;
    //console.log(page);
    db.collection('ordersMercadoLivre').find({ owner: ownerId, id:1104177649}).count(function(err, count){
        console.log(count,'a');
    });
    db.collection('ordersMercadoLivre').find({ owner: ownerId }).count(function(err, count){
        db.collection('ordersMercadoLivre').find({ owner: ownerId }).skip(page).limit(limit).toArray(function(err, orders){
            if(err)
               res.json(err);
            else{
                console.log(count,'count');
               let tpages = Math.ceil(count/limit);
               res.json({orders: orders, total: count, pages: tpages});
            }
        });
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

/* exports.getOrders =  function(req, res){
    let db = req.db;
    let mercadolivreCredentials = req.mercadolivreCredentials;
    const _emailCurrent = req.decoded.email;
    db.collection('plataform').findOne({plataform: 'mercadolivre', owner: _emailCurrent}, function(err, plataform) {
        if (err) {
            res.status(400).send(err);
        }else {
            let orders = [];
            let total = 0;
            let meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
            meliObject.get('orders/search/',{seller : 47979603, offset:1, sort: 'date_desc' },
              function(err, result){
                if(err)
                   res.json(err);
                else{
                    total = result.paging.total/result.paging.limit;
                    result.results.map(order=>orders.push(order));
                    console.log(total);
                    for(let i=2;i<100;i=i+1){
                        meliObject.get('orders/search/',{seller : 47979603, offset:i, sort: 'date_desc' },
                        function(err, result){
                            if(err)
                                res.json(err);
                            else{
                                result.results.map(order=>orders.push(order));
                                console.log(i);
                                if(i==total)
                                    return res.json(orders);
                                
                            }
                        }
                        );
                    }
                    
                }
              }
            );            
           
        }
      });
}; */


/* 
            let total = 0;

            let orders = [];


  meliObject = new meli.Meli(mercadolivreCredentials.clientId, mercadolivreCredentials.clientSecret, plataform.settings.accessToken,plataform.settings.refreshToken);
             meliObject.get('orders/search/',{seller : 47979603, offset:1, sort: 'date_desc' },
              function(err, result){
                if(err)
                   res.json(err);
                else{
                    total = result.paging.total/result.paging.limit;
                    result.results.map(order=>orders.push(order));
                                       
                }
              }
            );  
      for(let i=2;i<100;i=i+1){
        meliObject.get('orders/search/',{seller : 47979603, offset:i, sort: 'date_desc' },
            function(err, result){
            if(err)
                res.json(err);
            else{
                result.results.map(order=>orders.push(order));
                console.log(i, total);
            }
          }
        );
      } */