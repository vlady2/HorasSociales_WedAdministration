
// ==========================================
// MÓDULO DE MATRÍCULAS
// ==========================================

let listaMatriculas = [];
let listaEstudiantes = [];
let listaSecciones = [];
let listaPeriodos = [];
let modalMatricula;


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

    modalMatricula = new bootstrap.Modal(
        document.getElementById("modalMatricula")
    );

    document.getElementById("buscarMatricula")
        .addEventListener("input", filtrarMatriculas);

    document.getElementById("filtroPeriodo")
        .addEventListener("change", filtrarMatriculas);

    document.getElementById("filtroSeccion")
        .addEventListener("change", filtrarMatriculas);

    document.getElementById("filtroEstado")
        .addEventListener("change", filtrarMatriculas);

    document.getElementById("formMatricula")
        .addEventListener("submit", guardarMatricula);

    document.getElementById("tablaMatriculas")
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
// CARGAR DATOS INICIALES
// ==========================================

async function cargarDatosIniciales() {

    await Promise.all([
        cargarEstudiantes(),
        cargarSecciones(),
        cargarPeriodos(),
        cargarMatriculas()
    ]);

    llenarFiltros();
}


// ==========================================
// LEER RESPUESTA DE LA API
// ==========================================

async function leerRespuesta(respuesta) {

    try {
        return await respuesta.json();
    } catch (error) {
        return {};
    }
}


// ==========================================
// CARGAR ESTUDIANTES
// ==========================================

async function cargarEstudiantes() {

    try {

        const respuesta = await solicitudAutenticada("/estudiantes");
        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible cargar los estudiantes."
            );
        }

        listaEstudiantes = datos;

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// CARGAR SECCIONES
// ==========================================

async function cargarSecciones() {

    try {

        const respuesta = await solicitudAutenticada("/secciones");
        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible cargar las secciones."
            );
        }

        listaSecciones = datos;

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// CARGAR PERÍODOS ESCOLARES
// ==========================================

async function cargarPeriodos() {

    try {

        const respuesta = await solicitudAutenticada("/periodosEscolar");
        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible cargar los períodos escolares."
            );
        }

        listaPeriodos = datos;

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// CARGAR MATRÍCULAS
// ==========================================

