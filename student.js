// Выход
document.getElementById('exitBtn').addEventListener('click', function() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
});

// Функции переключения экранов
function showScreen1() {
    document.getElementById('screen1').style.display = 'block';
    document.getElementById('screen2').style.display = 'none';
    document.getElementById('screen3').style.display = 'none';
}

function showScreen2() {
    document.getElementById('screen1').style.display = 'none';
    document.getElementById('screen2').style.display = 'block';
    document.getElementById('screen3').style.display = 'none';
}

function showScreen3() {
    document.getElementById('screen1').style.display = 'none';
    document.getElementById('screen2').style.display = 'none';
    document.getElementById('screen3').style.display = 'block';
    loadTasks(); // Загружаем задания при открытии экрана
}

document.getElementById('btnCreate').addEventListener('click', showScreen2);

var btnTask = document.getElementById('btnTask') || document.querySelector('.btnTask');
if (btnTask) {
    btnTask.addEventListener('click', showScreen3);
}

var backButtons = document.querySelectorAll('.btnBack');
backButtons.forEach(function(btn) {
    btn.addEventListener('click', showScreen1);
});

var uploadBtn = document.getElementById('uploadTask');
if (uploadBtn) {
    uploadBtn.addEventListener('click', uploadTask);
}

function uploadTask() {
    var fileInput = document.getElementById('taskFile');
    if (!fileInput.files[0]) {
        alert('Выберите файл');
        return;
    }
    
    var formData = new FormData();
    formData.append('task_image', fileInput.files[0]);
    
    var token = localStorage.getItem('authToken');
    
    console.log('Отправка задания, токен:', token); // ОТЛАДКА
    
    fetch('/tasks/create', {
        method: 'POST',
        headers: {         
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(function(response) {
        console.log('Статус ответа:', response.status); // ОТЛАДКА
        return response.json();
    })
    .then(function(data) {
        console.log('Ответ сервера:', data); // ОТЛАДКА
        if (data.success) {
            alert('Задание загружено!');
            fileInput.value = '';
            showScreen3();
        } else {
            alert('Ошибка: ' + data.message);
        }
    })
    .catch(function(err) {
        console.log('Ошибка:', err); // ОТЛАДКА
        alert('Ошибка соединения с сервером');
    });
}

// Загрузка списка заданий
function loadTasks() {
    var container = document.getElementById('tasksContainer');
    if (!container) {
        console.log('Контейнер не найден!');
        return;
    }
    
    container.innerHTML = '<p>Загрузка...</p>';
    
    var token = localStorage.getItem('authToken');
    console.log('Загрузка заданий, токен:', token); // ОТЛАДКА
    
    fetch('/tasks/my', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(function(response) {
        console.log('Статус ответа (задания):', response.status); // ОТЛАДКА
        return response.json();
    })
    .then(function(data) {
        console.log('Данные заданий:', data); // ОТЛАДКА
        
        if (data.success && data.tasks && data.tasks.length > 0) {
            var html = '';
            data.tasks.forEach(function(task) {
                html += '<div style="border:1px solid #ccc; margin:10px; padding:10px;">';
                html += '<img src="' + task.task_image + '" width="200" onerror="this.src=\'placeholder.jpg\'"><br>';
                html += '<p><strong>Задание #' + task.id + '</strong></p>';
                html += '<p>Статус: <span style="color:' + 
                    (task.status === 'выполнено' ? 'green' : 'orange') + '">' + 
                    task.status + '</span></p>';
                html += '<p style="font-size:12px;color:#999;">Создано: ' + new Date(task.created_at).toLocaleString() + '</p>';
                if (task.solution_image) {
                    html += '<a href="' + task.solution_image + '" target="_blank">Скачать решение</a>';
                } else {
                    html += '<p>Ожидает решения</p>';
                }
                html += '</div>';
            });
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p>У вас пока нет заданий. <a href="#" onclick="showScreen2()">Создать задание</a></p>';
        }
    })
    .catch(function(err) {
        console.log('Ошибка загрузки заданий:', err); // ОТЛАДКА
        container.innerHTML = '<p style="color:red;">Ошибка загрузки: ' + err.message + '</p>';
    });
}

// Проверка авторизации
if (!localStorage.getItem('authToken')) {
    window.location.href = '/';
} else {
    console.log('Токен найден, страница студента готова');
}