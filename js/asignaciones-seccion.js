let listaAsignaciones = [];
let listaDocentes = [];
let listaSecciones = [];
let listaPeriodos = [];

let modalAsignacion;


// INICIALIZACIÓN
document.addEventListener("DOMContentLoaded", async () => {

    const token = sessionStorage.getItem("token");
    const usuario = obtenerUsuario();

    if (!token || !usuario) {
        window.location.href = "../index.html";
        return;
    }

    const rol = obtenerRolAsignacion(token);

    if (rol !== "DIRECTOR" && rol !== "SUBDIRECTOR") {
        window.location.href = "dashboard.html";
        return;
    }

    modalAsignacion = new bootstrap.Modal(
        document.getElementById("modalAsignacion")
    );

    document.getElementById("btnNuevaAsignacion")
        .addEventListener("click", abrirNuevaAsignacion);

    document.getElementById("btnActualizar")
        .addEventListener("click", cargarDatos);

    document.getElementById("btnLimpiarFiltros")
        .addEventListener("click", limpiarFiltros);

    document.getElementById("buscarAsignacion")
        .addEventListener("input", aplicarFiltros);

    document.getElementById("filtroEstado")
        .addEventListener("change", aplicarFiltros);

    document.getElementById("formAsignacion")
        .addEventListener("submit", guardarAsignacion);

    document.getElementById("tablaAsignaciones")
        .addEventListener("click", manejarAcciones);

    await cargarDatos();

});