async function cargarMatriculas() {

    const tabla = document.getElementById("tablaMatriculas");

    try {

        tabla.innerHTML = `
            <tr>
                <td colspan="10" class="text-center">
                    Cargando matrículas...
                </td>
            </tr>
        `;

        const respuesta = await solicitudAutenticada("/matriculas");
        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible cargar las matrículas."
            );
        }

        listaMatriculas = datos;

        mostrarMatriculas(listaMatriculas);

    } catch (error) {

        tabla.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-danger">
                    ${escaparHTML(error.message)}
                </td>
            </tr>
        `;
    }
}


// ==========================================
// LLENAR FILTROS
// ==========================================

function llenarFiltros() {

    const filtroPeriodo = document.getElementById("filtroPeriodo");
    const filtroSeccion = document.getElementById("filtroSeccion");

    filtroPeriodo.innerHTML = `
        <option value="">Todos los períodos</option>
    `;

    filtroSeccion.innerHTML = `
        <option value="">Todas las secciones</option>
    `;

    listaPeriodos.forEach(periodo => {

        filtroPeriodo.innerHTML += `
            <option value="${periodo.id}">
                ${escaparHTML(periodo.nombre)}
            </option>
        `;
    });

    listaSecciones.forEach(seccion => {

        filtroSeccion.innerHTML += `
            <option value="${seccion.id}">
                ${escaparHTML(
                    `${seccion.grado} - ${seccion.nombre} (${seccion.nivelEducativo})`
                )}
            </option>
        `;
    });
}


// ==========================================
// LLENAR SELECTORES DEL FORMULARIO
// ==========================================

function llenarSelectores(estudianteActual = null,
                          seccionActual = null,
                          periodoActual = null) {

    const selectEstudiante = document.getElementById("estudianteId");
    const selectSeccion = document.getElementById("seccionId");
    const selectPeriodo = document.getElementById("periodoId");

    // Estudiantes activos
    selectEstudiante.innerHTML = `
        <option value="">Selecciona un estudiante</option>
    `;

    const estudiantesActivos = listaEstudiantes.filter(
        estudiante => estudiante.activo
    );

    estudiantesActivos.forEach(estudiante => {

        const nombre =
            `${estudiante.nie} - ${estudiante.nombres} ${estudiante.apellidos}`;

        selectEstudiante.innerHTML += `
            <option value="${estudiante.id}">
                ${escaparHTML(nombre)}
            </option>
        `;
    });

    // Conservar estudiante inactivo al editar
    if (
        estudianteActual &&
        !estudiantesActivos.some(e => e.id === estudianteActual.id)
    ) {

        const nombre =
            `${estudianteActual.nie || ""} - ${estudianteActual.nombres || ""} ${estudianteActual.apellidos || ""}`;

        selectEstudiante.innerHTML += `
            <option value="${estudianteActual.id}">
                ${escaparHTML(nombre)} (Inactivo)
            </option>
        `;
    }


    // Secciones activas
    selectSeccion.innerHTML = `
        <option value="">Selecciona una sección</option>
    `;

    const seccionesActivas = listaSecciones.filter(
        seccion => seccion.activo
    );

    seccionesActivas.forEach(seccion => {

        const nombre =
            `${seccion.grado} - ${seccion.nombre} (${seccion.nivelEducativo})`;

        selectSeccion.innerHTML += `
            <option value="${seccion.id}">
                ${escaparHTML(nombre)}
            </option>
        `;
    });

    // Conservar sección inactiva al editar
    if (
        seccionActual &&
        !seccionesActivas.some(s => s.id === seccionActual.id)
    ) {

        const nombre =
            `${seccionActual.grado || ""} - ${seccionActual.nombre || ""} (${seccionActual.nivelEducativo || ""})`;

        selectSeccion.innerHTML += `
            <option value="${seccionActual.id}">
                ${escaparHTML(nombre)} (Inactiva)
            </option>
        `;
    }


    // Períodos activos
    selectPeriodo.innerHTML = `
        <option value="">Selecciona un período</option>
    `;

    const periodosActivos = listaPeriodos.filter(
        periodo => periodo.activo
    );

    periodosActivos.forEach(periodo => {

        selectPeriodo.innerHTML += `
            <option value="${periodo.id}">
                ${escaparHTML(periodo.nombre)}
            </option>
        `;
    });

    // Conservar período inactivo al editar
    if (
        periodoActual &&
        !periodosActivos.some(p => p.id === periodoActual.id)
    ) {

        selectPeriodo.innerHTML += `
            <option value="${periodoActual.id}">
                ${escaparHTML(periodoActual.nombre)} (Inactivo)
            </option>
        `;
    }


    // Seleccionar valores actuales al editar
    if (estudianteActual) {
        selectEstudiante.value = estudianteActual.id;
    }

    if (seccionActual) {
        selectSeccion.value = seccionActual.id;
    }

    if (periodoActual) {
        selectPeriodo.value = periodoActual.id;
    }
}


// ==========================================
// MOSTRAR MATRÍCULAS
// ==========================================

function mostrarMatriculas(matriculas) {

    const tabla = document.getElementById("tablaMatriculas");
    const total = document.getElementById("totalMatriculas");

    if (matriculas.length === 0) {

        tabla.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-muted">
                    No se encontraron matrículas.
                </td>
            </tr>
        `;

        total.textContent = "Total: 0 matrículas";
        return;
    }

    tabla.innerHTML = matriculas.map(matricula => {

        let claseEstado = "bg-secondary";

        if (matricula.estado === "ACTIVA") {
            claseEstado = "bg-success";
        } else if (matricula.estado === "RETIRADA") {
            claseEstado = "bg-danger";
        } else if (matricula.estado === "FINALIZADA") {
            claseEstado = "bg-primary";
        }

        return `
            <tr>
                <td>${escaparHTML(matricula.estudianteNie)}</td>
                <td>
                    ${escaparHTML(
                        `${matricula.estudianteNombres} ${matricula.estudianteApellidos}`
                    )}
                </td>
                <td>${escaparHTML(matricula.nivelEducativo)}</td>
                <td>${escaparHTML(matricula.seccionGrado)}</td>
                <td>${escaparHTML(matricula.seccionNombre)}</td>
                <td>${escaparHTML(matricula.periodoNombre)}</td>
                <td>${formatearFecha(matricula.fechaMatricula)}</td>

                <td>
                    <span class="badge ${claseEstado}">
                        ${escaparHTML(matricula.estado)}
                    </span>
                </td>

                <td>
                    <div class="d-flex flex-column gap-2">

                        <button
                            class="btn btn-sm btn-outline-primary"
                            data-accion="editar"
                            data-id="${matricula.id}">
                            Editar
                        </button>

                        <select
                            class="form-select form-select-sm"
                            id="estadoMatricula${matricula.id}"
                            aria-label="Nuevo estado de matrícula">

                            <option value="ACTIVA"
                                ${matricula.estado === "ACTIVA" ? "selected" : ""}>
                                Activa
                            </option>

                            <option value="RETIRADA"
                                ${matricula.estado === "RETIRADA" ? "selected" : ""}>
                                Retirada
                            </option>

                            <option value="FINALIZADA"
                                ${matricula.estado === "FINALIZADA" ? "selected" : ""}>
                                Finalizada
                            </option>
                        </select>

                        <button
                            class="btn btn-sm btn-outline-secondary"
                            data-accion="cambiarEstado"
                            data-id="${matricula.id}">
                            Cambiar estado
                        </button>

                    </div>
                </td>
            </tr>
        `;

    }).join("");

    total.textContent = `Total: ${matriculas.length} matrículas`;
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
// BUSCAR Y FILTRAR MATRÍCULAS
// ==========================================

