'use strict';

var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';

var amazonMws = require('amazon-mws')(accessKey, accessSecret);

module.exports = (req, res) => {

    amazonMws.products.search({
        'Version': '2011-10-01',
        'Action': 'GetMatchingProduct',
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4',
        'MarketplaceId': 'A2Q3Y263D00KWC',
        'ASINList.ASIN.1': 'B07D3CNB83'
        }, function (error, response) {
        if (error) {
            return res.json(error);

        }
        return res.json(response);
    });
};
