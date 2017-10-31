exports.magento = function(req, res){
    let db = req.db;
    
    if(req.url &&  req.url_api && req.username && req.password){
        let plataform  = {
            _id = req._id,
            plataform : 'magento',
            setting = {
                url : req.url,
                url_api : req.url_api,
                username : req.username,
                password : req.password,
                store : req.store,
            }
        };        

        db.collection('plataform').save(plataform,  function(err, product) {
            if (err) {
            return res.status(400).send({
                message: err
            });
            }
            else {
                res.json({status:'ok'});   
            }
        });
    }else{
        res.status(400).send({
            status: 'fail',
            message: 'dados incompletos'
        });   
    }

  };
  