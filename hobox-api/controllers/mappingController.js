const helper = require('../helpers/index');
const fs = require('fs');

exports.getOrderStatusMagento = function(req, res){
    let db =  req.db;
    const _emailCurrent = req.decoded.email;
    const ownerId = req.decoded._id;    

    db.collection('plataform').findOne({owner: _emailCurrent, plataform:'magento'},  
        function(err,currentPlataform){
            if(err)
                console.log(err);
            else{
                let _config = helper.magento.setConfig(currentPlataform);
                console.log(_config);
                let magento = require('../lib/magento.js')(_config);
                magento.xmlrpc.auto.integrator.order.listStatus(function(err, status){
                    if(err){
                        console.log(err);
                    }else{
                        db.collection('ordersMagentoStatus').update({ owner: ownerId}, {owner: ownerId, status}, { upsert:true },
                            function(err, result){
                                if(err)
                                    console.log(err);
                                else
                                    return res.json(status);
                            }
                        );
                    }
                });
            }
        }
    );
};