
const db = require('../db/');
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
registerLog = function (params){

    // first try to get user from user

    db.collection('synclog').insert(params);
}

module.exports = registerLog;
