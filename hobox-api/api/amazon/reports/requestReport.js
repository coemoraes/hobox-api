'use strict';

var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';

var amazonMws = require('amazon-mws')(accessKey, accessSecret);

//var amazonMws = require('../../../lib/amazon-mws')(accessKey, accessSecret);
 /*  amazonMws.reports.submit({
        'Version': '2009-01-01',
        'Action': 'RequestReport',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'ReportType': '_GET_XML_BROWSE_TREE_DATA_',
        'ReportOptions':'BrowseNodeId=493964&MarketplaceId=A2Q3Y263D00KWC'
    } */
module.exports = (req, res) => {
    amazonMws.reports.submit({
        'Version': '2009-01-01',
        'Action': 'RequestReport',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'ReportType': '_GET_MERCHANT_LISTINGS_ALL_DATA_'
    }
    ,function (error, response) {
        if (error) {
            return res.json(error);
        }
        return res.json(response);
    });
};