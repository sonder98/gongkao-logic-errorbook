const assert=require('node:assert/strict');
const book=require('../data/quantity/quantity-knowledge.json');
const loader=require('../src/core/data-loader.js');
const catalog=require('../src/knowledge/knowledge-catalog.js').create(book);
(async()=>{
 assert.deepEqual(catalog.topics.map(t=>t.title),["方程思维","和差倍比","经济利润","工程问题","行程问题","溶液问题","最值问题","排列组合","概率问题","周期问题","平面几何 · 长度问题","平面几何 · 面积问题","立体几何","特殊题型"]);
 assert.equal(new Set(catalog.topics.map(t=>t.id)).size,14);
 const api=loader.create({fetchImpl:async(path,opts)=>{
  assert.equal(path,'data/quantity/quantity-knowledge.json');
  assert.equal(opts.cache,'no-cache');
  return {ok:true,json:async()=>book};
 }});
 assert.equal(await api.loadQuantityKnowledge(),book);
 const broken=JSON.parse(JSON.stringify(book));
 broken.sections[0].topics[1].id=broken.sections[0].topics[0].id;
 await assert.rejects(loader.create({fetchImpl:async()=>({ok:true,json:async()=>broken})}).loadQuantityKnowledge(),/数量关系知识点格式错误/);
 console.log('Quantity knowledge: approved 14 chapters, stable IDs and loader OK');
})().catch(error=>{console.error(error);process.exitCode=1});
