
// ==========================================
// MÓDULO DE ESTUDIANTES
// ==========================================

let listaEstudiantes = [];
let listaResponsables = [];
let modalEstudiante;


// ==========================================
// INICIALIZACIÓN
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    const token = obtenerToken();

    if (!token) {
        window.location.href = "../index.html";
        return;
    }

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

    modalEstudiante = new bootstrap.Modal(
        document.getElementById("modalEstudiante")
    );

    document.getElementById("buscarEstudiante")
        .addEventListener("input", filtrarEstudiantes);

    document.getElementById("formEstudiante")
        .addEventListener("submit", guardarEstudiante);

    document.getElementById("tablaEstudiantes")
        .addEventListener("click", manejarAcciones);

    cargarDatosIniciales();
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
// CARGAR ESTUDIANTES Y RESPONSABLES
// ==========================================

async function cargarDatosIniciales() {

    await Promise.all([
        cargarResponsables(),
        cargarEstudiantes()
    ]);
}


// ==========================================
// CARGAR RESPONSABLES PARA EL SELECTOR
// ==========================================

async function cargarResponsables() {

    try {

        const respuesta = await solicitudAutenticada("/responsables");
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible cargar los responsables.");
        }

        listaResponsables = datos;

        llenarSelectResponsables();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// LLENAR SELECTOR DE RESPONSABLES
// ==========================================

function llenarSelectResponsables(responsableSeleccionado = null) {

    const select = document.getElementById("responsableId");

    const responsablesActivos = listaResponsables.filter(
        responsable => responsable.activo
    );

    select.innerHTML = `
        <option value="">Selecciona un responsable</option>
    `;

    responsablesActivos.forEach(responsable => {

        const nombre = `${responsable.nombres} ${responsable.apellidos}`;

        select.innerHTML += `
            <option value="${responsable.id}">
                ${escaparHTML(nombre)}
            </option>
        `;
    });

    // Si el estudiante tiene un responsable inactivo,
    // lo conservamos como opción al editarlo.
    if (
        responsableSeleccionado &&
        !responsablesActivos.some(r => r.id === responsableSeleccionado.id)
    ) {

        const nombre = `${responsableSeleccionado.nombres} ${responsableSeleccionado.apellidos}`;

        select.innerHTML += `
            <option value="${responsableSeleccionado.id}">
                ${escaparHTML(nombre)} (Inactivo)
            </option>
        `;
    }

    if (responsableSeleccionado) {
        select.value = responsableSeleccionado.id;
    }
}


// ==========================================
// CARGAR ESTUDIANTES
// ==========================================

async function cargarEstudiantes() {

    const tabla = document.getElementById("tablaEstudiantes");

    try {

        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    Cargando estudiantes...
                </td>
            </tr>
        `;

        const respuesta = await solicitudAutenticada("/estudiantes");
        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible cargar los estudiantes.");
        }

        listaEstudiantes = datos;

        mostrarEstudiantes(listaEstudiantes);

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// ==========================================
// MOSTRAR ESTUDIANTES
// ==========================================

function mostrarEstudiantes(estudiantes) {

    const tabla = document.getElementById("tablaEstudiantes");
    const total = document.getElementById("totalEstudiantes");

    if (estudiantes.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted">
                    No se encontraron estudiantes.
                </td>
            </tr>
        `;

        total.textContent = "Total: 0 estudiantes";
        return;
    }

    tabla.innerHTML = estudiantes.map(estudiante => {

        const nombreResponsable =
            `${estudiante.responsableNombres || ""} ${estudiante.responsableApellidos || ""}`.trim();

        const botonEstado = estudiante.activo
            ? `<button class="btn btn-sm btn-outline-danger"
                    data-accion="desactivar" data-id="${estudiante.id}">
                    Desactivar
               </button>`
            : `<button class="btn btn-sm btn-outline-success"
                    data-accion="activar" data-id="${estudiante.id}">
                    Activar
               </button>`;

        return `
            <tr>
                <td>${escaparHTML(estudiante.nie)}</td>
                <td>${escaparHTML(estudiante.nombres)}</td>
                <td>${escaparHTML(estudiante.apellidos)}</td>
                <td>${formatearFecha(estudiante.fechaNacimiento)}</td>
                <td>${escaparHTML(estudiante.sexo || "—")}</td>
                <td>${escaparHTML(nombreResponsable || "—")}</td>

                <td>
                    ${estudiante.activo
                        ? '<span class="badge bg-success">Activo</span>'
                        : '<span class="badge bg-secondary">Inactivo</span>'}
                </td>

                <td>
                    <div class="d-flex gap-1">
                        <button class="btn btn-sm btn-outline-primary"
                            data-accion="editar" data-id="${estudiante.id}">
                            Editar
                        </button>

                        ${botonEstado}
                    </div>
                </td>
            </tr>
        `;

    }).join("");

    total.textContent = `Total: ${estudiantes.length} estudiantes`;
}


// ==========================================
// FORMATEAR FECHA
// ==========================================

function formatearFecha(fecha) {

    if (!fecha) return "—";

    const partes = fecha.split("-");

    if (partes.length !== 3) return fecha;

    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}


// ==========================================
// BUSCAR ESTUDIANTES
// ==========================================

function filtrarEstudiantes() {

    const busqueda = document.getElementById("buscarEstudiante")
        .value.toLowerCase().trim();

    const filtrados = listaEstudiantes.filter(estudiante => {

        const nombreResponsable =
            `${estudiante.responsableNombres || ""} ${estudiante.responsableApellidos || ""}`;

        return (
            String(estudiante.id).includes(busqueda) ||
            (estudiante.nie || "").toLowerCase().includes(busqueda) ||
            (estudiante.nombres || "").toLowerCase().includes(busqueda) ||
            (estudiante.apellidos || "").toLowerCase().includes(busqueda) ||
            nombreResponsable.toLowerCase().includes(busqueda) ||
            (estudiante.sexo || "").toLowerCase().includes(busqueda) ||
            (estudiante.activo ? "activo" : "inactivo").includes(busqueda)
        );
    });

    mostrarEstudiantes(filtrados);
}


// ==========================================
// ABRIR MODAL NUEVO ESTUDIANTE
// ==========================================

function abrirModalNuevo() {

    document.getElementById("formEstudiante").reset();
    document.getElementById("estudianteId").value = "";

    llenarSelectResponsables();

    document.getElementById("tituloModal").textContent = "Nuevo estudiante";
    document.getElementById("btnGuardar").textContent = "Guardar estudiante";

    modalEstudiante.show();
}


// ==========================================
// GUARDAR O ACTUALIZAR ESTUDIANTE
// ==========================================

async function guardarEstudiante(evento) {

    evento.preventDefault();

    const id = document.getElementById("estudianteId").value;

    const estudiante = {
        responsableId: Number(document.getElementById("responsableId").value),
        nie: document.getElementById("nie").value.trim(),
        nombres: document.getElementById("nombres").value.trim(),
        apellidos: document.getElementById("apellidos").value.trim(),
        fechaNacimiento: document.getElementById("fechaNacimiento").value || null,
        sexo: document.getElementById("sexo").value.trim() || null
    };

    if (
        !estudiante.responsableId ||
        !estudiante.nie ||
        !estudiante.nombres ||
        !estudiante.apellidos
    ) {
        mostrarMensaje("Completa todos los campos obligatorios.", "warning");
        return;
    }

    if (
        estudiante.fechaNacimiento &&
        estudiante.fechaNacimiento >= new Date().toISOString().slice(0, 10)
    ) {
        mostrarMensaje("La fecha de nacimiento debe ser anterior a la fecha actual.", "warning");
        return;
    }

    const boton = document.getElementById("btnGuardar");

    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(
            id ? `/estudiantes/${id}` : "/estudiantes",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(estudiante)
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.mensaje || datos.message || "No fue posible guardar el estudiante.");
        }

        modalEstudiante.hide();

        mostrarMensaje(
            id
                ? "Estudiante actualizado correctamente."
                : "Estudiante registrado correctamente.",
            "success"
        );

        await cargarEstudiantes();

    } catch (error) {

        mostrarMensaje(error.message, "danger");

    } finally {

        boton.disabled = false;
        boton.textContent = id ? "Actualizar estudiante" : "Guardar estudiante";
    }
}


