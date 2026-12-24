// 诗酒相逢 - 数字人文可视化网站

// ========== 加载动画 ==========
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hide');
    initFallingVerses();
  }, 2500);
});

// ========== 飘落的诗句 ==========
const famousVerses = [
  '举杯邀明月', '对影成三人', '两岸猿声啼不住',
  '朝辞白帝彩云间', '疑是银河落九天', '长风破浪会有时',
  '会当凌绝顶', '一览众山小', '感时花溅泪',
  '恨别鸟惊心', '安得广厦千万间', '国破山河在',
  '明月几时有', '把酒问青天', '但愿人长久',
  '千里共婵娟', '春花秋月何时了', '此恨绵绵无绝期'
];

function initFallingVerses() {
  const container = document.getElementById('fallingVerses');
  for (let i = 0; i < 15; i++) {
    const span = document.createElement('span');
    span.textContent = famousVerses[Math.floor(Math.random() * famousVerses.length)];
    span.style.left = Math.random() * 100 + '%';
    span.style.animationDuration = (10 + Math.random() * 15) + 's';
    span.style.animationDelay = Math.random() * 10 + 's';
    span.style.fontSize = (12 + Math.random() * 10) + 'px';
    container.appendChild(span);
  }
}

// ========== 导航栏滚动效果 ==========
window.addEventListener('scroll', () => {
  const nav = document.querySelector('.navbar');
  const links = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');
  
  // 滚动时的导航高亮
  const scrollY = window.pageYOffset;
  sections.forEach(section => {
    const top = section.offsetTop - 100;
    const height = section.offsetHeight;
    const id = section.getAttribute('id');
    if (scrollY >= top && scrollY < top + height) {
      links.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + id) {
          link.classList.add('active');
        }
      });
    }
  });
});

// ========== 数字动画 ==========
function animateCounters() {
  const counters = document.querySelectorAll('.stat-number[data-target]');
  counters.forEach(counter => {
    const target = parseInt(counter.getAttribute('data-target'));
    const duration = 2000;
    const start = Date.now();
    const format = target > 10000 ? n => n.toLocaleString() : n => n;
    
    function update() {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      counter.textContent = format(Math.floor(target * easeOut));
      if (progress < 1) requestAnimationFrame(update);
    }
    update();
  });
}

// 当进入 stats 区域时触发动画
const statsSection = document.getElementById('stats');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounters();
      initStatsCharts();
    }
  });
}, { threshold: 0.3 });
observer.observe(statsSection);

// ========== 加载数据 ==========
let siteData = null;
fetch('data.json')
  .then(r => r.json())
  .then(data => {
    siteData = data;
    initNetwork();
    initSimilarPairs();
    initKeywords();
    initDialogue();
    // 网络连线交互等力导向布局稳定后再绑
    setTimeout(enhanceNetworkLinks, 1200);
    // 等 DOM ready 再绑定 quiz
    const bindQuiz = () => {
      document.querySelectorAll('.quiz-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (quizQuestions.length === 0) startQuiz();
        });
      });
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindQuiz);
    } else {
      bindQuiz();
    }
  })
  .catch(err => console.error('数据加载失败:', err));

