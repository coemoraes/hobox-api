
const refreshToken = require('./platform.refreshToken');
const db = require('../../../service/db');
const agenda = require('../../../service/agenda');
const mercadolivreCredentials = require('../../../service/mercadolivre').credentials;

//define agenda
refreshToken(db,mercadolivreCredentials);