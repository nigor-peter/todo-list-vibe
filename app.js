class TodoApp {
  constructor() {
    this.storageKey = 'vibe-todos';
    this.todos = this.loadTodos();
    this.currentFilter = 'all';
    this.editingId = null;
    this.pendingDelete = null;
    this.undoDelay = 5000;
    this.init();
  }

  init() {
    this.bindElements();
    this.bindEvents();
    this.updateAddState();
    this.render();
  }

  bindElements() {
    this.elements = {
      todoInput: document.getElementById('todoInput'),
      addBtn: document.getElementById('addBtn'),
      todoList: document.getElementById('todoList'),
      activeCount: document.getElementById('activeCount'),
      completedCount: document.getElementById('completedCount'),
      totalCount: document.getElementById('totalCount'),
      clearBtn: document.getElementById('clearBtn'),
      filterBtns: document.querySelectorAll('.filter-btn'),
      undoToast: document.getElementById('undoToast'),
      undoMessage: document.getElementById('undoMessage'),
      undoBtn: document.getElementById('undoBtn')
    };
  }

  bindEvents() {
    this.elements.addBtn.addEventListener('click', () => this.addTodo());

    this.elements.todoInput.addEventListener('input', () => this.updateAddState());
    this.elements.todoInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        this.addTodo();
      }
    });

    this.elements.todoList.addEventListener('click', (event) => this.handleListClick(event));
    this.elements.todoList.addEventListener('keydown', (event) => this.handleListKeydown(event));
    this.elements.todoList.addEventListener('focusout', (event) => this.handleEditBlur(event));

    this.elements.filterBtns.forEach((button) => {
      button.addEventListener('click', () => this.setFilter(button.dataset.filter));
    });

    this.elements.clearBtn.addEventListener('click', () => this.clearCompleted());
    this.elements.undoBtn.addEventListener('click', () => this.undoDelete());
  }

  loadTodos() {
    try {
      const saved = JSON.parse(localStorage.getItem(this.storageKey)) || [];
      return saved
        .filter((todo) => todo && typeof todo.text === 'string')
        .map((todo) => ({
          id: Number(todo.id) || Date.now() + Math.random(),
          text: todo.text,
          completed: Boolean(todo.completed)
        }));
    } catch {
      return [];
    }
  }

  saveTodos() {
    const persistedTodos = this.todos.map(({ id, text, completed }) => ({ id, text, completed }));
    localStorage.setItem(this.storageKey, JSON.stringify(persistedTodos));
  }

  updateAddState() {
    this.elements.addBtn.disabled = this.elements.todoInput.value.trim().length === 0;
  }

  addTodo() {
    const text = this.elements.todoInput.value.trim();
    if (!text) return;

    this.todos.unshift({
      id: Date.now(),
      text,
      completed: false,
      isNew: true
    });

    this.elements.todoInput.value = '';
    this.updateAddState();
    this.saveTodos();
    this.render();

    window.setTimeout(() => {
      this.todos = this.todos.map((todo) => ({ ...todo, isNew: false }));
    }, 250);
  }

  handleListClick(event) {
    const todoItem = event.target.closest('.todo-item');
    if (!todoItem) return;

    const todoId = Number(todoItem.dataset.id);

    if (event.target.closest('.complete-btn')) {
      this.toggleTodo(todoId);
      return;
    }

    if (event.target.closest('.edit-btn')) {
      this.startEditing(todoId);
      return;
    }

    if (event.target.closest('.delete-btn')) {
      this.deleteTodo(todoId);
    }
  }

  handleListKeydown(event) {
    const editInput = event.target.closest('.edit-input');

    if (editInput) {
      const todoId = Number(editInput.closest('.todo-item').dataset.id);

      if (event.key === 'Enter') {
        event.preventDefault();
        this.finishEditing(todoId, editInput.value);
      }

      if (event.key === 'Escape') {
        event.preventDefault();
        this.cancelEditing();
      }
    }
  }

  handleEditBlur(event) {
    const editInput = event.target.closest('.edit-input');
    if (!editInput) return;

    const todoId = Number(editInput.closest('.todo-item').dataset.id);
    this.finishEditing(todoId, editInput.value);
  }

  setFilter(filter) {
    this.currentFilter = filter;

    this.elements.filterBtns.forEach((button) => {
      const isActive = button.dataset.filter === filter;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    this.render();
  }

  toggleTodo(id) {
    this.todos = this.todos.map((todo) =>
      todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    this.saveTodos();
    this.render();
  }

  startEditing(id) {
    this.editingId = id;
    this.render();

    requestAnimationFrame(() => {
      const input = this.elements.todoList.querySelector(`.todo-item[data-id="${id}"] .edit-input`);
      if (input) {
        input.focus();
        input.select();
      }
    });
  }

  finishEditing(id, value) {
    if (this.editingId !== id) return;

    const text = value.trim();
    this.editingId = null;

    if (text) {
      this.todos = this.todos.map((todo) =>
        todo.id === id ? { ...todo, text } : todo
      );
      this.saveTodos();
    }

    this.render();
  }

  cancelEditing() {
    this.editingId = null;
    this.render();
  }

  deleteTodo(id) {
    const item = this.todos.find((todo) => todo.id === id);
    const itemIndex = this.todos.findIndex((todo) => todo.id === id);
    if (!item || itemIndex === -1) return;

    this.clearPendingDelete(false);
    this.pendingDelete = {
      todo: item,
      index: itemIndex,
      timer: window.setTimeout(() => this.clearPendingDelete(true), this.undoDelay)
    };

    this.todos = this.todos.filter((todo) => todo.id !== id);
    this.saveTodos();
    this.render();
    this.showUndoToast(item.text);
  }

  undoDelete() {
    if (!this.pendingDelete) return;

    window.clearTimeout(this.pendingDelete.timer);
    const restoredTodos = [...this.todos];
    const restoreIndex = Math.min(this.pendingDelete.index, restoredTodos.length);
    restoredTodos.splice(restoreIndex, 0, this.pendingDelete.todo);

    this.todos = restoredTodos;
    this.pendingDelete = null;
    this.saveTodos();
    this.hideUndoToast();
    this.render();
  }

  clearPendingDelete(hideToast) {
    if (!this.pendingDelete) return;

    window.clearTimeout(this.pendingDelete.timer);
    this.pendingDelete = null;

    if (hideToast) {
      this.hideUndoToast();
    }
  }

  showUndoToast(text) {
    this.elements.undoMessage.textContent = `已删除“${text}”`;
    this.elements.undoToast.hidden = false;
  }

  hideUndoToast() {
    this.elements.undoToast.hidden = true;
  }

  clearCompleted() {
    if (!this.todos.some((todo) => todo.completed)) return;

    this.todos = this.todos.filter((todo) => !todo.completed);
    this.saveTodos();
    this.render();
  }

  getFilteredTodos() {
    if (this.currentFilter === 'active') {
      return this.todos.filter((todo) => !todo.completed);
    }

    if (this.currentFilter === 'completed') {
      return this.todos.filter((todo) => todo.completed);
    }

    return this.todos;
  }

  updateStats() {
    const activeCount = this.todos.filter((todo) => !todo.completed).length;
    const completedCount = this.todos.filter((todo) => todo.completed).length;
    const totalCount = this.todos.length;

    this.elements.activeCount.textContent = activeCount;
    this.elements.completedCount.textContent = completedCount;
    this.elements.totalCount.textContent = totalCount;
    this.elements.clearBtn.disabled = completedCount === 0;
    this.elements.clearBtn.textContent = completedCount === 0
      ? '无已完成任务'
      : `清理 ${completedCount} 项已完成`;
  }

  getEmptyState() {
    const states = {
      all: {
        title: '暂无任务',
        detail: '先写下一件值得完成的事。'
      },
      active: {
        title: '当前没有待办',
        detail: '不错，列表已经清空了。'
      },
      completed: {
        title: '还没有已完成任务',
        detail: '完成任务后会显示在这里。'
      }
    };

    const state = states[this.currentFilter] || states.all;

    return `
      <li class="empty-state">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 11l3 3L22 4"></path>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
        </svg>
        <p>${state.title}</p>
        <span>${state.detail}</span>
      </li>
    `;
  }

  renderTodo(todo) {
    const isEditing = this.editingId === todo.id;
    const checkedIcon = todo.completed
      ? '<svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>'
      : '';

    return `
      <li class="todo-item ${todo.completed ? 'completed' : ''} ${todo.isNew ? 'slide-in' : ''}" data-id="${todo.id}">
        <button class="complete-btn ${todo.completed ? 'checked' : ''}" type="button" aria-label="${todo.completed ? '标记为未完成' : '标记为已完成'}" aria-pressed="${todo.completed}">
          ${checkedIcon}
        </button>
        <div class="todo-content">
          ${isEditing
            ? `<input class="edit-input" type="text" value="${this.escapeHtml(todo.text)}" aria-label="编辑任务">`
            : `<span class="todo-text">${this.escapeHtml(todo.text)}</span>`}
        </div>
        <div class="actions" aria-label="任务操作">
          <button class="icon-btn edit-btn" type="button" aria-label="编辑任务" title="编辑">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z"></path>
            </svg>
          </button>
          <button class="icon-btn delete-btn" type="button" aria-label="删除任务" title="删除">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
              <path d="M10 11v6"></path>
              <path d="M14 11v6"></path>
              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
            </svg>
          </button>
        </div>
      </li>
    `;
  }

  render() {
    const filteredTodos = this.getFilteredTodos();

    this.elements.todoList.innerHTML = filteredTodos.length === 0
      ? this.getEmptyState()
      : filteredTodos.map((todo) => this.renderTodo(todo)).join('');

    this.updateStats();
  }

  escapeHtml(value) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}

new TodoApp();