// ========== 图表初始化 ==========
function initStatsCharts() {
  // 诗歌数量对比
  const poemChart = echarts.init(document.getElementById('poemCountChart'));
  poemChart.setOption({
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['李白', '杜甫'], top: 5 },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: { type: 'category', data: ['诗歌数量', '诗句数量'] },
    yAxis: { type: 'value', splitLine: { lineStyle: { type: 'dashed', color: '#e8dcc8' } } },
    series: [
      {
        name: '李白',
        type: 'bar',
        data: [1084, 14469],
        itemStyle: { 
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#a52a2a' }, { offset: 1, color: '#8b0000' }
          ]),
          borderRadius: [6, 6, 0, 0]
        },
        barWidth: '25%'
      },
      {
        name: '杜甫',
        type: 'bar',
        data: [1462, 19347],
        itemStyle: { 
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#2a4a6a' }, { offset: 1, color: '#1a3a5a' }
          ]),
          borderRadius: [6, 6, 0, 0]
        },
        barWidth: '25%'
      }
    ]
  });

  // 相似度分布
  const simChart = echarts.init(document.getElementById('simDistChart'));
  const simData = siteData?.stats?.simDistribution || { '70-80': 22497, '80-90': 924, '90-95': 22, '95-99': 4, '100': 1 };
  // 区间名从原始值范围映射到百分比
  const labels = { '70-80': '70%-80%', '80-90': '80%-90%', '90-95': '90%-95%', '95-99': '95%-100%', '100': '完全相同' };
  
  simChart.setOption({
    tooltip: { trigger: 'item', formatter: '{b}: {c} 对 ({d}%)' },
    legend: { bottom: 5, textStyle: { fontSize: 12 } },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{c}对' },
      data: Object.entries(simData).map(([k, v], i) => ({
        name: labels[k],
        value: v,
        itemStyle: {
          color: ['#8b0000', '#c44536', '#d4a853', '#6b8e23', '#1a3a5a'][i]
        }
      }))
    }]
  });

  // 响应式
  window.addEventListener('resize', () => {
    poemChart.resize();
    simChart.resize();
  });
}

// ========== 网络可视化 (D3 Force) ==========
const nodeRadius = d => 7 + Math.min(Math.sqrt(d.degree || 1) * 4.2, 13);

function initNetwork() {
  if (!siteData) return;
  
  const container = d3.select('#networkSvg');
  const width = container.node().clientWidth || 1200;
  const height = 600;
  
  container.attr('viewBox', `0 0 ${width} ${height}`);
  
  const { nodes, links } = siteData.network;
  
  // 副标题按真实数据生成
  const sub = document.querySelector('#network .section-sub');
  if (sub) {
    sub.textContent = `${nodes.length} 首诗作 · ${links.length} 条相似关联 · 节点越大、关联越多`;
  }
  
  // 创建缩放行为
  const zoom = d3.zoom()
    .scaleExtent([0.3, 4])
    .on('zoom', (event) => {
      g.attr('transform', event.transform);
    });
  
  container.call(zoom);
  
  const g = container.append('g');
  
  // 力导向模拟：用向心力把网络收在画布内
  const simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(links).id(d => d.id)
      .distance(d => 120 - Math.min(d.value, 6) * 11)
      .strength(d => 0.2 + Math.min(d.value, 5) * 0.12))
    .force('charge', d3.forceManyBody().strength(-180))
    .force('x', d3.forceX(width / 2).strength(0.05))
    .force('y', d3.forceY(height / 2).strength(0.07))
    .force('collision', d3.forceCollide().radius(d => nodeRadius(d) + 12));
  
  // 链接
  const link = g.append('g')
    .selectAll('line')
    .data(links)
    .join('line')
    .attr('class', 'link')
    .attr('stroke', '#c3b394')
    .attr('stroke-width', d => 0.6 + Math.sqrt(d.value) * 1.1)
    .attr('stroke-opacity', 0.35);
  
  // 节点 - 使用新的品牌色
  const node = g.append('g')
    .selectAll('circle')
    .data(nodes)
    .join('circle')
    .attr('class', 'node')
    .attr('r', nodeRadius)
    .attr('fill', d => d.group === 'libai' ? '#a61c1c' : '#1a4a6a')
    .attr('stroke', d => d.group === 'libai' ? '#ff9a8b' : '#7fc8f0')
    .attr('stroke-width', 2)
    .attr('fill-opacity', 0.92)
    .on('click', (event, d) => {
      showNodeInfo(d);
      label.filter(dd => dd === d).attr('display', null).raise();
      link.classed('highlight', l => l.source === d || l.target === d);
    })
    .on('mouseover', function(event, d) {
      d3.select(this).attr('r', nodeRadius(d) * 1.35);
      label.filter(dd => dd === d).attr('display', null).raise();
    })
    .on('mouseout', function(event, d) {
      d3.select(this).attr('r', nodeRadius(d));
      if (d.degree < 4) label.filter(dd => dd === d).attr('display', 'none');
      link.classed('highlight', false);
    });
  
  node.append('title')
    .text(d => `${d.group === 'libai' ? '李白' : '杜甫'}《${d.name}》 · 与 ${d.degree} 首对方诗作共鸣`);
  
  // 拖拽
  node.call(d3.drag()
    .on('start', (event, d) => {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x; d.fy = d.y;
    })
    .on('drag', (event, d) => {
      d.fx = event.x; d.fy = event.y;
    })
    .on('end', (event, d) => {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null; d.fy = null;
    }));
  
  // 标签
  const label = g.append('g')
    .selectAll('text')
    .data(nodes)
    .join('text')
    .text(d => d.label)
    .attr('font-size', '12px')
    .attr('font-weight', '600')
    .attr('text-anchor', 'middle')
    .attr('display', d => (d.degree >= 4 ? null : 'none'))
    .attr('fill', d => d.group === 'libai' ? '#a61c1c' : '#1a4a6a')
    .attr('stroke', 'rgba(250,246,236,0.9)')
    .attr('stroke-width', 3)
    .attr('paint-order', 'stroke')
    .attr('dy', d => -(nodeRadius(d) + 7))
    .style('pointer-events', 'none');
  
  // 动画
  simulation.on('tick', () => {
    link
      .attr('x1', d => d.source.x)
      .attr('y1', d => d.source.y)
      .attr('x2', d => d.target.x)
      .attr('y2', d => d.target.y);
    node
      .attr('cx', d => d.x)
      .attr('cy', d => d.y);
    label
      .attr('x', d => d.x)
      .attr('y', d => d.y);
  });
  
  // 布局稳定后自动缩放，让整张网络完整落在画布内
  simulation.on('end', () => {
    const xs = nodes.map(d => d.x);
    const ys = nodes.map(d => d.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);
    const padding = 100;
    const scale = Math.min(
      width / (maxX - minX + padding * 2),
      height / (maxY - minY + padding * 2),
      1.4
    );
    const tx = width / 2 - scale * (minX + maxX) / 2;
    const ty = height / 2 - scale * (minY + maxY) / 2 - 22;
    container.transition().duration(500)
      .call(zoom.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
  });
}