function filtrarMatriculas() {

    const busqueda = document.getElementById("buscarMatricula")
        .value.toLowerCase().trim();

    const periodoId = document.getElementById("filtroPeriodo").value;
    const seccionId = document.getElementById("filtroSeccion").value;
    const estado = document.getElementById("filtroEstado").value;

    const filtradas = listaMatriculas.filter(matricula => {

        const nombreEstudiante =
            `${matricula.estudianteNombres || ""} ${matricula.estudianteApellidos || ""}`;

        const coincideBusqueda =
            String(matricula.id).includes(busqueda) ||
            (matricula.estudianteNie || "").toLowerCase().includes(busqueda) ||
            nombreEstudiante.toLowerCase().includes(busqueda) ||
            (matricula.seccionNombre || "").toLowerCase().includes(busqueda) ||
            (matricula.seccionGrado || "").toLowerCase().includes(busqueda) ||
            (matricula.nivelEducativo || "").toLowerCase().includes(busqueda) ||
            (matricula.periodoNombre || "").toLowerCase().includes(busqueda) ||
            (matricula.estado || "").toLowerCase().includes(busqueda);

        const coincidePeriodo =
            !periodoId || String(matricula.periodoId) === periodoId;

        const coincideSeccion =
            !seccionId || String(matricula.seccionId) === seccionId;

        const coincideEstado =
            !estado || matricula.estado === estado;

        return coincideBusqueda &&
               coincidePeriodo &&
               coincideSeccion &&
               coincideEstado;
    });

    mostrarMatriculas(filtradas);
}


// ==========================================
// ABRIR MODAL NUEVA MATRÍCULA
// ==========================================

function abrirModalNuevo() {

    document.getElementById("formMatricula").reset();
    document.getElementById("matriculaId").value = "";

    llenarSelectores();

    document.getElementById("fechaMatricula").value =
        obtenerFechaLocal();

    document.getElementById("fechaMatricula").max =
        obtenerFechaLocal();

    document.getElementById("tituloModal").textContent = "Nueva matrícula";
    document.getElementById("btnGuardar").textContent = "Guardar matrícula";

    modalMatricula.show();
}


// ==========================================
// GUARDAR O ACTUALIZAR MATRÍCULA
// ==========================================

async function guardarMatricula(evento) {

    evento.preventDefault();

    const id = document.getElementById("matriculaId").value;

    const matricula = {
        estudianteId: Number(document.getElementById("estudianteId").value),
        seccionId: Number(document.getElementById("seccionId").value),
        periodoId: Number(document.getElementById("periodoId").value),
        fechaMatricula: document.getElementById("fechaMatricula").value
    };

    if (
        !matricula.estudianteId ||
        !matricula.seccionId ||
        !matricula.periodoId ||
        !matricula.fechaMatricula
    ) {
        mostrarMensaje("Completa todos los campos obligatorios.", "warning");
        return;
    }

    const fechaActual = obtenerFechaLocal();

    if (matricula.fechaMatricula > fechaActual) {
        mostrarMensaje(
            "La fecha de matrícula no puede ser futura.",
            "warning"
        );
        return;
    }

    const boton = document.getElementById("btnGuardar");

    boton.disabled = true;
    boton.textContent = "Guardando...";

    try {

        const respuesta = await solicitudAutenticada(
            id ? `/matriculas/${id}` : "/matriculas",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(matricula)
            }
        );

        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible guardar la matrícula."
            );
        }

        modalMatricula.hide();

        mostrarMensaje(
            id
                ? "Matrícula actualizada correctamente."
                : "Matrícula registrada correctamente.",
            "success"
        );

        await cargarMatriculas();

    } catch (error) {

        mostrarMensaje(error.message, "danger");

    } finally {

        boton.disabled = false;
        boton.textContent = id
            ? "Actualizar matrícula"
            : "Guardar matrícula";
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
        await editarMatricula(id);
    }

    if (accion === "cambiarEstado") {
        await cambiarEstadoMatricula(id);
    }
}


