import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

export const useTodoStore = defineStore('todo', () => {
    // ========== 1. 默认数据 ==========
    const defaultTodos = [
        { id: 1, text: '熟悉项目代码结构', done: false, category: '学习' },
        { id: 2, text: '写一个待办组件', done: false, category: '工作' },
        { id: 3, text: '调试样式11', done: true, category: '工作' }
    ]

    // 从 localStorage 读取数据
    const savedTodos = localStorage.getItem('my-todos')
    const todos = ref(savedTodos ? JSON.parse(savedTodos) : defaultTodos)

    const categories = ref(['全部', '学习', '工作', '生活'])

    // ========== 2. 撤销功能的核心 ==========
    // 历史记录栈（存储每次操作前的快照）
    const historyStack = ref([])
    // 当前在历史记录中的位置（-1 表示没有历史）
    const historyIndex = ref(-1)

    // 保存当前状态到历史记录（在每次修改数据之前调用）
    function saveToHistory() {
        // 深拷贝当前的 todos 数据
        const snapshot = JSON.parse(JSON.stringify(todos.value))

        // 如果当前不在历史记录的末尾（比如撤销后又做了新操作）
        // 需要删除后面的历史记录
        if (historyIndex.value < historyStack.value.length - 1) {
            historyStack.value = historyStack.value.slice(0, historyIndex.value + 1)
        }

        // 将当前状态添加到历史栈
        historyStack.value.push(snapshot)
        // 更新历史索引
        historyIndex.value++

        // 限制历史记录最多 30 条，防止内存占用过大
        if (historyStack.value.length > 30) {
            historyStack.value.shift()
            historyIndex.value--
        }
    }

    // 撤销操作：恢复到上一个状态
    function undo() {
        // 检查是否可以撤销（索引大于0表示有历史可回退）
        if (historyIndex.value > 0) {
            // 索引减1，回到上一条记录
            historyIndex.value--
            // 恢复历史记录中的状态
            const previousState = JSON.parse(JSON.stringify(historyStack.value[historyIndex.value]))
            todos.value = previousState
        }
    }

    // 判断是否可以撤销（用于控制按钮禁用状态）
    function canUndo() {
        return historyIndex.value > 0
    }

    // ========== 3. 业务方法（每个方法都要在修改前保存历史） ==========

    // 添加待办
    function addTodo(text, category) {
        saveToHistory()  // ← 保存当前状态
        todos.value.push({
            id: Date.now(),
            text,
            done: false,
            category
        })
    }

    // 切换完成状态
    function toggleTodo(id) {
        saveToHistory()  // ← 保存当前状态
        const todo = todos.value.find(t => t.id === id)
        if (todo) {
            todo.done = !todo.done
        }
    }

    // 删除待办
    function deleteTodo(id) {
        saveToHistory()  // ← 保存当前状态
        todos.value = todos.value.filter(t => t.id !== id)
    }

    // ========== 4. 监听数据变化，自动保存到 localStorage ==========
    watch(todos, (newTodos) => {
        localStorage.setItem('my-todos', JSON.stringify(newTodos))

    }, { deep: true })

    // 监听 store.todos 的变化
    watch(
        todos,  // 注意：要用 getter 函数的形式监听数组/对象
        (newTodos, oldTodos) => {
            console.log('=== watch 触发了 ===')
            console.log('旧数据：', oldTodos.length, '条')
            console.log('新数据：', newTodos.length, '条')
            console.log('参数是 Vue 自动传入的')
        },
        { deep: true }  // deep: true 才能监听到数组内部的变化
    )

    // ========== 5. 返回所有需要暴露的内容 ==========
    return {
        todos,
        categories,
        addTodo,
        toggleTodo,
        deleteTodo,
        undo,
        canUndo
    }
})