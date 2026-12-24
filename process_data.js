const fs = require('fs');

// 读取CSV文件
const libaiContent = fs.readFileSync('/Users/lz/Desktop/李杜/李白.csv', 'utf8');
const dufuContent = fs.readFileSync('/Users/lz/Desktop/李杜/杜甫.csv', 'utf8');
const similarityContent = fs.readFileSync('/Users/lz/Desktop/李杜/李白-杜甫.csv', 'utf8');

// 解析CSV
function parseCSV(content) {
  const lines = content.trim().split('\n');
  return lines.map(line => {
    const result = [];
    let current = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuote = !inQuote;
      } else if (ch === ',' && !inQuote) {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  });
}

const libaiLines = parseCSV(libaiContent);
const dufuLines = parseCSV(dufuContent);
const simLines = parseCSV(similarityContent);

// 统计李白诗歌
const libaiPoems = new Map();
libaiLines.forEach(line => {
  const title = line[0];
  const verse = line[1];
  const poemId = line[2];
  const clauseId = line[3];
  if (!libaiPoems.has(poemId)) {
    libaiPoems.set(poemId, { title, verses: [] });
  }
  libaiPoems.get(poemId).verses.push({ verse, clauseId: parseInt(clauseId) });
});

// 统计杜甫诗歌
const dufuPoems = new Map();
dufuLines.forEach(line => {
  const title = line[0];
  const verse = line[1];
  const poemId = line[2];
  const clauseId = line[3];
  if (!dufuPoems.has(poemId)) {
    dufuPoems.set(poemId, { title, verses: [] });
  }
  dufuPoems.get(poemId).verses.push({ verse, clauseId: parseInt(clauseId) });
});

// 处理相似度（跳过表头）
const similarityPairs = [];
let totalSim = 0;
for (let i = 1; i < simLines.length; i++) {
  const line = simLines[i];
  if (line.length < 11) continue;
  const pair = {
    libaiTitle: line[1],
    libaiVerse: line[2],
    dufuTitle: line[4],
    dufuVerse: line[5],
    similarity: parseInt(line[6]),
    libaiPoemId: line[7],
    dufuPoemId: line[9]
  };
  similarityPairs.push(pair);
  totalSim += pair.similarity;
}

// 按相似度排序取top 100
const topPairs = similarityPairs.sort((a, b) => b.similarity - a.similarity).slice(0, 100);

// 统计共同出现的关键词
function extractKeywords(verses) {
  const words = new Map();
  verses.forEach(v => {
    for (let i = 0; i < v.length - 1; i++) {
      const bigram = v.substring(i, i + 2);
      if (/[\u4e00-\u9fa5]{2}/.test(bigram)) {
        words.set(bigram, (words.get(bigram) || 0) + 1);
      }
    }
  });
  return Array.from(words.entries()).sort((a, b) => b[1] - a[1]).slice(0, 40);
}

const libaiAllVerses = libaiLines.map(l => l[1]).filter(Boolean);
const dufuAllVerses = dufuLines.map(l => l[1]).filter(Boolean);

// 相似度分布
const simDistribution = { '70-80': 0, '80-90': 0, '90-95': 0, '95-99': 0, '100': 0 };
similarityPairs.forEach(p => {
  const s = p.similarity;
  if (s >= 10000) simDistribution['100']++;
  else if (s >= 9500) simDistribution['95-99']++;
  else if (s >= 9000) simDistribution['90-95']++;
  else if (s >= 8000) simDistribution['80-90']++;
  else simDistribution['70-80']++;
});

// 按诗歌标题聚合相似度匹配
const poemMatches = new Map();
similarityPairs.forEach(p => {
  const key = p.libaiPoemId + '-' + p.dufuPoemId;
  if (!poemMatches.has(key)) {
    poemMatches.set(key, {
      libaiTitle: p.libaiTitle,
      dufuTitle: p.dufuTitle,
      count: 0,
      maxSimilarity: 0,
      pairs: []
    });
  }
  const match = poemMatches.get(key);
  match.count++;
  match.maxSimilarity = Math.max(match.maxSimilarity, p.similarity);
  if (match.pairs.length < 4) {
    match.pairs.push({ libaiVerse: p.libaiVerse, dufuVerse: p.dufuVerse, similarity: p.similarity });
  }
});

