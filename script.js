function showRoleModal(){
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const rolebox = document.createElement('div');
    rolebox.className = 'role-box';

    rolebox.innerHTML = `
        <h1>Выберите роль</h1>
        <button class='role-btn' data-role="0">Студент</button>
        <button class='role-btn' data-role="1">Преподаватель</button>
        <button class='role-btn' data-role="2">Администратор</button>
        `;
    overlay.appendChild(rolebox);
    document.body.appendChild(overlay);

    document.querySelectorAll('.role-btn').forEach(btn => {
        btn.addEventListener('click', function(){
            const role = this.dataset.role;
            overlay.remove();
            showAuthModal(role);
        });
    });
}

function showAuthModal(selectedRole){
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    const modalContent = document.createElement('div');
    modalContent.className = 'form-container';

    modalContent.innerHTML=`
            <div class="tabs" id="tabs">
            <button id = "tabLogin" class = "tab active">Вход</button>
            <button id ="tabRegister" class = "tab">Регистрация</button>
        </div>
        <form id = "authForm" class="tab">
            <input type= "email" id="email" placeholder = "Логин" required class = 'email'>
            <input type= "password" id="password" placeholder = "Пароль" required class = "password">
            <input type = "password" id ="confirmPassword" placeholder = 'Подтвердите пароль' style="display: none;" class = "password">
            <button type = 'submit' id="submitBtn" class="btn-button">
                <img src="favicon.png" class="btn-icon">
                Войти
            </button>
        </form>
        <p id="message" style="display: none;"></p>
        `;
   
    overlay.appendChild(modalContent);
    document.body.appendChild(overlay);

let mode = 'login';

const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const confirmPassword = document.getElementById('confirmPassword');
const authForm = document.getElementById('authForm');
const submitBtn = document.getElementById('submitBtn');
const messageP = document.getElementById('message');

if (selectedRole !== '0'){
    document.getElementById('tabs').style.display = 'none';
    document.getElementById('confirmPassword').style.display = 'none';
    mode = 'login'; 
}

if (selectedRole === '0'){
    tabLogin.addEventListener('click', () => {
        console.log('Переключились на ВХОД');
        mode = 'login';
        tabLogin.classList.add('active');
        tabRegister.classList.remove('active');
        confirmPassword.style.display = 'none';
        submitBtn.innerHTML = `
        <img src="favicon.png" class="btn-icon">
        Войти
    `;
        messageP.style.display = 'none';
    });

    tabRegister.addEventListener('click', () => {
        console.log('Переключились на РЕГИСТРАЦИЮ');
        mode = 'register';
        tabLogin.classList.remove('active');
        tabRegister.classList.add('active');
        confirmPassword.style.display = 'block';
        submitBtn.innerHTML = `
        <img src="favicon.png" class="btn-icon">
        Зарегистрироваться
    `;
        messageP.style.display = 'none';
    });
}

function showMessage(text, isError = false) {
    messageP.textContent = text;
    messageP.style.color = isError ? 'red' : 'green';
    messageP.style.display = 'block';
}

authForm.addEventListener('submit', function(e) {
    e.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (selectedRole !== '0' && mode === 'register') {
        showMessage('Только студент может регистрироваться', true);
        return;
    }

    console.log('Текущий режим:', mode);
    console.log('Email:', email);
    console.log('URL будет:', mode === 'register' ? '/register' : '/login');

    if (!email || !password) {
        showMessage('Заполните все поля', true);
        return;
    }

    if (mode === 'register' && selectedRole === '0') {
        const confirm = document.getElementById('confirmPassword').value;
        if (password.length < 6) {
            showMessage('Пароль минимум 6 символов', true);
            return;
        }
        if (password !== confirm) {
            showMessage('Пароли не совпадают!', true);
            return;
        }
    }

    let url;
    let roleName;

    if (selectedRole === '0') roleName = 'student';
    if (selectedRole === '1') roleName = 'teacher';
    if (selectedRole === '2') roleName = 'admin';

    if (selectedRole === '0') {
        url = mode === 'register' ? '/register' : '/login';
    } else {
        url = '/login';
    }
    
    console.log('Отправляем запрос на:', url);

    fetch(url, {
        method: 'POST',
        body: JSON.stringify({ email, password, role: roleName }),
        headers: { 'Content-Type': 'application/json' }
    })
    .then(response => response.json())
    .then(data => {
        console.log('Ответ сервера:', data);
        
        if (data.success) {
            showMessage(data.message);

            if (mode === 'login') {
                localStorage.setItem('authToken', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                //const role = document.querySelector('select[name="role"]').value;
                if (selectedRole == '0'){
                    window.location.href = '/student.html';
                } else if (selectedRole == '1'){
                    window.location.href = '/teacher.html';
                } else {
                    window.location.href = '/admin.html';
                }
            }
            if (mode === 'register') {
                authForm.reset();
                tabLogin.click(); // переключит на вход
            }
        } else {
            showMessage(data.message, true);
        }
    })
    .catch(error => {
        showMessage('Ошибка соединения с сервером', true);
        console.error(error);
    });
});
};
if (window.location.pathname === '/' || window.location.pathname === '/index.html') {
    showRoleModal();
}