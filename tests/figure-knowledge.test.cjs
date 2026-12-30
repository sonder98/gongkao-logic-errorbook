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

 const drills=require('../data/figure/figure-practice.json');
 const drillLoader=createLoader({fetchImpl:async(file,options)=>{
  assert.equal(file,'data/figure/figure-practice.json');assert.deepEqual(options,{cache:'no-cache'});
  return {ok:true,json:async()=>drills};
 }});
 assert.equal(await drillLoader.loadFigurePractice(book),drills);
 assert.deepEqual(drills[0].knowledgeNodeIds,['figure-different-pattern-face-details']);
 const outerAngle=drills.find(q=>q.id==='figure-practice-002');
 assert.deepEqual(outerAngle.knowledgeNodeIds,['figure-position-visible-frame']);
 assert.equal(outerAngle.answer,'D');
 for(const bad of [['figure-different-pattern-lifelike'],['figure-different-pattern-face-details','figure-different-pattern-line-details']]){
  const invalidPlacement=createLoader({fetchImpl:async()=>({ok:true,json:async()=>[{...drills[0],knowledgeNodeIds:bad}]})});
  await assert.rejects(invalidPlacement.loadFigurePractice(book),/图形推理练习题目格式错误/);
 }
 const invalidDrill=createLoader({fetchImpl:async()=>({ok:true,json:async()=>[{...drills[0],knowledgeNodeIds:['unknown']}]})});
 await assert.rejects(invalidDrill.loadFigurePractice(book),/图形推理练习题目格式错误/);
 for(const q of drills){const png=fs.readFileSync(path.join(__dirname,'..',q.image));assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[q.width,q.height])}
 const catalog=createCatalog(book);
 const firstChapter=book.sections.find(section=>section.id==='figure-same-pattern');
 assert.deepEqual(firstChapter.topics.map(topic=>topic.title),['【1】位置','【2】样式（运算）','【3】标记']);
 const different=book.sections.find(section=>section.id==='figure-different-pattern');
 const properties=catalog.findTopic('figure-different-pattern-properties');
 const count=catalog.findTopic('figure-different-pattern-count');
 assert.equal(catalog.findSectionForTopic(properties.id),different);
 assert.equal(catalog.findSectionForTopic(count.id),different);
 assert.deepEqual(properties.contentSections.map(section=>section.title),['1/2、2/3曲线','生活化图形','规则、美观']);
 const basics=count.contentSections.find(section=>section.id==='figure-different-pattern-count-basics');
 assert.deepEqual(basics.items.map(item=>item.title),['强特征','弱特征']);
 const details=count.contentSections.find(section=>section.id==='figure-different-pattern-count-details');
 assert.equal(details.title,'细化');
 const faces=details.subtopics.find(topic=>topic.id==='figure-different-pattern-face-details');
 assert.deepEqual(faces.items.map(item=>item.title),['所有面','大小面','相同面']);
 const lines=details.subtopics.find(topic=>topic.id==='figure-different-pattern-line-details');
 assert.ok(details.subtopics.indexOf(lines)>details.subtopics.indexOf(faces));
 assert.deepEqual(lines.items.map(item=>item.title),['斜线、相似三角形','贪吃蛇']);
 const points=details.subtopics.find(topic=>topic.id==='figure-different-pattern-point-details');
 assert.equal(details.subtopics.indexOf(points),details.subtopics.indexOf(lines)+1);
 assert.equal(points.subtopics[0].title,'都有曲线');
 assert.deepEqual(points.subtopics[0].items.map(item=>item.title),['圆形','非圆']);
 const elements=details.subtopics.find(topic=>topic.id==='figure-different-pattern-element-details');
 const positions=catalog.findTopic('figure-different-pattern-relative-position');
 assert.equal(details.subtopics.indexOf(elements),details.subtopics.indexOf(points)+1);
 assert.deepEqual(elements.items.map(item=>item.title),['=2种元素','大于2种元素']);
 assert.deepEqual(different.topics.map(topic=>topic.id),[properties.id,count.id,positions.id]);
 assert.deepEqual(positions.contentSections.map(section=>section.title),['简单：2-4个图案','复杂：共同图案+复杂图案','新趋势：与外框的关系']);
 const bw=book.sections.find(s=>s.id==='figure-black-white');
 assert.deepEqual(bw.topics.map(t=>t.title),['弱特征','强特征']);
 assert.deepEqual(bw.topics[0].contentSections.map(n=>n.id),['figure-bw-equal','figure-bw-unequal']);
 assert.deepEqual(bw.topics[1].contentSections.map(n=>n.id),['figure-bw-symmetry','figure-bw-area','figure-bw-stroke-perimeter','figure-bw-one-black-many-white','figure-bw-tangram','figure-bw-beads' ]);
 const renderer=createRenderer({safe,rich:safe,isData:()=>false,isFigure:()=>true});
 for(const t of bw.topics){
  const html=renderer.structuredKnowledgeHtml(t);
  function verify(n){
   for(const k of ['contentSections','items','subitems'])for(const c of n[k]||[]){
    const id=k==='contentSections'?'kb-structured-'+c.id:c.id;
    assert.ok(html.includes('id="'+id+'"'),'Black-white node has body anchor '+id);
    verify(c);
   }
  }
  verify(t);
 }
 assert.ok(catalog.matches(count,different,'穿过小球数量'));
 assert.ok(!catalog.matches(bw.topics[1],bw,'贪吃蛇'));
 const imagesFor=node=>{
  const children=[...(node.contentSections||[]),...(node.subtopics||[]),...(node.items||[]),...(node.subitems||[])];
  return [...(node.exampleImages||[]),...children.flatMap(imagesFor)];
 };
 assert.equal(firstChapter.topics.flatMap(imagesFor).length,9);
 assert.equal(imagesFor(properties).length,6);
 assert.equal(imagesFor(basics).length,7);
 assert.equal(imagesFor(faces).length,3);
 assert.equal(imagesFor(lines).length,7);
 assert.equal(imagesFor(points).length,8);
 assert.equal(imagesFor(elements).length,6);
 assert.equal(imagesFor(positions).length,4);
 assert.equal(different.topics.flatMap(imagesFor).length,41);
 const images=catalog.topics.flatMap(topic=>imagesFor(topic).map(image=>({image,topic})));
 assert.equal(new Set(images.map(({image})=>image.src)).size,images.length);
 const html=catalog.topics.map(renderer.structuredKnowledgeHtml).join('');
 const countHtml=renderer.structuredKnowledgeHtml(count);
 for(const [number,title] of [['2.1','面细化'],['2.2','线细化']]){
  assert.ok(countHtml.includes('data-figure-number="'+number+'"'));
  assert.ok(countHtml.includes('aria-label="'+number+' '+title+'"'));
 }
 for(const title of ['贪吃蛇','无小球','首尾','曲直交点'])assert.ok(countHtml.includes('aria-label="'+title+'"'));
 assert.doesNotMatch(countHtml,/data-figure-number="\d+\.\d+\./);
 assert.ok(countHtml.includes('id="figure-point-curve-line-intersections"'));
 const nodeIds=new Set();
 const checkAnchors=node=>{const id=node.id||node.anchor;assert.ok(id,'All figure nodes have stable anchors');assert.ok(!nodeIds.has(id),'Unique anchor '+id);nodeIds.add(id);for(const k of ['contentSections','items','subtopics','subitems'])for(const child of node[k]||[])checkAnchors(child)};
 for(const topic of catalog.topics)checkAnchors(topic);
 for(const q of drills)assert.ok(nodeIds.has(q.knowledgeNodeIds[0]));
 for(const topic of catalog.topics){
  const numbers=[...renderer.structuredKnowledgeHtml(topic).matchAll(/data-figure-number="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(numbers).size,numbers.length,'Unique numbers within each figure topic');
 }
 for(const anchor of ['figure-different-basics-right-angle','figure-different-basics-endpoints']){
  assert.equal((countHtml.match(new RegExp('id="'+anchor+'"','g'))||[]).length,1);
  assert.ok(countHtml.includes('href="#'+anchor+'"'));
 }
 assert.equal((html.match(/<figcaption>/g)||[]).length,images.length);
 for(const {image:{src,width,height,caption},topic} of images){
  const png=fs.readFileSync(path.join(__dirname,'..',src));
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
  assert.ok(html.includes('</a><figcaption>'+safe(caption)+'</figcaption>'));
  assert.ok(catalog.matches(topic,catalog.findSectionForTopic(topic.id),caption),'Captions are searchable');
 }
 const unsafe={contentSections:[{id:'figure-test',title:'test',exampleImages:[{src:'javascript:alert(1)',caption:'bad',width:1,height:1}]}]};
 assert.doesNotMatch(renderer.structuredKnowledgeHtml(unsafe),/<img|<figcaption/);
 console.log('Figure knowledge: loader, navigation data, original-image dimensions, captions and search OK');
})().catch(error=>{console.error(error);process.exitCode=1});