function showNodeInfo(d) {
  const info = document.getElementById('networkInfo');
  const poet = d.group === 'libai' ? '李白' : '杜甫';
  // 深黑背景上要用明亮色
  const poetColor = d.group === 'libai' ? '#ff7b6b' : '#7fc8f0';
  info.innerHTML = `<strong style="color:${poetColor}">${poet}</strong> · 《${d.name}》 · 与 ${d.degree} 首对方诗作共鸣`;
}

// ========== 相似诗句对 ==========
function initSimilarPairs() {
  if (!siteData) return;
  
  const container = document.getElementById('similarPairs');
  const pairs = siteData.topSimilarPairs.slice(0, 24);
  
  pairs.forEach((pair, idx) => {
    const card = document.createElement('div');
    card.className = 'pair-card';
    
    const score = pair.similarity / 100;
    const scoreColor = score >= 90 ? '#d4a853' : score >= 80 ? '#c44536' : '#8b7355';
    
    card.innerHTML = `
      <div class="pair-header">
        <span class="pair-title">相似度 TOP ${idx + 1}</span>
        <span class="pair-score" style="color:${scoreColor};background:${scoreColor}20">${score.toFixed(1)}%</span>
      </div>
      <div class="pair-verses">
        <div class="pair-verse">
          <span class="pair-badge libai">李白</span>
          <div>
            <div class="pair-text">${pair.libaiVerse}</div>
            <div class="pair-poem-title">《${pair.libaiTitle}》</div>
          </div>
        </div>
        <div class="pair-verse">
          <span class="pair-badge dufu">杜甫</span>
          <div>
            <div class="pair-text">${pair.dufuVerse}</div>
            <div class="pair-poem-title">《${pair.dufuTitle}》</div>
          </div>
        </div>
      </div>
    `;
    
    container.appendChild(card);
  });
}