// ==========================================
// EDITAR MATRÍCULA
// ==========================================

async function editarMatricula(id) {

    try {

        const respuesta = await solicitudAutenticada(`/matriculas/${id}`);
        const matricula = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                matricula.mensaje || matricula.message ||
                "No fue posible consultar la matrícula."
            );
        }

        document.getElementById("matriculaId").value = matricula.id;
        document.getElementById("fechaMatricula").value =
            matricula.fechaMatricula || "";

        document.getElementById("fechaMatricula").max =
            obtenerFechaLocal();

        // Recuperar los datos actuales de los selectores
        const estudianteActual = {
            id: matricula.estudianteId,
            nie: matricula.estudianteNie,
            nombres: matricula.estudianteNombres,
            apellidos: matricula.estudianteApellidos,
            activo: listaEstudiantes.find(
                e => e.id === matricula.estudianteId
            )?.activo || false
        };

        const seccionActual = {
            id: matricula.seccionId,
            nombre: matricula.seccionNombre,
            grado: matricula.seccionGrado,
            nivelEducativo: matricula.nivelEducativo,
            activo: listaSecciones.find(
                s => s.id === matricula.seccionId
            )?.activo || false
        };

        const periodoActual = {
            id: matricula.periodoId,
            nombre: matricula.periodoNombre,
            activo: listaPeriodos.find(
                p => p.id === matricula.periodoId
            )?.activo || false
        };

        llenarSelectores(
            estudianteActual,
            seccionActual,
            periodoActual
        );

        document.getElementById("tituloModal").textContent =
            "Editar matrícula";

        document.getElementById("btnGuardar").textContent =
            "Actualizar matrícula";

        modalMatricula.show();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
    }
}


// ==========================================
// CAMBIAR ESTADO DE MATRÍCULA
// ==========================================

async function cambiarEstadoMatricula(id) {

    const select = document.getElementById(`estadoMatricula${id}`);

    if (!select) {
        mostrarMensaje("No se encontró el selector de estado.", "danger");
        return;
    }

    const nuevoEstado = select.value;

    const matriculaActual = listaMatriculas.find(
        matricula => String(matricula.id) === String(id)
    );

    if (!matriculaActual) return;

    if (nuevoEstado === matriculaActual.estado) {
        mostrarMensaje(
            "La matrícula ya tiene ese estado.",
            "warning"
        );
        return;
    }

    const confirmacion = confirm(
        `¿Deseas cambiar el estado de esta matrícula a ${nuevoEstado}?`
    );

    if (!confirmacion) {
        select.value = matriculaActual.estado;
        return;
    }

    try {

        const respuesta = await solicitudAutenticada(
            `/matriculas/${id}/estado`,
            {
                method: "PATCH",
                body: JSON.stringify({
                    estado: nuevoEstado
                })
            }
        );

        const datos = await leerRespuesta(respuesta);

        if (!respuesta.ok) {
            throw new Error(
                datos.mensaje || datos.message ||
                "No fue posible cambiar el estado de la matrícula."
            );
        }

        mostrarMensaje(
            "Estado de matrícula actualizado correctamente.",
            "success"
        );

        await cargarMatriculas();

    } catch (error) {

        mostrarMensaje(error.message, "danger");
        await cargarMatriculas();
    }
}


// ==========================================
// MOSTRAR MENSAJES
// ==========================================


function mostrarMensaje(mensaje, tipo) {

    const contenedor = document.getElementById("mensaje");

    contenedor.classList.remove("d-none");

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

function obtenerFechaLocal() {
    const hoy = new Date();

    const anio = hoy.getFullYear();
    const mes = String(hoy.getMonth() + 1).padStart(2, "0");
    const dia = String(hoy.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
}