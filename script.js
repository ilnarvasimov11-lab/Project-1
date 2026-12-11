document.addEventListener('DOMContentLoaded', () => {
    const calendarBody = document.getElementById('calendar-body');
    const monthYearElement = document.getElementById('month-year');
    const prevMonthBtn = document.getElementById('prev-month');
    const nextMonthBtn = document.getElementById('next-month');
    const toggleTooltipsBtn = document.getElementById('toggle-tooltips-btn');
    const instructionsHeader = document.querySelector('.instructions-header');
    const userInstructionsContainer = document.getElementById('user-instructions-container');
    const userInstructionsDiv = document.getElementById('user-instructions');
    const toggleInstructionsBtn = document.getElementById('toggle-instructions-btn');
    const eventInput = document.getElementById('event-input');
    const eventCategorySelect = document.getElementById('event-category');
    const addEventBtn = document.getElementById('add-event-btn');
    const eventListElement = document.getElementById('event-list');
    const selectedDayTitle = document.getElementById('selected-day-title');

    let currentDate = new Date();
    let selectedDate = new Date();

    const months = [
        "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
        "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
    ];

    // --- Список основных праздников ---
    const holidays = {
        '01-01': { name: 'Новый год', type: 'holiday' },
        '01-07': { name: 'Рождество Христово', type: 'holiday' },
        '02-23': { name: 'День защитника Отечества', type: 'holiday' },
        '03-08': { name: 'Международный женский день', type: 'holiday' },
        '04-01': { name: 'День смеха', type: 'holiday' },
        '04-12': { name: 'День космонавтики', type: 'holiday' },
        '05-01': { name: 'Праздник Весны и Труда', type: 'holiday' },
        '05-09': { name: 'День Победы', type: 'holiday' },
        '06-12': { name: 'День России', type: 'holiday' },
        '09-01': { name: 'День знаний', type: 'holiday' },
        '11-04': { name: 'День народного единства', type: 'holiday' },
    };

    // --- Категории событий ---
    const categories = [
        { id: 'work', name: 'Работа', colorClass: 'category-work' },
        { id: 'personal', name: 'Личное', colorClass: 'category-personal' },
        { id: 'meeting', name: 'Встреча', colorClass: 'category-meeting' },
        { id: 'reminder', name: 'Напоминание', colorClass: 'category-reminder' },
        { id: 'other', name: 'Другое', colorClass: 'category-other' }
    ];

    // Хранилище событий: { 'YYYY-MM-DD': [{ text: 'Событие 1', id: 'unique_id_1', category: 'work', categoryColorClass: 'category-work' }] }
    let events = {};

    // --- Счетчик посещений ---
    const visitCountElement = document.createElement('div');
    visitCountElement.id = 'visit-count';
    const calendarHeader = document.querySelector('.calendar-header');
    if (calendarHeader) {
        calendarHeader.parentNode.insertBefore(visitCountElement, calendarHeader);
    }

    let tooltipsEnabled = true; // По умолчанию подсказки включены
    let instructionsVisible = true; // По умолчанию инструкция видна

    function updateVisitCount() {
        let count = localStorage.getItem('websiteVisits');
        count = count ? parseInt(count) : 0;
        count++;
        localStorage.setItem('websiteVisits', count);
        return count;
    }

    function displayVisitCount() {
        const count = updateVisitCount();
        const visitCountElement = document.getElementById('visit-count');
        if (visitCountElement) {
            visitCountElement.textContent = `Посещений сайта: ${count}`;
        }
    }

    // --- Функции для работы с датами и событиями ---

    function getDateKey(date) {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function loadEventsFromStorage() {
        const storedEvents = localStorage.getItem('calendarEvents');
        if (storedEvents) {
            events = JSON.parse(storedEvents);
        }
    }

    function saveEventsToStorage() {
        localStorage.setItem('calendarEvents', JSON.stringify(events));
    }

    function getCategoryColorClass(category_id) {
        const category = categories.find(cat => cat.id === category_id);
        return category ? category.colorClass : 'category-other';
    }

    // Отрисовка индикатора событий и праздников в ячейке
    function renderEventIndicator(cell, dateKey) {
        const dayEvents = events[dateKey];
        const holidayInfo = holidays[dateKey.substring(5)];

        if ((dayEvents && dayEvents.length > 0) || holidayInfo) {
            const indicator = document.createElement('div');
            indicator.classList.add('event-indicator-container');

            // Праздник
            if (holidayInfo) {
                const holidayMarker = document.createElement('span');
                holidayMarker.classList.add('holiday-marker');
                holidayMarker.title = holidayInfo.name;
                indicator.appendChild(holidayMarker);
            }

            // Количество событий
            if (dayEvents && dayEvents.length > 0) {
                const countSpan = document.createElement('span');
                countSpan.classList.add('event-count');
                countSpan.textContent = dayEvents.length;
                indicator.appendChild(countSpan);
            }

            // Индикатор категории первого события (если есть)
            if (dayEvents && dayEvents.length > 0 && dayEvents[0].category) {
                const categoryColorClass = getCategoryColorClass(dayEvents[0].category);
                const categoryIndicator = document.createElement('span');
                categoryIndicator.classList.add('event-category-indicator');
                categoryIndicator.classList.add(categoryColorClass);
                indicator.appendChild(categoryIndicator);
            }

            cell.appendChild(indicator);
        }
    }

    // --- Функция для применения цвета категории к ВЫДЕЛЕННОЙ ячейке ---
    function applyCategoryColorToCell(dateKey) {
        const dayEvents = events[dateKey];
        const holidayInfo = holidays[dateKey.substring(5)];
        const dateParts = dateKey.split('-');

        document.querySelectorAll('.selected-day').forEach(cell => {
            categories.forEach(cat => {
                cell.classList.remove(cat.colorClass);
            });
            // Подсказка будет управляться setCellTitle
        });

        const selectedCell = document.querySelector(`td[data-date="${dateKey}"]`);

        if (selectedCell && selectedCell.classList.contains('selected-day')) {
            let tooltipText = "";

            if (holidayInfo) {
                tooltipText = holidayInfo.name;
            }

            if (dayEvents && dayEvents.length > 0 && dayEvents[0].category) {
                const categoryColorClass = getCategoryColorClass(dayEvents[0].category);
                selectedCell.classList.add(categoryColorClass);

                const truncatedEventText = dayEvents[0].text.length > 50 ? dayEvents[0].text.substring(0, 50) + '...' : dayEvents[0].text;
                const categoryName = categories.find(cat => cat.id === dayEvents[0].category)?.name || 'Другое';
                tooltipText = `Событие: ${truncatedEventText}\nКатегория: ${categoryName}`;
            } else if (holidayInfo) {
                tooltipText = holidayInfo.name;
            } else {
                const dateObj = new Date(dateParts[0], dateParts[1]-1, dateParts[2]);
                tooltipText = `Выбран день: ${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
            }

            setCellTitle(selectedCell, tooltipText);
        }
    }

    // --- Функция для управления title атрибутом в зависимости от tooltipsEnabled ---
    function setCellTitle(cell, titleText) {
        if (tooltipsEnabled && titleText) {
            cell.title = titleText;
        } else {
            cell.removeAttribute('title');
        }
    }

    // --- Основная функция отрисовки календаря ---
    function renderCalendar() {
        const year = currentDate.getFullYear();
        const month = currentDate.getMonth();

        monthYearElement.textContent = `${months[month]} ${year}`;
        calendarBody.innerHTML = '';

        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const startDayIndex = (firstDayOfMonth === 0) ? 6 : firstDayOfMonth - 1; // 0=Пн, 6=Вс

        let date = 1;
        let cellsDrawn = 0;

        for (let i = 0; i < 5; i++) { // Рисуем максимум 5 недель
            let row = document.createElement('tr');
            for (let j = 0; j < 7; j++) {
                let cell = document.createElement('td');
                const cellDate = new Date(year, month, date);
                const currentMonthKey = getDateKey(cellDate);
                const holidayKey = currentMonthKey.substring(5);
                let cellTitle = ""; // Переменная для временного хранения подсказки

                // --- Ячейки ДО начала месяца ---
                if (i === 0 && j < startDayIndex) {
                    const prevMonthLastDay = new Date(year, month, 0).getDate();
                    const dayOfPrevMonth = prevMonthLastDay - startDayIndex + j + 1;
                    const prevMonthDate = new Date(year, month - 1, dayOfPrevMonth);
                    cell.textContent = dayOfPrevMonth;
                    cell.classList.add('other-month');
                    if (prevMonthDate.getDay() === 0 || prevMonthDate.getDay() === 6) {
                        cell.classList.add('weekend');
                        cellTitle = "Выходной день";
                    }
                    cell.dataset.date = getDateKey(prevMonthDate);
                    renderEventIndicator(cell, getDateKey(prevMonthDate));
                    row.appendChild(cell);
                    cellsDrawn++;
                }
                // --- Ячейки ТЕКУЩЕГО месяца ---
                else if (date <= daysInMonth) {
                    cell.textContent = date;
                    cell.dataset.date = currentMonthKey;

                    if (cellDate.getDay() === 0 || cellDate.getDay() === 6) {
                        cell.classList.add('weekend');
                        cellTitle = "Выходной день";
                    }

                    if (holidays[holidayKey]) {
                        cell.classList.add('holiday');
                        cellTitle = holidays[holidayKey].name;
                    }

                    const today = new Date();
                    if (year === today.getFullYear() && month === today.getMonth() && date === today.getDate()) {
                        cell.classList.add('current-day');
                        cellTitle = "Сегодня";
                    }

                    if (selectedDate && getDateKey(selectedDate) === currentMonthKey) {
                        cell.classList.add('selected-day');
                        // Цвет категории применяется здесь, а подсказка будет установлена ниже
                    }

                    renderEventIndicator(cell, currentMonthKey);
                    date++;
                    row.appendChild(cell);
                    cellsDrawn++;
                }
                // --- Ячейки ПОСЛЕ конца месяца ---
                else if (date > daysInMonth) {
                    const totalCellsNeeded = 5 * 7;
                    if (cellsDrawn < totalCellsNeeded) {
                        const nextMonthDay = date - daysInMonth;
                        const nextMonthDate = new Date(year, month + 1, nextMonthDay);
                        cell.textContent = nextMonthDay;
                        cell.classList.add('other-month');

                        if (nextMonthDate.getDay() === 0 || nextMonthDate.getDay() === 6) {
                            cell.classList.add('weekend');
                            cellTitle = "Выходной день";
                        }

                        cell.dataset.date = getDateKey(nextMonthDate);
                        renderEventIndicator(cell, getDateKey(nextMonthDate));
                        row.appendChild(cell);
                        cellsDrawn++;
                        date++;
                    }
                }
                // Устанавливаем title атрибут, если он был задан и подсказки включены
                setCellTitle(cell, cellTitle);
            }
            if (row.innerHTML !== '') {
                calendarBody.appendChild(row);
            }
        }
        updateSelectedDayTitle();
        loadEventsForSelectedDate();
    }

    // --- Обработка кликов по дням ---
    function handleDayClick(event) {
        const clickedCell = event.target;
        if (clickedCell.tagName === 'TD') {
            const clickedDateKey = clickedCell.dataset.date;

            // Снимаем выделение с предыдущего дня
            document.querySelectorAll('.selected-day').forEach(cell => {
                cell.classList.remove('selected-day');
                categories.forEach(cat => {
                    cell.classList.remove(cat.colorClass);
                });
                // Удаляем title атрибут с предыдущего дня
                cell.removeAttribute('title');
            });

            // Если кликнули на ячейку предыдущего или следующего месяца
            if (clickedCell.classList.contains('other-month')) {
                const dateParts = clickedDateKey.split('-');
                const year = parseInt(dateParts[0]);
                const month = parseInt(dateParts[1]) - 1;

                currentDate = new Date(year, month, 1);
                renderCalendar();

                // После перерисовки, находим и выделяем кликнутую ячейку
                setTimeout(() => {
                    const cells = calendarBody.querySelectorAll('td');
                    cells.forEach(cell => {
                        if (cell.dataset.date === clickedDateKey) {
                            cell.classList.add('selected-day');
                            selectedDate = new Date(cell.dataset.date);
                            updateSelectedDayTitle();
                            applyCategoryColorToCell(getDateKey(selectedDate)); // Применяем цвет и подсказку
                            loadEventsForSelectedDate();
                            // Применяем state подсказок к новой выбранной ячейке
                            setCellTitle(cell, cell.title); // Переустанавливаем title, если он был задан
                            return;
                        }
                    });
                }, 50);
            } else {
                // Клик по дню текущего месяца
                clickedCell.classList.add('selected-day');
                selectedDate = new Date(clickedDateKey);
                updateSelectedDayTitle();
                applyCategoryColorToCell(getDateKey(selectedDate)); // Применяем цвет и подсказку
                loadEventsForSelectedDate();
                // Применяем state подсказок к новой выбранной ячейке
                setCellTitle(clickedCell, clickedCell.title);
            }
        }
    }

    // --- Работа с событиями и категориями ---

    function updateSelectedDayTitle() {
        const dateKey = getDateKey(selectedDate);
        selectedDayTitle.textContent = `События на: ${selectedDate.getDate()} ${months[selectedDate.getMonth()]} ${selectedDate.getFullYear()}`;
    }

    // Обработка отображения текста события с ограничением символов
    function formatEventText(text, maxLength = 50) {
        if (text.length > maxLength) {
            return text.substring(0, maxLength) + '...';
        }
        return text;
    }

    // Загрузка и отображение событий для выбранной даты
    function loadEventsForSelectedDate() {
        const dateKey = getDateKey(selectedDate);
        eventListElement.innerHTML = '';

        const dayEvents = events[dateKey];
        const holidayInfo = holidays[dateKey.substring(5)];

        // Отображаем праздник, если он есть
        if (holidayInfo) {
            const listItem = document.createElement('li');
            listItem.classList.add('holiday-item');
            const eventTextSpan = document.createElement('span');
            eventTextSpan.classList.add('event-text');
            eventTextSpan.textContent = holidayInfo.name;
            eventTextSpan.style.fontWeight = 'bold';
            eventTextSpan.title = holidayInfo.name; // Полный текст для праздника
            listItem.appendChild(eventTextSpan);
            eventListElement.appendChild(listItem);
        }

        // Отображаем обычные события
        if (dayEvents && dayEvents.length > 0) {
            dayEvents.forEach(event => {
                const listItem = document.createElement('li');

                const eventItemContainer = document.createElement('div');
                eventItemContainer.classList.add('event-item-container');

                const eventTextWrapper = document.createElement('div');
                eventTextWrapper.classList.add('event-text-wrapper');

                const eventTextSpan = document.createElement('span');
                eventTextSpan.classList.add('event-text');
                eventTextSpan.textContent = formatEventText(event.text); // Отображаем обрезанный текст
                eventTextSpan.title = event.text; // Полный текст события при наведении

                const categoryTag = document.createElement('span');
                categoryTag.classList.add('event-category-tag');
                categoryTag.classList.add(event.categoryColorClass);
                categoryTag.textContent = categories.find(cat => cat.id === event.category).name;

                eventTextWrapper.appendChild(eventTextSpan);
                eventTextWrapper.appendChild(categoryTag);
                eventItemContainer.appendChild(eventTextWrapper);

                const deleteBtn = document.createElement('button');
                deleteBtn.textContent = 'Удалить';
                deleteBtn.classList.add('delete-event-btn');
                deleteBtn.dataset.eventId = event.id;
                deleteBtn.title = "Удалить событие";

                eventItemContainer.appendChild(deleteBtn);
                listItem.appendChild(eventItemContainer);
                eventListElement.appendChild(listItem);
            });
        } else if (!holidayInfo) { // Если нет праздника и нет событий
            const listItem = document.createElement('li');
            listItem.textContent = "На этот день нет событий.";
            eventListElement.appendChild(listItem);
        }
    }

    function addEvent() {
        const eventText = eventInput.value.trim();
        const selectedCategoryId = eventCategorySelect.value;
        const selectedCategory = categories.find(cat => cat.id === selectedCategoryId);

        if (eventText && selectedDate && selectedCategory) {
            const dateKey = getDateKey(selectedDate);

            if (!events[dateKey]) {
                events[dateKey] = [];
            }
            const eventId = Date.now() + Math.random().toString(36).substr(2, 9);
            events[dateKey].push({
                text: eventText,
                id: eventId,
                category: selectedCategoryId,
                categoryColorClass: selectedCategory.colorClass
            });

            eventInput.value = '';
            saveEventsToStorage();
            renderCalendar(); // Перерисовываем календарь, чтобы обновить индикаторы
            loadEventsForSelectedDate(); // Обновляем список событий
        }
    }

    function deleteEvent(eventIdToDelete) {
        const dateKey = getDateKey(selectedDate);
        if (events[dateKey]) {
            events[dateKey] = events[dateKey].filter(event => event.id !== eventIdToDelete);
            if (events[dateKey].length === 0) {
                delete events[dateKey];
            }
            saveEventsToStorage();
            renderCalendar();
            loadEventsForSelectedDate();
        }
    }

    // --- Заполнение списка категорий в select ---
    function populateCategories() {
        eventCategorySelect.innerHTML = '';
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            eventCategorySelect.appendChild(option);
        });
        if (categories.length > 0) {
            eventCategorySelect.value = categories[0].id;
        }
    }

    // --- Функция для переключения подсказок ---
    function toggleTooltips() {
        tooltipsEnabled = !tooltipsEnabled;
        if (tooltipsEnabled) {
            toggleTooltipsBtn.textContent = 'Откл. подсказки';
            toggleTooltipsBtn.classList.add('active');
            document.body.classList.remove('no-tooltips');
        } else {
            toggleTooltipsBtn.textContent = 'Вкл. подсказки';
            toggleTooltipsBtn.classList.remove('active');
            document.body.classList.add('no-tooltips');
        }
        // Перерисовываем календарь, чтобы обновить title атрибуты
        renderCalendar();
    }

    // --- Функция для переключения видимости инструкции ---
    function toggleInstructions() {
        instructionsVisible = !instructionsVisible;
        if (instructionsVisible) {
            toggleInstructionsBtn.textContent = 'Свернуть';
            toggleInstructionsBtn.classList.add('active');
            userInstructionsContainer.classList.remove('collapsed');
        } else {
            toggleInstructionsBtn.textContent = 'Развернуть';
            toggleInstructionsBtn.classList.remove('active');
            userInstructionsContainer.classList.add('collapsed');
        }
    }

    // --- Обработчики событий ---
    prevMonthBtn.addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() - 1); renderCalendar(); });
    nextMonthBtn.addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() + 1); renderCalendar(); });
    toggleTooltipsBtn.addEventListener('click', toggleTooltips);
    toggleInstructionsBtn.addEventListener('click', toggleInstructions);
    calendarBody.addEventListener('click', handleDayClick);
    addEventBtn.addEventListener('click', addEvent);
    eventInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addEvent(); });
    eventListElement.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-event-btn')) {
            const eventIdToDelete = e.target.dataset.eventId;
            deleteEvent(eventIdToDelete);
        }
    });

    // --- Инициализация ---
    function initialize() {
        loadEventsFromStorage();
        populateCategories();
        displayVisitCount();

        // Начальное состояние подсказок
        tooltipsEnabled = true;
        toggleTooltipsBtn.textContent = 'Откл. подсказки';
        toggleTooltipsBtn.classList.add('active');
        document.body.classList.remove('no-tooltips');

        // Начальное состояние инструкции
        instructionsVisible = true;
        toggleInstructionsBtn.textContent = 'Свернуть';
        toggleInstructionsBtn.classList.add('active');
        userInstructionsContainer.classList.remove('collapsed');

        // Применяем цвет к текущему дню при старте, если он выбран
        applyCategoryColorToCell(getDateKey(selectedDate));
        renderCalendar();
    }

    initialize();
});