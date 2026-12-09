let listaAsignacionesDocentes = [];
let listaUsuariosDocentes = [];
let listaOfertasDocentes = [];

let modalAsignacionDocente;


// Inicialización
document.addEventListener("DOMContentLoaded", async () => {

    const token = sessionStorage.getItem("token");
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    const rol = obtenerRolDocente(token);

    if (rol !== "DIRECTOR" && rol !== "SUBDIRECTOR") {
        window.location.href = "dashboard.html";
        return;
    }

    modalAsignacionDocente = new bootstrap.Modal(
        document.getElementById("modalDocente")
    );

    document.getElementById("btnNuevaAsignacion")
        .addEventListener("click", abrirModalNuevaAsignacion);

    document.getElementById("btnActualizar")
        .addEventListener("click", cargarDatosDocentes);

    document.getElementById("btnLimpiarFiltros")
        .addEventListener("click", limpiarFiltrosDocentes);

    document.getElementById("buscarDocente")
        .addEventListener("input", aplicarFiltrosDocentes);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltrosDocentes);

    document.getElementById("formDocente")
        .addEventListener("submit", guardarAsignacionDocente);

    document.getElementById("tablaDocentes")
        .addEventListener("click", manejarAccionesDocentes);

    await cargarDatosDocentes();

});


// Obtener rol desde el token
function obtenerRolDocente(token) {

    try {

        const payload = JSON.parse(
            atob(token.split(".")[1])
        );

        return payload.rolNombre || "";

    } catch (error) {

        console.error("Error al obtener el rol:", error);
        return "";

    }

}


// Escapar texto para evitar insertar HTML no deseado
function escaparDocente(texto) {

    return String(texto ?? "").replace(/[&<>"']/g, caracter => {

        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caracter];

    });

}


// Mostrar mensajes generales
function mostrarMensajeDocente(texto, tipo = "success") {

    const mensaje = document.getElementById("mensaje");

    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;

}


// Mostrar errores generales
function mostrarErrorDocente(texto) {

    mostrarMensajeDocente(texto, "danger");

}


// Mostrar mensajes del formulario
function mostrarMensajeFormularioDocente(texto, tipo = "danger") {

    const mensaje = document.getElementById("mensajeFormulario");

    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;

}


// Ocultar mensaje del formulario
function ocultarMensajeFormularioDocente() {

    const mensaje = document.getElementById("mensajeFormulario");

    mensaje.className = "alert d-none";
    mensaje.textContent = "";

}


