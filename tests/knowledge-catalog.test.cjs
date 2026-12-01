const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const readJson=file=>JSON.parse(fs.readFileSync(path.join(root,file),'utf8'));
const Catalog=require('../src/knowledge/knowledge-catalog.js');

const argument=readJson('data/argument/knowledge.json');
const formal=readJson('data/formal/formal-knowledge.json');
const data=readJson('data/analysis/data-knowledge.json');
for(const book of [argument,formal,data]){
 const catalog=Catalog.create(book);
 const expected=book.sections.flatMap(section=>section.topics);
 assert.deepEqual(catalog.topics,expected,'Catalog preserves the original section/topic order');
 assert.equal(catalog.topics.length,expected.length);
 for(const section of book.sections)for(const topic of section.topics){
  assert.equal(catalog.findTopic(topic.id),topic);
  assert.equal(catalog.findSectionForTopic(topic.id),section);
  assert.equal(catalog.matches(topic,section,''),true);
  assert.equal(catalog.matches(topic,section,'   '),true);
 }
 assert.equal(catalog.findTopic('__missing__'),undefined);
 assert.equal(catalog.findSectionForTopic('__missing__'),undefined);
 assert.ok(Object.isFrozen(catalog),'Catalog API is immutable');
 assert.throws(()=>{'use strict';catalog.topics=[]},TypeError);
}
const dataCatalog=Catalog.create(data);
const dataTopic=data.sections.flatMap(section=>section.topics)[0];
const dataSection=data.sections.find(section=>section.topics.includes(dataTopic));
assert.equal(dataCatalog.matches(dataTopic,dataSection,dataTopic.title.slice(0,2)),true,'Search matches lesson title');
assert.equal(dataCatalog.matches(dataTopic,dataSection,'definitely-not-a-real-keyword'),false,'Unmatched query stays excluded');
const structuredTopic=data.sections.flatMap(section=>section.topics).find(topic=>topic.contentSections?.length);
if(structuredTopic){
 const section=data.sections.find(item=>item.topics.includes(structuredTopic));
 const nestedText=structuredTopic.contentSections[0]?.items?.[0]?.title;
 if(nestedText)assert.equal(dataCatalog.matches(structuredTopic,section,nestedText.slice(0,3)),true,'Search includes structured lesson content');
}
const empty=Catalog.create(null);
assert.deepEqual(empty.topics,[]);
assert.equal(empty.findTopic('anything'),undefined);
assert.equal(empty.matches({title:'x'},{title:'x',chapter:'x'},''),true);
console.log('Knowledge catalog checks: order, lookup, section mapping, nested search and empty state OK');
