
module.exports = async function(req, res){
    const db = req.db;
    const ownerId = req.decoded._id;

    const plataform = {
        owner: ownerId,
        plataform: req.body.plataform.plataform,
        settings: req.body.plataform.settings
    };

    try{
        let result = await db.collection('plataform').updateOneAsync(
        { owner: ownerId, plataform:'bling' },
        { $set: plataform },
        { upsert: true }
        );
        if(result.result.upserted){
            setSyncConfigDefault(result.result.upserted[0]._id);
        }
        return res.json({message:'dados salvos'});
    }catch(err){
        res.status(400).send({message: err.message});
    }

};

function setSyncConfigDefault(_idPlatform){
  common.setSyncConfig(_idPlatform, data.syncConfigDefault);

}

