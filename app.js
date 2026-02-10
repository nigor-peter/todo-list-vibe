class TodoApp {
  constructor() {
    this.todos = [];
    this.currentFilter = 'all';
    this.init();
  }

  init() {
    this.bindElements();
    this.bindEvents();
    this.render();
  }

  bindElements() {
    this.elements = {
      todoInput: document.getElementById('todoInput'),
      addBtn: document.getElementById('addBtn'),
      todoList: document.getElementById('todoList'),
      todoCount: document.getElementById('todoCount'),
      clearBtn: document.getElementById('clearBtn'),
      filterBtns: document.querySelectorAll('.filter-btn')
    };
  }

  bindEvents() {
    // 添加任务事件
    this.elements.addBtn.addEventListener('click', () => this.addTodo());
    this.elements.todoInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.addTodo();
    });

    // 任务列表事件（使用事件委托）
    this.elements.todoList.addEventListener('click', (e) => {
      const todoItem = e.target.closest('.todo-item');
      if (!todoItem) return;

      const todoId = parseInt(todoItem.dataset.id);
      
      if (e.target.closest('.checkbox')) {
        this.toggleTodo(todoId);
      } else if (e.target.closest('.delete-btn')) {
        this.deleteTodo(todoId);
      }
    });

    // 过滤事件
    this.elements.filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.elements.filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentFilter = btn.dataset.filter;
        this.render();
      });
    });

    // 清除已完成事件
    this.elements.clearBtn.addEventListener('click', () => {
      this.todos = this.todos.filter(todo => !todo.completed);
      this.render();
    });
  }

  addTodo() {
    const text = this.elements.todoInput.value.trim();
    if (!text) return;

    const todo = {
      id: Date.now(),
      text,
      completed: false
    };

    this.todos.push(todo);
    this.elements.todoInput.value = '';
    this.render();
  }

  toggleTodo(id) {
    this.todos = this.todos.map(todo => 
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    this.render();
  }

  deleteTodo(id) {
    this.todos = this.todos.filter(todo => todo.id !== id);
    this.render();
  }

  getFilteredTodos() {
    switch (this.currentFilter) {
      case 'active':
        return this.todos.filter(todo => !todo.completed);
      case 'completed':
        return this.todos.filter(todo => todo.completed);
      default:
        return this.todos;
    }
  }

  updateStats() {
    const activeCount = this.todos.filter(todo => !todo.completed).length;
    const completedCount = this.todos.filter(todo => todo.completed).length;

    this.elements.todoCount.textContent = `${activeCount} ${activeCount === 1 ? '个任务' : '个任务'}`;
    this.elements.clearBtn.disabled = completedCount === 0;
  }

  render() {
    const filteredTodos = this.getFilteredTodos();
    this.elements.todoList.innerHTML = filteredTodos.map(todo => `
      <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
        <div class="checkbox ${todo.completed ? 'checked' : ''}">
          ${todo.completed ? '✓' : ''}
        </div>
        <span class="todo-text">${todo.text}</span>
        <button class="delete-btn">×</button>
      </li>
    `).join('');

    this.updateStats();
  }
}

// 初始化应用
new TodoApp();