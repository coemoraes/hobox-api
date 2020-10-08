'use strict';
const logger = require('../../../service/winston');


var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';
const util = require('util');
var amazonMws = require('amazon-mws')(accessKey, accessSecret);

//var amazonMws = require('../../../lib/amazon-mws')(accessKey, accessSecret);

module.exports = (req, res) => {
    const idReport = req.params.id;
    console.log(idReport);

    amazonMws.reports.search({
        'Version': '2009-01-01',
        'Action': 'GetReport',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'ReportId': idReport

    }, function (error, response) {
        if(error)
        return res.json(error);

            //console.log(util.inspect(error, false, null, true /* enable colors */));
        else
            return res.json(response);

            //console.log(util.inspect(response, false, null, true /* enable colors */));
        //logger.info(response);
        //return;

        
    });
};