
const formulario = document.getElementById("formCambiarPassword");
const mensaje = document.getElementById("mensaje");
const boton = document.getElementById("btnCambiarPassword");

// Verificar que exista una sesión
const token = obtenerToken();
const usuario = obtenerUsuario();

if (!token || !usuario) {

    window.location.href = "../index.html";

} else if (usuario.debeCambiarPassword !== true) {

    window.location.href = "dashboard.html";

}

formulario.addEventListener("submit", async function(evento) {

    evento.preventDefault();

    const passwordActual =
        document.getElementById("passwordActual").value;

    const passwordNueva =
        document.getElementById("passwordNueva").value;

    const confirmarPassword =
        document.getElementById("confirmarPassword").value;

    mensaje.className = "alert d-none";

    // Validar longitud
    if (passwordNueva.length < 8 || passwordNueva.length > 128) {

        mensaje.className = "alert alert-danger";
        mensaje.textContent =
            "La nueva contraseña debe tener entre 8 y 128 caracteres.";

        return;
    }

    // Validar que sean iguales
    if (passwordNueva !== confirmarPassword) {

        mensaje.className = "alert alert-danger";
        mensaje.textContent =
            "Las contraseñas nuevas no coinciden.";

        return;
    }

    // Evitar reutilizar la contraseña actual
    if (passwordActual === passwordNueva) {

        mensaje.className = "alert alert-danger";
        mensaje.textContent =
            "La nueva contraseña debe ser diferente de la actual.";

        return;
    }

    boton.disabled = true;
    boton.textContent = "Actualizando...";

    try {

        const respuesta = await solicitudAutenticada(
            "/auth/cambiar-password",
            {
                method: "PATCH",
                body: JSON.stringify({
                    passwordActual: passwordActual,
                    passwordNueva: passwordNueva
                })
            }
        );

        const texto = await respuesta.text();

        let datos = {};

        if (texto) {
            try {
                datos = JSON.parse(texto);
            } catch (error) {
                datos = { mensaje: texto };
            }
        }

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje ||
                datos.message ||
                "No fue posible cambiar la contraseña."
            );
        }

        // Actualizar los datos guardados de la sesión
        const usuarioActualizado = obtenerUsuario();

        usuarioActualizado.debeCambiarPassword = false;

        sessionStorage.setItem(
            "usuario",
            JSON.stringify(usuarioActualizado)
        );

        mensaje.className = "alert alert-success";
        mensaje.textContent =
            "Contraseña actualizada correctamente. Redirigiendo...";

        formulario.reset();

        setTimeout(function() {

            window.location.href = "dashboard.html";

        }, 1500);

    } catch (error) {

        mensaje.className = "alert alert-danger";
        mensaje.textContent = error.message;

    } finally {

        boton.disabled = false;
        boton.textContent = "Actualizar contraseña";

    }

});