// ========== API CONFIG ==========
// Для Amvera используем полный URL или относительный путь
const API_URL = window.location.origin + '/api';

let currentUser = null;
let authToken = null;
let editingId = null;

// ========== AUTH ==========
async function login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();
    const errorEl = document.getElementById('loginError');

    if (!username || !password) {
        errorEl.textContent = 'Заполните все поля';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            errorEl.textContent = data.error || 'Ошибка входа';
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('token', authToken);
        localStorage.setItem('user', JSON.stringify(currentUser));
        
        errorEl.textContent = '';
        showMainApp();
        loadLeads();
    } catch (error) {
        errorEl.textContent = 'Ошибка соединения с сервером';
    }
}

async function register() {
    const name = document.getElementById('registerName').value.trim();
    const username = document.getElementById('registerUsername').value.trim();
    const password = document.getElementById('registerPassword').value.trim();
    const errorEl = document.getElementById('registerError');

    if (!name || !username || !password) {
        errorEl.textContent = 'Заполните все поля';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            errorEl.textContent = data.error || 'Ошибка регистрации';
            return;
        }

        authToken = data.token;
        currentUser = data.user;
        localStorage.setItem('token', authToken);
        localStorage.setItem('user', JSON.stringify(currentUser));
        
        errorEl.textContent = '';
        showMainApp();
        loadLeads();
    } catch (error) {
        errorEl.textContent = 'Ошибка соединения с сервером';
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    authToken = null;
    currentUser = null;
    document.getElementById('crmContent').style.display = 'none';
    document.getElementById('authContainer').style.display = 'flex';
    showLogin();
}

function showRegister() {
    document.getElementById('loginForm').style.display = 'none';
    document.getElementById('registerForm').style.display = 'block';
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';
}

function showLogin() {
    document.getElementById('registerForm').style.display = 'none';
    document.getElementById('loginForm').style.display = 'block';
    document.getElementById('loginError').textContent = '';
    document.getElementById('registerError').textContent = '';
}

function showMainApp() {
    document.getElementById('authContainer').style.display = 'none';
    document.getElementById('crmContent').style.display = 'block';
    
    // Обновляем информацию о пользователе
    const avatar = document.querySelector('.user-avatar');
    const userName = document.querySelector('.user-name');
    if (currentUser) {
        const initials = currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase();
        avatar.textContent = initials || 'U';
        userName.textContent = currentUser.name;
    }
}

// ========== LEADS API ==========
async function loadLeads() {
    try {
        const response = await fetch(`${API_URL}/leads`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                logout();
                return;
            }
            throw new Error('Ошибка загрузки лидов');
        }

        const leads = await response.json();
        renderLeads(leads);
        updateStats(leads);
    } catch (error) {
        console.error('Error loading leads:', error);
    }
}

async function createLead(leadData) {
    try {
        const response = await fetch(`${API_URL}/leads`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(leadData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка создания лида');
        }

        await loadLeads();
        resetForm();
    } catch (error) {
        alert(error.message);
    }
}

async function updateLead(id, leadData) {
    try {
        const response = await fetch(`${API_URL}/leads/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(leadData)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка обновления лида');
        }

        await loadLeads();
        resetForm();
    } catch (error) {
        alert(error.message);
    }
}

async function deleteLead(id) {
    if (!confirm('Вы уверены, что хотите удалить этот лид?')) return;

    try {
        const response = await fetch(`${API_URL}/leads/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка удаления лида');
        }

        await loadLeads();
    } catch (error) {
        alert(error.message);
    }
}

async function updateLeadStatus(id, status) {
    try {
        const response = await fetch(`${API_URL}/leads/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ status })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка обновления статуса');
        }

        await loadLeads();
    } catch (error) {
        alert(error.message);
    }
}

async function updateLeadReminder(id, reminderDate) {
    try {
        const response = await fetch(`${API_URL}/leads/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ reminderDate })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Ошибка обновления напоминания');
        }

        await loadLeads();
    } catch (error) {
        alert(error.message);
    }
}

// ========== RENDER ==========
function renderLeads(leads) {
    const columns = {
        'Новый': document.getElementById('column-Новый'),
        'В работе': document.getElementById('column-В работе'),
        'Закрыт': document.getElementById('column-Закрыт')
    };

    // Очищаем колонки
    Object.values(columns).forEach(col => col.innerHTML = '');

    // Сортируем лиды: сначала с напоминанием (по дате)
    const sortedLeads = [...leads].sort((a, b) => {
        if (a.reminder_date && !b.reminder_date) return -1;
        if (!a.reminder_date && b.reminder_date) return 1;
        if (a.reminder_date && b.reminder_date) {
            return new Date(a.reminder_date) - new Date(b.reminder_date);
        }
        return new Date(b.created_at) - new Date(a.created_at);
    });

    sortedLeads.forEach(lead => {
        const card = createCard(lead);
        const column = columns[lead.status];
        if (column) {
            column.appendChild(card);
        }
    });

    // Обновляем счетчики
    updateColumnCounts(leads);
}