// ==========================================
// MANEJAR ACCIONES DE LA TABLA
// ==========================================

async function manejarAcciones(evento) {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const accion = boton.dataset.accion;
    const id = boton.dataset.id;

    if (accion === "editar") {
        await editarEstudiante(id);
    }

    if (accion === "activar" || accion === "desactivar") {
        await cambiarEstadoEstudiante(id, accion);
    }
}


// ==========================================
// EDITAR ESTUDIANTE
// ==========================================

async function editarEstudiante(id) {

    try {

        const respuesta = await solicitudAutenticada(`/estudiantes/${id}`);
        const estudiante = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(estudiante.mensaje || estudiante.message || "No fue posible consultar el estudiante.");
        }

        document.getElementById("estudianteId").value = estudiante.id;
        document.getElementById("nie").value = estudiante.nie || "";
        document.getElementById("nombres").value = estudiante.nombres || "";
        document.getElementById("apellidos").value = estudiante.apellidos || "";
        document.getElementById("fechaNacimiento").value = estudiante.fechaNacimiento || "";
        document.getElementById("sexo").value = estudiante.sexo || "";

        const responsableActual = {
            id: estudiante.responsableId,
            nombres: estudiante.responsableNombres || "",
            apellidos: estudiante.responsableApellidos || "",
            activo: listaResponsables.find(
                r => r.id === estudiante.responsableId
            )?.activo || false
        };

        llenarSelectResponsables(responsableActual);

        document.getElementById("tituloModal").textContent = "Editar estudiante";
        document.getElementById("btnGuardar").textContent = "Actualizar estudiante";

        modalEstudiante.show();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// ACTIVAR O DESACTIVAR ESTUDIANTE
// ==========================================

async function cambiarEstadoEstudiante(id, accion) {

    const confirmacion = confirm(
        accion === "desactivar"
            ? "¿Deseas desactivar este estudiante?"
            : "¿Deseas activar este estudiante?"
    );

    if (!confirmacion) return;

    try {

        const respuesta = await solicitudAutenticada(
            `/estudiantes/${id}/${accion}`,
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
                ? "Estudiante desactivado correctamente."
                : "Estudiante activado correctamente.",
            "success"
        );

        await cargarEstudiantes();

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
// ESCAPAR TEXTO HTML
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