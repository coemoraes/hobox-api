var fs = require('fs');
const xml2js = require('xml2js');
var parser = new xml2js.Parser();
//var util = require('util');
let Promise = require("bluebird");

let amazonBaseFileContent = null;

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

const isComplexTypeAttribute = (attribute) => {
  let basePathType = attribute["xsd:complexType"];
  if(basePathType && basePathType[0]["xsd:sequence"])    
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

const parseComplexTypeToArray = (att) => {
  let basePath = att["xsd:complexType"][0]["xsd:sequence"][0]["xsd:element"];
  let complexAttribute = basePath;
  return complexAttribute.map(handleAttributes);

  
}

const mapOptions = (enumeration) => {
  return {
    label: enumeration["$"]["value"],
    value: enumeration["$"]["value"]
  }
  
}

const parseSimpleTypeEnumerationToCommon = (attribute) => {
  let attributeName = attribute["$"]["name"];
  let basePathSimpleType = attribute["xsd:simpleType"][0]["xsd:restriction"][0];
  let options=null;
  if(basePathSimpleType["xsd:enumeration"])
    options = basePathSimpleType["xsd:enumeration"].map(mapOptions);

  return {
    name: attributeName,
    label: attributeName,
    options: options
  }  

}

const getComplexTypeAttributes = (attributes) => {
  let complexTypeAttributes = attributes.filter(isComplexTypeAttribute);
  //let internalAttributes = [];
  let commonAttributes = complexTypeAttributes.map(parseComplexTypeToArray);

  return commonAttributes;
}

const isBaseTypeAttributes = (attribute) => {
  let basePathNativeType = attribute["$"]['type'];
  if(basePathNativeType && !basePathNativeType.includes('xsd:'))   
    return attribute;

}

const parseBaseTypeAttributeToCommon = (attribute)=> {
  return amazonBaseFileContent;

};

const parseNativeTypeAttributesToCommon = (attribute) => {
  let attributeName = attribute["$"]["name"];
  return {
    name: attributeName,
    label: attributeName,
    options: null
  }  

}

const handleAttributes = (attribute) => {
  if(isNativeTypeAttribute(attribute))
    return parseNativeTypeAttributesToCommon(attribute);
  if(isSimpleTypeAttribute(attribute))
    return parseSimpleTypeEnumerationToCommon(attribute);
  if(isComplexTypeAttribute(attribute))
    return parseComplexTypeToArray(attribute);
  if(isBaseTypeAttributes(attribute)){
    let result = parseBaseTypeAttributeToCommon(attribute);
    return ;
  }
}

const readFileAsync = async (pathFile) => {
  let fileContent = await fs.readFileAsync(pathFile);
  let jsonContent = await parser.parseStringAsync(fileContent);
  return jsonContent;
}
  

module.exports = async (req, res) => {
  const amazonBaseFilePath = './api/amazon/data/Core/amzn-base.xsd';
  amazonBaseFileContent = await readFileAsync(amazonBaseFilePath);  
  const productFilePath = './api/amazon/data/Product/Product.xsd';
  let jsonContent = await readFileAsync(productFilePath);
  let attributes = getListAttributes(jsonContent);
  let teste = await attributes.map(handleAttributes);
  let handledAttributes = [];
  teste.map(a=> Array.isArray(a)? handledAttributes = handledAttributes.concat(a): handledAttributes.push(a));
  //let nativeTypeAttributes = getNativeTypeAttributes(attributes);
  //let simpleTypeEnumerationAttributes = getSimpleTypeEnumerationAttributes(attributes);
  //let complexTypeAttributes = getComplexTypeAttributes(attributes);


  //1-list attributes
  //2-getTypes
 
  return res.json(handledAttributes.filter(a=>a!=null).sort((a, b) => (a.name > b.name) ? 1 : -1));

};