const topPoemMatches = Array.from(poemMatches.values())
  .sort((a, b) => b.count - a.count)
  .slice(0, 30);

// 构建网络数据 - 选相似度>8500的对
const highSimPairs = similarityPairs.filter(p => p.similarity >= 8500).slice(0, 60);
const networkNodes = [];
const nodeSet = new Set();
highSimPairs.forEach((p) => {
  if (!nodeSet.has('L' + p.libaiPoemId)) {
    nodeSet.add('L' + p.libaiPoemId);
    networkNodes.push({ 
      id: 'L' + p.libaiPoemId, 
      name: p.libaiTitle, 
      group: 'libai', 
      label: p.libaiTitle.length > 10 ? p.libaiTitle.slice(0, 10) + '…' : p.libaiTitle 
    });
  }
  if (!nodeSet.has('D' + p.dufuPoemId)) {
    nodeSet.add('D' + p.dufuPoemId);
    networkNodes.push({ 
      id: 'D' + p.dufuPoemId, 
      name: p.dufuTitle, 
      group: 'dufu', 
      label: p.dufuTitle.length > 10 ? p.dufuTitle.slice(0, 10) + '…' : p.dufuTitle 
    });
  }
});
const networkLinks = highSimPairs.map(p => ({
  source: 'L' + p.libaiPoemId,
  target: 'D' + p.dufuPoemId,
  value: p.similarity / 1000
}));

// 输出数据
const output = {
  stats: {
    libaiPoemCount: libaiPoems.size,
    libaiVerseCount: libaiLines.length,
    dufuPoemCount: dufuPoems.size,
    dufuVerseCount: dufuLines.length,
    totalPairs: similarityPairs.length,
    avgSimilarity: Math.round(totalSim / similarityPairs.length),
    simDistribution
  },
  keywords: {
    libai: extractKeywords(libaiAllVerses),
    dufu: extractKeywords(dufuAllVerses)
  },
  topSimilarPairs: topPairs.slice(0, 40),
  topPoemMatches,
  network: {
    nodes: networkNodes,
    links: networkLinks
  }
};

fs.writeFileSync('/Users/lz/Desktop/李杜/data.json', JSON.stringify(output, null, 2), 'utf8');

// ========== 新增：互赠诗篇 & Quiz 题 ==========
// 从原始 CSV 中提取互赠诗的完整诗句
// 注意：原始CSV行 [标题, 诗句, 诗歌ID, 子句ID]，要跳过 header 行
function getPoemVerses(csvLines, title) {
  return csvLines.filter((l, i) => i > 0 && l[0] === title && l.length >= 4)
    .sort((a,b) => parseInt(a[3].trim()) - parseInt(b[3].trim()))
    .map(l => l[1]);
}