function createCard(lead) {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = lead.id;

    const isOverdue = lead.reminder_date && new Date(lead.reminder_date) < new Date();
    const today = new Date().toISOString().split('T')[0];

    card.innerHTML = `
        <div class="card-header">
            <div>
                <div class="card-name">${escapeHtml(lead.name)}</div>
                ${lead.company ? `<div class="card-company">${escapeHtml(lead.company)}</div>` : ''}
                ${lead.phone ? `<div class="card-phone">${escapeHtml(lead.phone)}</div>` : ''}
            </div>
            <div style="display:flex; gap:4px; align-items:center;">
                <button class="btn-edit" onclick="editLead(${lead.id})" title="Редактировать">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                </button>
                <button class="btn-delete" onclick="deleteLead(${lead.id})">✕</button>
            </div>
        </div>
        ${isOverdue ? `<div class="card-reminder" style="color: var(--red); background: rgba(239,68,68,0.08);">
            ⚠️ Просрочено: ${formatDate(lead.reminder_date)}
        </div>` : lead.reminder_date ? `<div class="card-reminder">
            📅 ${formatDate(lead.reminder_date)}
        </div>` : ''}
        ${lead.comment ? `<div class="card-comment">${escapeHtml(lead.comment)}</div>` : ''}
        <div class="card-actions">
            <select onchange="updateLeadStatus(${lead.id}, this.value)">
                <option value="Новый" ${lead.status === 'Новый' ? 'selected' : ''}>Новый</option>
                <option value="В работе" ${lead.status === 'В работе' ? 'selected' : ''}>В работе</option>
                <option value="Закрыт" ${lead.status === 'Закрыт' ? 'selected' : ''}>Закрыт</option>
            </select>
            <input type="date" class="reminder-input" value="${lead.reminder_date || ''}" 
                   onchange="updateLeadReminder(${lead.id}, this.value)" />
        </div>
    `;

    return card;
}

function updateStats(leads) {
    document.getElementById('totalLeads').textContent = leads.length;
    document.getElementById('inProgressLeads').textContent = leads.filter(l => l.status === 'В работе').length;
    document.getElementById('closedLeads').textContent = leads.filter(l => l.status === 'Закрыт').length;
}

function updateColumnCounts(leads) {
    const statuses = ['Новый', 'В работе', 'Закрыт'];
    statuses.forEach(status => {
        const count = leads.filter(l => l.status === status).length;
        const el = document.getElementById(`count-${status}`);
        if (el) el.textContent = count;
    });
}

// ========== FORM HANDLING ==========
document.getElementById('clientForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const leadData = {
        name: document.getElementById('name').value.trim(),
        phone: document.getElementById('phone').value.trim(),
        company: document.getElementById('company').value.trim(),
        status: document.getElementById('status').value,
        reminderDate: document.getElementById('reminderDate').value || null,
        comment: document.getElementById('comment').value.trim()
    };

    if (!leadData.name) {
        alert('Введите имя клиента');
        return;
    }

    const editId = document.getElementById('editId').value;
    if (editId) {
        await updateLead(editId, leadData);
    } else {
        await createLead(leadData);
    }
});

function editLead(id) {
    // Получаем данные лида
    const card = document.querySelector(`.card[data-id="${id}"]`);
    if (!card) return;

    // Загружаем полные данные с сервера
    fetch(`${API_URL}/leads/${id}`, {
        headers: { 'Authorization': `Bearer ${authToken}` }
    })
    .then(res => res.json())
    .then(lead => {
        document.getElementById('editId').value = lead.id;
        document.getElementById('name').value = lead.name;
        document.getElementById('phone').value = lead.phone || '';
        document.getElementById('company').value = lead.company || '';
        document.getElementById('status').value = lead.status;
        document.getElementById('reminderDate').value = lead.reminder_date || '';
        document.getElementById('comment').value = lead.comment || '';
        
        document.getElementById('formTitle').textContent = 'Редактировать лид';
        document.getElementById('formSubtitle').textContent = 'Измените данные клиента';
        document.getElementById('submitBtn').innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                <polyline points="17 21 17 13 7 13 7 21"/>
                <polyline points="7 3 7 8 15 8"/>
            </svg>
            Сохранить изменения
        `;
        document.getElementById('cancelEditBtn').style.display = 'inline-flex';
        document.getElementById('submitBtn').style.background = 'var(--green)';
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    })
    .catch(error => {
        alert('Ошибка загрузки данных');
    });
}

function cancelEdit() {
    resetForm();
}

function resetForm() {
    document.getElementById('editId').value = '';
    document.getElementById('clientForm').reset();
    document.getElementById('formTitle').textContent = 'Новый лид';
    document.getElementById('formSubtitle').textContent = 'Добавьте нового клиента в систему';
    document.getElementById('submitBtn').innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
        </svg>
        Добавить лид
    `;
    document.getElementById('cancelEditBtn').style.display = 'none';
    document.getElementById('submitBtn').style.background = '';
}

// ========== UTILITY FUNCTIONS ==========
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// ========== INIT ==========
// Проверяем сохраненную сессию
document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));

    if (token && user) {
        authToken = token;
        currentUser = user;
        
        // Проверяем валидность токена
        fetch(`${API_URL}/auth/verify`, {
            headers: { 'Authorization': `Bearer ${token}` }
        })
        .then(res => {
            if (!res.ok) {
                throw new Error('Неверный токен');
            }
            return res.json();
        })
        .then(data => {
            currentUser = data.user;
            showMainApp();
            loadLeads();
        })
        .catch(() => {
            logout();
        });
    }
});

// Обработка Enter в формах
document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const loginForm = document.getElementById('loginForm');
        const registerForm = document.getElementById('registerForm');
        
        if (loginForm.style.display !== 'none') {
            login();
        } else if (registerForm.style.display !== 'none') {
            register();
        }
    }
});