// Cargar asignaciones, usuarios y ofertas
async function cargarDatosDocentes() {

    const tabla = document.getElementById("tablaDocentes");

    tabla.innerHTML = `
        <tr>
            <td colspan="7" class="text-center text-muted">
                Cargando información...
            </td>
        </tr>
    `;

    document.getElementById("mensaje").className = "alert d-none";

    try {

        const [respuestaAsignaciones, respuestaUsuarios, respuestaOfertas] =
            await Promise.all([

                solicitudAutenticada("/docentesOferta"),
                solicitudAutenticada("/usuarios"),
                solicitudAutenticada("/OfertasAsignatura")

            ]);

        if (!respuestaAsignaciones.ok) {
            throw new Error("No se pudieron cargar las asignaciones.");
        }

        if (!respuestaUsuarios.ok) {
            throw new Error("No se pudieron cargar los usuarios.");
        }

        if (!respuestaOfertas.ok) {
            throw new Error("No se pudieron cargar las ofertas de asignaturas.");
        }

        listaAsignacionesDocentes = await respuestaAsignaciones.json();

        const usuarios = await respuestaUsuarios.json();

        const ofertas = await respuestaOfertas.json();

        // Obtener únicamente usuarios DOCENTE activos
        listaUsuariosDocentes = usuarios.filter(usuario => {

            const rol = obtenerNombreRolUsuario(usuario);

            return rol === "DOCENTE" && usuario.activo === true;

        });

        // Obtener únicamente ofertas activas
        listaOfertasDocentes = ofertas.filter(oferta =>
            oferta.activa === true
        );

        cargarSelectoresDocentes();

        aplicarFiltrosDocentes();

    } catch (error) {

        console.error("Error al cargar docentes:", error);

        mostrarErrorDocente(
            error.message || "Ocurrió un error al cargar la información."
        );

        tabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    No fue posible cargar la información.
                </td>
            </tr>
        `;

    }

}


// Obtener nombre del rol de un usuario
function obtenerNombreRolUsuario(usuario) {

    if (typeof usuario.rol === "string") {
        return usuario.rol.toUpperCase();
    }

    return (
        usuario.rolNombre ||
        usuario.nombreRol ||
        usuario.rol?.nombre ||
        ""
    ).toUpperCase();

}


// Cargar selectores
function cargarSelectoresDocentes() {

    const selectorDocente = document.getElementById("usuarioId");

    const selectorOferta = document.getElementById("ofertaId");

    selectorDocente.innerHTML = `
        <option value="">Seleccione un docente</option>
    `;

    selectorOferta.innerHTML = `
        <option value="">Seleccione una oferta</option>
    `;


    listaUsuariosDocentes.forEach(usuario => {

        const opcion = document.createElement("option");

        opcion.value = usuario.id;

        opcion.textContent =
            `${usuario.nombres} ${usuario.apellidos}`;

        selectorDocente.appendChild(opcion);

    });


    listaOfertasDocentes.forEach(oferta => {

        const opcion = document.createElement("option");

        opcion.value = oferta.id;

        opcion.textContent =
            `${oferta.asignatura} - ${oferta.seccion} (Período ${oferta.periodoId})`;

        selectorOferta.appendChild(opcion);

    });

}


// Aplicar filtros
function aplicarFiltrosDocentes() {

    const busqueda = document.getElementById("buscarDocente")
        .value.toLowerCase()
        .trim();

    const estado = document.getElementById("filtroEstado").value;

    let resultado = listaAsignacionesDocentes.filter(asignacion => {

        const coincideBusqueda =

            (asignacion.docente || "").toLowerCase().includes(busqueda) ||

            (asignacion.asignatura || "").toLowerCase().includes(busqueda) ||

            (asignacion.seccion || "").toLowerCase().includes(busqueda) ||

            String(asignacion.periodoId || "").includes(busqueda);


        let coincideEstado = true;

        if (estado === "ACTIVOS") {
            coincideEstado = asignacion.activo === true;
        }

        if (estado === "INACTIVOS") {
            coincideEstado = asignacion.activo === false;
        }

        return coincideBusqueda && coincideEstado;

    });

    mostrarAsignacionesDocentes(resultado);

}


// Limpiar filtros
function limpiarFiltrosDocentes() {

    document.getElementById("buscarDocente").value = "";

    document.getElementById("filtroEstado").value = "TODOS";

    aplicarFiltrosDocentes();

}


// Mostrar asignaciones en tabla
function mostrarAsignacionesDocentes(asignaciones) {

    const tabla = document.getElementById("tablaDocentes");

    tabla.innerHTML = "";

    document.getElementById("totalDocentes").textContent =
        asignaciones.length;


    if (asignaciones.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-muted">
                    No se encontraron asignaciones.
                </td>
            </tr>
        `;

        return;

    }


    asignaciones.forEach(asignacion => {

        const fila = document.createElement("tr");

        const estado = asignacion.activo
            ? `<span class="badge bg-success">Activo</span>`
            : `<span class="badge bg-secondary">Inactivo</span>`;

        const botonEstado = asignacion.activo

            ? `
                <button class="btn btn-sm btn-outline-danger"
                        data-accion="desactivar"
                        data-id="${asignacion.id}">
                    Desactivar
                </button>
            `

            : `
                <button class="btn btn-sm btn-outline-success"
                        data-accion="activar"
                        data-id="${asignacion.id}">
                    Activar
                </button>
            `;


        fila.innerHTML = `

            <td>${escaparDocente(asignacion.docente)}</td>

            <td>${escaparDocente(asignacion.asignatura)}</td>

            <td>${escaparDocente(asignacion.seccion)}</td>

            <td>${escaparDocente(asignacion.periodoId)}</td>

            <td>${escaparDocente(asignacion.fechaAsignacion)}</td>

            <td>${estado}</td>

            <td class="text-center">

                <div class="d-flex justify-content-center gap-2 flex-wrap">

                    <button class="btn btn-sm btn-outline-primary"
                            data-accion="editar"
                            data-id="${asignacion.id}">
                        Editar
                    </button>

                    ${botonEstado}

                </div>

            </td>

        `;

        tabla.appendChild(fila);

    });

}


