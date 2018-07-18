

//get list of sync-logs or specific by id
module.exports = async function(req, res){
  const db = req.db;
  const ownerId = req.decoded._id;
  let id = req.query.id? req.query.id: null;
  const limit = req.query.limit ? req.query.limit : 100;
  const currentPage = req.query.page ? parseInt(req.query.page) * limit - limit : 0;

  try{
    let query = {owner: ownerId };
    id ? query.id = id : null;
    let result = [];
    let count = await db.collection('synclog').find(query).countAsync( { applySkipLimit: true } );
    result = await db.collection('synclog').find(query).sort({ dateTime: -1 }).limit(limit).skip(currentPage).toArrayAsync();

    const pagesTotal =Math.ceil(count/limit);

    let response = {
      logs: result,
      pages: pagesTotal,
      page: currentPage,
      total: count
    }

    return res.send(response);

  }catch(err){
    console.log(err);
    res.status(400).send(err);
  }
};