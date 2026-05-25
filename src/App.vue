<script setup>
import { ref, computed } from 'vue'
import { useTodoStore } from './stores/todo'

const store = useTodoStore()

// 表单数据
const newTodo = ref('')
const selectedCategory = ref('全部')

// ========== 统计相关 computed ==========

// 总数
const totalCount = computed(() => store.todos.length)

// 未完成数量
const unfinishedCount = computed(() => {
  return store.todos.filter(t => !t.done).length
})

// 已完成数量
const completedCount = computed(() => {
  return store.todos.filter(t => t.done).length
})

// 完成百分比
const completionRate = computed(() => {
  if (totalCount.value === 0) return 0
  return Math.round((completedCount.value / totalCount.value) * 100)
})

// 按分类统计：每个分类的任务数量
const categoryStats = computed(() => {
  const stats = {}
  store.categories.forEach(cat => {
    if (cat === '全部') return
    stats[cat] = store.todos.filter(t => t.category === cat).length
  })
  return stats
})

// 按分类统计未完成数量
const categoryUnfinishedStats = computed(() => {
  const stats = {}
  store.categories.forEach(cat => {
    if (cat === '全部') return
    stats[cat] = store.todos.filter(t => t.category === cat && !t.done).length
  })
  return stats
})

// 按分类计算完成百分比
const categoryCompletionRate = computed(() => {
  const rates = {}
  store.categories.forEach(cat => {
    if (cat === '全部') return
    const total = categoryStats.value[cat] || 0
    const unfinished = categoryUnfinishedStats.value[cat] || 0
    const completed = total - unfinished
    rates[cat] = total === 0 ? 0 : Math.round((completed / total) * 100)
  })
  return rates
})

// 过滤后的待办列表（按分类筛选）
const filteredTodos = computed(() => {
  if (selectedCategory.value === '全部') return store.todos
  return store.todos.filter(t => t.category === selectedCategory.value)
})

// ========== 方法 ==========
function add() {
  if (newTodo.value.trim()) {
    let category = selectedCategory.value
    if (category === '全部') category = '生活'
    store.addTodo(newTodo.value, category)
    newTodo.value = ''
  }
}
</script>

<template>
  <div class="app">
    <h1>✅ 我的待办</h1>

    <!-- 统计卡片区域 -->
    <div class="stats-card">
      <div class="stat-item">
        <span class="stat-value">{{ totalCount }}</span>
        <span class="stat-label">总计</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ completedCount }}</span>
        <span class="stat-label">已完成</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ unfinishedCount }}</span>
        <span class="stat-label">未完成</span>
      </div>
      <div class="stat-item">
        <span class="stat-value">{{ completionRate }}%</span>
        <span class="stat-label">完成率</span>
      </div>
    </div>

    <!-- 分类统计（进度条） -->
    <div class="category-stats">
      <div 
        v-for="cat in store.categories.filter(c => c !== '全部')" 
        :key="cat"
        class="category-progress"
      >
        <div class="category-header">
          <span class="category-name">{{ cat }}</span>
          <span class="category-count">
            {{ categoryUnfinishedStats[cat] || 0 }} / {{ categoryStats[cat] || 0 }}
          </span>
        </div>
        <div class="progress-bar-bg">
          <div 
            class="progress-bar-fill"
            :style="{ width: (categoryCompletionRate[cat] || 0) + '%' }"
          ></div>
        </div>
      </div>
    </div>

    <!-- 添加区域 -->
    <div class="add-section">
      <input 
        v-model="newTodo" 
        @keyup.enter="add" 
        placeholder="写一个新任务..." 
      />
      <select v-model="selectedCategory">
        <option v-for="c in store.categories" :key="c">{{ c }}</option>
      </select>
      <button @click="add">➕ 添加</button>
      <button 
        @click="store.undo()" 
        :disabled="!store.canUndo?.()"
        class="undo-btn"
      >
        ↩️ 撤销
      </button>
    </div>

    <!-- 分类筛选标签 -->
    <div class="tabs">
      <button 
        v-for="c in store.categories" 
        :key="c"
        @click="selectedCategory = c"
        :class="{ active: selectedCategory === c }"
      >
        {{ c }}
        <span class="count-badge" v-if="c !== '全部'">
          {{ categoryUnfinishedStats[c] || 0 }}
        </span>
      </button>
    </div>

    <!-- 待办列表 -->
    <ul class="todo-list">
      <li v-for="todo in filteredTodos" :key="todo.id" :class="{ done: todo.done }">
        <input 
          type="checkbox" 
          :checked="todo.done" 
          @change="store.toggleTodo(todo.id)" 
        />
        <span class="text">{{ todo.text }}</span>
        <span class="category">{{ todo.category }}</span>
        <button @click="store.deleteTodo(todo.id)" class="delete">🗑️</button>
      </li>
    </ul>

    <!-- 空状态提示 -->
    <div v-if="filteredTodos.length === 0" class="empty-state">
      📭 暂无待办，添加一条吧～
    </div>
  </div>
