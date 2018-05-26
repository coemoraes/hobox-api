var express = require('express');
var path = require('path');
var favicon = require('serve-favicon');
var logger = require('morgan');
var fs = require('fs');
var cookieParser = require('cookie-parser');
var bodyParser = require('body-parser');
const swaggerSpec = require('./service/swagger');
const mercadolivreCredentials =  require('./service/mercadolivre').credentials;

//routes
const auth = require('./api/auth');
const product_mercadolivre = require('./api/product_mercadolivre');
const products = require('./api/product');
const platforms = require('./api/platform');
const orders = require('./api/order');
const categories = require('./api/category');
const users = require('./api/user');
const index = require('./api/');
const attributes = require('./api/attribute');
const sync = require('./api/sync');
const order_mercadolivre = require('./api/order_mecadolivre');
const platform_mercadolivre = require('./api/platform_mercadolivre');
const attribute_mercadolivre = require('./api/attribute_mercadolivre');
const category_mercadolivre = require('./api/category_mercadolivre');



const { createLogger, format, transports } = require('winston');

// Database
var db = require('./service/db');
require('winston-mongodb').MongoDB;

// Ignore log messages if the have { private: true }
/* const isSecret = /super secret/;
const filterSecret = format((info, opts) => {
  info.message = info.message.replace(isSecret, 'su*** se****');
  return info;
}); */

const teste = createLogger({
    format: format.combine(
    //filterSecret(),
    format.json()
  ),
 transports: [new transports.Console(),
    new transports.MongoDB({db:'mongodb://localhost:27017/api_hub'})]
});

 teste.log({
  level: 'error',
  message: 'Public error to share',
  meta:['test','rogeres']
});

var app = express();

//agenda
/* agenda.define('getOrdersFromMercadoLivre', function(job, done) {
  cronJobs.getOrderFromMlScheduled(db, mercadolivreCredentials);
  done();
});

agenda.on('ready', function() {
  agenda.every('15 minute', 'getOrdersFromMercadoLivre',{variable:'teste'});
  agenda.start();
});
 */
/* agenda.define('hello', (o) => {
  let data = o.attrs.data;
  console.log('Hello, World!',data.variable);
  //process.exit(0);
});
agenda.on('ready', function() {
  agenda.every('2 minutes', 'hello',{variable:'teste'});
  agenda.start();
});

agenda.define('sendOrdersToMagento', function(job, done) {
  cronJobs.sendOrderToMagento(db);
  done();
});

agenda.on('ready', function() {
  agenda.every('15 minutes', 'sendOrdersToMagento',{variable:'teste'});
  agenda.start();
});

agenda.define('updateStock', function(job, done) {
  cronJobs.syncStock(db);
  done();
});

agenda.on('ready', function() {
  agenda.every('15 minutes', 'updateStock',{variable:'teste'});
  agenda.start();
});

agenda.define('updateProduct', function(job, done) {
  cronJobs.syncProductsMagento(db);
  done();
});

agenda.on('ready', function() {
  agenda.every('20 minutes', 'updateProduct',{variable:'teste'});
  agenda.start();
}); */

//app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');
app.set('superNode-auth','GROWINGup');

// uncomment after placing your favicon in /public
//app.use(favicon(path.join(__dirname, 'public', 'favicon.ico')));

//create log for all requests
app.use(logger('common', {
    stream: fs.createWriteStream('./logs/access.log', {flags: 'a'})
}));

app.use(logger('dev'));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// DB torna-se acessível
app.use(function(req,res,next){
  req.db = db;
  req.mercadolivreCredentials = mercadolivreCredentials;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, PUT');
  res.setHeader('Access-Control-Allow-Headers', 'x-access-token, X-Requested-With,content-type, authorization');
  next();
});

//define routes
app.use('/', index);
app.use('/login/', auth);

app.get('/swagger.json', function(req, res) {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
});

//check user is authenticated
require('./middleware/authenticated')(app);

app.use('/users/', users);
app.use('/products/',product_mercadolivre);
app.use('/products/', products);
app.use('/plataforms/', platforms);
app.use('/plataforms/', platform_mercadolivre);
app.use('/orders/',order_mercadolivre);
app.use('/orders/', orders);
app.use('/categories/mercadolivre/',category_mercadolivre);
app.use('/categories/', categories);
app.use('/attributes/mercadolivre/',attribute_mercadolivre);
app.use('/attributes/', attributes);
app.use('/sync-logs/', sync);


// catch 404 and forward to error handler
app.use(function(req, res, next) {
  var err = new Error('Not Found');
  err.status = 404;
  next(err);
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;