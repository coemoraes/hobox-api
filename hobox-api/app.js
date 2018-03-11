var express = require('express');
var path = require('path');
var favicon = require('serve-favicon');
var logger = require('morgan');
var fs = require('fs');
var cookieParser = require('cookie-parser');
var bodyParser = require('body-parser');
var jwt = require("jsonwebtoken");
var swaggerJSDoc = require('swagger-jsdoc');
const agenda = require('./controllers/agendaController');
const mercadolivreConfig = require('./config/mercadolivre.json');
let host = 'localhost:3000';
let protocol = 'https';

if(process.env && process.env && process.env.NODE_ENV=='production'){
    var mercadolivreCredentials = mercadolivreConfig.production;
    host = 'https://www.hobox.com.br:8080';

}else{
    var mercadolivreCredentials = mercadolivreConfig.development;
    protocol = 'http';
}


//controllers
var cronJobs = require('./controllers/cronjobController');
var ordersController = require('./controllers/ordersController');

//routes
var index = require('./routes/index');
var users = require('./routes/users');
var auth = require('./routes/auth');
var products = require('./routes/products');
var plataforms = require('./routes/plataforms');
var orders = require('./routes/orders');
let mapping = require('./routes/mapping');
var categories = require('./routes/categories');
var attributes = require('./routes/attributes');

// Database
var mongo = require('mongoskin');

//allow access mongodb async await
var Promise = require("bluebird");
Object.keys(mongo).forEach(function(key) {
  var value = mongo[key];
  if (typeof value === "function") {
    Promise.promisifyAll(value);
    Promise.promisifyAll(value.prototype);
  }
});
Promise.promisifyAll(mongo);

var db = mongo.db("mongodb://localhost:27017/api_hub", {native_parser:true});

var app = express();

//agenda
agenda.define('getOrdersFromMercadoLivre', function(job, done) {
  cronJobs.getOrderFromMlScheduled(db, mercadolivreCredentials);
  done();
});

agenda.on('ready', function() {
  agenda.every('15 minute', 'getOrdersFromMercadoLivre',{variable:'teste'});
  agenda.start();
});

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

// swagger definition
var swaggerDefinition = {
    info: {
      title: 'Hobox API',
      version: '1.0.0',
      description: 'Api para integração de marketplaces',
    },
    schemes: [
      protocol
     ],
    securityDefinitions: {
      token: {
        type: 'apiKey',
        name: 'token',
        in: 'header'
      }
    },
    security: [
      { token: [] }
    ],
    host: host,
    basePath: '/',
    servers: [
        {
          "url": "https://development.gigantic-server.com/v1",
          "description": "Development server"
        },
        {
          "url": "localhost:3000/v1",
          "description": "Staging server"
        },
        {
          "url": "https://api.gigantic-server.com/v1",
          "description": "Production server"
        }
    ]
  };

  // options for the swagger docs
  var options = {
    // import swaggerDefinitions
    swaggerDefinition: swaggerDefinition,
    // path to the API docs
    apis: ['./routes/*.js'],
  };

  // initialize swagger-jsdoc
  var swaggerSpec = swaggerJSDoc(options);
// view engine setup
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

//cronjobs instances
cronJobs.mercadolivreRefreshToken(db, mercadolivreCredentials);

//define routes
app.use('/login/', auth);

app.get('/swagger.json', function(req, res) {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
});


//check token
//if(process.env && process.env && process.env.NODE_ENV=='production'){
 app.use(function(req, res, next) {
    var token = req.body.token || req.query.token || req.headers['x-access-token'] || req.headers['token'];
        console.log(req.headers);
        if(token) {
            return jwt.verify(token, app.get('superNode-auth'), function(err, decoded) {
                if (err) {
                return res.status(401).json({ success: false, message: 'Falha ao tentar autenticar o token!' });
                } else {
                //se tudo correr bem, salver a requisição para o uso em outras rotas
                req.decoded = decoded;
                console.log('aqui - ',req.decoded);
                return next();
                }
            });
        }else {
            // se não tiver o token, retornar a mensagem
            return res.json({ success: false, message: 'Não há token!' });
        }
});
//}

app.use('/', index);
app.use('/users/', users);
app.use('/products/', products);
app.use('/plataforms/', plataforms);
app.use('/orders/', orders);
app.use('/mapping/', mapping);
app.use('/categories/', categories);
app.use('/attributes/', attributes);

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