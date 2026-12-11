document.addEventListener("DOMContentLoaded", function () {

    const usuario = obtenerUsuario();
    const token = obtenerToken();

    // Verificar sesión
    if (!usuario || !token) {
        window.location.href = "../index.html";
        return;
    }

    // Verificar cambio obligatorio de contraseña
    if (usuario.debeCambiarPassword === true) {
        window.location.href = "cambiar-password.html";
        return;
    }

    // Obtener rol desde el JWT
    function obtenerRolNombre(token) {
        try {
            const partes = token.split(".");
            const payload = partes[1];

            const base64 = payload
                .replace(/-/g, "+")
                .replace(/_/g, "/");

            const contenido = decodeURIComponent(
                atob(base64)
                    .split("")
                    .map(letra =>
                        "%" + letra.charCodeAt(0)
                            .toString(16)
                            .padStart(2, "0")
                    )
                    .join("")
            );

            return JSON.parse(contenido).rolNombre;

        } catch (error) {
            console.error("No se pudo obtener el rol:", error);
            return null;
        }
    }

    const rol = obtenerRolNombre(token);

    if (!rol) {
        cerrarSesion();
        return;
    }

    // Mostrar información del usuario
    const nombreCompleto =
        `${usuario.nombres || ""} ${usuario.apellidos || ""}`.trim();

    const nombreUsuario = document.getElementById("nombreUsuario");
    const rolUsuario = document.getElementById("rolUsuario");
    const tituloBienvenida = document.getElementById("tituloBienvenida");
    const avatarUsuario = document.getElementById("avatarUsuario");

    if (nombreUsuario) {
        nombreUsuario.textContent =
            nombreCompleto || usuario.correo || "";
    }

    if (rolUsuario) {
        rolUsuario.textContent = rol;
    }

    if (tituloBienvenida) {
        tituloBienvenida.textContent =
            "Bienvenido, " + (usuario.nombres || "");
    }

    if (avatarUsuario) {
        avatarUsuario.textContent =
            (usuario.nombres || "?").charAt(0).toUpperCase();
    }

    // Módulos permitidos según el rol
    const menus = {

        DIRECTOR: [
            "Configuración académica",
            "Niveles educativos",
            "Períodos escolares",
            "Usuarios",
            "Estudiantes",
            "Responsables",
            "Matrículas",
            "Secciones",
            "Docentes",
            "Asistencia",
            "Justificaciones",
            "Incidencias",
            "Reportes",
            "Auditoría",
            "Notificaciones",
            "Horarios de clase",
            "Asignaciones de sección",
            "Asignaturas",
            "Ofertas de asignaturas"
        ],

        SUBDIRECTOR: [
            "Configuración académica",
            "Niveles educativos",
            "Períodos escolares",
            "Usuarios",
            "Estudiantes",
            "Responsables",
            "Matrículas",
            "Secciones",
            "Docentes",
            "Asistencia",
            "Justificaciones",
            "Incidencias",
            "Reportes",
            "Auditoría",
            "Notificaciones",
            "Horarios de clase",
            "Asignaciones de sección",
            "Asignaturas",
            "Ofertas de asignaturas"
        ],

        DOCENTE: [
            "Asistencia",
            "Reportes"
        ],

        SECRETARIA: [
            "Justificaciones"
        ]
    };

    const modulos = menus[rol];

    if (!modulos) {
        cerrarSesion();
        return;
    }

    // Rutas de los módulos
    const destinos = {
        "Inicio": "dashboard.html",
        "Usuarios": "usuarios.html",
        "Niveles educativos": "niveles.html",
        "Períodos escolares": "periodos.html",
        "Responsables": "responsables.html",
        "Estudiantes": "estudiantes.html",
        "Matrículas": "matriculas.html",
        "Secciones": "secciones.html",
        "Docentes": "docentes.html",
        "Horarios de clase": "horarios.html",
        "Asignaciones de sección": "asignaciones-seccion.html",
        "Asignaturas": "asignaturas.html",
        "Ofertas de asignaturas": "ofertas.html",
    };

    // Detectar menú
    const menu =
        document.getElementById("menuLateral") ||
        document.getElementById("menuPrincipal");

    if (!menu) {
        console.error("No se encontró el contenedor del menú lateral.");
        return;
    }

    const paginaActual =
        window.location.pathname.split("/").pop() || "dashboard.html";

    // Construir menú
    let contenidoMenu = `
        <div class="sidebar-menu">

            <div class="menu-title">Principal</div>

            <a href="dashboard.html"
               data-modulo="Inicio"
               class="${paginaActual === "dashboard.html" ? "active" : ""}">
                🏠 Inicio
            </a>

            <div class="menu-title">Módulos del sistema</div>
    `;

    modulos.forEach(modulo => {

        const destino = destinos[modulo] || "#";
        const activo = destino === paginaActual ? "active" : "";

        contenidoMenu += `
            <a href="${destino}"
               data-modulo="${modulo}"
               class="${activo}">
                📁 ${modulo}
            </a>
        `;
    });

    contenidoMenu += `</div>`;

    menu.innerHTML = contenidoMenu;

    // Manejar módulos que todavía no tienen página implementada
    menu.addEventListener("click", function (evento) {

        const enlace = evento.target.closest("a[data-modulo]");

        if (!enlace) return;

        const modulo = enlace.dataset.modulo;

        // Si tiene página implementada, permitir navegación
        if (enlace.getAttribute("href") !== "#") {
            return;
        }

        evento.preventDefault();

        const tituloPagina = document.getElementById("tituloPagina");
        const tituloModulo = document.getElementById("tituloModulo");
        const descripcionModulo =
            document.getElementById("descripcionModulo");

        if (tituloPagina) {
            tituloPagina.textContent = modulo;
        }

        if (tituloModulo) {
            tituloModulo.textContent = modulo;
        }

        if (descripcionModulo) {
            descripcionModulo.textContent =
                "El módulo de " + modulo +
                " se desarrollará y conectará con la API en los siguientes pasos.";
        }
    });

    // Menú para dispositivos móviles
    const btnMenu = document.getElementById("btnMenu");
    const sidebar = document.querySelector(".sidebar");

    if (btnMenu && sidebar) {
        btnMenu.addEventListener("click", function () {
            sidebar.classList.toggle("show");
        });
    }

});