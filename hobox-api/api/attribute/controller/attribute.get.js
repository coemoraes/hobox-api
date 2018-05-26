module.exports =  function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;

  db.collection('attribute').find({ owner: ownerId }).toArray(function(err, items) {
    if(err){
      return res.status(400).send({
        message: err
      });
    }
    else{
       return res.json(items);
    }
  });
};
