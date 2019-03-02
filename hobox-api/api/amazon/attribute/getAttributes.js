var fs = require('fs');
const xml2js = require('xml2js');
var parser = new xml2js.Parser();
//var util = require('util');
let Promise = require("bluebird");

Promise.promisifyAll(fs);
Promise.promisifyAll(parser);

const getListAttributes = (jsonContent) => {
  let baseNode = jsonContent["xsd:schema"][ "xsd:element"][0]["xsd:complexType"][0]["xsd:sequence"][0]["xsd:element"];
  return baseNode;
}

const getSimpleTypeEnumerationAttributes = (attributes) => {
  let simpleTypeAttributes = attributes.filter(isSimpleTypeAttribute);
  return simpleTypeAttributes;
}

const isSimpleTypeAttribute = (attribute) => {
  let basePathSimpleType = attribute["xsd:simpleType"];
  if(basePathSimpleType && basePathSimpleType[0]["xsd:restriction"][0])    
    return attribute;
}

const getNativeTypeAttributes = (attributes) => {
  let nativeTypeAttributes = attributes.filter(isNativeTypeAttribute);
  return nativeTypeAttributes;
}

const isNativeTypeAttribute = (attribute) =>{
  let basePathNativeType = attribute["$"]['type'];
  if(basePathNativeType && basePathNativeType.includes('xsd:'))   
    return attribute;
}

module.exports = async (req, res) => {
  
  var pathFile = './api/amazon/data/Product/Product.xsd';

  let fileContent = await fs.readFileAsync(pathFile);
  let jsonContent = await parser.parseStringAsync(fileContent);
  let attributes = getListAttributes(jsonContent);
  let nativeTypeAttributes = getNativeTypeAttributes(attributes);
  let simpleTypeEnumerationAttributes = getSimpleTypeEnumerationAttributes(attributes);

  //1-list attributes
  //2-getTypes
 
  return res.json(nativeTypeAttributes);

};


