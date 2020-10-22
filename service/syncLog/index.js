const db = require("../db/");
//const syncLog = db.collection('synclog');
/*
params={
    resource:'',
    message,
    platform,
    dateTimeInicial,
    dateTimeEnd,
    status,
    ownerId
};
 */

module.exports.log = registerLog = function (
  params = {
    resource,
    id,
    message,
    origin,
    destiny,
    status,
    owner,
    info,
  }
) {
  params.dateTime = new Date();
  db.collection("synclog").insert(params);
};
