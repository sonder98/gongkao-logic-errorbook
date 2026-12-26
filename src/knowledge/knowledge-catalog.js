/* Read-only knowledge catalog/index.
 * Builds a lightweight lookup over the current knowledge tree. Search and
 * lookup are pure; the application remains the owner of selection/expanded UI state.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.ExamKnowledgeCatalog=api;
})(globalThis,function(){
 'use strict';

 function create(knowledge){
  const sections=Array.isArray(knowledge?.sections)?knowledge.sections:[];
  const topics=sections.flatMap(section=>Array.isArray(section.topics)?section.topics:[]);

  function findTopic(id){return topics.find(topic=>topic.id===id)}
  function findSectionForTopic(id){
   return sections.find(section=>section.topics?.some(topic=>topic.id===id));
  }
  function searchParts(group){
   const captions=node=>(node.exampleImages||[]).map(example=>example.caption);
   return [group.title,group.description,group.itemsTitle,group.tip?.title,...captions(group),
    ...(group.tip?.points||[]).flatMap(point=>[point.label,point.description]),
    ...(group.items||[]).flatMap(item=>[
     item.title,item.description,item.formula,item.example,item.caution,item.keyPoint,...captions(item),
     ...(item.table?[item.table.title,item.table.note,...(item.table.headers||[]),...(item.table.rows||[]).flat()]:[]),
     ...(item.list?[item.list.title,...(item.list.items||[]),item.list.footerTitle,item.list.footer]:[]),
     ...(item.subitems||[]).flatMap(sub=>[
      sub.title,sub.description,sub.formula,sub.example,sub.caution,sub.keyPoint,...captions(sub),
      ...(sub.table?[sub.table.title,sub.table.note,...(sub.table.headers||[]),...(sub.table.rows||[]).flat()]:[]),
      ...(sub.workedExamples||[]).flatMap(example=>[example.title,example.description,example.formula,example.note]),
      ...(sub.subitems||[]).flatMap(step=>[
       step.title,step.description,step.formula,step.example,step.caution,step.keyPoint,...captions(step),
       ...(step.table?[step.table.title,step.table.note,...(step.table.headers||[]),...(step.table.rows||[]).flat()]:[]),
       ...(step.workedExamples||[]).flatMap(example=>[example.title,example.description,example.formula,example.note])
      ])
     ]),
     ...(item.workedExamples||[]).flatMap(example=>[example.title,example.description,example.formula,example.note])
    ]),
    ...(group.subtopics||[]).flatMap(searchParts)
   ];
  }
  function matches(topic,section,query){
   const term=String(query||'').trim().toLocaleLowerCase();
   if(term&&topic.id?.startsWith('figure-')){
    const walk=n=>[n.title,n.description,n.lead,n.list?.title,...(n.list?.items||[]),...(n.exampleImages||[]).map(x=>x.caption),...['contentSections','items','subtopics','subitems'].flatMap(k=>(n[k]||[]).flatMap(walk))];
    return [section.title,section.chapter,...walk(topic)].some(value=>String(value||'').toLocaleLowerCase().includes(term));
   }
   return !term||[
    topic.title,topic.summary,topic.lead,section.title,section.chapter,
    ...(topic.recognize||[]),...(topic.patterns||[]),...(topic.strengthen||[]),
    ...(topic.weaken||[]),...(topic.pitfalls||[]),
    ...(topic.tables||[]).flatMap(table=>[table.title,table.note,...(table.headers||[]),...(table.rows||[]).flat()]),
    ...(topic.examples||[]).flatMap(example=>[example.title,example.body]),
    ...(topic.methodComparison?[topic.methodComparison.title,...(topic.methodComparison.headers||[]),...(topic.methodComparison.rows||[]).flat()]:[]),
    ...(topic.contentSections||[]).flatMap(searchParts)
   ].some(value=>String(value||'').toLocaleLowerCase().includes(term));
  }
  return Object.freeze({topics,findTopic,findSectionForTopic,matches});
 }

 return Object.freeze({create});
});
