
async function iniciarSesion(correo, password) {
    const respuesta = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            correo: correo,
            password: password
        })
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje || datos.message || "No fue posible iniciar sesión."
        );
    }

    sessionStorage.setItem("token", datos.token);
    sessionStorage.setItem("usuario", JSON.stringify(datos));

    return datos;
}

function obtenerToken() {
    return sessionStorage.getItem("token");
}

function obtenerUsuario() {
    const usuario = sessionStorage.getItem("usuario");

    return usuario ? JSON.parse(usuario) : null;
}

function cerrarSesion() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("usuario");

    window.location.href = "../index.html";
}

async function solicitudAutenticada(endpoint, opciones = {}) {
    const token = obtenerToken();

    const respuesta = await fetch(`${API_URL}${endpoint}`, {
        ...opciones,
        headers: {
            ...(opciones.headers || {}),
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
        }
    });

    if (respuesta.status === 401) {
        cerrarSesion();
        throw new Error("Tu sesión ha expirado. Inicia sesión nuevamente.");
    }

    return respuesta;
}