const assert=require('node:assert/strict');
const {layout}=require('../src/knowledge/figure-mindmap.js');
const book=require('../data/figure/figure-knowledge.json');
const drills=require('../data/figure/figure-practice.json');
const visit=n=>({key:n.id||n.anchor,title:n.title,notes:[n.description,n.lead,...(n.list?.items||[])].filter(Boolean),children:[...['contentSections','items','subtopics','subitems'].flatMap(k=>(n[k]||[]).map(visit)),...drills.filter(q=>q.knowledgeNodeIds[0]===(n.id||n.anchor)).slice(0,1).map(()=>({key:'practice-'+(n.id||n.anchor),title:'专项练习',children:[]}))]});
const graph=layout({key:'root',title:'图推3+3',children:book.sections.map((s,i)=>({key:'chapter-'+i,title:s.title,children:s.topics.map(visit)}))});
assert.ok(graph.nodes.length>90);
assert.equal(graph.edges.length,graph.nodes.length-1);
assert.equal(new Set(graph.nodes.map(n=>n.key)).size,graph.nodes.length);
assert.equal(graph.nodes.filter(n=>n.key.startsWith('practice-')).length,new Set(drills.map(q=>q.knowledgeNodeIds[0])).size);
for(const n of graph.nodes){
 assert.ok(n.x>=0&&n.y>=0&&n.x+n.width<=graph.width&&n.y+n.height<=graph.height);
 assert.ok(n.titleLines.length);
 for(const c of n.children)assert.ok(c.x>n.x+n.width);
}
for(let i=0;i<graph.nodes.length;i++)for(const b of graph.nodes.slice(i+1)){
 const a=graph.nodes[i];
 assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y,'Overlapping labels: '+a.title+' / '+b.title);
}
console.log('Figure mindmap: '+graph.nodes.length+' unique nodes, '+graph.edges.length+' vector edges; no label overlap; practice groups retained');
