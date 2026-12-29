const assert=require('node:assert/strict');
const {layout,project,defaultOpen,openBranch,quantityShortcuts}=require('../src/knowledge/figure-mindmap.js');
const book=require('../data/figure/figure-knowledge.json');
const drills=require('../data/figure/figure-practice.json');
const visit=n=>({key:n.id||n.anchor,title:n.title,notes:[n.description,n.lead,...(n.list?.items||[])].filter(Boolean),children:[...['contentSections','items','subtopics','subitems'].flatMap(k=>(n[k]||[]).map(visit)),...drills.filter(q=>q.knowledgeNodeIds[0]===(n.id||n.anchor)).slice(0,1).map(()=>({key:'practice-'+(n.id||n.anchor),title:'专项练习',children:[]}))]});
const graph=layout({key:'root',title:'图形推理',children:book.sections.map((s,i)=>({key:'chapter-'+i,title:s.title,children:s.topics.map(visit)}))});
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

const tree={key:'root',title:'图形推理',children:book.sections.map((s,i)=>({key:'chapter-'+i,title:s.title,children:s.topics.map(visit)}))};
const expanded=defaultOpen(tree);
const overview=layout(project(tree,expanded));
assert.equal(overview.nodes.length,12,'Default only root, categories and eight courses');
assert.equal(overview.edges.length,11);
const quantity=tree.children[1].children.find(n=>n.key==='figure-different-pattern-count');
assert.ok(quantity);
expanded.add(quantity.key);
const branch=layout(project(quantity,expanded));
assert.equal(branch.nodes.length,1+quantity.children.length);
assert.ok(branch.nodes.every(n=>n.depth<=1));
assert.ok(branch.nodes[0].hasChildren);
assert.equal(layout(project(tree,expanded,true)).nodes.length,graph.nodes.length);
assert.equal(layout(project(tree,defaultOpen(tree))).nodes.length,12);
console.log('Figure mindmap: compact initial layout, branch scope and full expansion OK');

const deepOpen=defaultOpen(tree);
openBranch(quantity,deepOpen);
const wholeQuantity=layout(project(quantity,deepOpen));
assert.equal(wholeQuantity.nodes.length,layout(quantity).nodes.length,'One operation expands every descendant of a course');
assert.ok(wholeQuantity.nodes.some(n=>n.title==='曲直交点'));
const shortcuts=quantityShortcuts(quantity);
assert.deepEqual(shortcuts.map(n=>n.title),['强特征','弱特征','面细化','线细化','点细化','元素细化']);
const point=shortcuts.find(n=>n.title==='点细化');
const focused=layout(project(point,openBranch(point,new Set())));
assert.ok(focused.nodes.some(n=>n.title==='曲直交点'));
assert.ok(focused.nodes.some(n=>n.key==='figure-point-curve-line-calculation'));
assert.equal(focused.nodes.length,layout(point).nodes.length);
const categoryOpen=defaultOpen(tree);openBranch(tree.children[1],categoryOpen);
assert.equal(layout(project(tree,categoryOpen)).nodes.length,12,'Category focus does not open all courses');
console.log('Figure mindmap: one-action course and detail expansion, six quantity shortcuts OK');

assert.equal(overview.nodes.filter(n=>n.controls).length,9,'Eight course toggles and one black-white branch toggle');
assert.equal(layout(project(tree,new Set())).nodes.length,10,'Original framework stays open; black-white may be collapsed');
for(const n of layout(project(tree,deepOpen,true)).nodes){
 assert.equal(n.width-n.labelWidth,n.controls?32:0,'Reserve space for only one branch control');
 if(n.key==='root'||n.key==='chapter-0'||n.key==='chapter-1')assert.equal(n.controls,false);
}
console.log('Figure mindmap: no redundant framework controls, one toggle per branch');

const bw=tree.children[2];
assert.equal(bw.title,'黑白块');
assert.deepEqual(bw.children.map(n=>n.title),['弱特征','强特征']);
const bwView=layout(project(bw,defaultOpen(tree)));
assert.equal(bwView.nodes.length,3);
const strongBW=bw.children[1];
const strongView=layout(project(strongBW,openBranch(strongBW,new Set())));
assert.ok(strongView.nodes.some(n=>n.key==='figure-bw-obmw-relation-both'));
assert.ok(!strongView.nodes.some(n=>n.title.includes('贪吃蛇')));
assert.equal(graph.nodes.filter(n=>n.title.includes('贪吃蛇')).length,1);
assert.ok(graph.nodes.some(n=>n.key==='figure-bw-snake-ball-intersection'));
console.log('Black-white diagram: independent branch and complete model expansion OK');

const collapsedBW=defaultOpen(tree);
collapsedBW.delete(bw.key);
const collapsedOverview=layout(project(tree,collapsedBW));
assert.equal(collapsedOverview.nodes.length,10);
assert.equal(collapsedOverview.nodes.find(n=>n.key===bw.key).controls,true);
assert.equal(collapsedOverview.nodes.find(n=>n.key===bw.key).expanded,false);
assert.ok(!collapsedOverview.nodes.some(n=>n.key==='figure-black-white-weak'||n.key==='figure-black-white-strong'));
openBranch(bw,collapsedBW);
assert.equal(layout(project(tree,collapsedBW)).nodes.length,12,'Toolbar category focus can reopen the black-white overview');
assert.equal(layout(project(tree,defaultOpen(tree))).nodes.length,12,'Collapse all restores all eight third-level courses');
console.log('Black-white branch collapse and compact global reset OK');