const dialoguePoems = [
  // 第一组：初会·互赠（744年）
  { round: 1, label: '初逢洛阳 · 744年', note: '两位巨星的第一次相遇',
    libai:  null, // 李白此时尚无赠杜诗
    dufu:   { title: '赠李白', author: '杜甫',
              verses: getPoemVerses(dufuLines, '赠李白').slice(0, 4),
              excerpt: '痛饮狂歌空度日，飞扬跋扈为谁雄。',
              context: '初见李白，杜甫写道：' },
    libaiReply: { title: '戏赠杜甫', author: '李白',
                  verses: getPoemVerses(libaiLines, '戏赠杜甫'),
                  excerpt: '借问别来太瘦生，总为从前作诗苦。',
                  context: '李白以玩笑回赠：' }
  },
  // 第二组：同游梁宋 · 作别
  { round: 2, label: '同游齐鲁 · 745年', note: '最后一次相见',
    dufu:   null,
    libai:  { title: '鲁郡东石门送杜二甫', author: '李白',
              verses: getPoemVerses(libaiLines, '鲁郡东石门送杜二甫'),
              excerpt: '飞蓬各自远，且尽手中杯。',
              context: '送别之时，李白举酒：' },
    dufuReply: { title: '赠李白', author: '杜甫',
                 verses: getPoemVerses(dufuLines, '赠李白').slice(0, 4),
                 excerpt: '痛饮狂歌空度日，飞扬跋扈为谁雄。',
                 context: '杜甫回望此行：' }
  },
  // 第三组：别后思念
  { round: 3, label: '别后寄思 · 746年', note: '各奔东西的岁月',
    libai:  { title: '沙丘城下寄杜甫', author: '李白',
              verses: getPoemVerses(libaiLines, '沙丘城下寄杜甫'),
              excerpt: '思君若汶水，浩荡寄南征。',
              context: '李白独自在沙丘城思念：' },
    dufu:   { title: '春日忆李白', author: '杜甫',
              verses: getPoemVerses(dufuLines, '春日忆李白'),
              excerpt: '白也诗无敌，飘然思不群。',
              context: '杜甫春日远望，最忆李白：' }
  },
  // 第四组：天末惊魂
  { round: 4, label: '流夜郎 · 758年', note: '李白遭流放，杜甫担忧',
    libai:  null,
    dufu:   { title: '天末忆李白', author: '杜甫',
              verses: getPoemVerses(dufuLines, '天末忆李白'),
              excerpt: '文章憎命达，魑魅喜人过。',
              context: '杜甫闻李白流放，怆然命笔：' },
    libaiReply: null
  },
  // 第五组：暮年呼唤
  { round: 5, label: '晚年呼唤 · 761年', note: '李白归乡无望',
    libai:  null,
    dufu:   { title: '不见', author: '杜甫',
              verses: getPoemVerses(dufuLines, '不见'),
              excerpt: '世人皆欲杀，吾意独怜才。',
              context: '多年不见，杜甫痛心疾首：' },
    libaiReply: null
  }
];

// Quiz 题：真实诗句 + 相似句呼应
const quizData = [];
// 从 similarityPairs 中挑 5 个高质量对
const quizCandidates = similarityPairs
  .filter(p => p.similarity >= 8500)
  .sort((a,b) => b.similarity - a.similarity)
  .slice(0, 100);

// 构造 quiz 题
function makeQuizQuestions() {
  const questions = [];
  const shuffled = quizCandidates.sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(5, shuffled.length); i++) {
    const pair = shuffled[i];
    // 随机决定展示李白还是杜甫的句子
    const showLibai = Math.random() < 0.5;
    questions.push({
      q: showLibai ? pair.libaiVerse : pair.dufuVerse,
      title: showLibai ? pair.libaiTitle : pair.dufuTitle,
      answer: showLibai ? 'libai' : 'dufu',
      echoText: showLibai ? pair.dufuVerse : pair.libaiVerse,
      echoTitle: showLibai ? pair.dufuTitle : pair.libaiTitle,
      similarity: pair.similarity
    });
  }
  return questions;
}

fs.writeFileSync('/Users/lz/Desktop/李杜/data.json', JSON.stringify(output, null, 2), 'utf8');
console.log('数据处理完成！');
console.log(JSON.stringify(output.stats, null, 2));
console.log('互赠诗篇:', dialoguePoems.length, '组');
console.log('Quiz 题可生成');

// 额外保存 dialogue + quiz 数据到 JSON
const extraData = JSON.parse(fs.readFileSync('/Users/lz/Desktop/李杜/data.json', 'utf8'));
extraData.dialogue = dialoguePoems;
extraData.quizTemplate = quizCandidates.slice(0, 20); // 前端可随机抽
fs.writeFileSync('/Users/lz/Desktop/李杜/data.json', JSON.stringify(extraData, null, 2), 'utf8');
console.log('✓ dialogue & quiz 数据已合并到 data.json');