</template>

<style scoped>
.app {
  max-width: 700px;
  margin: 0 auto;
  padding: 20px;
  font-family: system-ui, -apple-system, sans-serif;
}

h1 {
  color: #42b883;
  text-align: center;
  margin-bottom: 24px;
}

/* 统计卡片 */
.stats-card {
  display: flex;
  justify-content: space-around;
  background: #f5f7fa;
  border-radius: 16px;
  padding: 16px;
  margin-bottom: 24px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: bold;
  color: #42b883;
}

.stat-label {
  font-size: 12px;
  color: #666;
}

/* 分类统计进度条 */
.category-stats {
  background: #fff;
  border-radius: 12px;
  padding: 12px 16px;
  margin-bottom: 20px;
  border: 1px solid #eee;
}

.category-progress {
  margin-bottom: 12px;
}

.category-progress:last-child {
  margin-bottom: 0;
}

.category-header {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  margin-bottom: 4px;
}

.category-name {
  font-weight: 500;
  color: #333;
}

.category-count {
  color: #888;
  font-size: 12px;
}

.progress-bar-bg {
  background: #e5e7eb;
  border-radius: 10px;
  height: 6px;
  overflow: hidden;
}

.progress-bar-fill {
  background: #42b883;
  height: 100%;
  border-radius: 10px;
  transition: width 0.2s ease;
}

/* 添加区域 */
.add-section {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.add-section input {
  flex: 2;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
}

.add-section select,
.add-section button {
  padding: 10px 16px;
  border: 1px solid #ddd;
  border-radius: 8px;
  background: white;
  cursor: pointer;
  font-size: 14px;
}

.add-section button {
  background: #42b883;
  color: white;
  border: none;
}

.undo-btn {
  background: #6c757d !important;
}

/* 分类标签 */
.tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.tabs button {
  background: #f0f0f0;
  border: none;
  padding: 6px 14px;
  border-radius: 20px;
  cursor: pointer;
  font-size: 13px;
  position: relative;
}

.tabs button.active {
  background: #42b883;
  color: white;
}

.count-badge {
  display: inline-block;
  margin-left: 6px;
  background: rgba(0,0,0,0.1);
  padding: 0 4px;
  border-radius: 10px;
  font-size: 11px;
}

.tabs button.active .count-badge {
  background: rgba(255,255,255,0.2);
}

/* 待办列表 */
.todo-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.todo-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-bottom: 1px solid #eee;
  transition: background 0.1s;
}

.todo-list li:hover {
  background: #f9f9f9;
}

.todo-list .done .text {
  text-decoration: line-through;
  color: #aaa;
}

.text {
  flex: 2;
  font-size: 14px;
}

.category {
  font-size: 11px;
  background: #f0f0f0;
  padding: 2px 8px;
  border-radius: 12px;
  color: #666;
}

.delete {
  background: none;
  border: none;
  cursor: pointer;
  opacity: 0.5;
  font-size: 16px;
}

.delete:hover {
  opacity: 1;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 40px;
  color: #aaa;
}
</style>