// ========== 关键词云 ==========
function initKeywords() {
  if (!siteData) return;
  
  const libaiCloud = document.getElementById('libaiKeywords');
  const dufuCloud = document.getElementById('dufuKeywords');
  
  // 生成关键词标签
  function createKeywordTag([word, count], container, isLibai) {
    const tag = document.createElement('span');
    tag.className = 'keyword-item';
    const size = 14 + Math.min(count / 50, 10);
    tag.style.fontSize = size + 'px';
    tag.textContent = word;
    tag.title = `出现 ${count} 次`;
    container.appendChild(tag);
  }
  
  siteData.keywords.libai.forEach(([w, c]) => createKeywordTag([w, c], libaiCloud, true));
  siteData.keywords.dufu.forEach(([w, c]) => createKeywordTag([w, c], dufuCloud, false));
  
  // 共同主题对比图
  const themeChart = echarts.init(document.getElementById('themeChart'));
  
  // 找出共同的关键词进行对比
  const libaiMap = new Map(siteData.keywords.libai);
  const dufuMap = new Map(siteData.keywords.dufu);
  const allWords = [...new Set([...libaiMap.keys(), ...dufuMap.keys()])].slice(0, 15);
  
  themeChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['李白', '杜甫'] },
    grid: { left: '3%', right: '4%', bottom: '15%', containLabel: true },
    xAxis: {
      type: 'category',
      data: allWords,
      axisLabel: { 
        rotate: 45,
        interval: 0,
        fontSize: 12
      }
    },
    yAxis: { type: 'value', name: '出现次数', splitLine: { lineStyle: { type: 'dashed', color: '#e8dcc8' } } },
    series: [
      {
        name: '李白',
        type: 'bar',
        data: allWords.map(w => libaiMap.get(w) || 0),
        itemStyle: { color: '#8b0000', borderRadius: [4, 4, 0, 0] }
      },
      {
        name: '杜甫',
        type: 'bar',
        data: allWords.map(w => dufuMap.get(w) || 0),
        itemStyle: { color: '#1a3a5a', borderRadius: [4, 4, 0, 0] }
      }
    ]
  });
  
  window.addEventListener('resize', () => themeChart.resize());
}

// ========== 滚动动画 ==========
const animateOnScroll = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.poet-card, .stat-card, .chart-card, .pair-card, .keyword-group').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(30px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  animateOnScroll.observe(el);
});

// ========== 响应式调整 ==========
window.addEventListener('resize', () => {
  const svg = d3.select('#networkSvg');
  if (!svg.empty()) {
    const container = svg.node();
    svg.attr('viewBox', `0 0 ${container.clientWidth} ${600}`);
  }
});

console.log('🎉 诗酒相逢网站加载完成！');
console.log('📊 数据统计:');
if (siteData) {
  console.log(`  李白: ${siteData.stats.libaiPoemCount} 首诗, ${siteData.stats.libaiVerseCount} 句`);
  console.log(`  杜甫: ${siteData.stats.dufuPoemCount} 首诗, ${siteData.stats.dufuVerseCount} 句`);
  console.log(`  相似诗句对: ${siteData.stats.totalPairs} 对`);
}

