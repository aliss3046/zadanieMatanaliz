document.getElementById('createTeacherBtn').addEventListener('click', () => {
    const email = document.getElementById('teacherEmail').value;
    const password = document.getElementById('passwordTeacher').value;

    fetch('/admin/create-teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    })
    .then(res => res.json());
});

document.getElementById('deleteBtn').addEventListener('click', () => {
    const email = document.getElementById('deleteEmail').value;

    fetch('/admin/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
    })
    .then(res => res.json());
});

document.getElementById('exitBtn').addEventListener('click', () => {
    window.location.href = '/index.html';
})