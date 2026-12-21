const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {create:createLoader}=require('../src/core/data-loader.js');
const {create:createRenderer}=require('../src/knowledge/knowledge-renderer.js');
const {create:createCatalog}=require('../src/knowledge/knowledge-catalog.js');
const book=require('../data/figure/figure-knowledge.json');
const safe=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

(async()=>{
 const loader=createLoader({fetchImpl:async(file,options)=>{
  assert.equal(file,'data/figure/figure-knowledge.json');
  assert.deepEqual(options,{cache:'no-cache'});
  return {ok:true,json:async()=>book};
 }});
 assert.equal(await loader.loadFigureKnowledge(),book);
 const invalid=createLoader({fetchImpl:async()=>({ok:true,json:async()=>({sections:[{...book.sections[0],topics:[book.sections[0].topics[0],book.sections[0].topics[0]]}]})})});
 await assert.rejects(invalid.loadFigureKnowledge(),/图形推理知识点格式错误/);

 const catalog=createCatalog(book);
 assert.deepEqual(catalog.topics.map(topic=>topic.title),['【1】位置','【2】样式（运算）','【3】标记']);
 const renderer=createRenderer({safe,rich:safe,isData:()=>false,isFigure:()=>true});
 const images=new Map();
 const visit=node=>{
  for(const example of node.exampleImages||[])images.set(example.src,example);
  for(const value of [...(node.contentSections||[]),...(node.items||[]),...(node.subitems||[])])visit(value);
 };
 for(const topic of catalog.topics)visit(topic);
 assert.equal(images.size,8);
 const html=catalog.topics.map(renderer.structuredKnowledgeHtml).join('');
 assert.equal((html.match(/<figcaption>/g)||[]).length,8);
 for(const [src,{width,height,caption}] of images){
  const png=fs.readFileSync(path.join(__dirname,'..',src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
  assert.ok(html.includes('</a><figcaption>'+safe(caption)+'</figcaption>'));
  assert.ok(catalog.topics.some(topic=>catalog.matches(topic,book.sections[0],caption)),'Captions are searchable');
 }
 const unsafe={contentSections:[{id:'figure-test',title:'test',exampleImages:[{src:'javascript:alert(1)',caption:'bad',width:1,height:1}]}]};
 assert.doesNotMatch(renderer.structuredKnowledgeHtml(unsafe),/<img|<figcaption/);
 console.log('Figure knowledge: loader, navigation data, original-image dimensions, captions and search OK');
})().catch(error=>{console.error(error);process.exitCode=1});