// ========== 互赠诗篇 · 对话渲染 ==========
function initDialogue() {
  if (!siteData || !siteData.dialogue) return;
  const container = document.getElementById('dialogueContainer');
  if (!container) return;

  siteData.dialogue.forEach((round, roundIdx) => {
    const roundEl = document.createElement('div');
    roundEl.className = 'dialogue-round';

    // 时间线
    const label = document.createElement('div');
    label.className = 'dialogue-time-label';
    label.textContent = `${round.label}  ·  ${round.note}`;
    roundEl.appendChild(label);

    // 对话行
    const row = document.createElement('div');
    row.className = 'dialogue-row';

    // 添加每一方的话
    const pushMsg = (poem, who, delayMs) => {
      if (!poem) return;
      const msg = document.createElement('div');
      msg.className = `dialogue-msg ${who}`;
      msg.style.animationDelay = `${delayMs}ms`;
      const abbr = who === 'libai' ? '白' : '甫';
      msg.innerHTML = `
        <div class="dialogue-sender">
          <span class="dialogue-avatar">${abbr}</span>
          <span>${who === 'libai' ? '李 白' : '杜 甫'}</span>
        </div>
        <div class="dialogue-context">${poem.context || ''}</div>
        <div class="dialogue-title">《${poem.title}》</div>
        <div class="dialogue-verses">
          ${poem.verses.map(v => {
            const isExcerpt = poem.excerpt && v.replace(/[，。！？、]/g,'').includes(poem.excerpt.replace(/[，。！？、]/g,'').slice(0,4));
            return `<div class="${isExcerpt ? 'highlight-verse' : ''}">${v}</div>`;
          }).join('')}
        </div>
      `;
      row.appendChild(msg);
    };

    // 排列顺序：round 3 是双边，其他可能只有一方
    if (round.libai && round.dufu) {
      pushMsg(round.libai, 'libai', 100);
      pushMsg(round.dufu, 'dufu', 400);
    } else if (round.libai) {
      pushMsg(round.libai, 'libai', 100);
      if (round.dufuReply) {
        const bridge = document.createElement('div');
        bridge.className = 'dialogue-bridge';
        bridge.textContent = '↔ 过了几年 ↔';
        row.appendChild(bridge);
        pushMsg(round.dufuReply, 'dufu', 600);
      }
    } else if (round.dufu) {
      pushMsg(round.dufu, 'dufu', 100);
      if (round.libaiReply) {
        const bridge = document.createElement('div');
        bridge.className = 'dialogue-bridge';
        bridge.textContent = '↔ 李太白回 ↔';
        row.appendChild(bridge);
        pushMsg(round.libaiReply, 'libai', 600);
      }
    }

    roundEl.appendChild(row);
    container.appendChild(roundEl);
  });
}

// ========== 隔空对诗 · 互动游戏 ==========
let quizQuestions = [];
let quizCurrent = 0;
let quizScore = 0;
let quizAnswered = false;

function buildQuiz() {
  if (!siteData || !siteData.quizTemplate) return [];
  // 从高质量相似对随机挑 5 道
  const pool = siteData.quizTemplate.slice();
  const chosen = [];
  for (let i = 0; i < 5 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const pair = pool.splice(idx, 1)[0];
    const showLibai = Math.random() < 0.5;
    chosen.push({
      verse: showLibai ? pair.libaiVerse : pair.dufuVerse,
      title: showLibai ? pair.libaiTitle : pair.dufuTitle,
      answer: showLibai ? 'libai' : 'dufu',
      echoVerse: showLibai ? pair.dufuVerse : pair.libaiVerse,
      echoTitle: showLibai ? pair.dufuTitle : pair.libaiTitle,
      similarity: pair.similarity
    });
  }
  return chosen;
}

function startQuiz() {
  quizQuestions = buildQuiz();
  if (quizQuestions.length === 0) return;
  quizCurrent = 0;
  quizScore = 0;
  showQuizQuestion();
}

function showQuizQuestion() {
  quizAnswered = false;
  document.getElementById('quizRound').textContent = `第 ${quizCurrent + 1} / ${quizQuestions.length} 题`;
  document.getElementById('quizScore').textContent = quizScore;
  document.getElementById('quizTotal').textContent = quizQuestions.length;

  const q = quizQuestions[quizCurrent];
  const verseEl = document.getElementById('quizVerse');
  const titleEl = document.getElementById('quizTitle');
  verseEl.style.animation = 'none';
  void verseEl.offsetWidth; // 触发 reflow
  verseEl.style.animation = 'verseAppear 0.5s ease-out';
  verseEl.textContent = q.verse;
  titleEl.textContent = '';

  // 隐藏反馈和呼应
  ['quizFeedback', 'quizEcho'].forEach(id => {
    const el = document.getElementById(id);
    el.style.display = 'none';
    el.classList.remove('show', 'correct', 'wrong');
  });
  // 移除下一题按钮
  const oldNext = document.querySelector('.quiz-next');
  if (oldNext) oldNext.remove();

  // 启用按钮
  document.querySelectorAll('.quiz-btn').forEach(b => b.disabled = false);
}

