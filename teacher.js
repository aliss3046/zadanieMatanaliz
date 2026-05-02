var token = localStorage.getItem('authToken');
var user = JSON.parse(localStorage.getItem('user') || '{}');

if (!token) {
    window.location.href = '/index.html';
}

var currentTaskId = null;

function showScreen(screen) {
    document.getElementById('screen1').style.display = 'none';
    document.getElementById('screen2').style.display = 'none';
    document.getElementById('screen3').style.display = 'none';

    document.getElementById(screen).style.display = 'block';
}

document.getElementById('exitBtn').addEventListener('click', function () {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    window.location.href = '/index.html';
});

document.getElementById('btnAllTask').addEventListener('click', function () {
    showScreen('screen3');
    loadTasks();
});

document.querySelector('.btnBack').addEventListener('click', function () {
    showScreen('screen1');
});

document.getElementById('btnBackToList').addEventListener('click', function () {
    showScreen('screen3');
});

document.getElementById('btnSubmitSolution').addEventListener('click', function () {
    uploadSolution();
});

function loadTasks() {
    var container = document.getElementById('tasksContainer');

    fetch('/tasks/all', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(res => res.json())
    .then(data => {
        if (!data.success || !data.tasks) {
            container.innerHTML = '<p>Ошибка загрузки</p>';
            return;
        }

        var tasks = data.tasks.filter(task => task.status !== 'выполнено');

        if (tasks.length === 0) {
            container.innerHTML = '<p>Нет невыполненных заданий</p>';
            return;
        }

        var html = '';

        tasks.forEach(task => {
            html += `
                <div style="border:1px solid #ccc; margin:10px; padding:15px; background:white; border-radius:10px;">
                    <img src="${task.task_image}" style="max-width:100%; max-height:200px; object-fit:contain;">
                    
                    <p><strong>Задание #${task.id}</strong></p>
                    <p>Студент: ${task.student_email || 'Неизвестно'}</p>
                    <p>Статус: <span style="color:orange;">В работе</span></p>

                    <button onclick="openTask(${task.id})"
                        style="background:#3498db; color:white; border:none; padding:10px 20px; border-radius:20px; cursor:pointer;">
                        Выполнить
                    </button>
                </div>
            `;
        });

        container.innerHTML = html;
    })
    .catch(err => {
        container.innerHTML = '<p style="color:red;">Ошибка сервера</p>';
        console.error(err);
    });
}

function openTask(taskId) {
    currentTaskId = taskId;
    showScreen('screen2');

    var container = document.getElementById('currentTaskInfo');

    fetch('/tasks/all', {
        headers: {
            'Authorization': 'Bearer ' + token
        }
    })
    .then(res => res.json())
    .then(data => {
        var task = data.tasks.find(t => t.id === taskId);

        if (!task) {
            container.innerHTML = '<p>Задание не найдено</p>';
            return;
        }

        container.innerHTML = `
            <div style="background:white; padding:15px; border-radius:10px;">
                <img src="${task.task_image}" style="max-width:100%; max-height:300px;">
                
                <p><strong>Задание #${task.id}</strong></p>
                <p>Студент: ${task.student_email || 'Неизвестно'}</p>
                <p>Создано: ${new Date(task.created_at).toLocaleString()}</p>
            </div>
        `;
    });
}

function uploadSolution() {
    var fileInput = document.getElementById('solutionFile');
    var statusDiv = document.getElementById('uploadStatus');

    if (!fileInput.files[0]) {
        alert('Выберите JPG файл');
        return;
    }

    if (!currentTaskId) {
        alert('Сначала выберите задание');
        return;
    }

    var file = fileInput.files[0];

    if (!file.type.includes('jpeg')) {
        alert('Только JPG/JPEG!');
        return;
    }

    var formData = new FormData();
    formData.append('solution_image', file);

    fetch(`/tasks/${currentTaskId}/solution`, {
        method: 'POST',
        headers: {
            'Authorization': 'Bearer ' + token
        },
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            alert('Решение загружено!');
            fileInput.value = '';
            showScreen('screen3');
            loadTasks();
        } else {
            alert(data.message || 'Ошибка');
        }
    })
    .catch(err => {
        console.error(err);
        alert('Ошибка соединения');
    });
}

showScreen('screen1');