// Abrir modal para nueva asignación
function abrirModalNuevaAsignacion() {

    document.getElementById("formDocente").reset();

    document.getElementById("docenteId").value = "";

    document.getElementById("tituloModalDocente").textContent =
        "Nueva asignación";

    document.getElementById("btnGuardarDocente").textContent =
        "Guardar asignación";

    ocultarMensajeFormularioDocente();

    modalAsignacionDocente.show();

}


// Abrir modal para editar
function abrirModalEditarAsignacion(id) {

    const asignacion = listaAsignacionesDocentes.find(
        elemento => elemento.id === Number(id)
    );

    if (!asignacion) {
        mostrarErrorDocente("No se encontró la asignación seleccionada.");
        return;
    }

    if (!asignacion.activo) {
        mostrarErrorDocente(
            "No puedes editar una asignación inactiva. Primero debes reactivarla."
        );
        return;
    }

    document.getElementById("formDocente").reset();

    document.getElementById("docenteId").value = asignacion.id;

    document.getElementById("usuarioId").value = asignacion.usuarioId;

    document.getElementById("ofertaId").value = asignacion.ofertaId;

    document.getElementById("tituloModalDocente").textContent =
        "Editar asignación";

    document.getElementById("btnGuardarDocente").textContent =
        "Actualizar asignación";

    ocultarMensajeFormularioDocente();

    modalAsignacionDocente.show();

}


// Guardar o actualizar asignación
async function guardarAsignacionDocente(evento) {

    evento.preventDefault();

    const id = document.getElementById("docenteId").value;

    const usuarioId = document.getElementById("usuarioId").value;

    const ofertaId = document.getElementById("ofertaId").value;

    const boton = document.getElementById("btnGuardarDocente");

    if (!usuarioId || !ofertaId) {

        mostrarMensajeFormularioDocente(
            "Debes seleccionar un docente y una oferta de asignatura."
        );

        return;

    }


    const solicitud = {

        usuarioId: Number(usuarioId),

        ofertaId: Number(ofertaId)

    };


    const esEdicion = id !== "";

    const endpoint = esEdicion
        ? `/docentesOferta/${id}`
        : "/docentesOferta";

    const metodo = esEdicion ? "PUT" : "POST";


    boton.disabled = true;

    boton.textContent = "Guardando...";


    try {

        const respuesta = await solicitudAutenticada(endpoint, {

            method: metodo,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(solicitud)

        });


        if (!respuesta.ok) {

            const error = await respuesta.json().catch(() => null);

            throw new Error(
                error?.mensaje ||
                error?.message ||
                "No fue posible guardar la asignación."
            );

        }


        modalAsignacionDocente.hide();

        mostrarMensajeDocente(

            esEdicion
                ? "La asignación se actualizó correctamente."
                : "La asignación se registró correctamente.",

            "success"

        );

        await cargarDatosDocentes();


    } catch (error) {

        console.error("Error al guardar asignación:", error);

        mostrarMensajeFormularioDocente(error.message);

    } finally {

        boton.disabled = false;

        boton.textContent = esEdicion
            ? "Actualizar asignación"
            : "Guardar asignación";

    }

}


// Manejar botones de la tabla
async function manejarAccionesDocentes(evento) {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const accion = boton.dataset.accion;

    const id = boton.dataset.id;


    if (accion === "editar") {

        abrirModalEditarAsignacion(id);

        return;

    }


    if (accion === "desactivar") {

        await cambiarEstadoAsignacionDocente(id, "desactivar");

        return;

    }


    if (accion === "activar") {

        await cambiarEstadoAsignacionDocente(id, "activar");

    }

}


// Activar o desactivar asignación
async function cambiarEstadoAsignacionDocente(id, accion) {

    const endpoint = `/docentesOferta/${id}/${accion}`;

    try {

        const respuesta = await solicitudAutenticada(endpoint, {

            method: "PATCH"

        });


        if (!respuesta.ok) {

            const error = await respuesta.json().catch(() => null);

            throw new Error(
                error?.mensaje ||
                error?.message ||
                "No fue posible cambiar el estado de la asignación."
            );

        }


        mostrarMensajeDocente(

            accion === "activar"
                ? "La asignación se activó correctamente."
                : "La asignación se desactivó correctamente.",

            "success"

        );

        await cargarDatosDocentes();


    } catch (error) {

        console.error("Error al cambiar estado:", error);

        mostrarErrorDocente(error.message);

    }

}