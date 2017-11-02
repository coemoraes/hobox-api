exports.setMagento = function(req, res){
    let db = req.db;
    var fs = require("fs");
    let plataform = req.body.plataform;

    if(plataform.settings.url &&  plataform.settings.url_api && plataform.settings.username && plataform.settings.password){
      
        if(!plataform._id != null && db.collection('plataform').find( plataform=>{ plataform: 'magento' } ).count() > 0) {      
            return res.status(400).send({
                status:'not allowed',
                message: 'plataforma já cadastrada'
            });    
        }
        else{ 
            db.collection('plataform').save(plataform,  function(err, plataform) {
                if (err) {
                    return res.status(400).send({
                        message: err
                    });
                }
            });
            db.collection('plataform').findOne({plataform:'magento'}, 
                function(err, plataform) {
                    if (err) {
                        console.log(err);
                    }else {
                        if (plataform) {
                        let config = {
                            host:  plataform.settings.url,
                            port: "443",
                            xmlrpc_path: plataform.settings.url_api,
                            login: plataform.settings.username,
                            pass: plataform.settings.password
                        };
                        
                        fs.writeFile("./config.json",JSON.stringify(config) , (err) => {
                            if (err) {
                                console.error(err);
                                return;
                            };
                            console.log("File has been created");
                        });             
                        }
                        else{
                            console.log('There is not a plataform');
                        }
                    }
                }
            );
            res.json({status:'ok'});   
        }
    }else{
        res.status(400).send({
            status: 'fail',
            message: 'dados incompletos'
        });   
    }

  };

  exports.getMagento = function(req, res){
    let db = req.db;
    db.collection('plataform').findOne({_id: req.params.id}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send(plataform);
            }
        }
    );
  };

  exports.delPlataform = function(req, res){
    let db = req.db;
    db.collection('plataform').deleteOne({_id: req.params.id}, function(err, plataform) {
            if (err) {
                res.status(400).send(err);
            }else {
                res.status(200).send('ok');
            }
        }
    );
  };
  
  exports.list = function(req, res){
    let db = req.db;
    db.collection('plataform').find().toArray(function(err, plataforms) {
            if (err) {
                res.status(400).send(err);
            }else {
               let result =  plataforms.map( function(plataform){                    
                    return ({
                        _id: plataform._id,
                        url: plataform.settings.url,
                        plataform: plataform.plataform
                    });
                });
                res.status(200).send(result);
            }
        }
    );
  };