// OBTENER ROL DEL TOKEN
function obtenerRolAsignacion(token) {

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


// ESCAPAR TEXTO
function escaparTexto(texto) {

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


// OBTENER NOMBRE DEL ROL DE UN USUARIO
function obtenerRolUsuario(usuario) {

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


// MENSAJES GENERALES
function mostrarMensaje(texto, tipo = "success") {

    const mensaje = document.getElementById("mensaje");

    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;

}


// MENSAJES DEL FORMULARIO
function mostrarMensajeFormulario(texto, tipo = "danger") {

    const mensaje = document.getElementById("mensajeFormulario");

    mensaje.className = `alert alert-${tipo}`;
    mensaje.textContent = texto;

}


function ocultarMensajeFormulario() {

    const mensaje = document.getElementById("mensajeFormulario");

    mensaje.className = "alert d-none";
    mensaje.textContent = "";

}


// LEER MENSAJE DE ERROR DE LA API
async function obtenerMensajeError(respuesta, mensajePredeterminado) {

    const texto = await respuesta.text();

    if (!texto) {
        return mensajePredeterminado;
    }

    try {

        const error = JSON.parse(texto);

        return (
            error.mensaje ||
            error.message ||
            error.error ||
            mensajePredeterminado
        );

    } catch {

        return texto || mensajePredeterminado;

    }

}


// CARGAR INFORMACIÓN
async function cargarDatos() {

    const tabla = document.getElementById("tablaAsignaciones");

    tabla.innerHTML = `
        <tr>
            <td colspan="7" class="text-center text-muted">
                Cargando información...
            </td>
        </tr>
    `;

    document.getElementById("mensaje").className = "alert d-none";

    try {

        const [
            respuestaAsignaciones,
            respuestaUsuarios,
            respuestaSecciones,
            respuestaPeriodos
        ] = await Promise.all([

            solicitudAutenticada("/asignacionesSeccion"),
            solicitudAutenticada("/usuarios"),
            solicitudAutenticada("/secciones"),
            solicitudAutenticada("/periodosEscolar")

        ]);


        if (!respuestaAsignaciones.ok) {
            throw new Error("No se pudieron cargar las asignaciones.");
        }

        if (!respuestaUsuarios.ok) {
            throw new Error("No se pudieron cargar los usuarios.");
        }

        if (!respuestaSecciones.ok) {
            throw new Error("No se pudieron cargar las secciones.");
        }

        if (!respuestaPeriodos.ok) {
            throw new Error("No se pudieron cargar los períodos escolares.");
        }


        const [
            asignaciones,
            usuarios,
            secciones,
            periodos
        ] = await Promise.all([

            respuestaAsignaciones.json(),
            respuestaUsuarios.json(),
            respuestaSecciones.json(),
            respuestaPeriodos.json()

        ]);


        listaAsignaciones = asignaciones;

        listaDocentes = usuarios.filter(usuario => {

            return obtenerRolUsuario(usuario) === "DOCENTE"
                && usuario.activo === true;

        });

        listaSecciones = secciones.filter(seccion =>
            seccion.activo === true
        );

        listaPeriodos = periodos.filter(periodo =>
            periodo.activo === true
        );


        cargarSelectores();

        aplicarFiltros();


    } catch (error) {

        console.error("Error al cargar información:", error);

        mostrarMensaje(
            error.message || "Ocurrió un error al cargar la información.",
            "danger"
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


// CARGAR SELECTORES
function cargarSelectores() {

    const selectorDocente = document.getElementById("usuarioId");
    const selectorSeccion = document.getElementById("seccionId");
    const selectorPeriodo = document.getElementById("periodoId");


    selectorDocente.innerHTML = `
        <option value="">Seleccione un docente</option>
    `;

    selectorSeccion.innerHTML = `
        <option value="">Seleccione una sección</option>
    `;

    selectorPeriodo.innerHTML = `
        <option value="">Seleccione un período</option>
    `;


    // Docentes activos
    listaDocentes.forEach(docente => {

        const opcion = document.createElement("option");

        opcion.value = docente.id;

        opcion.textContent =
            `${docente.nombres} ${docente.apellidos}`;

        selectorDocente.appendChild(opcion);

    });


    // Secciones activas
    listaSecciones.forEach(seccion => {

        const opcion = document.createElement("option");

        opcion.value = seccion.id;

        opcion.textContent =
            `${seccion.grado} - ${seccion.nombre}`;

        selectorSeccion.appendChild(opcion);

    });


    // Períodos activos
    listaPeriodos.forEach(periodo => {

        const opcion = document.createElement("option");

        opcion.value = periodo.id;

        opcion.textContent = periodo.nombre;

        selectorPeriodo.appendChild(opcion);

    });

}


// APLICAR FILTROS
function aplicarFiltros() {

    const busqueda = document.getElementById("buscarAsignacion")
        .value.toLowerCase()
        .trim();

    const estado = document.getElementById("filtroEstado").value;


    const resultado = listaAsignaciones.filter(asignacion => {

        const coincideBusqueda =

            (asignacion.docente || "").toLowerCase().includes(busqueda) ||

            (asignacion.seccion || "").toLowerCase().includes(busqueda) ||

            (asignacion.grado || "").toLowerCase().includes(busqueda) ||

            (asignacion.periodo || "").toLowerCase().includes(busqueda);


        let coincideEstado = true;

        if (estado === "ACTIVOS") {
            coincideEstado = asignacion.activo === true;
        }

        if (estado === "INACTIVOS") {
            coincideEstado = asignacion.activo === false;
        }

        return coincideBusqueda && coincideEstado;

    });


    mostrarAsignaciones(resultado);

}


// LIMPIAR FILTROS
function limpiarFiltros() {

    document.getElementById("buscarAsignacion").value = "";

    document.getElementById("filtroEstado").value = "TODOS";

    aplicarFiltros();

}


// MOSTRAR ASIGNACIONES
function mostrarAsignaciones(asignaciones) {

    const tabla = document.getElementById("tablaAsignaciones");

    tabla.innerHTML = "";

    document.getElementById("totalAsignaciones").textContent =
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

            <td>${escaparTexto(asignacion.docente)}</td>

            <td>${escaparTexto(asignacion.seccion)}</td>

            <td>${escaparTexto(asignacion.grado)}</td>

            <td>${escaparTexto(asignacion.periodo)}</td>

            <td>${escaparTexto(asignacion.fechaAsignacion)}</td>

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


// ABRIR MODAL PARA NUEVA ASIGNACIÓN
function abrirNuevaAsignacion() {

    document.getElementById("formAsignacion").reset();

    document.getElementById("asignacionId").value = "";

    document.getElementById("tituloModal").textContent =
        "Nueva asignación";

    document.getElementById("btnGuardar").textContent =
        "Guardar asignación";

    ocultarMensajeFormulario();

    modalAsignacion.show();

}


// ABRIR MODAL PARA EDITAR
function abrirEditarAsignacion(id) {

    const asignacion = listaAsignaciones.find(
        elemento => elemento.id === Number(id)
    );

    if (!asignacion) {

        mostrarMensaje(
            "No se encontró la asignación seleccionada.",
            "danger"
        );

        return;

    }


    document.getElementById("formAsignacion").reset();

    document.getElementById("asignacionId").value = asignacion.id;

    document.getElementById("usuarioId").value = asignacion.usuarioId;

    document.getElementById("seccionId").value = asignacion.seccionId;

    document.getElementById("periodoId").value = asignacion.periodoId;

    document.getElementById("tituloModal").textContent =
        "Editar asignación";

    document.getElementById("btnGuardar").textContent =
        "Actualizar asignación";

    ocultarMensajeFormulario();

    modalAsignacion.show();

}


// GUARDAR O ACTUALIZAR
async function guardarAsignacion(evento) {

    evento.preventDefault();

    const id = document.getElementById("asignacionId").value;

    const usuarioId = document.getElementById("usuarioId").value;

    const seccionId = document.getElementById("seccionId").value;

    const periodoId = document.getElementById("periodoId").value;

    const boton = document.getElementById("btnGuardar");


    if (!usuarioId || !seccionId || !periodoId) {

        mostrarMensajeFormulario(
            "Debes seleccionar un docente, una sección y un período escolar."
        );

        return;

    }


    const solicitud = {

        usuarioId: Number(usuarioId),

        seccionId: Number(seccionId),

        periodoId: Number(periodoId)

    };


    const esEdicion = id !== "";

    const endpoint = esEdicion
        ? `/asignacionesSeccion/${id}`
        : "/asignacionesSeccion";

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

            const mensajeError = await obtenerMensajeError(
                respuesta,
                "No fue posible guardar la asignación."
            );

            throw new Error(mensajeError);

        }


        modalAsignacion.hide();

        mostrarMensaje(

            esEdicion
                ? "La asignación se actualizó correctamente."
                : "La asignación se registró correctamente.",

            "success"

        );

        await cargarDatos();


    } catch (error) {

        console.error("Error al guardar asignación:", error);

        mostrarMensajeFormulario(error.message);

    } finally {

        boton.disabled = false;

        boton.textContent = esEdicion
            ? "Actualizar asignación"
            : "Guardar asignación";

    }

}


// MANEJAR ACCIONES DE LA TABLA
async function manejarAcciones(evento) {

    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const accion = boton.dataset.accion;

    const id = boton.dataset.id;


    if (accion === "editar") {

        abrirEditarAsignacion(id);

        return;

    }


    if (accion === "desactivar") {

        await cambiarEstadoAsignacion(id, "desactivar");

        return;

    }


    if (accion === "activar") {

        await cambiarEstadoAsignacion(id, "activar");

    }

}


// ACTIVAR O DESACTIVAR
async function cambiarEstadoAsignacion(id, accion) {

    const endpoint = `/asignacionesSeccion/${id}/${accion}`;


    try {

        const respuesta = await solicitudAutenticada(endpoint, {

            method: "PATCH"

        });


        if (!respuesta.ok) {

            const mensajeError = await obtenerMensajeError(
                respuesta,
                "No fue posible cambiar el estado de la asignación."
            );

            throw new Error(mensajeError);

        }


        mostrarMensaje(

            accion === "activar"
                ? "La asignación se activó correctamente."
                : "La asignación se desactivó correctamente.",

            "success"

        );

        await cargarDatos();


    } catch (error) {

        console.error("Error al cambiar el estado:", error);

        mostrarMensaje(error.message, "danger");

    }

}