let listaSecciones = [];
let listaNivelesSeccion = [];
let modalSeccion;

document.addEventListener("DOMContentLoaded", async () => {

    const token = obtenerToken();
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    const rol = obtenerRolSeccion(token);

    if (!["DIRECTOR", "SUBDIRECTOR"].includes(rol)) {
        window.location.href = "dashboard.html";
        return;
    }

    modalSeccion = new bootstrap.Modal(
        document.getElementById("modalSeccion")
    );

    document.getElementById("btnNuevaSeccion")
        .addEventListener("click", nuevaSeccion);

    document.getElementById("btnRecargar")
        .addEventListener("click", cargarDatosSecciones);

    document.getElementById("buscarSeccion")
        .addEventListener("input", aplicarFiltrosSecciones);

    document.getElementById("filtroNivel")
        .addEventListener("change", aplicarFiltrosSecciones);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltrosSecciones);

    document.getElementById("formSeccion")
        .addEventListener("submit", guardarSeccion);

    document.getElementById("tablaSecciones")
        .addEventListener("click", manejarAccionesSeccion);

    await cargarDatosSecciones();

});


// OBTENER ROL DEL TOKEN
function obtenerRolSeccion(token) {

    try {

        const payload = token.split(".")[1]
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const contenido = decodeURIComponent(
            atob(payload).split("").map(letra =>
                "%" + letra.charCodeAt(0).toString(16).padStart(2, "0")
            ).join("")
        );

        return JSON.parse(contenido).rolNombre;

    } catch (error) {

        console.error("No se pudo obtener el rol:", error);
        return null;

    }

}


// ESCAPAR HTML
function escaparSeccion(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);

}


// OBTENER MENSAJE DE ERROR
async function mensajeErrorSeccion(respuesta) {

    try {

        const datos = await respuesta.json();

        return datos.mensaje ||
               datos.message ||
               datos.error ||
               "Ocurrió un error al procesar la solicitud.";

    } catch {

        return "Ocurrió un error al procesar la solicitud.";

    }

}


