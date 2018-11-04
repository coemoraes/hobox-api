module.exports =  function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;

  db.collection('attribute').findOne({ owner: ownerId },function(err, result) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       return result && result.attributes? res.json(result.attributes): res.json([]);
    }
  });
};
