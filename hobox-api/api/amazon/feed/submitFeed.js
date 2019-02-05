'use strict';

var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';

//var amazonMws = require('amazon-mws')(accessKey, accessSecret);
var amazonMws =  require('../../../service/amazon').mws;
var fse = require('fs-extra');
var xml2js = require('xml2js');

module.exports = (req, res) => {
    var obj = {
        Header: {
            DocumentVersion:'1.01',
            MerchantIdentifier:'XXXXXXXXXXXXXXX'
        },
        MessageType:'Product',
        Message:{
            MessageID:1,
            OperationType: 'Update',
            Product:{ 
                SKU: "451",
                Condition: "new",
                ItemPackageQuantity: 23,
                DescriptionData:{
                    Title:'Produto de teste',
                    Brand:'Marca teste',
                    Designer: 'moderno',
                    Description: 'longa descricao para o produto teste',
                    BulletPoint:'curta descricao do produto',
                    ItemDimensions : '30 30 30',
                    PackageDimensions: '40 40 40',
                    PackageWeight: '10',
                    SearchTerms:'teste',
                    UsedFor: 'usado para teste',
                },
                ProductData: 'CameraPhoto',
                FulfillmentLatency: 1
            }
        }

    };
 
    var builder = new xml2js.Builder({rootName: 'AmazonEnvelope'});
    var xml = builder.buildObject(obj);

    var FeedContent = fse.readFileSync('api/amazon/feed/file.txt', 'UTF-8');
    console.log(FeedContent);

    amazonMws.feeds.submit({
        'Version': '2009-01-01',
        'Action': 'SubmitFeed',
        'FeedType': '_POST_PRODUCT_DATA_',
        'FeedContent': FeedContent,
        'SellerId': 'A1OJQ1C2S6V5S4',
        'MWSAuthToken': 'amzn.mws.d8af40d1-e5f2-8de7-2e86-cd52482685f4'
    }, function (error, response) {
        if (error) {
            return res.json(error);

        }
        return res.json(response);
    });
};
