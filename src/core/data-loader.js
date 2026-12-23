/* Read-only study data loading and structural validation.
 * The application owns load timing and state; this module owns fetch + validation.
 * No DOM, localStorage, Supabase, routing or mutable application state.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 root.ExamDataLoader=api;
})(globalThis,function(){
 'use strict';

 function create({fetchImpl,dataAnalysis}={}){
  if(typeof fetchImpl!=='function')throw new TypeError('ExamDataLoader requires fetchImpl');

  async function fetchJson(path,errorMessage){
   const response=await fetchImpl(path,{cache:'no-cache'});
   if(!response.ok)throw new Error(typeof errorMessage==='function'?errorMessage(response):(errorMessage||('HTTP '+response.status)));
   return response.json();
  }

  async function fetchGroup(paths,errorMessage){
   const responses=await Promise.all(paths.map(path=>fetchImpl(path,{cache:'no-cache'})));
   if(responses.some(response=>!response.ok))throw new Error(errorMessage);
   return Promise.all(responses.map(response=>response.json()));
  }

  async function loadArgumentQuestions(){
   const data=await fetchJson('data/argument/questions.json',response=>'题库请求失败：HTTP '+response.status);
   if(!Array.isArray(data)||!data.length)throw new Error('题库为空');
   const seen=new Set();
   for(const q of data){
    if(!q||typeof q.id!=='string'||seen.has(q.id)||!Array.isArray(q.options)||q.options.length<2||q.options.length>5||
       typeof q.answer!=='string'||!'ABCDE'.slice(0,q.options.length).includes(q.answer)||typeof q.image!=='string'||
       typeof q.stem!=='string'||typeof q.ask!=='string')throw new Error('题库格式错误或ID重复');
    seen.add(q.id);
   }
   return data;
  }

  async function loadArgumentKnowledge(argumentQuestions){
   const book=await fetchJson('data/argument/knowledge.json');
   if(!book||!Array.isArray(book.sections)||!book.sections.length)throw new Error('章节内容不完整');
   const used=new Set(),knownQuestions=new Set((argumentQuestions||[]).map(q=>q.id));
   for(const section of book.sections){
    if(!section.chapter||!section.title||!Array.isArray(section.topics)||!section.topics.length)throw new Error('章节数据不完整');
    for(const topic of section.topics){
     if(!topic.id||used.has(topic.id)||!topic.title||!topic.summary)throw new Error('知识点重复或内容不完整');
     used.add(topic.id);
     for(const id of topic.questionIds||[])if(!knownQuestions.has(id))throw new Error('未知的关联题目 '+id);
    }
   }
   return book;
  }

  async function loadFormalData(argumentQuestions,argumentKnowledge){
   const [questions,book]=await fetchGroup(
    ['data/formal/formal-questions.json','data/formal/formal-knowledge.json'],
    '形式逻辑资源加载失败'
   );
   if(!Array.isArray(questions)||!book||!Array.isArray(book.sections))throw new Error('形式逻辑数据格式错误');
   const questionIds=new Set((argumentQuestions||[]).map(q=>q.id));
   const required=['id','title','category','type','difficulty','stem','ask','answer','structure','reason','trap','image'];
   for(const q of questions){
    if(!q||!q.id?.startsWith('formal-')||questionIds.has(q.id)||required.some(key=>typeof q[key]!=='string')||
       (Object.hasOwn(q,'rule')&&typeof q.rule!=='string')||
       !Array.isArray(q.options)||q.options.length<2||q.options.length>5||
       !q.options.every(opt=>typeof opt==='string'&&opt.trim())||
       !'ABCDE'.slice(0,q.options.length).includes(q.answer)||q.image!=='')throw new Error('形式逻辑题目格式错误或 ID 重复');
    questionIds.add(q.id);
   }
   const topicIds=new Set(argumentKnowledge.sections.flatMap(section=>section.topics.map(topic=>topic.id)));
   for(const section of book.sections){
    if(!section.id||!section.chapter||!section.title||!Array.isArray(section.topics))throw new Error('形式逻辑章节格式错误');
    for(const topic of section.topics){
     if(!topic.id?.startsWith('formal-')||topicIds.has(topic.id)||!topic.title||!topic.summary||
        (topic.questionIds||[]).some(id=>!questions.some(q=>q.id===id)))throw new Error('形式逻辑知识点格式错误');
     topicIds.add(topic.id);
    }
   }
   return {questions,knowledge:book};
  }

  async function loadDataAnalysis({argumentQuestions,formalQuestions,argumentKnowledge,formalKnowledge}={}){
   if(!dataAnalysis||typeof dataAnalysis.validate!=='function'||typeof dataAnalysis.applyKnowledgeCategories!=='function'){
    throw new TypeError('ExamDataLoader requires the DataAnalysis API');
   }
   const [materials,questions,book]=await fetchGroup(
    ['data/analysis/data-materials.json','data/analysis/data-questions.json','data/analysis/data-knowledge.json'],
    '资料分析资源加载失败'
   );
   dataAnalysis.validate(
    materials,
    questions,
    book,
    [...argumentQuestions,...formalQuestions].map(q=>q.id),
    [...argumentKnowledge.sections,...formalKnowledge.sections].flatMap(section=>section.topics.map(topic=>topic.id))
   );
   dataAnalysis.applyKnowledgeCategories(questions,book);
   return {materials,questions,knowledge:book};
  }

  async function loadVerbalData(){
   const {categories,questions}=await fetchJson('data/verbal/verbal-questions.json');
  if(!Array.isArray(categories)||!categories.length||!Array.isArray(questions)||
    new Set(categories).size!==categories.length||categories.some(name=>typeof name!=='string'||!name.trim())){
   throw new Error('言语理解题库分类无效');
  }
  const ids=new Set();
  for(const q of questions){
   if(!q||typeof q.id!=='string'||!q.id.startsWith('verbal-')||ids.has(q.id)||
     !categories.includes(q.category)||(q.subcategory!==undefined&&(typeof q.subcategory!=='string'||!q.subcategory.trim()||q.subcategory==='未分类'))||typeof q.stem!=='string'||!q.stem.trim()||
     typeof q.ask!=='string'||!Array.isArray(q.options)||q.options.length<2||
     q.options.length>5||q.options.some(option=>typeof option!=='string'||!option.trim())||
     (q.answer!==null&&(typeof q.answer!=='string'||q.answer.length!==1||!'ABCDE'.slice(0,q.options.length).includes(q.answer)))||
     !(Array.isArray(q.analysis?.sections)||[q.analysis?.passage,q.analysis?.options].every(Array.isArray))){
    throw new Error('言语理解题目格式错误或 ID 重复');
   }
   ids.add(q.id);
  }
   return {categories,questions};
  }

  async function loadFigureKnowledge(){
   const book=await fetchJson('data/figure/figure-knowledge.json');
   if(!Array.isArray(book?.sections)||!book.sections.length)throw new Error('图形推理章节格式错误');
   const ids=new Set();
   const validNode=node=>{
    if(typeof node?.id!=='string'||!/^figure-[a-z0-9-]+$/.test(node.id)||ids.has(node.id)||
       typeof node.title!=='string'||!node.title.trim())return false;
    ids.add(node.id);
    return true;
   };
   for(const section of book.sections){
    if(!validNode(section)||!Array.isArray(section.topics)||!section.topics.length)throw new Error('图形推理章节格式错误');
    for(const topic of section.topics){
     if(!validNode(topic)||!Array.isArray(topic.contentSections)||!topic.contentSections.length||
        !topic.contentSections.every(validNode))throw new Error('图形推理知识点格式错误');
     for(const part of topic.contentSections)if(![...(part.items||[]),...(part.subtopics||[])].every(validNode))throw new Error('图形推理课内二级知识点格式错误');
    }
   }
   return book;
  }

  async function loadFigurePractice(book){
   const questions=await fetchJson('data/figure/figure-practice.json');
   const nodes=new Set(),ids=new Set();
   for(const chapter of book.sections)for(const topic of chapter.topics)for(const section of topic.contentSections){
    const children=[...(section.items||[]),...(section.subtopics||[])];
    for(const node of children.length?children:[section])if(node.id)nodes.add(node.id);
    if(section.id==='figure-different-pattern-simple-position')nodes.add(section.id);
   }
   if(!Array.isArray(questions))throw new Error('图形推理练习格式错误');
   for(const q of questions){
    if(!q||!/^figure-practice-[a-z0-9-]+$/.test(q.id)||ids.has(q.id)||
     !Array.isArray(q.knowledgeNodeIds)||q.knowledgeNodeIds.length!==1||!nodes.has(q.knowledgeNodeIds[0])||
     typeof q.ask!=='string'||!q.ask.trim()||!/^assets\/figure\/[a-z0-9-]+\.(png|webp|jpg)$/.test(q.image)||
     !Number.isInteger(q.width)||q.width<1||!Number.isInteger(q.height)||q.height<1||
     !Array.isArray(q.options)||q.options.length<2||q.options.length>5||q.options.some(s=>typeof s!=='string'||!s.trim())||
     typeof q.answer!=='string'||q.answer.length!==1||!'ABCDE'.slice(0,q.options.length).includes(q.answer)||
     !Array.isArray(q.analysis)||!q.analysis.length||q.analysis.some(s=>typeof s!=='string'||!s.trim()))throw new Error('图形推理练习题目格式错误');
    ids.add(q.id);
   }
   return questions;
  }

  async function loadQuantityKnowledge(){
   const book=await fetchJson('data/quantity/quantity-knowledge.json');
   if(!Array.isArray(book?.sections)||!book.sections.length)throw new Error('数量关系章节格式错误');
   const ids=new Set();
   const validNode=node=>{
    if(typeof node?.id!=='string'||!/^quantity-[a-z0-9-]+$/.test(node.id)||ids.has(node.id)||
       typeof node.title!=='string'||!node.title.trim())return false;
    ids.add(node.id);
    return true;
   };
   for(const section of book.sections){
    if(!validNode(section)||!Array.isArray(section.topics)||!section.topics.length)throw new Error('数量关系章节格式错误');
    for(const topic of section.topics){
     if(!validNode(topic)||!Array.isArray(topic.contentSections)||!topic.contentSections.every(validNode))throw new Error('数量关系知识点格式错误');
    }
   }
   return book;
  }

  return Object.freeze({loadArgumentQuestions,loadArgumentKnowledge,loadFormalData,loadDataAnalysis,loadVerbalData,loadFigureKnowledge,loadFigurePractice,loadQuantityKnowledge});
 }

 return Object.freeze({create});
});
