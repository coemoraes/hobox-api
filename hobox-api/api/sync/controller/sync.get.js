

//get list of sync-logs or specific by id
module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let id = req.query.id? req.query.id: null;
  let limit = 50;

  try{
    let query = {ownerId: ownerId };
    id ? query.id = id : null;
    let result = [];
    let count = await db.collection('synclog').find(query).count( { applySkipLimit: true } );
    result = await db.collection('synclog').find(query).sort({ dateTimeEnd: -1 }).toArrayAsync();

    let pages = count/limit
    result = {
      logs: result,
      pages: pages,
      page: 1
    }
    res.json(result);

  }catch(err){
    console.log(err);
    res.status(400).send(err);
  }
};