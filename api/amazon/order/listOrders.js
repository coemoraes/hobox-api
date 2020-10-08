'use strict';

var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';

// var amazonMws = require('amazon-mws')(accessKey, accessSecret);
var amazonMws =  require('../../../service/amazon').mws;


//var amazonMws = require('../../../lib/amazon-mws')(accessKey, accessSecret);

module.exports = (req, res) => {
    /* amazonMws.orders.search({
        'Version': '2013-09-01',
        'Action': 'ListOrders',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'MarketplaceId.Id.1': 'A2EUQ1WTGCTBG2',
        'LastUpdatedAfter': new Date(2018, 11, 24)
    }, function (error, response) {
        if (error) {
            return res.json(error);
            
        }
        return res.json(response);
    }); */
    /* amazonMws.sellers.search({
        'Version': '2011-07-01',
        'Action': 'ListMarketplaceParticipations',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4'
    }, function (error, response) {
        if (error) {
            return res.json(error);
        }
        return res.json(response);
    }); */

    amazonMws.fulfillmentInventory.search({
        'Version': '2010-10-01',
        'Action': 'ListInventorySupply',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'MarketplaceId': 'A2EUQ1WTGCTBG2',
        'QueryStartDateTime': new Date(2016, 11, 24)
    }, function (error, response) {
        if (error) {
            return res.json(error);
        }
        return res.json(response);
    });
};

//orderRequest();