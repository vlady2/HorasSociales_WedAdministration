
const formulario = document.getElementById("formLogin");
const mensaje = document.getElementById("mensaje");
const botonLogin = document.getElementById("btnLogin");

formulario.addEventListener("submit", async function(evento) {

    evento.preventDefault();

    const correo = document.getElementById("correo").value.trim();
    const password = document.getElementById("password").value;

    mensaje.className = "alert d-none";

    botonLogin.disabled = true;
    botonLogin.textContent = "Verificando...";

    try {

        const usuario = await iniciarSesion(correo, password);

        if (usuario.debeCambiarPassword === true) {

            // Conservar token y datos del usuario
            window.location.href = "pages/cambiar-password.html";

            return;
        }

        window.location.href = "pages/dashboard.html";

    } catch (error) {

        mensaje.className = "alert alert-danger";
        mensaje.textContent = error.message;

    } finally {

        botonLogin.disabled = false;
        botonLogin.textContent = "Iniciar sesión";

    }

});