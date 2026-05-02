const express=require('express'); // фреймворк для создания сервера
const path=require('path');// для работы с путями к файлам
const bcrypt = require('bcrypt');// для шифрования паролей
const pool = require('./db');// для шифрования паролей
const jwt = require('jsonwebtoken');
const multer = require('multer');

const app=express(); // создаём сервер
const PORT = 3000;
app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, './uploads/tasks/');
    },
    filename: (req, file, cb) => {
        const uniqueName = Date.now() + '_' + Math.round(Math.random()*1E9);
        cb(null, uniqueName + '.jpg');
    }
});

const upload = multer({
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'image/jpeg' || file.mimetype === 'image.jpg'){
            cb(null,true);
        } else {
            cb(new Error('Только jpeg файлы'));
        }
    }
})

function authenticateToken(req, res, next) { //проверяет авторизован ли пользователь
    const authHeaders = req.headers['authorization'];
    const token = authHeaders && authHeaders.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'нет доступа'
        });
    }
    jwt.verify(token, 'секретный_ключ', (err, user) => {
        if (err){
            return res.status(401).json({success: false, message: 'Неверный токен'});
        }
        req.user = user;
        next();
    })
}

app.use(express.json());            // учим сервер понимать JSON
app.use(express.static(__dirname)); // отдаём HTML, CSS, JS файлы из папки
app.use('/uploads', express.static('uploads')); // Для доступа к файлам

app.get('/student', (req, res) => {
    res.sendFile(path.join(__dirname, 'student.html'));
})
bcrypt.hash('admin123', 10).then(console.log);

async function initbd(){
    try{
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
                id SERIAL PRIMARY KEY,
                email VARCHAR(255) UNIQUE NOT null,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await pool.query(`
            CREATE TABLE IF NOT EXISTS tasks(
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                task_image VARCHAR(255),
                solution_image VARCHAR(255),
                status VARCHAR(20) NOT NULL DEFAULT 'в работе' CHECK (status IN ('в работе', 'выполнено')),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `)
        console.log('Таблицы создана');
    } catch(err){
        console.error('ошибка создания таблиц:', err.message);
    }
}
initbd();


app.post('/register', async(req, res) => {
    const {email, password} = req.body;
    if (!email || !password){
        return res.json({success: false, message:'Заполните все поля'});
    }
    if (password.length < 6){
        return res.json({success: false, message: 'Пароль не надежный'});
    }
    try{
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await pool.query(
            'INSERT INTO users (email, password, role) VALUES ($1, $2, $3)', [email, hashedPassword, 'student']
        );
        res.json({
            success: true, 
            message: 'Регистрация успешна',
            user: result.rows[0]
        });
    } catch(err){
        if(err.code === "23505"){
            return res.json({success: false, message: 'Такой email уже существует'});
        }
            console.error(err);
            res.json({success: false, message:'Ошибка сервера'});
    }
});

app.post('/login', async(req, res) => {
    const {email, password, role} = req.body;
    if (!email || !password){
        return res.json({success: false, message:'Заполните все поля'});
    };
    try{
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1',
            [email]
        );
        if (result.rows.length === 0){
            return res.json({success: false, message: 'Неверный email или пароль'});
        }
        const user = result.rows[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword){
            return res.json({success: false, message: 'Неверный email или пароль'});
        }
        if (user.role !== role) {
            return res.json({ success: false, message: 'Неверная роль' });
    }
        res.json({
            success: true,
            message: 'Вход выполнен',
            token: jwt.sign({ id: user.id, email: user.email, role: user.role }, 'секретный_ключ'),
            user: {id: user.id, email: user.email, created_at: user.created_at}
        });
    }catch (err) {
    console.error('Ошибка регистрации:', err);
    res.json({ success: false, message: 'Ошибка сервера' });
}
});

app.post('/tasks/create', authenticateToken, upload.single('task_image'), async(req, res) => {
    try {
        if (!req.file) {
            return res.json({
                success: false,
                message: 'Загрузите файл'
            });
        }
        
        const userId = req.user.id;
        const taskImagePath = req.file.path;
        
        console.log('Создание задания:');
        console.log('- User ID:', userId);
        console.log('- File:', taskImagePath);

        const result = await pool.query(
            'INSERT INTO tasks (user_id, task_image, status) VALUES ($1, $2, $3) RETURNING *',
            [userId, taskImagePath, 'в работе']
        );
        
        console.log(' Задание создано:', result.rows[0]);
        
        res.json({
            success: true, 
            message: 'Задание создано',
            task: result.rows[0]
        });
    } catch (err) {
        console.log('Ошибка создания:', err.message);
        console.log('Полная ошибка:', err);
        res.json({
            success: false,
            message: 'Ошибка сервера: ' + err.message
        });
    }
});

app.get('/tasks/all', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT tasks.*, users.email AS student_email
            FROM tasks
            JOIN users ON tasks.user_id = users.id
            ORDER BY tasks.created_at DESC 
        `); //в последнем идет сортировка по убыванию

        res.json({
            success: true,
            tasks: result.rows
        });

    } catch (err) {
        console.error('Ошибка загрузки заданий:', err);
        res.json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.get('/tasks/my', authenticateToken, async(req, res) => {
    try {
        const userId = req.user.id;

        const result = await pool.query(
            'SELECT * FROM tasks WHERE user_id = $1 ORDER BY created_at DESC',
            [userId]
        );
        res.json({
            success: true,
            tasks: result.rows
        });
    } catch (err) {
        console.log('Ошибка получения задания', err);
        res.json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
})

app.post('/tasks/:id/solution', authenticateToken, upload.single('solution_image'), async (req, res) => {
    try {
        if (req.user.role !== 'teacher') {
            return res.status(403).json({
                success: false,
                message: 'Нет доступа'
            });
        }

        if (!req.file) {
            return res.json({
                success: false,
                message: 'Файл не загружен'
            });
        }

        const taskId = req.params.id;
        const solutionPath = req.file.path;

        const result = await pool.query(
            'UPDATE tasks SET solution_image = $1, status = $2 WHERE id = $3 RETURNING *',
            [solutionPath, 'выполнено', taskId]
        );

        if (result.rows.length === 0) {
            return res.json({
                success: false,
                message: 'Задание не найдено'
            });
        }

        res.json({
            success: true,
            message: 'Решение загружено',
            task: result.rows[0]
        });

    } catch (err) {
        console.log(err);
        res.json({
            success: false,
            message: 'Ошибка сервера'
        });
    }
});

app.post('/admin/create-teacher', async (req, res) => {
    const { email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
        'INSERT INTO users (email, password, role) VALUES ($1, $2, $3)',
        [email, hashedPassword, 'teacher']
    );

    res.json({ success: true, message: 'Преподаватель создан' });
});

app.post('/admin/delete-user', async (req, res) => {
    const { email } = req.body;

    try{
        const result = await pool.query(
            'DELETE FROM users WHERE email = $1 RETURNING *',
            [email]
        );
        if (result.rowCount === 0) {
            return res.json({ success: false, message: 'Пользователь не найден' });
        }

    res.json({ success: true, message: 'Пользователь удалён' });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Ошибка удаления' });
    }
});

app.listen(PORT, ()=> {
    console.log(`Сервер запущен http://localhost:${PORT}`);
})