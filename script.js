
        // Clé pour le localStorage
        const STORAGE_KEY = 'budget_data';
        const USER_KEY = 'budget_user';

        // Configuration de la pagination
        const ITEMS_PER_PAGE = 10;
        let currentPage = 1;
        let filteredExpenses = [];
        let selectedExpenses = new Set();

        // API simulée pour la synchronisation cloud
        const CLOUD_API = {
            baseUrl: 'https://jsonplaceholder.typicode.com',
            async login(email, password) {
                return new Promise((resolve) => {
                    setTimeout(() => {
                        resolve({
                            success: true,
                            user: {
                                id: 1,
                                email: email,
                                name: email.split('@')[0]
                            },
                            token: 'fake-jwt-token-' + Date.now()
                        });
                    }, 1000);
                });
            },
            async register(email, password) {
                return new Promise((resolve) => {
                    setTimeout(() => {
                        resolve({
                            success: true,
                            user: {
                                id: Date.now(),
                                email: email,
                                name: email.split('@')[0]
                            },
                            token: 'fake-jwt-token-' + Date.now()
                        });
                    }, 1000);
                });
            },
            async syncData(userId, token, data) {
                return new Promise((resolve) => {
                    setTimeout(() => {
                        console.log('Données synchronisées:', data);
                        resolve({ success: true, timestamp: new Date().toISOString() });
                    }, 1500);
                });
            },
            async getData(userId, token) {
                return new Promise((resolve) => {
                    setTimeout(() => {
                        resolve({
                            success: true,
                            data: JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
                        });
                    }, 1000);
                });
            }
        };

        // Récupérer les dépenses depuis le localStorage
        let expenses = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        let currentUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null');

        // Références aux éléments DOM
        const expenseForm = document.getElementById('expenseForm');
        const expenseList = document.getElementById('expenseList');
        const emptyState = document.getElementById('emptyState');
        const totalExpensesEl = document.getElementById('totalExpenses');
        const averageExpensesEl = document.getElementById('averageExpenses');
        const todayExpensesEl = document.getElementById('todayExpenses');
        const weekExpensesEl = document.getElementById('weekExpenses');
        const filterMonth = document.getElementById('filterMonth');
        const filterCategory = document.getElementById('filterCategory');
        const resetFiltersBtn = document.getElementById('resetFilters');
        const currentMonthEl = document.getElementById('currentMonth');
        const editModal = document.getElementById('editModal');
        const editForm = document.getElementById('editForm');
        const deleteExpenseBtn = document.getElementById('deleteExpense');
        const loginModal = document.getElementById('loginModal');
        const authForm = document.getElementById('authForm');
        const loginBtn = document.getElementById('loginBtn');
        const logoutBtn = document.getElementById('logoutBtn');
        const userAvatar = document.getElementById('userAvatar');
        const userName = document.getElementById('userName');
        const syncButton = document.getElementById('syncButton');
        const syncStatus = document.getElementById('syncStatus');
        const exportCSV = document.getElementById('exportCSV');
        const exportPDF = document.getElementById('exportPDF');
        const exportJSON = document.getElementById('exportJSON');
        const exportRange = document.getElementById('exportRange');
        const customRange = document.getElementById('customRange');

        // Graphiques
        let categoryChart, trendChart, pieChart, comparisonChart;

        // Catégories avec couleurs associées
        const categories = [
            { name: 'Alimentation', color: '#4cc9f0' },
            { name: 'Transport', color: '#f8961e' },
            { name: 'Logement', color: '#7209b7' },
            { name: 'Loisirs', color: '#f72585' },
            { name: 'Santé', color: '#38b000' },
            { name: 'Autres', color: '#f8961e' }
        ];

        // Initialisation
        document.addEventListener('DOMContentLoaded', function () {
            // Initialiser la date du formulaire avec la date d'aujourd'hui
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('date').value = today;

            // Initialiser les options de mois pour le filtre
            initMonthFilter();

            // Afficher le mois en cours
            const now = new Date();
            currentMonthEl.textContent = now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

            // Initialiser l'état de l'utilisateur
            updateUserInterface();

            // Afficher les dépenses
            renderExpenses();

            // Mettre à jour le tableau de bord
            updateDashboard();

            // Initialiser les graphiques
            initCharts();

            // Configurer les écouteurs d'événements pour l'export
            setupExportListeners();

            // Initialiser la page dépenses
            initExpensesPage();

            // Configurer la navigation
            setupNavigation();
        });

        // Configuration de la navigation entre les onglets
        function setupNavigation() {
            document.querySelectorAll('nav a').forEach(link => {
                link.addEventListener('click', function (e) {
                    e.preventDefault();

                    // Mettre à jour l'onglet actif
                    document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
                    this.classList.add('active');

                    // Afficher le contenu correspondant
                    const tab = this.getAttribute('data-tab');
                    document.querySelectorAll('.tab-content').forEach(content => {
                        content.classList.remove('active');
                    });
                    document.getElementById(`${tab}-content`).classList.add('active');

                    // Mettre à jour les graphiques si on est dans l'onglet analytics
                    if (tab === 'analytics') {
                        setTimeout(() => {
                            updateCharts();
                        }, 100);
                    }

                    // Mettre à jour la page dépenses si on y accède
                    if (tab === 'expenses') {
                        setTimeout(() => {
                            applyFilters();
                        }, 100);
                    }
                });
            });
        }

        // [TOUTES LES FONCTIONS PRÉCÉDENTES RESTENT IDENTIQUES]
        // Initialiser le filtre de mois
        function initMonthFilter() {
            const months = [];
            const now = new Date();

            // Ajouter les 12 derniers mois
            for (let i = 11; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                const displayName = date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

                months.push({ value: monthYear, display: displayName });
            }

            // Ajouter les options au select
            months.forEach(month => {
                const option = document.createElement('option');
                option.value = month.value;
                option.textContent = month.display;
                filterMonth.appendChild(option);
            });
        }

        // Initialiser les graphiques
        function initCharts() {
            const categoryCtx = document.getElementById('categoryChart').getContext('2d');
            const trendCtx = document.getElementById('trendChart').getContext('2d');
            const pieCtx = document.getElementById('pieChart').getContext('2d');
            const comparisonCtx = document.getElementById('comparisonChart').getContext('2d');

            categoryChart = new Chart(categoryCtx, {
                type: 'bar',
                data: {
                    labels: categories.map(c => c.name),
                    datasets: [{
                        label: 'Dépenses par catégorie (MAD)',
                        data: categories.map(c => 0),
                        backgroundColor: categories.map(c => c.color),
                        borderColor: categories.map(c => c.color),
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            trendChart = new Chart(trendCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Dépenses mensuelles (MAD)',
                        data: [],
                        borderColor: '#4361ee',
                        backgroundColor: 'rgba(67, 97, 238, 0.1)',
                        tension: 0.3,
                        fill: true
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            pieChart = new Chart(pieCtx, {
                type: 'pie',
                data: {
                    labels: categories.map(c => c.name),
                    datasets: [{
                        data: categories.map(c => 0),
                        backgroundColor: categories.map(c => c.color),
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false
                }
            });

            comparisonChart = new Chart(comparisonCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: []
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            });

            updateCharts();
        }

        // Mettre à jour tous les graphiques
        function updateCharts() {
            updateCategoryChart();
            updateTrendChart();
            updatePieChart();
            updateComparisonChart();
        }

        // Mettre à jour le graphique des catégories
        function updateCategoryChart() {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            // Filtrer les dépenses du mois en cours
            const monthExpenses = expenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            });

            // Calculer le total par catégorie
            const categoryTotals = {};
            categories.forEach(cat => {
                categoryTotals[cat.name] = 0;
            });

            monthExpenses.forEach(expense => {
                if (categoryTotals.hasOwnProperty(expense.category)) {
                    categoryTotals[expense.category] += expense.amount;
                } else {
                    categoryTotals[expense.category] = expense.amount;
                }
            });

            // Mettre à jour les données du graphique
            categoryChart.data.datasets[0].data = categories.map(cat => categoryTotals[cat.name]);
            categoryChart.update();
        }

        // Mettre à jour le graphique de tendance
        function updateTrendChart() {
            const now = new Date();
            const months = [];
            const data = [];

            // Générer les 6 derniers mois
            for (let i = 5; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthYear = date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
                months.push(monthYear);

                // Calculer le total pour ce mois
                const monthTotal = expenses.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate.getMonth() === date.getMonth() &&
                        expenseDate.getFullYear() === date.getFullYear();
                }).reduce((sum, expense) => sum + expense.amount, 0);

                data.push(monthTotal);
            }

            trendChart.data.labels = months;
            trendChart.data.datasets[0].data = data;
            trendChart.update();
        }

        // Mettre à jour le graphique circulaire
        function updatePieChart() {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            // Filtrer les dépenses du mois en cours
            const monthExpenses = expenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            });

            // Calculer le total par catégorie
            const categoryTotals = {};
            categories.forEach(cat => {
                categoryTotals[cat.name] = 0;
            });

            monthExpenses.forEach(expense => {
                if (categoryTotals.hasOwnProperty(expense.category)) {
                    categoryTotals[expense.category] += expense.amount;
                } else {
                    categoryTotals[expense.category] = expense.amount;
                }
            });

            // Mettre à jour les données du graphique
            pieChart.data.datasets[0].data = categories.map(cat => categoryTotals[cat.name]);
            pieChart.update();
        }

        // Mettre à jour le graphique de comparaison
        function updateComparisonChart() {
            const now = new Date();
            const months = [];
            const datasets = [];

            // Générer les 3 derniers mois
            for (let i = 2; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthYear = date.toLocaleDateString('fr-FR', { month: 'short' });
                months.push(monthYear);
            }

            // Créer un jeu de données pour chaque catégorie
            categories.forEach((cat, index) => {
                const data = [];

                months.forEach((month, i) => {
                    const date = new Date(now.getFullYear(), now.getMonth() - (2 - i), 1);

                    const monthTotal = expenses.filter(expense => {
                        const expenseDate = new Date(expense.date);
                        return expenseDate.getMonth() === date.getMonth() &&
                            expenseDate.getFullYear() === date.getFullYear() &&
                            expense.category === cat.name;
                    }).reduce((sum, expense) => sum + expense.amount, 0);

                    data.push(monthTotal);
                });

                datasets.push({
                    label: cat.name,
                    data: data,
                    backgroundColor: cat.color
                });
            });

            comparisonChart.data.labels = months;
            comparisonChart.data.datasets = datasets;
            comparisonChart.update();
        }

        // Ajouter une dépense
        expenseForm.addEventListener('submit', function (e) {
            e.preventDefault();

            const amount = parseFloat(document.getElementById('amount').value);
            const category = document.getElementById('category').value;
            const date = document.getElementById('date').value;
            const desc = document.getElementById('desc').value;

            if (!amount || !category || !date) {
                alert('Veuillez remplir tous les champs obligatoires.');
                return;
            }

            const expense = {
                id: Date.now(),
                amount,
                category,
                date,
                desc,
                userId: currentUser ? currentUser.id : null
            };

            expenses.push(expense);
            saveToLocalStorage();
            renderExpenses();
            updateDashboard();
            updateCharts();

            // Réinitialiser le formulaire
            expenseForm.reset();
            document.getElementById('date').value = new Date().toISOString().split('T')[0];
        });

        // Afficher les dépenses
        function renderExpenses() {
            expenseList.innerHTML = '';

            // Appliquer les filtres
            let filteredExpenses = [...expenses];

            const selectedMonth = filterMonth.value;
            const selectedCategory = filterCategory.value;

            if (selectedMonth) {
                filteredExpenses = filteredExpenses.filter(expense => {
                    const expenseMonth = expense.date.substring(0, 7); // Format YYYY-MM
                    return expenseMonth === selectedMonth;
                });
            }

            if (selectedCategory) {
                filteredExpenses = filteredExpenses.filter(expense => expense.category === selectedCategory);
            }

            // Trier par date (plus récent en premier)
            filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));

            // Afficher ou masquer l'état vide
            if (filteredExpenses.length === 0) {
                emptyState.style.display = 'block';
            } else {
                emptyState.style.display = 'none';

                // Afficher chaque dépense
                filteredExpenses.forEach(expense => {
                    const li = document.createElement('li');
                    li.className = 'expense-item';

                    const categoryInfo = categories.find(cat => cat.name === expense.category);
                    const categoryClass = categoryInfo ? '' : 'category-color-2';
                    const categoryColor = categoryInfo ? categoryInfo.color : '#f8961e';

                    li.innerHTML = `
                        <div class="expense-info">
                            <div>
                                <span class="expense-category" style="background-color: ${categoryColor}">${expense.category}</span>
                                <span class="expense-amount">${expense.amount.toFixed(2)} MAD</span>
                            </div>
                            <div class="expense-date">${formatDate(expense.date)}</div>
                            ${expense.desc ? `<div>${expense.desc}</div>` : ''}
                        </div>
                        <div class="expense-actions">
                            <button class="edit-btn" data-id="${expense.id}">Modifier</button>
                        </div>
                    `;

                    expenseList.appendChild(li);
                });

                // Ajouter les écouteurs d'événements pour les boutons de modification
                document.querySelectorAll('.edit-btn').forEach(btn => {
                    btn.addEventListener('click', function () {
                        const id = parseInt(this.getAttribute('data-id'));
                        openEditModal(id);
                    });
                });
            }
        }

        // Ouvrir le modal d'édition
        function openEditModal(id) {
            const expense = expenses.find(e => e.id === id);
            if (!expense) return;

            document.getElementById('editId').value = expense.id;
            document.getElementById('editAmount').value = expense.amount;
            document.getElementById('editCategory').value = expense.category;
            document.getElementById('editDate').value = expense.date;
            document.getElementById('editDesc').value = expense.desc || '';

            editModal.style.display = 'flex';

            // Configurer le bouton de suppression
            deleteExpenseBtn.onclick = function () {
                if (confirm('Êtes-vous sûr de vouloir supprimer cette dépense ?')) {
                    expenses = expenses.filter(e => e.id !== id);
                    selectedExpenses.delete(id);
                    saveToLocalStorage();
                    renderExpenses();
                    updateDashboard();
                    updateCharts();
                    applyFilters();
                    editModal.style.display = 'none';
                }
            };
        }

        // Fermer le modal d'édition
        document.querySelector('.close-modal').addEventListener('click', function () {
            editModal.style.display = 'none';
        });

        // Enregistrer les modifications
        editForm.addEventListener('submit', function (e) {
            e.preventDefault();

            const id = parseInt(document.getElementById('editId').value);
            const amount = parseFloat(document.getElementById('editAmount').value);
            const category = document.getElementById('editCategory').value;
            const date = document.getElementById('editDate').value;
            const desc = document.getElementById('editDesc').value;

            const expenseIndex = expenses.findIndex(e => e.id === id);
            if (expenseIndex !== -1) {
                expenses[expenseIndex] = {
                    id,
                    amount,
                    category,
                    date,
                    desc,
                    userId: currentUser ? currentUser.id : null
                };

                saveToLocalStorage();
                renderExpenses();
                updateDashboard();
                updateCharts();
                applyFilters();
                editModal.style.display = 'none';
            }
        });

        // Mettre à jour le tableau de bord
        function updateDashboard() {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();
            const today = now.toISOString().split('T')[0];

            // Calculer le début de la semaine (lundi)
            const startOfWeek = new Date(now);
            startOfWeek.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1));
            startOfWeek.setHours(0, 0, 0, 0);

            // Total du mois en cours
            const monthExpenses = expenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getMonth() === currentMonth && expenseDate.getFullYear() === currentYear;
            });

            const totalMonth = monthExpenses.reduce((sum, expense) => sum + expense.amount, 0);
            totalExpensesEl.textContent = `${totalMonth.toFixed(2)} MAD`;

            // Moyenne des dépenses du mois
            const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
            const dayOfMonth = now.getDate();
            const average = totalMonth / dayOfMonth;
            averageExpensesEl.textContent = `${average.toFixed(2)} MAD`;

            // Dépenses d'aujourd'hui
            const todayExpenses = expenses.filter(expense => expense.date === today)
                .reduce((sum, expense) => sum + expense.amount, 0);
            todayExpensesEl.textContent = `${todayExpenses.toFixed(2)} MAD`;

            // Dépenses de cette semaine
            const weekExpenses = expenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= startOfWeek && expenseDate <= now;
            }).reduce((sum, expense) => sum + expense.amount, 0);
            weekExpensesEl.textContent = `${weekExpenses.toFixed(2)} MAD`;
        }

        // Appliquer les filtres
        filterMonth.addEventListener('change', renderExpenses);
        filterCategory.addEventListener('change', renderExpenses);

        // Réinitialiser les filtres
        resetFiltersBtn.addEventListener('click', function () {
            filterMonth.value = '';
            filterCategory.value = '';
            renderExpenses();
        });

        // Gestion de l'authentification
        loginBtn.addEventListener('click', function () {
            if (currentUser) {
                // Déconnexion
                currentUser = null;
                localStorage.removeItem(USER_KEY);
                updateUserInterface();
            } else {
                // Ouverture du modal de connexion
                loginModal.style.display = 'flex';
            }
        });

        // Onglets d'authentification
        document.querySelectorAll('.auth-tab').forEach(tab => {
            tab.addEventListener('click', function () {
                document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
                this.classList.add('active');

                const authType = this.getAttribute('data-auth');
                const confirmGroup = document.getElementById('confirmPasswordGroup');
                const authSubmit = document.getElementById('authSubmit');

                if (authType === 'register') {
                    confirmGroup.style.display = 'block';
                    authSubmit.textContent = "S'inscrire";
                } else {
                    confirmGroup.style.display = 'none';
                    authSubmit.textContent = 'Se connecter';
                }
            });
        });

        // Fermer le modal de connexion
        document.querySelectorAll('.close-modal').forEach(btn => {
            if (btn.closest('#loginModal')) {
                btn.addEventListener('click', function () {
                    loginModal.style.display = 'none';
                });
            }
        });

        // Soumission du formulaire d'authentification
        authForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const email = document.getElementById('authEmail').value;
            const password = document.getElementById('authPassword').value;
            const authType = document.querySelector('.auth-tab.active').getAttribute('data-auth');

            try {
                let result;

                if (authType === 'login') {
                    result = await CLOUD_API.login(email, password);
                } else {
                    const confirmPassword = document.getElementById('authConfirmPassword').value;
                    if (password !== confirmPassword) {
                        alert('Les mots de passe ne correspondent pas.');
                        return;
                    }
                    result = await CLOUD_API.register(email, password);
                }

                if (result.success) {
                    currentUser = {
                        id: result.user.id,
                        email: result.user.email,
                        name: result.user.name,
                        token: result.token
                    };

                    localStorage.setItem(USER_KEY, JSON.stringify(currentUser));
                    updateUserInterface();
                    loginModal.style.display = 'none';
                    authForm.reset();

                    // Synchroniser les données après connexion
                    syncData();
                } else {
                    alert('Erreur d\'authentification. Veuillez réessayer.');
                }
            } catch (error) {
                console.error('Erreur d\'authentification:', error);
                alert('Une erreur est survenue lors de l\'authentification.');
            }
        });

        // Synchronisation des données
        syncButton.addEventListener('click', function () {
            syncData();
        });

        async function syncData() {
            if (!currentUser) {
                alert('Veuillez vous connecter pour synchroniser vos données.');
                return;
            }

            try {
                setSyncStatus('syncing', 'Synchronisation en cours...');

                // Envoyer les données locales au cloud
                await CLOUD_API.syncData(currentUser.id, currentUser.token, expenses);

                // Récupérer les données du cloud (simulation)
                const result = await CLOUD_API.getData(currentUser.id, currentUser.token);

                if (result.success) {
                    // Fusionner les données locales et cloud (stratégie simple: priorité au cloud)
                    expenses = result.data;
                    saveToLocalStorage();
                    renderExpenses();
                    updateDashboard();
                    updateCharts();
                    applyFilters();

                    setSyncStatus('synced', 'Données synchronisées');
                    setTimeout(() => {
                        setSyncStatus('', 'Prêt pour la prochaine synchronisation');
                    }, 3000);
                }
            } catch (error) {
                console.error('Erreur de synchronisation:', error);
                setSyncStatus('error', 'Erreur de synchronisation');
            }
        }

        function setSyncStatus(status, message) {
            syncStatus.className = 'sync-status ' + status;
            syncStatus.innerHTML = `<i class="fas fa-cloud"></i> <span>${message}</span>`;
        }

        // Mettre à jour l'interface utilisateur
        function updateUserInterface() {
            if (currentUser) {
                userAvatar.textContent = currentUser.name.charAt(0).toUpperCase();
                userName.textContent = currentUser.name;
                loginBtn.textContent = 'Déconnexion';
                syncButton.disabled = false;
            } else {
                userAvatar.textContent = 'U';
                userName.textContent = 'Utilisateur';
                loginBtn.textContent = 'Connexion';
                syncButton.disabled = true;
                setSyncStatus('', 'Données locales uniquement');
            }
        }

        // Configuration des écouteurs d'événements pour l'export
        function setupExportListeners() {
            // Gestion de la période d'export personnalisée
            exportRange.addEventListener('change', function () {
                if (this.value === 'custom') {
                    customRange.style.display = 'block';
                } else {
                    customRange.style.display = 'none';
                }
            });

            // Export CSV
            exportCSV.addEventListener('click', function () {
                exportData('csv');
            });

            // Export PDF
            exportPDF.addEventListener('click', function () {
                exportData('pdf');
            });

            // Export JSON
            exportJSON.addEventListener('click', function () {
                exportData('json');
            });
        }

        // Exporter les données
        function exportData(format) {
            let dataToExport = [...expenses];
            const range = exportRange.value;

            // Filtrer selon la période sélectionnée
            if (range !== 'all') {
                const now = new Date();
                let startDate, endDate;

                switch (range) {
                    case 'month':
                        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
                        break;
                    case 'last-month':
                        startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                        endDate = new Date(now.getFullYear(), now.getMonth(), 0);
                        break;
                    case 'year':
                        startDate = new Date(now.getFullYear(), 0, 1);
                        endDate = new Date(now.getFullYear(), 11, 31);
                        break;
                    case 'custom':
                        startDate = new Date(document.getElementById('startDate').value);
                        endDate = new Date(document.getElementById('endDate').value);
                        break;
                }

                dataToExport = dataToExport.filter(expense => {
                    const expenseDate = new Date(expense.date);
                    return expenseDate >= startDate && expenseDate <= endDate;
                });
            }

            if (dataToExport.length === 0) {
                alert('Aucune donnée à exporter pour la période sélectionnée.');
                return;
            }

            // Générer le contenu selon le format
            let content, mimeType, filename;

            switch (format) {
                case 'csv':
                    content = generateCSV(dataToExport);
                    mimeType = 'text/csv';
                    filename = `depenses_${new Date().toISOString().split('T')[0]}.csv`;
                    break;
                case 'pdf':
                    // Simulation d'export PDF
                    alert('Fonctionnalité PDF à implémenter avec une librairie dédiée');
                    return;
                case 'json':
                    content = JSON.stringify(dataToExport, null, 2);
                    mimeType = 'application/json';
                    filename = `depenses_${new Date().toISOString().split('T')[0]}.json`;
                    break;
            }

            // Télécharger le fichier
            downloadFile(content, mimeType, filename);
        }

        // Générer un CSV
        function generateCSV(data) {
            const headers = ['Date', 'Catégorie', 'Montant (MAD)', 'Description'];
            const rows = data.map(expense => [
                expense.date,
                expense.category,
                expense.amount.toFixed(2),
                expense.desc || ''
            ]);

            return [headers, ...rows]
                .map(row => row.map(field => `"${field}"`).join(','))
                .join('\n');
        }

        // Télécharger un fichier
        function downloadFile(content, mimeType, filename) {
            const blob = new Blob([content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }

        // =============================================
        // FONCTIONS SPÉCIFIQUES À LA PAGE DÉPENSES
        // =============================================

        // Initialisation de la page dépenses
        function initExpensesPage() {
            // Appliquer les filtres par défaut
            applyFilters();

            // Configurer les écouteurs d'événements
            setupExpensesEventListeners();

            // Mettre à jour les statistiques
            updateExpensesStats();
        }

        // Configurer les écouteurs d'événements pour la page dépenses
        function setupExpensesEventListeners() {
            // Filtres
            document.getElementById('applyFilters').addEventListener('click', applyFilters);
            document.getElementById('resetAllFilters').addEventListener('click', resetAllFilters);

            // Recherche en temps réel
            document.getElementById('expenseSearch').addEventListener('input', debounce(applyFilters, 300));

            // Actions en lot
            document.getElementById('selectAll').addEventListener('change', toggleSelectAll);
            document.getElementById('deleteSelected').addEventListener('click', deleteSelectedExpenses);
            document.getElementById('exportSelection').addEventListener('click', exportSelectedExpenses);
            document.getElementById('addExpenseBtn').addEventListener('click', showAddExpenseForm);

            // Pagination
            document.getElementById('prevPage').addEventListener('click', goToPrevPage);
            document.getElementById('nextPage').addEventListener('click', goToNextPage);

            // Tri
            document.getElementById('sortBy').addEventListener('change', applyFilters);
        }

        // Appliquer tous les filtres (page dépenses)
        function applyFilters() {
            const searchTerm = document.getElementById('expenseSearch').value.toLowerCase();
            const dateRange = document.getElementById('dateRange').value;
            const amountRange = document.getElementById('amountRange').value;
            const categoryFilter = document.getElementById('categoryFilter').value;
            const sortBy = document.getElementById('sortBy').value;

            // Filtrer les dépenses
            filteredExpenses = expenses.filter(expense => {
                // Filtre de recherche
                if (searchTerm && !expense.desc?.toLowerCase().includes(searchTerm) &&
                    !expense.category.toLowerCase().includes(searchTerm)) {
                    return false;
                }

                // Filtre par date
                if (dateRange !== 'all') {
                    const expenseDate = new Date(expense.date);
                    const today = new Date();

                    switch (dateRange) {
                        case 'today':
                            if (expense.date !== today.toISOString().split('T')[0]) return false;
                            break;
                        case 'week':
                            const startOfWeek = new Date(today);
                            startOfWeek.setDate(today.getDate() - today.getDay());
                            if (expenseDate < startOfWeek) return false;
                            break;
                        case 'month':
                            if (expenseDate.getMonth() !== today.getMonth() ||
                                expenseDate.getFullYear() !== today.getFullYear()) return false;
                            break;
                        case 'last-month':
                            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                            const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                            if (expenseDate < lastMonth || expenseDate > endOfLastMonth) return false;
                            break;
                        case 'year':
                            if (expenseDate.getFullYear() !== today.getFullYear()) return false;
                            break;
                    }
                }

                // Filtre par montant
                if (amountRange !== 'all') {
                    const [min, max] = amountRange.split('-').map(val =>
                        val.endsWith('+') ? parseInt(val) : parseInt(val)
                    );

                    if (amountRange.endsWith('+')) {
                        if (expense.amount < min) return false;
                    } else {
                        if (expense.amount < min || expense.amount > max) return false;
                    }
                }

                // Filtre par catégorie
                if (categoryFilter !== 'all' && expense.category !== categoryFilter) {
                    return false;
                }

                return true;
            });

            // Trier les dépenses
            sortExpenses(filteredExpenses, sortBy);

            // Réinitialiser la pagination
            currentPage = 1;
            selectedExpenses.clear();

            // Afficher les résultats
            renderExpensesTable();
            updatePagination();
            updateExpensesStats();
        }

        // Trier les dépenses
        function sortExpenses(expensesArray, sortBy) {
            switch (sortBy) {
                case 'date-desc':
                    expensesArray.sort((a, b) => new Date(b.date) - new Date(a.date));
                    break;
                case 'date-asc':
                    expensesArray.sort((a, b) => new Date(a.date) - new Date(b.date));
                    break;
                case 'amount-desc':
                    expensesArray.sort((a, b) => b.amount - a.amount);
                    break;
                case 'amount-asc':
                    expensesArray.sort((a, b) => a.amount - b.amount);
                    break;
                case 'category':
                    expensesArray.sort((a, b) => a.category.localeCompare(b.category));
                    break;
            }
        }

        // Afficher le tableau des dépenses
        function renderExpensesTable() {
            const tbody = document.getElementById('expensesTableBody');
            const emptyTable = document.getElementById('emptyTable');

            tbody.innerHTML = '';

            if (filteredExpenses.length === 0) {
                emptyTable.style.display = 'block';
                return;
            }

            emptyTable.style.display = 'none';

            // Calculer l'index de début et fin pour la pagination
            const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
            const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, filteredExpenses.length);
            const pageExpenses = filteredExpenses.slice(startIndex, endIndex);

            pageExpenses.forEach(expense => {
                const row = document.createElement('tr');
                const categoryInfo = categories.find(cat => cat.name === expense.category);
                const categoryColor = categoryInfo ? categoryInfo.color : '#f8961e';

                row.innerHTML = `
                    <td>
                        <input type="checkbox" class="expense-checkbox" value="${expense.id}" 
                               ${selectedExpenses.has(expense.id) ? 'checked' : ''}>
                    </td>
                    <td>${formatDate(expense.date)}</td>
                    <td>
                        <span class="category-badge" style="background-color: ${categoryColor}">
                            ${expense.category}
                        </span>
                    </td>
                    <td><strong>${expense.amount.toFixed(2)} MAD</strong></td>
                    <td>${expense.desc || '-'}</td>
                    <td>
                        <div class="action-buttons">
                            <button class="action-btn edit-btn" onclick="editExpense(${expense.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn delete-btn" onclick="deleteExpense(${expense.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </td>
                `;

                tbody.appendChild(row);
            });

            // Ajouter les écouteurs d'événements pour les cases à cocher
            document.querySelectorAll('.expense-checkbox').forEach(checkbox => {
                checkbox.addEventListener('change', function () {
                    const expenseId = parseInt(this.value);
                    if (this.checked) {
                        selectedExpenses.add(expenseId);
                    } else {
                        selectedExpenses.delete(expenseId);
                    }
                    updateSelectAllCheckbox();
                });
            });
        }

        // Mettre à jour la pagination
        function updatePagination() {
            const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
            const pageNumbers = document.getElementById('pageNumbers');
            const prevBtn = document.getElementById('prevPage');
            const nextBtn = document.getElementById('nextPage');

            // Désactiver les boutons si nécessaire
            prevBtn.disabled = currentPage === 1;
            nextBtn.disabled = currentPage === totalPages || totalPages === 0;

            // Générer les numéros de page
            pageNumbers.innerHTML = '';
            for (let i = 1; i <= totalPages; i++) {
                const pageBtn = document.createElement('button');
                pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
                pageBtn.textContent = i;
                pageBtn.addEventListener('click', () => {
                    currentPage = i;
                    renderExpensesTable();
                    updatePagination();
                });
                pageNumbers.appendChild(pageBtn);
            }
        }

        // Navigation entre les pages
        function goToPrevPage() {
            if (currentPage > 1) {
                currentPage--;
                renderExpensesTable();
                updatePagination();
            }
        }

        function goToNextPage() {
            const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
            if (currentPage < totalPages) {
                currentPage++;
                renderExpensesTable();
                updatePagination();
            }
        }

        // Mettre à jour les statistiques
        function updateExpensesStats() {
            const totalAmount = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0);
            const averageMonthly = calculateAverageMonthly();
            const topCategory = findTopCategory();
            const maxExpense = findMaxExpense();

            document.getElementById('totalExpensesCount').textContent = filteredExpenses.length;
            document.getElementById('totalExpensesAmount').textContent = `${totalAmount.toFixed(2)} MAD`;
            document.getElementById('averageMonthly').textContent = `${averageMonthly.toFixed(2)} MAD`;
            document.getElementById('topCategory').textContent = topCategory;
            document.getElementById('maxExpense').textContent = `${maxExpense.toFixed(2)} MAD`;
        }

        // Calculer la moyenne mensuelle
        function calculateAverageMonthly() {
            if (filteredExpenses.length === 0) return 0;

            const monthlyTotals = {};
            filteredExpenses.forEach(expense => {
                const monthYear = expense.date.substring(0, 7); // YYYY-MM
                monthlyTotals[monthYear] = (monthlyTotals[monthYear] || 0) + expense.amount;
            });

            const monthlyAmounts = Object.values(monthlyTotals);
            return monthlyAmounts.reduce((sum, amount) => sum + amount, 0) / monthlyAmounts.length;
        }

        // Trouver la catégorie principale
        function findTopCategory() {
            if (filteredExpenses.length === 0) return '-';

            const categoryTotals = {};
            filteredExpenses.forEach(expense => {
                categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + 1;
            });

            return Object.keys(categoryTotals).reduce((a, b) =>
                categoryTotals[a] > categoryTotals[b] ? a : b
            );
        }

        // Trouver la dépense maximale
        function findMaxExpense() {
            if (filteredExpenses.length === 0) return 0;
            return Math.max(...filteredExpenses.map(expense => expense.amount));
        }

        // Gestion de la sélection multiple
        function toggleSelectAll() {
            const selectAll = document.getElementById('selectAll');
            const checkboxes = document.querySelectorAll('.expense-checkbox');

            checkboxes.forEach(checkbox => {
                checkbox.checked = selectAll.checked;
                const expenseId = parseInt(checkbox.value);

                if (selectAll.checked) {
                    selectedExpenses.add(expenseId);
                } else {
                    selectedExpenses.delete(expenseId);
                }
            });
        }

        function updateSelectAllCheckbox() {
            const checkboxes = document.querySelectorAll('.expense-checkbox');
            const selectAll = document.getElementById('selectAll');

            if (checkboxes.length === 0) {
                selectAll.checked = false;
                return;
            }

            const allChecked = Array.from(checkboxes).every(checkbox => checkbox.checked);
            selectAll.checked = allChecked;
        }

        // Supprimer les dépenses sélectionnées
        function deleteSelectedExpenses() {
            if (selectedExpenses.size === 0) {
                alert('Veuillez sélectionner au moins une dépense à supprimer.');
                return;
            }

            if (!confirm(`Êtes-vous sûr de vouloir supprimer ${selectedExpenses.size} dépense(s) ?`)) {
                return;
            }

            expenses = expenses.filter(expense => !selectedExpenses.has(expense.id));
            selectedExpenses.clear();
            saveToLocalStorage();
            applyFilters();
            updateDashboard();
            updateCharts();
        }

        // Exporter les dépenses sélectionnées
        function exportSelectedExpenses() {
            if (selectedExpenses.size === 0) {
                alert('Veuillez sélectionner au moins une dépense à exporter.');
                return;
            }

            const selectedExpensesData = expenses.filter(expense => selectedExpenses.has(expense.id));
            const csvContent = generateCSV(selectedExpensesData);
            downloadFile(csvContent, 'text/csv', `depenses_selection_${new Date().toISOString().split('T')[0]}.csv`);
        }

        // Réinitialiser tous les filtres
        function resetAllFilters() {
            document.getElementById('expenseSearch').value = '';
            document.getElementById('dateRange').value = 'all';
            document.getElementById('amountRange').value = 'all';
            document.getElementById('categoryFilter').value = 'all';
            document.getElementById('sortBy').value = 'date-desc';

            applyFilters();
        }

        // Afficher le formulaire d'ajout
        function showAddExpenseForm() {
            // Réinitialiser et afficher le formulaire d'ajout de dépense
            document.getElementById('amount').value = '';
            document.getElementById('category').value = '';
            document.getElementById('date').value = new Date().toISOString().split('T')[0];
            document.getElementById('desc').value = '';

            // Scroll vers le formulaire d'ajout (dans le dashboard)
            document.querySelector('nav a[data-tab="dashboard"]').click();
        }

        // Fonction de debounce pour la recherche
        function debounce(func, wait) {
            let timeout;
            return function executedFunction(...args) {
                const later = () => {
                    clearTimeout(timeout);
                    func(...args);
                };
                clearTimeout(timeout);
                timeout = setTimeout(later, wait);
            };
        }

        // Édition d'une dépense
        function editExpense(id) {
            openEditModal(id);
        }

        // Suppression d'une dépense
        function deleteExpense(id) {
            if (!confirm('Êtes-vous sûr de vouloir supprimer cette dépense ?')) {
                return;
            }

            expenses = expenses.filter(expense => expense.id !== id);
            selectedExpenses.delete(id);
            saveToLocalStorage();
            applyFilters();
            updateDashboard();
            updateCharts();
        }

        // Fonctions utilitaires
        function formatDate(dateString) {
            const date = new Date(dateString);
            return date.toLocaleDateString('fr-FR', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        }

        function saveToLocalStorage() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
        }