function answerQuiz(guess) {
  if (quizAnswered) return;
  quizAnswered = true;
  document.querySelectorAll('.quiz-btn').forEach(b => b.disabled = true);

  const q = quizQuestions[quizCurrent];
  const correct = guess === q.answer;
  if (correct) quizScore++;

  const fb = document.getElementById('quizFeedback');
  const authorName = q.answer === 'libai' ? '李 白' : '杜 甫';
  fb.classList.remove('correct', 'wrong');
  fb.classList.add(correct ? 'correct' : 'wrong');
  fb.style.display = 'block';
  fb.innerHTML = correct
    ? `✓ 答对了！确实是 <strong>${authorName}</strong> 的手笔`
    : `✗ 答错啦 —— 这是 <strong>${authorName}</strong> 的诗`;

  // 诗名
  document.getElementById('quizTitle').textContent = `——《${q.title}》`;

  // 展示呼应诗句
  const echo = document.getElementById('quizEcho');
  echo.classList.add('show');
  echo.style.display = 'block';
  echo.innerHTML = `
    <div class="quiz-echo-label">💬 对方也有相似的一句（相似度 ${(q.similarity / 100).toFixed(1)}%）</div>
    <div class="quiz-echo-text">${q.echoVerse}</div>
    <div class="quiz-echo-title">——《${q.echoTitle}》</div>
  `;

  // 下一题按钮
  const card = document.getElementById('quizCard');
  const btn = document.createElement('button');
  btn.className = 'quiz-next show';
  if (quizCurrent + 1 >= quizQuestions.length) {
    btn.textContent = '查看成绩';
    btn.onclick = showQuizFinish;
  } else {
    btn.textContent = '下一题 →';
    btn.onclick = () => { quizCurrent++; showQuizQuestion(); };
  }
  card.appendChild(btn);
}

function showQuizFinish() {
  const card = document.getElementById('quizCard');
  const pct = Math.round((quizScore / quizQuestions.length) * 100);
  let comment = '';
  if (pct === 100) comment = '诗史通才！李杜的笔法已入你心。';
  else if (pct >= 80) comment = '慧眼识珠！两位大家的风格你分得很清。';
  else if (pct >= 60) comment = '有些感觉了！多读读便更熟悉。';
  else comment = '没关系——毕竟他俩确实太像了 😄';

  card.innerHTML = `
    <div class="quiz-finish">
      <h3>✨ 挑战完成 ✨</h3>
      <div class="quiz-finish-score">${quizScore} / ${quizQuestions.length}</div>
      <div class="quiz-finish-text">${comment}</div>
      <button class="quiz-next show" style="display:inline-block" onclick="location.reload()">再来一局</button>
    </div>
  `;
}

// ========== 共鸣网络：连线可点击显示诗句对 ==========
function enhanceNetworkLinks() {
  const container = d3.select('#networkSvg');
  const linkGroup = container.selectAll('.link');
  if (linkGroup.empty()) return;

  linkGroup
    .style('cursor', 'pointer')
    .on('click', function(event, d) {
      const src = d.source.name;
      const tgt = d.target.name;
      const info = document.getElementById('networkInfo');
      const srcGroup = d.source.group;
      const tgtGroup = d.target.group;
      info.innerHTML = `🔗 <strong style="color:${srcGroup === 'libai' ? '#ff7b6b' : '#7fc8f0'}">${srcGroup === 'libai' ? '李白' : '杜甫'}</strong>《${src}》 ↔ <strong style="color:${tgtGroup === 'libai' ? '#ff7b6b' : '#7fc8f0'}">${tgtGroup === 'libai' ? '李白' : '杜甫'}</strong>《${tgt}》 · ${d.value} 句相似 · 最高相似度 ${d.sim.toFixed(1)}%`;
    })
    .on('mouseover', function() { d3.select(this).attr('stroke-width', 4).raise(); })
    .on('mouseout', function() { d3.select(this).attr('stroke-width', d => 0.6 + Math.sqrt(d.value) * 1.1); });
}

// 暴露到全局
window.answerQuiz = answerQuiz;
window.startQuiz = startQuiz;
