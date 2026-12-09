
// ==========================================
// MÓDULO DE RESPONSABLES
// ==========================================

let listaResponsables = [];
let modalResponsable;

// Al cargar la página
document.addEventListener("DOMContentLoaded", () => {

    const token = obtenerToken();

    if (!token) {
        window.location.href = "../index.html";
        return;
    }

    // Validar el rol del usuario desde el JWT
    const rolNombre = obtenerRolNombre(token);

    if (rolNombre !== "DIRECTOR" && rolNombre !== "SUBDIRECTOR") {
        //alert("No tienes permisos para acceder a este módulo.");
        window.location.href = "dashboard.html";
        return;
    }

    const usuario = obtenerUsuario();

    if (usuario) {
        document.getElementById("nombreUsuario").textContent =
            usuario.nombreCompleto || usuario.nombres || usuario.correo || "";
    }

    modalResponsable = new bootstrap.Modal(
        document.getElementById("modalResponsable")
    );

    cargarResponsables();

    document.getElementById("buscarResponsable")
        .addEventListener("input", filtrarResponsables);

    document.getElementById("formResponsable")
        .addEventListener("submit", guardarResponsable);

    document.getElementById("tablaResponsables")
        .addEventListener("click", manejarAcciones);
});


// ==========================================
// OBTENER ROL DESDE EL TOKEN
// ==========================================

function obtenerRolNombre(token) {

    try {
        const partes = token.split(".");
        const datos = JSON.parse(
            atob(partes[1].replace(/-/g, "+").replace(/_/g, "/"))
        );

        return datos.rolNombre;

    } catch (error) {
        return null;
    }
}


// ==========================================
// CARGAR RESPONSABLES
// ==========================================

async function cargarResponsables() {

    const tabla = document.getElementById("tablaResponsables");

    try {

        tabla.innerHTML = `
            <tr>
                <td colspan="8" class="text-center">
                    Cargando responsables...
                </td>
            </tr>
        `;

        const respuesta = await solicitudAutenticada("/responsables");

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible cargar los responsables.");
        }

        listaResponsables = datos;

        mostrarResponsables(listaResponsables);

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-danger">
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// ==========================================
// MOSTRAR RESPONSABLES EN LA TABLA
// ==========================================

function mostrarResponsables(responsables) {

    const tabla = document.getElementById("tablaResponsables");
    const total = document.getElementById("totalResponsables");

    if (responsables.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted">
                    No se encontraron responsables.
                </td>
            </tr>
        `;

        total.textContent = "Total: 0 responsables";
        return;
    }

    tabla.innerHTML = responsables.map(responsable => {

        const botonEstado = responsable.activo
            ? `<button class="btn btn-sm btn-outline-danger"
                    data-accion="desactivar" data-id="${responsable.id}">
                    Desactivar
               </button>`
            : `<button class="btn btn-sm btn-outline-success"
                    data-accion="activar" data-id="${responsable.id}">
                    Activar
               </button>`;

        return `
            <tr>
                <td>${escaparHTML(responsable.nombres)}</td>
                <td>${escaparHTML(responsable.apellidos)}</td>
                <td>${escaparHTML(responsable.parentesco || "—")}</td>
                <td>${escaparHTML(responsable.telefono)}</td>
                <td>${escaparHTML(responsable.correo || "—")}</td>
                <td>
                    ${responsable.activo
                        ? '<span class="badge bg-success">Activo</span>'
                        : '<span class="badge bg-secondary">Inactivo</span>'}
                </td>
                <td>
                    <div class="d-flex gap-1">
                        <button class="btn btn-sm btn-outline-primary"
                            data-accion="editar" data-id="${responsable.id}">
                            Editar
                        </button>
                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;

    }).join("");

    total.textContent = `Total: ${responsables.length} responsables`;
}


// ==========================================
// FILTRAR RESPONSABLES
// ==========================================

function filtrarResponsables() {

    const busqueda = document.getElementById("buscarResponsable")
        .value.toLowerCase().trim();

    const filtrados = listaResponsables.filter(responsable => {

        return (
            String(responsable.id).includes(busqueda) ||
            (responsable.nombres || "").toLowerCase().includes(busqueda) ||
            (responsable.apellidos || "").toLowerCase().includes(busqueda) ||
            (responsable.parentesco || "").toLowerCase().includes(busqueda) ||
            (responsable.telefono || "").toLowerCase().includes(busqueda) ||
            (responsable.correo || "").toLowerCase().includes(busqueda) ||
            (responsable.activo ? "activo" : "inactivo").includes(busqueda)
        );
    });

    mostrarResponsables(filtrados);
}


