"use strict";
const amazonConfig = require("../../config/amazon.json");

//var accessKey = process.env.AWS_ACCESS_KEY_ID || 'AKIAI27AKUF6ATNZDRCA';
//var accessSecret = process.env.AWS_SECRET_ACCESS_KEY || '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';

const accessKey = amazonConfig.production.AWS_ACCESS_KEY_ID;
const accessSecret = amazonConfig.production.AWS_SECRET_ACCESS_KEY;

const amazonMws = require("amazon-mws")(accessKey, accessSecret);

module.exports.keys = amazonConfig.production;
module.exports.mws = amazonMws;
