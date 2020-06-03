const Joi = require('joi');

const amazon = Joi.object().keys({
    sellerId: Joi.string().min(3).required(),
    accessKeyId: Joi.string().min(3).required(),
    secretKey: Joi.string().min(3).required()
  });

module.exports.amazon = amazon;