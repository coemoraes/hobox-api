module.exports =  function(req, res){
  let db = req.db;
  const ownerId = req.decoded._id;
  let id = req.params.id;

  db.collection('category').update(
    { owner: ownerId },
    { $pull: { categories: { id: id } } },
    { multi: false},
     function(err, result) {
      if(err){
        return res.status(400).send({
          message: err
        });
      }else{
        return res.json('ok');
      }
    }
  );
};