// MOSTRAR MENSAJE GENERAL
function mostrarMensajeSeccion(texto, tipo = "success") {

    const contenedor = document.getElementById("mensaje");

    contenedor.className = `alert alert-${tipo}`;
    contenedor.textContent = texto;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// MENSAJE DEL FORMULARIO
function mostrarErrorFormularioSeccion(texto, tipo = "danger") {

    const contenedor = document.getElementById("mensajeFormulario");

    contenedor.className = `alert alert-${tipo} mt-3 mb-0`;
    contenedor.textContent = texto;

}


// CARGAR NIVELES Y SECCIONES
async function cargarDatosSecciones() {

    const tabla = document.getElementById("tablaSecciones");

    tabla.innerHTML = `
        <tr>
            <td colspan="5" class="text-center text-muted">
                Cargando secciones...
            </td>
        </tr>
    `;

    try {

        const [respuestaNiveles, respuestaSecciones] = await Promise.all([

            solicitudAutenticada("/nivelesEducativos"),

            solicitudAutenticada("/secciones")

        ]);

        if (!respuestaNiveles.ok) {
            throw new Error(await mensajeErrorSeccion(respuestaNiveles));
        }

        if (!respuestaSecciones.ok) {
            throw new Error(await mensajeErrorSeccion(respuestaSecciones));
        }

        listaNivelesSeccion = await respuestaNiveles.json();

        listaSecciones = await respuestaSecciones.json();

        cargarSelectoresNivel();

        aplicarFiltrosSecciones();

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-danger">
                    ${escaparSeccion(error.message)}
                </td>
            </tr>
        `;

        document.getElementById("totalSecciones").textContent = "";

    }

}


// CARGAR SELECTORES DE NIVEL
function cargarSelectoresNivel() {

    const opciones = listaNivelesSeccion.map(nivel => `
        <option value="${escaparSeccion(nivel.id)}">
            ${escaparSeccion(nivel.nombre)}
        </option>
    `).join("");

    document.getElementById("nivelEducativoId").innerHTML = `
        <option value="">Seleccione un nivel</option>
        ${opciones}
    `;

    const filtro = document.getElementById("filtroNivel");

    const valorActual = filtro.value;

    filtro.innerHTML = `
        <option value="">Todos los niveles</option>
        ${opciones}
    `;

    filtro.value = valorActual;

}


// FILTRAR SECCIONES
function aplicarFiltrosSecciones() {

    const busqueda = document.getElementById("buscarSeccion")
        .value.trim().toLowerCase();

    const nivel = document.getElementById("filtroNivel").value;

    const estado = document.getElementById("filtroEstado").value;

    const filtradas = listaSecciones.filter(seccion => {

        const coincideTexto = [
            seccion.nombre,
            seccion.grado,
            seccion.nivelEducativo
        ].some(valor =>
            String(valor ?? "").toLowerCase().includes(busqueda)
        );

        // Nota: el nombre de la propiedad corresponde al DTO recibido.
        const coincideNivel =
            !nivel || String(seccion.nivelEducativoId) === nivel;

        const coincideEstado =
            estado === "" || String(seccion.activo) === estado;

        return coincideTexto && coincideNivel && coincideEstado;

    });

    mostrarSecciones(filtradas);

}


// MOSTRAR TABLA
function mostrarSecciones(secciones) {

    const tabla = document.getElementById("tablaSecciones");

    if (secciones.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted">
                    No se encontraron secciones.
                </td>
            </tr>
        `;

    } else {

        tabla.innerHTML = secciones.map(seccion => `

            <tr>

                <td>${escaparSeccion(seccion.nivelEducativo)}</td>

                <td>${escaparSeccion(seccion.grado)}</td>

                <td>${escaparSeccion(seccion.nombre)}</td>

                <td>
                    <span class="badge ${seccion.activo ? "bg-success" : "bg-secondary"}">
                        ${seccion.activo ? "Activa" : "Inactiva"}
                    </span>
                </td>

                <td class="text-nowrap">

                    <button type="button"
                            class="btn btn-sm btn-warning me-1"
                            data-accion="editar"
                            data-id="${escaparSeccion(seccion.id)}">
                        Editar
                    </button>

                    <button type="button"
                            class="btn btn-sm ${seccion.activo ? "btn-outline-danger" : "btn-outline-success"}"
                            data-accion="${seccion.activo ? "desactivar" : "activar"}"
                            data-id="${escaparSeccion(seccion.id)}">

                        ${seccion.activo ? "Desactivar" : "Activar"}

                    </button>

                </td>

            </tr>

        `).join("");

    }

    document.getElementById("totalSecciones").textContent =
        `Mostrando ${secciones.length} de ${listaSecciones.length} secciones.`;

}


// NUEVA SECCIÓN
function nuevaSeccion() {

    document.getElementById("formSeccion").reset();

    document.getElementById("seccionId").value = "";

    document.getElementById("tituloModalSeccion").textContent =
        "Registrar sección";

    document.getElementById("btnGuardarSeccion").textContent =
        "Registrar sección";

    ocultarMensajeFormularioSeccion();

    modalSeccion.show();

}


// EDITAR SECCIÓN
function editarSeccion(id) {

    const seccion = listaSecciones.find(item =>
        String(item.id) === String(id)
    );

    if (!seccion) {

        mostrarMensajeSeccion(
            "No se encontró la sección seleccionada.",
            "danger"
        );

        return;

    }

    document.getElementById("seccionId").value = seccion.id;

    document.getElementById("nivelEducativoId").value =
        seccion.nivelEducativoId;

    document.getElementById("gradoSeccion").value = seccion.grado;

    document.getElementById("nombreSeccion").value = seccion.nombre;

    document.getElementById("tituloModalSeccion").textContent =
        "Editar sección";

    document.getElementById("btnGuardarSeccion").textContent =
        "Guardar cambios";

    ocultarMensajeFormularioSeccion();

    modalSeccion.show();

}


// GUARDAR SECCIÓN
async function guardarSeccion(evento) {

    evento.preventDefault();

    const id = document.getElementById("seccionId").value;

    const nombre = document.getElementById("nombreSeccion")
        .value.trim();

    const grado = document.getElementById("gradoSeccion")
        .value.trim();

    const nivelEducativoId =
        document.getElementById("nivelEducativoId").value;

    const boton = document.getElementById("btnGuardarSeccion");

    if (!grado || !nivelEducativoId) {
        mostrarErrorFormularioSeccion(
            "Debes completar el grado y seleccionar un nivel educativo.",
            "warning"
        );
        return;
    }

    const datos = {
        nombre: nombre === "" ? "" : nombre,
        grado: grado,
        nivelEducativoId: Number(nivelEducativoId)
    };

    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(

            id ? `/secciones/${id}` : "/secciones",

            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(datos)
            }

        );

        if (!respuesta.ok) {
            throw new Error(await mensajeErrorSeccion(respuesta));
        }

        modalSeccion.hide();

        mostrarMensajeSeccion(
            id
                ? "Sección actualizada correctamente."
                : "Sección registrada correctamente."
        );

        await cargarDatosSecciones();

    } catch (error) {

        mostrarErrorFormularioSeccion(error.message);

    } finally {

        boton.disabled = false;

        boton.textContent = id
            ? "Guardar cambios"
            : "Registrar sección";

    }

}


// ACTIVAR / DESACTIVAR
async function cambiarEstadoSeccion(id, accion) {

    const verbo = accion === "desactivar"
        ? "desactivar"
        : "activar";

    const confirmacion = accion === "desactivar"
        ? "¿Deseas desactivar esta sección?"
        : "¿Deseas activar esta sección?";

    if (!window.confirm(confirmacion)) {
        return;
    }

    try {

        const respuesta = await solicitudAutenticada(
            `/secciones/${id}/${verbo}`,
            {
                method: "PATCH"
            }
        );

        if (!respuesta.ok) {
            throw new Error(await mensajeErrorSeccion(respuesta));
        }

        mostrarMensajeSeccion(
            accion === "desactivar"
                ? "Sección desactivada correctamente."
                : "Sección activada correctamente."
        );

        await cargarDatosSecciones();

    } catch (error) {

        mostrarMensajeSeccion(error.message, "danger");

    }

}


// MANEJAR BOTONES DE LA TABLA
function manejarAccionesSeccion(evento) {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const { accion, id } = boton.dataset;

    if (accion === "editar") {
        editarSeccion(id);
    }

    if (accion === "activar" || accion === "desactivar") {
        cambiarEstadoSeccion(id, accion);
    }

}


// OCULTAR MENSAJE DEL FORMULARIO
function ocultarMensajeFormularioSeccion() {

    const mensaje = document.getElementById("mensajeFormulario");

    mensaje.className = "alert d-none mt-3 mb-0";

    mensaje.textContent = "";

}