// ==========================================
// ABRIR MODAL PARA NUEVO RESPONSABLE
// ==========================================

function abrirModalNuevo() {

    document.getElementById("formResponsable").reset();
    document.getElementById("responsableId").value = "";
    document.getElementById("tituloModal").textContent = "Nuevo responsable";
    document.getElementById("btnGuardar").textContent = "Guardar responsable";

    modalResponsable.show();
}


// ==========================================
// GUARDAR O ACTUALIZAR RESPONSABLE
// ==========================================

async function guardarResponsable(evento) {

    evento.preventDefault();

    const id = document.getElementById("responsableId").value;

    const responsable = {
        nombres: document.getElementById("nombres").value.trim(),
        apellidos: document.getElementById("apellidos").value.trim(),
        parentesco: document.getElementById("parentesco").value.trim(),
        telefono: document.getElementById("telefono").value.trim(),
        correo: document.getElementById("correo").value.trim()
    };

    if (!responsable.nombres || !responsable.apellidos || !responsable.telefono) {
        mostrarMensaje("Completa los campos obligatorios.", "warning");
        return;
    }

    const boton = document.getElementById("btnGuardar");
    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(
            id ? `/responsables/${id}` : "/responsables",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(responsable)
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible guardar el responsable.");
        }

        modalResponsable.hide();

        mostrarMensaje(
            id ? "Responsable actualizado correctamente." : "Responsable registrado correctamente.",
            "success"
        );

        await cargarResponsables();

    } catch (error) {

        mostrarMensaje(error.message, "danger");

    } finally {

        boton.disabled = false;
        boton.textContent = id ? "Actualizar responsable" : "Guardar responsable";
    }
}


// ==========================================
// MANEJAR BOTONES DE LA TABLA
// ==========================================

async function manejarAcciones(evento) {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const accion = boton.dataset.accion;
    const id = boton.dataset.id;

    if (accion === "editar") {
        await editarResponsable(id);
    }

    if (accion === "activar" || accion === "desactivar") {
        await cambiarEstadoResponsable(id, accion);
    }
}


// ==========================================
// EDITAR RESPONSABLE
// ==========================================

async function editarResponsable(id) {

    try {

        const respuesta = await solicitudAutenticada(`/responsables/${id}`);

        const responsable = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(responsable.mensaje || responsable.message || "No fue posible consultar el responsable.");
        }

        document.getElementById("responsableId").value = responsable.id;
        document.getElementById("nombres").value = responsable.nombres || "";
        document.getElementById("apellidos").value = responsable.apellidos || "";
        document.getElementById("parentesco").value = responsable.parentesco || "";
        document.getElementById("telefono").value = responsable.telefono || "";
        document.getElementById("correo").value = responsable.correo || "";

        document.getElementById("tituloModal").textContent = "Editar responsable";
        document.getElementById("btnGuardar").textContent = "Actualizar responsable";

        modalResponsable.show();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// ACTIVAR O DESACTIVAR RESPONSABLE
// ==========================================

async function cambiarEstadoResponsable(id, accion) {

    const confirmacion = confirm(
        accion === "desactivar"
            ? "¿Deseas desactivar este responsable?"
            : "¿Deseas activar este responsable?"
    );

    if (!confirmacion) return;

    try {

        const respuesta = await solicitudAutenticada(
            `/responsables/${id}/${accion}`,
            {
                method: "PATCH"
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible cambiar el estado.");
        }

        mostrarMensaje(
            accion === "desactivar"
                ? "Responsable desactivado correctamente."
                : "Responsable activado correctamente.",
            "success"
        );

        await cargarResponsables();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function mostrarMensaje(mensaje, tipo) {

    const contenedor = document.getElementById("mensaje");

    contenedor.innerHTML = `
        <div class="alert alert-${tipo} alert-dismissible fade show" role="alert">
            ${escaparHTML(mensaje)}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;

    window.scrollTo({ top: 0, behavior: "smooth" });
}


// ==========================================
// EVITAR INSERTAR HTML NO DESEADO
// ==========================================

function escaparHTML(valor) {

    return String(valor ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caracter]);
}